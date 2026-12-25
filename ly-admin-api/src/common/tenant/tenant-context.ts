import { AsyncLocalStorage } from 'node:async_hooks';
import { AppException } from '../exception/app.exception.js';

export const TENANT_ADMIN = 'tenant_admin';
export const FEATURES = ['dict', 'config', 'notice', 'files', 'logs'] as const;
export interface TenantScope {
  id: bigint;
  code: string;
  name: string;
  epoch: string;
  features: string[];
  requireAdminMfa?: boolean;
}

// 独立请求持有独立的容器。只有登录查库或验签完成后才可绑定企业，客户端不能指定数据范围。
const storage = new AsyncLocalStorage<{ scope?: TenantScope }>();
export const currentTenant = () => storage.getStore()?.scope;
export const tenantId = () => currentTenant()?.id ?? 0n;
export function tenantKey(key: string): string {
  const scope = currentTenant();
  return scope ? 'tenant:' + scope.id + ':' + scope.epoch + ':' + key : key;
}
// PrismaPromise 在 await 时才执行。必须在这个上下文中解包，否则查询会落在调用者的范围内。
export function withinTenant<T>(scope: TenantScope | undefined, fn: () => T | PromiseLike<T>): Promise<T> {
  return storage.run({ scope }, async () => await fn());
}
export function bindTenant(scope: TenantScope): void {
  const holder = storage.getStore();
  if (!holder || (holder.scope && holder.scope.id !== scope.id)) throw AppException.unauthorized('企业上下文无效');
  holder.scope = scope;
}

/** 平台维护菜单。企业只能从已开放功能的菜单和按钮中授权。 */
export function tenantMenuFilter(features: string[]) {
  const paths = ['/home', '/profile', '/system', '/system/user', '/system/role', '/system/dept'];
  const prefixes = ['system:user:', 'system:role:', 'system:dept:'];
  for (const feature of ['dict', 'config', 'notice']) {
    if (features.includes(feature)) {
      paths.push('/system/' + feature);
      prefixes.push('system:' + feature + ':');
    }
  }
  if (features.includes('files')) {
    paths.push('/files');
    prefixes.push('file:');
  }
  if (features.includes('logs')) {
    paths.push('/log', '/log/login', '/log/http', '/log/operation', '/log/download-center');
    prefixes.push('log:login:', 'log:http:', 'log:operation:', 'export:');
  }
  return { OR: [{ path: { in: paths } }, ...prefixes.map((startsWith) => ({ permission: { startsWith } }))] };
}

/** 租户内即使创建自定义角色也不能打开平台运维、系统集成等控制器。 */
export function allowTenantRoute(controller: string, method: string, features: string[]): boolean {
  if (['auth', 'users', 'depts', 'profile', 'mfa', 'dashboard'].includes(controller)) return true;
  if (controller === 'roles') return method !== 'resetMenus';
  if (controller === 'menus') return method === 'tree';
  if (controller === 'sse') return method === 'stream';
  if (controller === 'notices') return method !== 'publish' || features.includes('notice');
  if (controller === 'dict' && method === 'data') return true;
  const optional: Record<string, string> = {
    dict: 'dict',
    configs: 'config',
    files: 'files',
    logs: 'logs',
    'export-tasks': 'logs',
  };
  return features.includes(optional[controller]);
}
