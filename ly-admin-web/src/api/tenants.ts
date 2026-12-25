import { get, post, put } from './request';

export const featureNames = {
  dict: '字典管理',
  config: '参数管理',
  notice: '公告发布',
  files: '文件管理',
  logs: '日志与导出',
};
export type Feature = keyof typeof featureNames;
export interface TenantSettings {
  name: string;
  enabled: boolean;
  userLimit: number;
  expiresAt: string | null;
  features: Feature[];
}
export interface Tenant extends TenantSettings {
  id: number;
  code: string;
  adminName: string;
  userCount: number;
}
export const listTenantsApi = () =>
  get<{ enabled: boolean; requireAdminMfa: boolean; mfaAvailable: boolean; mfaVerified: boolean; items: Tenant[] }>(
    '/tenants',
  );
export const setAdminMfaApi = (enabled: boolean) => put<{ enabled: boolean }>('/tenants/admin-mfa', { enabled });
export const setTenantModeApi = (enabled: boolean) => put<{ enabled: boolean }>('/tenants/mode', { enabled });
export const createTenantApi = (data: TenantSettings & { code: string; adminName: string; password: string }) =>
  post<Tenant>('/tenants', data);
export const updateTenantApi = (id: number, data: TenantSettings) => put<Tenant>('/tenants/' + id, data);
