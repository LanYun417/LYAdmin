/**
 * 全局路由守卫：登录态校验、动态路由首次注入、路由级权限校验与标题维护。
 *
 * 说明：顶部进度条（NProgress）已改由 axios 请求驱动（见 `api/request.ts`），
 * 不再在此维护——路由跳转本身不产生网络请求（懒加载 chunk 走打包器），
 * 而页面数据加载一律经由 axios，挂在请求上更贴合「在等后端」这一真实语义。
 */
import type { Router } from 'vue-router';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { temporaryLoadFailure } from '@/api/request';
import { getSessionKey } from '@/utils/auth';
import { hasPermission } from '@/utils/permission';

/** 免登录白名单 */
const WHITE_LIST: string[] = ['/login', '/sso/callback', '/403', '/404', '/500'];

/**
 * 「强制修改初始口令」期间允许访问的路径。
 * 被置位的账号在改密前只能留在个人中心（改密表单位于该页）与错误页，
 * 防止带着种子默认口令 / 管理员重置的临时口令在系统里到处点。
 */
const PASSWORD_CHANGE_ALLOWED: string[] = ['/profile', '/403', '/404', '/500'];

/**
 * 注册全局前置守卫：
 * - 未登录 → 跳登录页（白名单放行）
 * - 已登录访问 /login → 跳首页
 * - 首次进入 → 拉取用户信息 + 菜单树，生成并注入动态路由
 * - 维护 document.title
 *
 * @param router 路由实例
 */
export function setupRouterGuard(router: Router): void {
  // 标题只跟随「已确认」的路由更新。动态路由尚未注入时，深路径会先匹配 catch-all；
  // 若在 beforeEach 里设置标题，首次刷新会先把标签页写成「页面不存在」，再重定向到真实页面。
  // afterEach 的 failure 非空表示导航被重定向 / 取消，此时不能采用这次匹配的 meta。
  router.afterEach((to, _from, failure) => {
    if (failure) {
      return;
    }
    const appTitle = import.meta.env.VITE_APP_TITLE || '蓝云后台管理系统';
    const pageTitle = (to.meta.title as string) || '';
    document.title = pageTitle ? `${pageTitle} - ${appTitle}` : appTitle;
  });

  router.beforeEach(async (to) => {
    const userStore = useUserStore();
    const permissionStore = usePermissionStore();

    // 未登录
    if (!userStore.isLogin) {
      return WHITE_LIST.includes(to.path) ? true : `/login?redirect=${encodeURIComponent(to.fullPath)}`;
    }

    // 已登录访问登录页 → 首页
    if (to.path === '/login') {
      return '/home';
    }

    // 初始口令治理：必须改密的账号在改密前收敛到个人中心。
    // 只读访客无法自助改密（后端 409），对其不拦截——否则管理员一重置就把访客关在死循环里；
    // 访客侧的处置是个人中心内的联系管理员提示（见 profile 页）。
    if (userStore.mustChangePassword && !userStore.isReadonlyGuest && !PASSWORD_CHANGE_ALLOWED.includes(to.path)) {
      return `/profile?forcePassword=1`;
    }

    if (userStore.needsMfa && !PASSWORD_CHANGE_ALLOWED.includes(to.path)) return '/profile';
    // 错误页本身不依赖动态菜单，避免服务未恢复时反复请求。
    if (to.path === '/500') return true;
    // 动态路由已注入 → 校验路由级权限后放行
    if (permissionStore.added) {
      // 路由 meta.permission 来自菜单节点权限码（见 permission store 的 buildRoutes）。
      // 已登录但当前用户不具备该权限码时，跳转 403（语义正确），而非落到 catch-all 的 404。
      // 超管 permissions 含 '*'，hasPermission 直接放行，不会被误拦。
      const required = to.meta.permission as string | undefined;
      if (required && !hasPermission(required)) {
        // 路由内跳转（返回目标路径），不做整页刷新，保留 tagsView 已打开标签与表单状态
        return '/403';
      }
      // ⚠️ 必须在导航确认前把组件名写入 keep-alive 名单。
      // 若留到导航后的 TagsView watcher 里追加，include 会在 <transition mode="out-in"> 的
      // 过渡窗口内变化 → keep-alive 重算 → 进入过渡永不触发 → 内容区整块空白（刷新才恢复）。
      useTagsViewStore().addCachedView(to);
      return true;
    }

    // 首次进入：加载用户信息 + 生成动态路由
    const session = getSessionKey();
    try {
      // 有会话才加载布局。与身份、菜单并行取静态资源，权限校验通过前不挂载业务页。
      void import('@/layout/index.vue').catch(() => undefined);
      if (to.path === '/home') void import('@/views/home/index.vue').catch(() => undefined);
      await userStore.loadUserInfo();
      if (session !== getSessionKey()) return false;
      const routes = permissionStore.generateRoutes(userStore.menus);
      routes.forEach((route) => router.addRoute('Layout', route));
      permissionStore.added = true;
      // 合并按钮权限码（profile 权限码 ∪ 菜单 F 节点权限码）
      userStore.setPermissions([...userStore.permissions, ...permissionStore.buttonPermissions]);
      // 重新解析目标路由
      return { path: to.path, query: to.query, hash: to.hash, replace: true };
    } catch (error) {
      if (getSessionKey() && session !== getSessionKey()) return false;
      if (getSessionKey() && temporaryLoadFailure(error)) {
        return { path: '/500', replace: true, state: { retryPath: to.fullPath } };
      }
      userStore.resetState();
      permissionStore.resetRoutes();
      console.error('[router-guard] 加载用户信息失败', error);
      return `/login?redirect=${encodeURIComponent(to.fullPath)}`;
    }
  });
}
