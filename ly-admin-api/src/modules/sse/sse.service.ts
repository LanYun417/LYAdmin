/**
 * SSE 实时推送服务。
 *
 * 能力（零新增依赖，Nest @Sse）：
 * - 连接管理：按 userId 分组（同一用户多标签页 / 多设备各一条连接）；
 * - 事件推送：通知（notice:published）、在线上下线（session:created/destroyed）；
 * - 主题订阅：监控指标（metrics）按需推送——只有监控页打开的用户才收，
 *   避免给全体在线用户每 3s 推一份系统采样；
 * - 心跳：25s 具名事件保活（SSE 标准做法，代理/网关不会因空闲断链）；
 * - 断线清理：res.on('close') 反注册，无连接时停掉 metrics 定时器。
 *
 * 多实例边界：连接表是进程内 Map。单实例部署（当前形态）下行为正确；
 * 水平扩展多实例时需把事件源换成 Redis pub/sub（event-bus 已为此分层，
 * 只需替换其实现，本服务与生产者代码不动）。
 */
import { randomUUID } from 'node:crypto';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import type { Response } from 'express';
import { AppEvents, on } from '../../common/event/event-bus.js';
import { SystemMetricsService } from '../monitor/system-metrics.service.js';

/** 心跳间隔（毫秒）。 */
const HEARTBEAT_MS = 25_000;

/** metrics 推送间隔（毫秒）：与监控页原轮询节奏一致。 */
const METRICS_PUSH_MS = 3_000;

/** 单个连接的订阅主题。 */
import { tenantId } from '../../common/tenant/tenant-context.js';
interface SseConnection {
  tenantId: bigint;
  res: Response;
  streamId: string;
  blocked: boolean;
  deferred: Map<string, string>;
}

/** 推送事件名常量（前端 switch 用）。 */
export const SseEvents = {
  /** 连接建立（携带在线连接数，前端可自检） */
  CONNECTED: 'connected',
  /** 新通知 / 通知变化（前端刷新未读数） */
  NOTICE: 'notice',
  /** 在线会话变化（前端刷新在线用户列表） */
  ONLINE: 'online',
  /** 系统监控指标采样（订阅制） */
  METRICS: 'metrics',
} as const;

@Injectable()
export class SseService implements OnModuleDestroy {
  /** userId → 该用户的全部连接（多标签页 / 多设备）。 */
  private readonly connections = new Map<number, Set<SseConnection>>();

  private readonly platformUsers = new Map<number, number>();
  private readonly watching = new Set<SseConnection>();
  private sampling = false;

  /** 心跳定时器（有连接才存在）。 */
  private heartbeat: ReturnType<typeof setInterval> | null = null;

  /** metrics 推送定时器（有订阅者才存在）。 */
  private metricsTimer: ReturnType<typeof setInterval> | null = null;

  /** event-bus 反注册函数（模块销毁时调用）。 */
  private readonly unsubscribers: Array<() => void> = [];

  constructor(private readonly metricsService: SystemMetricsService) {
    // 新通知 → 推给目标用户的前端铃铛
    this.unsubscribers.push(
      on(AppEvents.NOTICE_PUBLISHED, ({ userIds }) => {
        for (const userId of userIds) {
          this.pushToUser(userId, SseEvents.NOTICE, { reason: 'published' });
        }
      }),
    );
    // 会话上下线 → 广播在线数变化（在线用户页实时刷新）
    this.unsubscribers.push(on(AppEvents.SESSION_CREATED, () => this.broadcastOnline()));
    this.unsubscribers.push(on(AppEvents.SESSION_DESTROYED, () => this.broadcastOnline()));
  }

  /**
   * 注册一条连接（控制器 @Sse 建立流后调用）。
   * @param userId 连接所属用户
   * @param res SSE 响应流
   */
  subscribe(userId: number, res: Response): void {
    // @Sse 已设置好 SSE 响应头，这里只做业务状态管理
    let bucket = this.connections.get(userId);
    if (!bucket) {
      bucket = new Set();
      this.connections.set(userId, bucket);
    }
    const connection: SseConnection = {
      tenantId: tenantId(),
      res,
      streamId: randomUUID(),
      blocked: false,
      deferred: new Map(),
    };
    if (!connection.tenantId) this.platformUsers.set(userId, (this.platformUsers.get(userId) ?? 0) + 1);
    bucket.add(connection);
    this.startHeartbeat();

    res.on('close', () => {
      if (!bucket?.delete(connection)) return;
      connection.deferred.clear();
      if (!connection.tenantId) {
        const left = (this.platformUsers.get(userId) ?? 1) - 1;
        if (left) this.platformUsers.set(userId, left);
        else this.platformUsers.delete(userId);
      }
      this.watching.delete(connection);
      if (bucket && bucket.size === 0) {
        this.connections.delete(userId);
      }
      // 所有用户都不再订阅 metrics 时停掉定时器
      if (!this.watching.size) this.stopMetricsTimer();
      if (!this.connections.size && this.heartbeat) {
        clearInterval(this.heartbeat);
        this.heartbeat = null;
      }
    });

    // 首帧：告知连接成功与当前在线连接数（前端可据此判断链路健康）
    this.write(
      connection,
      SseEvents.CONNECTED,
      this.frame(SseEvents.CONNECTED, {
        streamId: connection.streamId,
        ...(!connection.tenantId ? { onlineUsers: this.onlineUserCount() } : {}),
      }),
    );
  }

