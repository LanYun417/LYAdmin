/**
 * 用户 Store：登录 / 登出、Token 与当前用户信息（角色、权限码、菜单树）。
 */

import { clearDictCache } from '@/composables/useDict';
import { getMenusApi, getProfileApi, loginApi, logoutApi, verifyMfaApi } from '@/api/auth';
import type { LoginParams, MenuNode, UserDetail } from '@/types/api';
import { getAccessToken, getRefreshToken, removeToken, setToken } from '@/utils/auth';
import { clearMenuCache, getMenuCache, setMenuCache } from '@/utils/menuCache';

/**
 * 只读访客角色编码，与后端 `constants.ts` 的 `GUEST_ROLE_CODES` 保持一致。
 * 持有该角色的用户不允许自助修改密码，只能由超级管理员在「用户管理 → 重置密码」处理。
 */
const READONLY_ROLE_CODES = ['viewer'];

export const useUserStore = defineStore(
  'user',
  () => {
    /** 访问令牌 */
    const accessToken = ref<string>(getAccessToken());
    /** 刷新令牌 */
    const refreshToken = ref<string>(getRefreshToken());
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
     * 随 user store 持久化：刷新页面后路由守卫仍需拦截，不能只在登录响应里存活一次。
     */
    const mustChangePassword = ref<boolean>(false);
    const adminMfaRequired = ref(false);
    const needsMfa = ref(false);

    /** 是否已登录 */
    const isLogin = computed<boolean>(() => Boolean(accessToken.value));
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
      () => !tenant.value && roles.value.some((code) => READONLY_ROLE_CODES.includes(code)),
    );

    /**
     * 登录：调用接口并写入 Token 与用户信息。
     *
     * @param params 账号密码
     */
    async function login(params: LoginParams): Promise<string | null> {
      const res = await loginApi(params);
      // 绑定 MFA 的账号第一因子通过后只拿到挑战令牌：不写 Token，
      // 由登录页引导输入动态码后调 verifyMfa（登录态在第二因子通过后才真正建立）
      if (res.mfaRequired) {
        return res.mfaToken ?? '';
      }
      accessToken.value = res.accessToken;
      refreshToken.value = res.refreshToken;
      setToken(res.accessToken, res.refreshToken);
      userInfo.value = res.user as UserDetail;
      mustChangePassword.value = res.mustChangePassword ?? false;
      loaded.value = false;
      // 重新登录应拉取新用户的菜单，清掉上一用户的缓存
      clearDictCache();
      clearMenuCache();
      return null;
    }

    /** 二次验证通过：写入正式 Token 与用户信息，登录态就此建立。 */
    async function verifyMfa(mfaToken: string, code: string): Promise<void> {
      const res = await verifyMfaApi({ mfaToken, code });
      accessToken.value = res.accessToken;
      refreshToken.value = res.refreshToken;
      setToken(res.accessToken, res.refreshToken);
      userInfo.value = res.user as UserDetail;
      mustChangePassword.value = res.mustChangePassword ?? false;
      loaded.value = false;
      clearDictCache();
      clearMenuCache();
    }

    /** 拉取当前用户信息（含角色、权限码） */
    async function fetchProfile(): Promise<void> {
      const res = await getProfileApi();
      adminMfaRequired.value = !!res.adminMfaRequired;
      needsMfa.value = !!res.needsMfa;
      tenant.value = res.tenant ?? null;
      userInfo.value = res.user;
      roles.value = res.roles ?? [];
      permissions.value = res.permissions ?? [];
      // 强制改密标记以服务端为准：管理员刚重置过口令时，这里要及时把拦截恢复出来
      mustChangePassword.value = res.mustChangePassword ?? false;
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
      const menuTree = await getMenusApi();
      const list = Array.isArray(menuTree) ? menuTree : [];
      menus.value = list;
      setMenuCache(list);
      return list;
    }

    /** 加载用户信息 + 菜单树（路由守卫调用）。profile 与 menus 互不依赖，并行拉取减少首屏 RTT。 */
    async function loadUserInfo(): Promise<void> {
      await Promise.all([fetchProfile(), fetchMenus()]);
      loaded.value = true;
    }

    /** 覆盖设置权限码 */
    function setPermissions(codes: string[]): void {
      permissions.value = Array.from(new Set(codes));
    }

    /** 覆盖设置角色 */
    function setRoles(value: string[]): void {
      roles.value = value;
    }

    /** 重置用户状态并清空 Token */
    function resetState(): void {
      accessToken.value = '';
      refreshToken.value = '';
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
      removeToken();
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
      accessToken,
      refreshToken,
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
  },
  {
    persist: {
      key: 'ly_admin_user',
      // mustChangePassword 一并持久化：刷新后守卫要能立刻恢复强制改密拦截
      pick: ['accessToken', 'refreshToken', 'mustChangePassword'],
    },
  },
);
