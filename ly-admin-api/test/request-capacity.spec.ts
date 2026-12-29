import { EventEmitter } from 'node:events';
import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRequestCapacity, releaseRequestSlot } from '../src/common/http/request-capacity.js';
import { tenantId, withinTenant } from '../src/common/tenant/tenant-context.js';

const setup = () => {
  const gate = createRequestCapacity({ concurrent: 1, transfers: 1, queueLimit: 2, timeoutMs: 100 });
  return (path = '/api/users', type = '', run = () => {}) => {
    const next = vi.fn(run);
    const res = Object.assign(new EventEmitter(), {
      setHeader: vi.fn(),
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    });
    const req = { path, method: type ? 'POST' : 'GET', headers: { 'content-type': type } } as Request;
    gate(req, res as unknown as Response, next);
    return { res, next };
  };
};

describe('请求并发保护', () => {
  afterEach(() => vi.useRealTimers());
  it('按到达顺序放行，队满返回可重试提示，finish + close 只释放一次', () => {
    const send = setup();
    const first = send();
    const second = send();
    const third = send();
    const busy = send();
    expect(busy.res.status).toHaveBeenCalledWith(503);
    expect(busy.res.setHeader).toHaveBeenCalledWith('Retry-After', '1');
    expect(busy.res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 503 }));
    expect(second.next).not.toHaveBeenCalled();
    first.res.emit('finish');
    first.res.emit('close');
    expect(second.next).toHaveBeenCalledOnce();
    expect(third.next).not.toHaveBeenCalled();
    second.res.emit('close');
    expect(third.next).toHaveBeenCalledOnce();
    third.res.emit('finish');
    expect(busy.next).not.toHaveBeenCalled();
  });
  it('排队断开或超时后绝不执行原业务，释放排队位置', () => {
    vi.useFakeTimers();
    const send = setup();
    const first = send(),
      aborted = send(),
      expired = send();
    aborted.res.emit('close');
    vi.advanceTimersByTime(50);
    const last = send();
    vi.advanceTimersByTime(50);
    expect(expired.res.status).toHaveBeenCalledWith(503);
    expect(aborted.res.status).not.toHaveBeenCalled();
    first.res.emit('finish');
    expect(aborted.next).not.toHaveBeenCalled();
    expect(expired.next).not.toHaveBeenCalled();
    expect(last.next).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('从其他企业的回调唤醒时恢复自己的上下文', async () => {
    const send = setup();
    const scope = (id: bigint) => ({ id, name: 'tenant', code: String(id), epoch: '1', features: [] });
    const scopes: bigint[] = [];
    const record = () => {
      scopes.push(tenantId());
    };
    const first = await withinTenant(scope(1n), () => send(undefined, undefined, record));
    await withinTenant(scope(2n), () => send(undefined, undefined, record));
    await withinTenant(scope(1n), () => first.res.emit('finish'));
    expect(scopes).toEqual([1n, 2n]);
  });
  it('文件操作独立限流，探针、前端资源及建立后的推送不占普通名额', () => {
    const send = setup();
    const upload = send('/api/files/upload', 'multipart/form-data; boundary=ly');
    const merge = send('/api/files/chunk/merge', 'application/json');
    const stream = send('/api/sse/stream');
    const api = send();
    expect(upload.next).toHaveBeenCalledOnce();
    expect(merge.next).not.toHaveBeenCalled();
    expect(stream.next).toHaveBeenCalledOnce();
    expect(api.next).not.toHaveBeenCalled();
    for (const path of ['/api/health/live', '/api/health/ready', '/assets/index.js'])
      expect(send(path).next).toHaveBeenCalledOnce();
    releaseRequestSlot(stream.res as unknown as Response);
    expect(api.next).toHaveBeenCalledOnce();
    expect(merge.next).not.toHaveBeenCalled();
    upload.res.emit('finish');
    expect(merge.next).toHaveBeenCalledOnce();
  });
});
