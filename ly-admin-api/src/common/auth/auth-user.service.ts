import { tenantId, currentTenant, tenantKey, TENANT_ADMIN, withinTenant } from '../tenant/tenant-context.js';
/**
 * 鉴权用户服务：加载用户 + 角色码 + 权限码。
 * 模块职责：为鉴权守卫与 /auth/profile 等接口提供统一的用户上下文查询（带 30s 缓存）。
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthCacheService } from './auth-cache.service.js';
import { resolveMenuBatch } from './effective-menu.js';
import { Status, SUPER_ADMIN_ROLE } from '../config/constants.js';
import { lookupDeptNames } from '../utils/dept-lookup.js';
import type { AuthContext } from '../types.js';

interface WaitingUser {
  id: bigint;
  resolve: (value: AuthContext | null) => void;
  reject: (error: unknown) => void;
}

const MAX_BATCH = 32;

@Injectable()
export class AuthUserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: AuthCacheService,
  ) {}

  /** 该策略独立于用户权限缓存，开启后已有管理员会话也要满足要求。 */
  async requiresAdminMfa(roles: string[]): Promise<boolean> {
    const scope = currentTenant();
    if (scope) return !!scope.requireAdminMfa && roles.includes(TENANT_ADMIN);
    if (!roles.includes(SUPER_ADMIN_ROLE)) return false;
    return (
      (await this.prisma.tenantSetting.findUnique({ where: { id: 1 }, select: { requireAdminMfa: true } }))
        ?.requireAdminMfa ?? false
    );
  }

  private reading = 0;
  private readonly batches = new Map<string, WaitingUser[]>();

  loadAuthUser(userId: number): Promise<AuthContext | null> {
    return this.cache.loadUser(userId, () => this.schedule(BigInt(userId)));
  }

  /** 只合并同一企业和策略版本的读取。有查询在执行时给并发账号留 2ms 合批，否则下一轮立即发出。 */
  private schedule(id: bigint): Promise<AuthContext | null> {
    const scope = currentTenant();
    if (!scope) return this.queryUsers([id]).then((rows) => rows.get(id) ?? null);
    const key = tenantKey('auth');
    return new Promise((resolve, reject) => {
      const open = this.batches.get(key);
      if (open) {
        open.push({ id, resolve, reject });
        if (open.length >= MAX_BATCH) this.batches.delete(key);
        return;
      }
      const batch: WaitingUser[] = [{ id, resolve, reject }];
      this.batches.set(key, batch);
      const flush = () => {
        this.reading++;
        if (this.batches.get(key) === batch) this.batches.delete(key);
        const ids = [...new Set(batch.map((item) => item.id))];
        void withinTenant(scope, () => this.queryUsers(ids))
          .then(
            (rows) => {
              for (const user of batch) user.resolve(rows.get(user.id) ?? null);
            },
            (error) => {
              for (const user of batch) user.reject(error);
            },
          )
          .finally(() => {
            this.reading--;
          });
      };
      if (this.reading) setTimeout(flush, 2);
      else setImmediate(flush);
    });
  }

  private async queryUsers(ids: bigint[]): Promise<Map<bigint, AuthContext>> {
    const result = new Map<bigint, AuthContext>();
    const membership = { tenantId: tenantId(), userId: { in: ids } };
    const single = ids.length === 1;
    const [users, roles] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          username: true,
          status: true,
          deptId: true,
          mustChangePassword: true,
          passwordChangedAt: true,
          avatar: true,
          nickname: true,
          email: true,
          phone: true,
          gender: true,
          lastLoginAt: true,
          remark: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.role.findMany({
        where: { status: Status.ENABLED, userRoles: { some: membership } },
        select: {
          id: true,
          roleCode: true,
          userRoles: single ? false : { where: membership, select: { userId: true } },
        },
        orderBy: { id: 'asc' },
      }),
    ]);
    if (!users.length) return result;
    const bindings = new Map<bigint, typeof roles>();
    for (const role of roles) {
      for (const userId of single ? ids : role.userRoles.map((link) => link.userId)) {
        const list = bindings.get(userId) ?? [];
        list.push(role);
        bindings.set(userId, list);
      }
    }
    const accounts = new Map<bigint, bigint[]>();
    for (const user of users) {
      const owned = bindings.get(user.id) ?? [];
      if (!tenantId() && owned.some((role) => role.roleCode === SUPER_ADMIN_ROLE)) continue;
      accounts.set(
        user.id,
        owned.map((role) => role.id),
      );
    }
    const [deptNames, menus] = await Promise.all([
      lookupDeptNames(
        this.prisma,
        users.map((user) => user.deptId),
      ),
      resolveMenuBatch(this.prisma, accounts),
    ]);
    // SQL 层仍走租户功能过滤。查询合并后的字典只用于查值，不作为任何用户的权限列表。
    const all = new Set<bigint>();
    for (const menu of menus.values()) for (const id of menu.menuIds) all.add(BigInt(id));
    const entries = all.size
      ? await this.prisma.menu.findMany({
          where: { status: Status.ENABLED, id: { in: [...all] } },
          select: { id: true, permission: true },
        })
      : [];
    const codes = new Map(entries.map((menu) => [Number(menu.id), menu.permission]));
    for (const user of users) {
      const roleCodes = (bindings.get(user.id) ?? []).map((role) => role.roleCode);
      const effective = menus.get(user.id);
      const superAdmin = !tenantId() && roleCodes.includes(SUPER_ADMIN_ROLE);
      const own = new Set<string>();
      for (const id of effective?.menuIds ?? []) {
        const code = codes.get(id);
        if (code) own.add(code);
      }
      const permissions = superAdmin ? ['*'] : [...own];
      result.set(user.id, {
        effectiveMenus: tenantId() ? effective : undefined,
        userId: Number(user.id),
        username: user.username,
        roleCodes,
        permissions,
        status: Number(user.status),
        deptId: Number(user.deptId ?? 0),
        deptName: deptNames.get(String(user.deptId)) ?? null,
        mustChangePassword: user.mustChangePassword === 1,
        passwordChangedAt: user.passwordChangedAt,
        avatar: user.avatar,
        nickname: user.nickname,
        email: user.email,
        phone: user.phone,
        gender: user.gender,
        lastLoginAt: user.lastLoginAt,
        remark: user.remark,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      });
    }
    return result;
  }
}
