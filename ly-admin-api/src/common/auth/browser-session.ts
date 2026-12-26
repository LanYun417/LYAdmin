import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import { decodeJwt } from 'jose';
import { config } from '../config/config.js';
import { AppException } from '../exception/app.exception.js';
import type { LoginOutcome, TokenPair } from '../../modules/auth/auth.service.js';

/**
 * Web 端只收到会话标记，不能凭标记登录。请求头要与 HttpOnly Cookie 的标记匹配，
 * 避免多标签页切换账号时，把旧页面的操作提交给新账号。非浏览器客户端仍使用 Bearer。
 */
const HEADER = 'x-ly-session';
const MARKER = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const paths = { access: '/api', refresh: '/api/auth/refresh' } as const;
type Kind = keyof typeof paths;

export function secureCookies(req: Request): boolean {
  return req.secure || config.security.cookieSecure;
}

function options(req: Request, kind: Kind) {
  return { httpOnly: true, secure: secureCookies(req), sameSite: 'strict' as const, path: paths[kind] };
}

function cookieName(req: Request, kind: Kind): string {
  return (secureCookies(req) ? '__Secure-' : '') + 'ly_' + kind;
}

/** 浏览器来源只信同源或显式列出的同站来源。通配 CORS 不授予 Cookie 权限。 */
export function trustedBrowser(req: Request): boolean {
  const site = req.headers['sec-fetch-site'];
  const origin = req.headers.origin;
  if (site === 'cross-site' || origin === 'null') return false;
  if (site === 'same-origin') return true;
  if (origin) {
    const own = req.protocol + '://' + req.headers.host;
    return origin === own || config.corsOrigin.split(',').some((item) => item.trim() === origin && origin !== '*');
  }
  // 不提供 Fetch Metadata 的同源 GET 也须携带会话标记。原生 SSE 单独校验来源。
  return !site && typeof req.headers[HEADER] === 'string';
}

function readCookie(req: Request, kind: Kind, marker?: string): string | null {
  if (!trustedBrowser(req)) return null;
  const prefix = cookieName(req, kind) + '=';
  const matches = req.headers.cookie
    ?.split(';')
    .map((item) => item.trim())
    .filter((item) => item.startsWith(prefix));
  if (matches?.length !== 1) return null;
  const value = matches[0].slice(prefix.length);
  const split = value.indexOf('.');
  const key = value.slice(0, split);
  if (split < 1 || !MARKER.test(key) || (marker !== undefined && marker !== key)) return null;
  return value.slice(split + 1) || null;
}

export function browserAccess(req: Request): string | null {
  const marker = req.headers[HEADER];
  if (typeof marker === 'string' && MARKER.test(marker)) return readCookie(req, 'access', marker);
  // EventSource 不能附加自定义请求头。仅允许推送控制器的只读请求使用浏览器凭据。
  if (
    !marker &&
    req.method === 'GET' &&
    req.originalUrl === '/api/sse/stream' &&
    req.headers.accept === 'text/event-stream' &&
    (req.headers['sec-fetch-site'] === 'same-origin' || req.headers.origin)
  ) {
    return readCookie(req, 'access');
  }
  return null;
}

export function refreshCredential(req: Request, bodyToken?: string): string {
  const marker = req.headers[HEADER];
  if (marker === undefined && bodyToken) return bodyToken;
  if (typeof marker === 'string' && MARKER.test(marker) && !bodyToken) {
    const token = readCookie(req, 'refresh', marker);
    if (token) return token;
  }
  throw AppException.unauthorized('登录已过期，请重新登录');
}

function writePair(req: Request, pair: TokenPair, marker: string): void {
  // 此处只读取服务端刚签发的 exp 来同步 Cookie 寿命。接收请求时仍由 JwtService 完整验签。
  for (const kind of ['access', 'refresh'] as const) {
    const token = kind === 'access' ? pair.accessToken : pair.refreshToken;
    const exp = decodeJwt(token).exp;
    if (!exp) throw new Error('会话未设置过期时间');
    req.res!.cookie(cookieName(req, kind), marker + '.' + token, {
      ...options(req, kind),
      expires: new Date(exp * 1000),
    });
  }
}

export function checkLoginOrigin(req: Request): void {
  if (req.headers[HEADER] !== undefined && (!trustedBrowser(req) || req.headers[HEADER] !== 'start')) {
    throw AppException.forbidden('登录来源不受信任');
  }
}

export function loginResponse(req: Request, result: LoginOutcome) {
  if (req.headers[HEADER] === undefined || !('accessToken' in result)) return result;
  const sessionKey = randomUUID();
  writePair(req, result, sessionKey);
  return { sessionKey, user: result.user, mustChangePassword: result.mustChangePassword };
}

export function refreshResponse(req: Request, pair: TokenPair) {
  const marker = req.headers[HEADER];
  if (typeof marker !== 'string') return pair;
  writePair(req, pair, marker);
  return { sessionKey: marker };
}

export function clearBrowserSession(req: Request): void {
  if (!req.headers[HEADER]) return;
  for (const kind of ['access', 'refresh'] as const) {
    req.res?.clearCookie(cookieName(req, kind), options(req, kind));
  }
}
