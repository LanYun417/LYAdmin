import { config } from '../config/config.js';
import { ERROR_MESSAGE } from '../config/constants.js';
import { AppException } from '../exception/app.exception.js';
import type { RedisService } from '../redis/redis.service.js';
import type { SessionService } from './session.service.js';

/** 生产默认要求可撤销的会话。开发环境可使用不启用 Redis 的单机模式。 */
export function requireSessionStore(redis: Pick<RedisService, 'isReady'>): boolean {
  const ready = redis.isReady();
  if (!ready && config.security.requireSessionStore) {
    throw AppException.serviceUnavailable('登录服务暂时不可用，请稍后重试');
  }
  return ready;
}

export function requireRegisteredSession(sid?: string): void {
  if (config.security.requireSessionStore && !sid) {
    throw AppException.serviceUnavailable('无法登记本次登录，请稍后重试');
  }
}

/** 访问与刷新走同一条校验路径，存储不可用与会话已撤销分别返回 503 和 401。 */
export async function verifySession(
  sid: string | undefined,
  redis: Pick<RedisService, 'isReady'>,
  sessions: Pick<SessionService, 'isAlive'>,
): Promise<void> {
  if (!requireSessionStore(redis)) return;
  if (!sid) {
    if (config.security.requireSessionStore) throw AppException.unauthorized(ERROR_MESSAGE.SESSION_REVOKED);
    return;
  }
  if (!(await sessions.isAlive(sid))) {
    requireSessionStore(redis);
    throw AppException.unauthorized(ERROR_MESSAGE.SESSION_REVOKED);
  }
}
