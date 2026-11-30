/**
 * Token 读写工具（localStorage）。
 * 作为登录态的唯一权威来源，供 axios 拦截器与 Store 共享。
 *
 * 经 storage 封装读写：JSON 透明 / 隐私模式降级 / key 前缀统一
 * （此前裸调 localStorage，隐私模式下 setItem 抛错会把登录流程炸掉）。
 */
import { storage } from '@/utils/storage';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

/** 读取 accessToken */
export function getAccessToken(): string {
  return storage.get<string>(ACCESS_TOKEN_KEY, '');
}

/** 写入 accessToken */
export function setAccessToken(token: string): void {
  storage.set(ACCESS_TOKEN_KEY, token);
}

/** 读取 refreshToken */
export function getRefreshToken(): string {
  return storage.get<string>(REFRESH_TOKEN_KEY, '');
}

/** 写入 refreshToken */
export function setRefreshToken(token: string): void {
  storage.set(REFRESH_TOKEN_KEY, token);
}

/** 同时写入双 Token */
export function setToken(accessToken: string, refreshToken: string): void {
  setAccessToken(accessToken);
  setRefreshToken(refreshToken);
}

/** 清空双 Token */
export function removeToken(): void {
  storage.remove(ACCESS_TOKEN_KEY);
  storage.remove(REFRESH_TOKEN_KEY);
}
