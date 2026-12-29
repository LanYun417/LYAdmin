import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

export interface RequestCapacity {
  concurrent: number;
  queueLimit: number;
  timeoutMs: number;
  transfers: number;
}

const slots = new WeakMap<Response, () => void>();

/** 长连接只占用建立连接及鉴权阶段的名额。 */
export function releaseRequestSlot(res: Response): void {
  slots.get(res)?.();
}

function busy(res: Response): void {
  if (res.destroyed || res.headersSent) return;
  res.setHeader('Retry-After', '1');
  res.setHeader('Cache-Control', 'no-store');
  res.status(503).json({ code: 503, message: '服务繁忙，请稍后重试', data: null });
}

/** 每个池有独立的 FIFO 和截止时间。等待期间不读取请求体，不启动业务处理。 */
function pool(limit: number, queueLimit: number, timeoutMs: number) {
  let active = 0;
  const waiting = new Set<() => void>();
  const admit = (res: Response, next: NextFunction) => {
    active++;
    const release = () => {
      if (!slots.delete(res)) return;
      res.off('finish', release);
      res.off('close', release);
      active--;
      while (active < limit && waiting.size) waiting.values().next().value!();
    };
    slots.set(res, release);
    res.once('finish', release);
    res.once('close', release);
    next();
  };

  return (req: Request, res: Response, next: NextFunction) => {
    if (res.destroyed || req.aborted) return;
    if (active < limit) return admit(res, next);
    if (waiting.size >= queueLimit) return busy(res);

    const cancel = () => {
      clearTimeout(timer);
      res.off('close', cancel);
      return waiting.delete(start);
    };
    // 释放名额的请求可能属于另一家企业。恢复等待者自己的租户容器与 traceId。
    const start = AsyncLocalStorage.bind(() => {
      if (cancel() && !res.destroyed && !req.aborted) admit(res, next);
    });
    const timer = setTimeout(() => {
      if (cancel()) busy(res);
    }, timeoutMs);
    timer.unref();
    res.once('close', cancel);
    waiting.add(start);
  };
}

export function createRequestCapacity(options: RequestCapacity): RequestHandler {
  const { concurrent, queueLimit, transfers, timeoutMs } = options;
  const api = pool(concurrent, queueLimit, timeoutMs);
  const transfer = pool(transfers, Math.min(queueLimit, transfers * 4), timeoutMs);
  return (req, res, next) => {
    const path = req.path;
    if (req.method === 'OPTIONS' || !/^\/api(?:\/|$)/i.test(path)) return next();
    if ((req.method === 'GET' || req.method === 'HEAD') && /^\/api(?:\/health\/(?:live|ready))?\/?$/i.test(path)) {
      return next();
    }
    const heavy =
      /^multipart\/form-data\b/i.test(req.headers['content-type'] ?? '') ||
      /\/(?:export|download|chunk\/merge)\/?$/i.test(path);
    (heavy ? transfer : api)(req, res, next);
  };
}
