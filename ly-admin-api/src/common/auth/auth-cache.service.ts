/**
 * 鉴权与菜单缓存（进程内，30s TTL）。
 * 模块职责：
 * 1. 缓存「用户 → 角色码 + 权限码」，避免每个鉴权请求都查库；
 * 2. 缓存「角色组合 → 菜单树」，避免每次 `/auth/menus` 重复查菜单与关联表。
 *
 * 为何需要缓存：`authenticate` 在每个请求上执行，若每次都查 `User → Role → Menu`
 * 三张表，高并发下会成为瓶颈。30s TTL 换性能，写操作时主动失效保证正确性。
 *
 * 失效点清单（改动权限/菜单相关数据时**必须**调用，否则变更最多延迟 30s 生效）：
 * - user.service：updateUser / deleteUser / updateStatus / resetPassword / assignRoles /
 *   assignUserMenus（用户级额外权限覆盖）→ `invalidate(id)`（精确失效该用户，
 *   含带用户维度的菜单树缓存键 `...||u<id>`）
 * - role.service：updateRole / deleteRole / assignMenus → `invalidate()`（全清）
 * - menu.service：createMenu / updateMenu / deleteMenu → `invalidate()`（全清）
 * - dept/dict/config：不参与鉴权码与菜单树，不调用（数据权限的部门缓存单独失效，见 DataScopeService）
 */
import { currentTenant, tenantKey } from '../tenant/tenant-context.js';
import { Injectable } from '@nestjs/common';
import type { AuthContext, MenuNode } from '../types.js';

/** 缓存条目：值 + 过期时间戳。 */
interface CacheEntry {
  context: AuthContext;
  expiresAt: number;
}

/** 菜单树缓存条目。 */
interface MenuCacheEntry {
  tree: MenuNode[];
  expiresAt: number;
}

/** TTL：30 秒。 */
const TTL_MS = 30_000;

/** 容量上限：超出后惰性清理，避免 Map 无限增长。 */
const MAX_ENTRIES = 5000;

/** 菜单树缓存容量（角色组合数量有限，100 足够）。 */
const MAX_MENU_ENTRIES = 100;

@Injectable()
export class AuthCacheService {
  private readonly store = new Map<number, CacheEntry>();
  private readonly menuStore = new Map<string, MenuCacheEntry>();
  private readonly pendingUsers = new Map<string, Promise<AuthContext | null>>();
  private readonly pendingMenus = new Map<string, Promise<MenuNode[]>>();

  /** 只合并正在执行的查询。失效后的旧响应不得写回，也不能清除替代它的请求。 */
  private share<T>(
    pending: Map<string, Promise<T>>,
    key: string,
    load: () => Promise<T>,
    save: (value: T) => void,
  ): Promise<T> {
    const running = pending.get(key);
    if (running) return running;
    if (pending.size >= MAX_ENTRIES) return load();
    const task = Promise.resolve()
      .then(load)
      .then((value) => {
        if (pending.get(key) === task) save(value);
        return value;
      })
      .finally(() => {
        if (pending.get(key) === task) pending.delete(key);
      });
    pending.set(key, task);
    return task;
  }

  /** 每次企业请求仍单独校验企业状态、版本、会话与令牌。企业用户上下文不跨批次缓存。 */
  loadUser(userId: number, load: () => Promise<AuthContext | null>): Promise<AuthContext | null> {
    const platform = !currentTenant();
    const hit = platform ? this.get(userId) : null;
    if (hit) return Promise.resolve(hit);
    return this.share(this.pendingUsers, tenantKey('||u' + userId), load, (context) => {
      if (platform && context) this.set(userId, context);
    });
  }

  loadMenuTree(key: string, load: () => Promise<MenuNode[]>): Promise<MenuNode[]> {
    const hit = this.getMenuTree(key);
    if (hit) return Promise.resolve(hit);
    return this.share(this.pendingMenus, key, load, (tree) => this.setMenuTree(key, tree));
  }

  /** 读取缓存（命中且未过期时返回）。 */
  get(userId: number): AuthContext | null {
    const entry = this.store.get(userId);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt < Date.now()) {
      this.store.delete(userId);
      return null;
    }
    return entry.context;
  }

  /** 写入缓存。 */
  set(userId: number, context: AuthContext): void {
    // 达到上限只替换一项，避免整批失效使后续请求同时回源。
    this.store.delete(userId);
    if (this.store.size >= MAX_ENTRIES) this.store.delete(this.store.keys().next().value!);
    this.store.set(userId, { context, expiresAt: Date.now() + TTL_MS });
  }

  /**
   * 读取菜单树缓存。
   * @param key 角色组合键（超管为 `super`，其余为排序后的角色码用逗号拼接）
   */
  getMenuTree(key: string): MenuNode[] | null {
    const entry = this.menuStore.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt < Date.now()) {
      this.menuStore.delete(key);
      return null;
    }
    return entry.tree;
  }

  /** 写入菜单树缓存。 */
  setMenuTree(key: string, tree: MenuNode[]): void {
    this.menuStore.delete(key);
    if (this.menuStore.size >= MAX_MENU_ENTRIES) this.menuStore.delete(this.menuStore.keys().next().value!);
    this.menuStore.set(key, { tree, expiresAt: Date.now() + TTL_MS });
  }

  /**
   * 失效缓存。
   * @param userId 指定用户 id 时仅失效该用户的鉴权上下文；**省略则全清**（含菜单树）。
   */
  invalidate(userId?: number): void {
    if (userId === undefined) {
      this.pendingUsers.clear();
      this.pendingMenus.clear();
      this.store.clear();
      this.menuStore.clear();
      return;
    }
    this.store.delete(userId);
    // 菜单树缓存里带用户维度的条目（键后缀 `||u<id>`）也要清：用户的额外权限覆盖变更后，
    // 侧边栏最多会晚 30s 才更新（键规则见 MenuService.getMenusForUser）。
    const suffix = `||u${userId}`;
    for (const entries of [this.pendingUsers, this.pendingMenus, this.menuStore]) {
      for (const key of entries.keys()) if (key.endsWith(suffix)) entries.delete(key);
    }
  }
}
