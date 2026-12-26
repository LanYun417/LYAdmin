import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { config } from '../src/common/config/config.js';
import {
  checkLoginOrigin,
  browserAccess,
  refreshCredential,
  secureCookies,
} from '../src/common/auth/browser-session.js';
import { requireRegisteredSession, verifySession } from '../src/common/auth/session-policy.js';
import { requiresPasswordChange } from '../src/common/auth/auth.guard.js';
import { withinTenant } from '../src/common/tenant/tenant-context.js';
import type { AuthContext } from '../src/common/types.js';

const original = { ...config.security };
afterEach(() => {
  Object.assign(config.security, original);
});

describe('浏览器会话约束', () => {
  const key = '00000000-1111-4222-8333-000000000000';
  function req(headers: Record<string, string> = {}) {
    return {
      secure: true,
      method: 'GET',
      originalUrl: '/api/auth/profile',
      headers: {
        host: 'admin.example.org',
        'sec-fetch-site': 'same-origin',
        cookie: '__Secure-ly_access=' + key + '.access; __Secure-ly_refresh=' + key + '.refresh',
        ...headers,
      },
    } as Request;
  }
  it('Web 业务请求要求标记与浏览器 Cookie 匹配，刷新只读专用 Cookie', () => {
    const request = req({ 'x-ly-session': key });
    expect(secureCookies(request)).toBe(true);
    expect(browserAccess(request)).toBe('access');
    expect(refreshCredential(request)).toBe('refresh');
    expect(browserAccess(req())).toBeNull();
    expect(browserAccess(req({ 'x-ly-session': key.replace('1111', '2222') }))).toBeNull();
    expect(() => refreshCredential(request, 'body')).toThrow();
    expect(refreshCredential(req(), 'native')).toBe('native');
  });
  it('同源登录与 EventSource 可用，跨站请求不能建立或读取会话', () => {
    expect(() => checkLoginOrigin(req({ 'x-ly-session': 'start' }))).not.toThrow();
    const cross = { 'sec-fetch-site': 'cross-site', origin: 'https://other.example.net' };
    expect(() => checkLoginOrigin(req({ ...cross, 'x-ly-session': 'start' }))).toThrow();
    expect(browserAccess(req({ ...cross, 'x-ly-session': key }))).toBeNull();
    const stream = req({ accept: 'text/event-stream' });
    expect(browserAccess(stream)).toBeNull();
    stream.originalUrl = '/api/sse/stream';
    expect(browserAccess(stream)).toBe('access');
    Object.assign(stream.headers, cross);
    expect(browserAccess(stream)).toBeNull();
  });
  it('平台和企业均要求首次改密，只读访客豁免仅对平台生效', async () => {
    const ctx = { mustChangePassword: true, roleCodes: ['staff'], username: 'employee' } as AuthContext;
    expect(requiresPasswordChange(ctx)).toBe(true);
    ctx.roleCodes = ['viewer'];
    expect(requiresPasswordChange(ctx)).toBe(false);
    expect(
      await withinTenant({ id: 9n, code: 'test', name: 'test', epoch: '1', features: [] }, () =>
        requiresPasswordChange(ctx),
      ),
    ).toBe(true);
  });
});

describe('服务端会话策略', () => {
  const ready = { isReady: () => true };
  const offline = { isReady: () => false };
  it('严格模式区分存储不可用与已撤销会话，且必须完成会话登记', async () => {
    Object.assign(config.security, { requireSessionStore: true });
    const sessions = { isAlive: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false) };
    expect(() => requireRegisteredSession()).toThrow();
    await expect(verifySession('sid', offline, sessions)).rejects.toMatchObject({ code: 503 });
    await expect(verifySession(undefined, ready, sessions)).rejects.toMatchObject({ code: 401 });
    expect(sessions.isAlive).not.toHaveBeenCalled();
    await expect(verifySession('sid', ready, sessions)).resolves.toBeUndefined();
    await expect(verifySession('sid', ready, sessions)).rejects.toMatchObject({ code: 401 });
  });
  it('兼容开发单机模式，在线时仍检查已经登记的会话', async () => {
    Object.assign(config.security, { requireSessionStore: false });
    const sessions = { isAlive: vi.fn().mockResolvedValue(false) };
    await expect(verifySession(undefined, offline, sessions)).resolves.toBeUndefined();
    await expect(verifySession('sid', ready, sessions)).rejects.toMatchObject({ code: 401 });
  });
});
