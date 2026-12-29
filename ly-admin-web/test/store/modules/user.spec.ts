import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useUserStore } from '@/store/modules/user';
import { clearSession, setSessionKey } from '@/utils/auth';
import { clearMenuCache, getMenuCache } from '@/utils/menuCache';
import { getProfileApi, getMenusApi } from '@/api/auth';
import type { MenuNode, ProfileResult } from '@/types/api';

vi.mock('@/api/auth', () => ({ getProfileApi: vi.fn(), getMenusApi: vi.fn() }));
vi.mock('@/composables/useDict', () => ({ clearDictCache: vi.fn() }));

const profile = (name: string) =>
  ({ user: { username: name }, roles: [name], permissions: ['perm:' + name] }) as ProfileResult;
const menus = (name: string) => [{ id: 1, menuName: name }] as MenuNode[];
describe('会话初始化', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
    setSessionKey('first');
    clearMenuCache();
  });
  afterEach(() => {
    clearSession();
    clearMenuCache();
  });
  it('同一会话多次导航，共用在途资料和菜单，成功后才写入状态', async () => {
    const store = useUserStore();
    vi.mocked(getProfileApi).mockResolvedValue(profile('first'));
    vi.mocked(getMenusApi).mockResolvedValue(menus('first'));
    await Promise.all([store.loadUserInfo(), store.loadUserInfo(), store.loadUserInfo()]);
    expect(getProfileApi).toHaveBeenCalledOnce();
    expect(getMenusApi).toHaveBeenCalledOnce();
    expect(store.loaded).toBe(true);
    expect(store.roles).toEqual(['first']);
    expect(store.menus[0].menuName).toBe('first');
  });
  it('菜单失败时不写入半套权限，恢复后允许重新获取', async () => {
    const store = useUserStore();
    vi.mocked(getProfileApi).mockResolvedValue(profile('first'));
    vi.mocked(getMenusApi).mockRejectedValueOnce(new Error('busy')).mockResolvedValueOnce(menus('first'));
    await expect(store.loadUserInfo()).rejects.toThrow('busy');
    expect(store.loaded).toBe(false);
    expect(store.permissions).toEqual([]);
    expect(store.userInfo).toBeNull();
    expect(getMenuCache()).toBeNull();
    await store.loadUserInfo();
    expect(store.permissions).toEqual(['perm:first']);
  });
  it('换号后旧请求迟到也不能覆盖新账号和菜单缓存', async () => {
    const store = useUserStore();
    let finish!: (list: MenuNode[]) => void;
    vi.mocked(getProfileApi).mockResolvedValueOnce(profile('first')).mockResolvedValueOnce(profile('second'));
    vi.mocked(getMenusApi)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValueOnce(menus('second'));
    const first = store.loadUserInfo();
    store.resetState();
    setSessionKey('second');
    await store.loadUserInfo();
    finish(menus('first'));
    await first;
    expect(store.permissions).toEqual(['perm:second']);
    expect(store.menus[0].menuName).toBe('second');
    expect(getMenuCache()?.[0].menuName).toBe('second');
  });
});