  /** 切换主题订阅（前端监控页挂载/卸载时调用）。 */
  setTopic(userId: number, topic: 'metrics', enabled: boolean, streamId?: string): boolean {
    const bucket = this.connections.get(userId);
    if (!bucket || tenantId()) return false;
    let found = false;
    for (const connection of bucket) {
      // 旧客户端未传 streamId 时兼容用户级订阅，新客户端只切换目标标签页。
      if (connection.tenantId || (streamId && streamId !== connection.streamId)) continue;
      found = true;
      if (enabled) this.watching.add(connection);
      else {
        this.watching.delete(connection);
        connection.deferred.delete(topic);
      }
    }
    if (this.watching.size) this.startMetricsTimer();
    else this.stopMetricsTimer();
    return found;
  }

  onlineUserCount(): number {
    return this.platformUsers.size;
  }

  /** 推给单个用户的全部连接。 */
  pushToUser(userId: number, event: string, data: unknown): void {
    const bucket = this.connections.get(userId);
    if (!bucket) {
      return;
    }
    const frame = this.frame(event, data);
    for (const connection of bucket) {
      if (connection.tenantId === tenantId()) this.write(connection, event, frame);
    }
  }

  /** 总开关或单个企业设置变化时断开对应连接。 */
  closeCompanyStreams(id?: bigint): void {
    for (const bucket of this.connections.values())
      for (const c of bucket) {
        if (c.tenantId && (id === undefined || id === c.tenantId)) c.res.end();
      }
  }

  /** 系统指标、在线统计只推送至平台。 */
  broadcast(event: string, data: unknown): void {
    const frame = this.frame(event, data);
    if (event === SseEvents.METRICS) {
      for (const connection of this.watching) this.write(connection, event, frame);
      return;
    }
    for (const bucket of this.connections.values()) {
      for (const connection of bucket) {
        if (!connection.tenantId) this.write(connection, event, frame);
      }
    }
  }

  /** 在线数变化广播（携带用户数，前端可自行决定是否刷新列表）。 */
  private broadcastOnline(): void {
    this.broadcast(SseEvents.ONLINE, { onlineUsers: this.onlineUserCount() });
  }

  /** 每次广播只序列化一次。 */
  private frame(event: string, data: unknown): string {
    return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  }

  /** 慢连接暂停写入，每类刷新提示或快照只保留最新一份，正常后再推送。 */
  private write(connection: SseConnection, event: string, frame: string): void {
    const { res, deferred } = connection;
    if (res.writableEnded || res.destroyed) return;
    if (connection.blocked) {
      if (event !== 'ping') deferred.set(event, frame);
      return;
    }
    try {
      if (res.write(frame) !== false) return;
      connection.blocked = true;
      res.once('drain', () => {
        connection.blocked = false;
        for (const [type, payload] of deferred) {
          deferred.delete(type);
          this.write(connection, type, payload);
          if (connection.blocked) break;
        }
      });
    } catch {
      // 断开的连接由 close 清理。
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeat) {
      return;
    }
    this.heartbeat = setInterval(() => {
      for (const bucket of this.connections.values()) {
        for (const connection of bucket) {
          this.write(connection, 'ping', 'event: ping\ndata: 1\n\n');
        }
      }
    }, HEARTBEAT_MS);
  }

  private startMetricsTimer(): void {
    if (this.metricsTimer) {
      return;
    }
    // 立即推一帧，免得起订阅后干等一个间隔
    void this.pushMetrics();
    this.metricsTimer = setInterval(() => void this.pushMetrics(), METRICS_PUSH_MS);
  }

  private stopMetricsTimer(): void {
    if (this.metricsTimer) {
      clearInterval(this.metricsTimer);
      this.metricsTimer = null;
    }
  }

  /** 采样系统指标推给订阅者（采样失败只跳过，不中断定时器）。 */
  private async pushMetrics(): Promise<void> {
    if (!this.watching.size || this.sampling) return;
    this.sampling = true;
    try {
      const snapshot = await this.metricsService.getSnapshot();
      this.broadcast(SseEvents.METRICS, snapshot);
    } catch {
      // 采样失败：本周期跳过（下一周期自然重试）
    } finally {
      this.sampling = false;
    }
  }

  onModuleDestroy(): void {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers.length = 0;
    if (this.heartbeat) {
      clearInterval(this.heartbeat);
      this.heartbeat = null;
    }
    this.stopMetricsTimer();
    this.connections.clear();
    this.platformUsers.clear();
    this.watching.clear();
  }
}
