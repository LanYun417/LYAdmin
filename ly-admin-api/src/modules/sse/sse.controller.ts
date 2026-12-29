/**
 * SSE 实时推送控制器。
 *
 * 为什么不用 Nest 的 @Sse 装饰器：它要求 handler 返回 Observable<MessageEvent>，
 * 由框架托管流的生命周期；而本模块需要按 userId 分组管理连接、维护主题订阅与心跳，
 * 「控制器持有 res 直写」比把响应抛进 Observable 更可控。EventSource 只认标准
 * SSE 响应（`Content-Type: text/event-stream` + 分帧），手写同样满足标准。
 *
 * 鉴权使用同源 HttpOnly Cookie 或显式的 Bearer 请求头。
 */
import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Public } from '../../common/auth/auth.guard.js';
import { releaseRequestSlot } from '../../common/http/request-capacity.js';
import { RawResponse } from '../../common/http/response.interceptor.js';
import { RequirePermissions } from '../../common/auth/permission.guard.js';
import { JwtService } from '../../common/auth/jwt.service.js';
import { TokenBlacklistService } from '../../common/auth/token-blacklist.service.js';
import { AuthUserService } from '../../common/auth/auth-user.service.js';
import { SessionService } from '../../common/auth/session.service.js';
import { RedisService } from '../../common/redis/redis.service.js';
import { authenticateRequest } from '../../common/auth/auth.guard.js';
import { withinTenant } from '../../common/tenant/tenant-context.js';
import { SseTopicDto } from './dto/sse.dto.js';
import { SseService } from './sse.service.js';

@Controller('sse')
export class SseController {
  constructor(
    private readonly sseService: SseService,
    private readonly jwtService: JwtService,
    private readonly blacklist: TokenBlacklistService,
    private readonly authUserService: AuthUserService,
    private readonly sessionService: SessionService,
    private readonly redis: RedisService,
  ) {}

  /**
   * SSE 连接入口：`GET /sse/stream`。
   * 前端 `new EventSource(url)` 即可；断线由浏览器自动重连（onerror 里兜底退避）。
   */
  @Public()
  @RawResponse()
  @Get('stream')
  async stream(@Req() req: Request, @Res() res: Response): Promise<void> {
    // 开始推送前执行与业务接口相同的访问令牌校验
    const { user } = await authenticateRequest(
      req,
      this.jwtService,
      this.blacklist,
      this.authUserService,
      this.sessionService,
      this.redis,
    );

    if (res.destroyed || req.aborted) return;
    releaseRequestSlot(res);

    // 标准 SSE 响应头：不做缓冲、不压缩（压缩会缓冲打破实时性）
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store, no-transform');
    res.setHeader('Connection', 'keep-alive');
    // 关掉 Nginx/Apache 反代的响应缓冲（未配 X-Accel-Buffering 头的场景）
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    this.sseService.subscribe(Number(user.userId), res);
    // 多实例部署时，其他节点的停用、到期或用户登出也能结束现有推送。
    let checking = false;
    const recheck = setInterval(() => {
      if (checking) return;
      checking = true;
      void withinTenant(undefined, () =>
        authenticateRequest(
          req,
          this.jwtService,
          this.blacklist,
          this.authUserService,
          this.sessionService,
          this.redis,
        ),
      )
        .then(({ user: current }) => {
          if (!current.permissions.includes('*') && !current.permissions.includes('monitor:server:list')) {
            this.sseService.setTopic(current.userId, 'metrics', false);
          }
        })
        .catch(() => res.end())
        .finally(() => {
          checking = false;
        });
    }, 30000);
    recheck.unref();
    res.once('close', () => clearInterval(recheck));
    // 不结束响应：连接生命周期由 SseService 的 close 监听管理
  }

  /** 订阅 / 退订主题（当前仅 metrics；前端监控页挂载/卸载时调用）。 */
  @RequirePermissions('monitor:server:list')
  @Post('topics')
  setTopic(@Body() dto: SseTopicDto, @Req() req: { user?: { userId: number } }): { topic: string; enabled: boolean } {
    const found = this.sseService.setTopic(Number(req.user?.userId ?? 0), dto.topic, dto.enabled, dto.streamId);
    return { topic: dto.topic, enabled: found && dto.enabled };
  }

  /** 当前在线连接数（健康检查用：前端可对比判断 SSE 是否已断）。 */
  @Get('online-count')
  onlineCount(): { onlineUsers: number } {
    return { onlineUsers: this.sseService.onlineUserCount() };
  }
}
