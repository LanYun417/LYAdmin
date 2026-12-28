import { AsyncLocalStorage } from 'node:async_hooks';
import { auditPath, metadataOnly } from './log-privacy.js';
/**
 * 操作日志拦截器。
 * 模块职责：拦截声明了 `@OperationLog` 的写操作端点，在响应结束时异步落库。
 *
 * 时序说明：拦截器在 handler 执行**前**记录起始时间与请求体，
 * 在 `res.on('finish')` 回调中读取最终 statusCode 并异步写库（fire-and-forget）。
 * 此时鉴权守卫已执行完成，`req.user` 可安全读取。
 */
import { type CallHandler, type ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { OperationLogService } from './operation-log.service.js';
import { getOperationMeta, inferAction, type OperationMeta } from './operation-log.decorator.js';
import type { AuthenticatedRequest } from '../auth/auth.guard.js';
import { IpRegionService } from '../ip/ip-region.service.js';
import { buildSnapshotFields, runWithSnapshot, type OperationSnapshot } from './operation-snapshot.js';
import { computeOperationDiff } from './operation-diff.js';
import { SNAPSHOT_MAX_CHARS } from './operation-snapshot.js';
import { getTraceId } from './trace-id.js';
import { EntityHistoryService } from '../../modules/entity-history/entity-history.service.js';

/** 读取客户端 IP（受 trust proxy 设置影响）。 */
export function getClientIp(req: Request): string {
  const ip = req.ip;
  if (typeof ip === 'string' && ip.length > 0) {
    return ip;
  }
  return req.socket?.remoteAddress ?? '';
}

@Injectable()
export class OperationLogInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly operationLogService: OperationLogService,
    private readonly ipRegion: IpRegionService,
    private readonly entityHistoryService: EntityHistoryService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // 仅处理 HTTP 上下文
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const handler = context.getHandler();
    const meta = getOperationMeta(handler as (...args: never[]) => unknown);
    // 未声明 @OperationLog 的端点不记日志（白名单制）
    if (!meta) {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const res = context.switchToHttp().getResponse<Response>();

    const startAt = Date.now();
    let errorMessage: string | null = null;
    // traceId 同步预取：finish 回调已脱离 async 上下文，必须闭包持有（原因见
    // operation-snapshot.ts 顶部注释与 http-access-log.middleware.ts 同款注释）
    const traceId = getTraceId() ?? null;
    // 变更前后值容器：服务层通过 recordBefore/recordAfter 往里写，响应结束时统一落库。
    // 必须在响应结束后仍可读，故这里持有对象引用（届时已脱离请求的 async 上下文）。
    const snapshot: OperationSnapshot = {};

    // 劫持 json() 以捕获失败响应中的 message
    const originalJson = res.json.bind(res);
    res.json = (body: unknown): Response => {
      if (body !== null && typeof body === 'object' && 'message' in (body as Record<string, unknown>)) {
        const message = (body as Record<string, unknown>).message;
        errorMessage = typeof message === 'string' ? message : '';
      }
      return originalJson(body);
    };

    res.on(
      'finish',
      AsyncLocalStorage.bind(() => {
        const statusCode = res.statusCode;
        void this.recordOperationLog(req, meta, statusCode, errorMessage, Date.now() - startAt, snapshot, traceId);
      }),
    );

    return runWithSnapshot(snapshot, () => next.handle());
  }

  /** 解析 IP 归属地后异步写操作日志（fire-and-forget；解析失败不影响日志写入）。 */
  private async recordOperationLog(
    req: AuthenticatedRequest,
    meta: OperationMeta,
    statusCode: number,
    errorMessage: string | null,
    duration: number,
    snapshot: OperationSnapshot,
    traceId: string | null,
  ): Promise<void> {
    const ip = getClientIp(req) || null;
    const location = (await this.ipRegion.locate(ip)) || null;
    const { beforeData, afterData } = buildSnapshotFields(snapshot);
    // 字段级 Diff：仅列变化字段。两份快照都缺（服务层未采集）或完全一致时为 null
    const diff = computeOperationDiff(snapshot.before, snapshot.after);
    const url = auditPath(req.originalUrl ?? req.url ?? '');
    // 实体级变更历史：复用同一份快照与 diff，按「实体类型 + 记录 ID」落一条历史。
    // 写入失败不影响操作日志主流程（审计失败不能反过来阻断业务响应的日志落库）。
    if (diff) {
      const rawId =
        (req.params as Record<string, unknown> | undefined)?.id ?? snapshot.after?.id ?? snapshot.before?.id;
      const entityId = rawId !== undefined && rawId !== null ? String(rawId) : '';
      const segments = url.split('?')[0].split('/').filter(Boolean);
      const entityType = segments[0] === 'api' ? (segments[1] ?? 'unknown') : (segments[0] ?? 'unknown');
      if (entityId) {
        try {
          await this.entityHistoryService.record({
            entityType,
            entityId,
            action: meta.action && meta.action.length > 0 ? meta.action : inferAction(req.method),
            changes: diff,
            operator: req.user?.username ?? null,
            traceId: traceId ?? null,
          });
        } catch {
          // 历史写入失败只忽略：不能让审计副作用影响操作日志落库
        }
      }
    }
    await this.operationLogService.createOperationLog({
      userId: req.user?.userId ?? null,
      username: req.user?.username ?? null,
      module: meta.module,
      action: meta.action && meta.action.length > 0 ? meta.action : inferAction(req.method),
      method: req.method.toUpperCase(),
      url,
      params: metadataOnly(url) ? null : OperationLogService.serializeParams(req.body),
      beforeData,
      afterData,
      diff: diff ? JSON.stringify(diff).slice(0, SNAPSHOT_MAX_CHARS) : null,
      duration,
      result: statusCode < 400 ? 1 : 0,
      errorMessage: statusCode < 400 ? null : errorMessage || `HTTP ${statusCode}`,
      ip,
      location,
      traceId,
    });
  }
}
