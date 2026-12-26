/**
 * 浏览器只持有用于请求匹配的会话标记，独立提供该标记无法登录。
 * 访问与刷新令牌由服务端写入 HttpOnly Cookie，Pinia 也不保存令牌。
 */
import { ref } from 'vue';
import { storage } from '@/utils/storage';

export const SESSION_HEADER = 'X-Ly-Session';
const KEY = 'session_key';
const marker = ref(storage.get<string>(KEY, ''));

// 升级后移除旧版的两份令牌与 Pinia 副本，不将历史凭据迁移到新会话。
for (const key of ['access_token', 'refresh_token', 'user']) storage.remove(key);

export function getSessionKey(): string {
  return marker.value;
}

export function setSessionKey(key: string): void {
  if (!key) throw new Error('无法建立浏览器会话，请确认已同步升级前后端');
  marker.value = key;
  storage.set(KEY, key);
}

export function clearSession(): void {
  if (storage.get<string>(KEY, '') === marker.value) storage.remove(KEY);
  marker.value = '';
}

/** 其他标签页退出或换号后重新初始化页面，丢弃旧账号的菜单和页面数据。 */
export function syncSessionTabs(): void {
  window.addEventListener('storage', (event) => {
    if (event.key !== 'ly_admin_' + KEY && event.key !== null) return;
    if (storage.get<string>(KEY, '') !== marker.value) window.location.replace('/login');
  });
}
