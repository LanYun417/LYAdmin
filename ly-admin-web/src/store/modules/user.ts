/**
 * 用户 Store：登录 / 登出、浏览器会话与当前用户信息（角色、权限码、菜单树）。
 */

import { clearDictCache } from '@/composables/useDict';
import { getMenusApi, getProfileApi, loginApi, logoutApi, verifyMfaApi } from '@/api/auth';
import type { LoginParams, MenuNode, ProfileResult, UserDetail } from '@/types/api';
import { getSessionKey, clearSession, setSessionKey } from '@/utils/auth';
import { clearMenuCache, getMenuCache, setMenuCache } from '@/utils/menuCache';

/**
 * 只读访客角色编码，与后端 `constants.ts` 的 `GUEST_ROLE_CODES` 保持一致。
 * 持有该角色的用户不允许自助修改密码，只能由超级管理员在「用户管理 → 重置密码」处理。
 */
const READONLY_ROLE_CODES = ['viewer'];

export const useUserStore = defineStore('user', () => {
  /** 当前用户信息 */
  const tenant = ref<{ code: string; name: string } | null>(null);
  const userInfo = ref<UserDetail | null>(null);
  /** 角色编码集合 */
  const roles = ref<string[]>([]);
  /** 按钮权限码集合 */
  const permissions = ref<string[]>([]);
  /** 菜单树 */
  const menus = ref<MenuNode[]>([]);
  /** 是否已加载用户信息（profile + menus） */
  const loaded = ref<boolean>(false);
  /**
   * 是否必须强制修改初始口令（种子默认口令 / 管理员重置密码后被置位）。
   * 刷新后由服务端 profile 恢复，守卫会根据结果重新解析路由。
   */
  const mustChangePassword = ref<boolean>(false);
  const adminMfaRequired = ref(false);
  const needsMfa = ref(false);

  /** 是否已登录 */
  const isLogin = computed<boolean>(() => Boolean(getSessionKey()));
  /** 展示昵称（回退用户名） */
  const nickname = computed<string>(() => userInfo.value?.nickname || userInfo.value?.username || '');
  /** 头像地址 */
  const avatar = computed<string>(() => userInfo.value?.avatar ?? '');
  /**
   * 是否为只读访客：后端会拒绝其自助修改密码 / 个人资料 / 头像（409），
   * 前端据此隐藏「修改密码」「修改资料」入口并禁用头像上传。
   * 仅用于交互呈现，真正的拦截在 `profile.service.ts`。
   */
  const isReadonlyGuest = computed<boolean>(
    () =>
      !tenant.value &&
      (userInfo.value?.username === 'visitor' || roles.value.some((code) => READONLY_ROLE_CODES.includes(code))),
  );

  /**
   * 登录：调用接口并写入 会话标记 与用户信息。
   *
   * @param params 账号密码
   */
  async function login(params: LoginParams): Promise<string | null> {
    const res = await loginApi(params);
    // 绑定 MFA 的账号第一因子通过后只拿到挑战令牌：不写 会话标记，
    // 由登录页引导输入动态码后调 verifyMfa（登录态在第二因子通过后才真正建立）
    if (res.mfaRequired) {
      return res.mfaToken ?? '';
    }
    setSessionKey(res.sessionKey);
    userInfo.value = res.user as UserDetail;
    mustChangePassword.value = res.mustChangePassword ?? false;
    loaded.value = false;
    // 重新登录应拉取新用户的菜单，清掉上一用户的缓存
    clearDictCache();
    clearMenuCache();
    return null;
  }

  /** 二次验证通过：写入会话标记 与用户信息，登录态就此建立。 */
  async function verifyMfa(mfaToken: string, code: string): Promise<void> {
    const res = await verifyMfaApi({ mfaToken, code });
    setSessionKey(res.sessionKey);
    userInfo.value = res.user as UserDetail;
    mustChangePassword.value = res.mustChangePassword ?? false;
    loaded.value = false;
    clearDictCache();
    clearMenuCache();
  }

  function applyProfile(res: ProfileResult): void {
    adminMfaRequired.value = !!res.adminMfaRequired;
    needsMfa.value = !!res.needsMfa;
    tenant.value = res.tenant ?? null;
    userInfo.value = res.user;
    roles.value = res.roles ?? [];
    permissions.value = res.permissions ?? [];
    // 强制改密标记以服务端为准：管理员刚重置过口令时，这里要及时把拦截恢复出来
    mustChangePassword.value = res.mustChangePassword ?? false;
  }

  async function fetchProfile(): Promise<void> {
    const key = getSessionKey();
    const res = await getProfileApi();
    if (key && key === getSessionKey()) applyProfile(res);
  }

  /** 拉取当前用户菜单树（命中短 TTL 缓存则跳过网络请求） */
  async function fetchMenus(force = false): Promise<MenuNode[]> {
    if (!force) {
      const cached = getMenuCache();
      if (cached) {
        menus.value = cached;
        return cached;
      }
    }
    const key = getSessionKey();
    const menuTree = await getMenusApi();
    if (!key || key !== getSessionKey()) return [];
    const list = Array.isArray(menuTree) ? menuTree : [];
    menus.value = list;
    setMenuCache(list);
    return list;
  }

  let loading: { key: string; task: Promise<void> } | undefined;
  /** 同一会话并行读取且只发一组请求。两份数据都成功后一起应用，避免失败或换号时留下半份权限。 */
  function loadUserInfo(): Promise<void> {
    const key = getSessionKey();
    if (loading?.key === key) return loading.task;
    const cached = getMenuCache();
    const task = Promise.all([getProfileApi(), cached ?? getMenusApi()])
      .then(([profile, tree]) => {
        if (!key || key !== getSessionKey()) return;
        applyProfile(profile);
        menus.value = Array.isArray(tree) ? tree : [];
        if (!cached) setMenuCache(menus.value);
        loaded.value = true;
      })
      .finally(() => {
        if (loading?.task === task) loading = undefined;
      });
    loading = { key, task };
    return task;
  }

  /** 覆盖设置权限码 */
  function setPermissions(codes: string[]): void {
    permissions.value = Array.from(new Set(codes));
  }

  /** 覆盖设置角色 */
  function setRoles(value: string[]): void {
    roles.value = value;
  }

  /** 重置用户状态并清空 会话标记 */
  function resetState(): void {
    adminMfaRequired.value = false;
    needsMfa.value = false;
    tenant.value = null;
    userInfo.value = null;
    roles.value = [];
    permissions.value = [];
    menus.value = [];
    loaded.value = false;
    mustChangePassword.value = false;
    clearDictCache();
    clearMenuCache();
    clearSession();
  }

  /** 登出：调用接口并清空本地状态 */
  async function logout(): Promise<void> {
    try {
      await logoutApi();
    } catch {
      // 忽略登出接口异常，仍清空本地状态
    }
    resetState();
  }

  return {
    tenant,
    userInfo,
    roles,
    permissions,
    menus,
    loaded,
    adminMfaRequired,
    needsMfa,
    mustChangePassword,
    isLogin,
    nickname,
    avatar,
    isReadonlyGuest,
    login,
    verifyMfa,
    fetchProfile,
    fetchMenus,
    loadUserInfo,
    setPermissions,
    setRoles,
    resetState,
    logout,
  };
});
