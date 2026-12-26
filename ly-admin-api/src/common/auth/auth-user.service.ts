import { tenantId, currentTenant, TENANT_ADMIN } from '../tenant/tenant-context.js';
/**
 * 鉴权用户服务：加载用户 + 角色码 + 权限码。
 * 模块职责：为鉴权守卫与 /auth/profile 等接口提供统一的用户上下文查询（带 30s 缓存）。
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuthCacheService } from './auth-cache.service.js';
import { resolveEffectiveMenuIds } from './effective-menu.js';
import { Status, SUPER_ADMIN_ROLE } from '../config/constants.js';
import { lookupDeptName } from '../utils/dept-lookup.js';
import type { AuthContext } from '../types.js';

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

  /**
   * 汇总「有效菜单集合」对应的权限码。
   *
   * 有效菜单由 {@link resolveEffectiveMenuIds} 计算：角色菜单并集 ∪ 额外授予 − 额外撤销。
   * 这里只负责取这些菜单的 permission 字段；不限 menuType（含 F 按钮节点）。
   */
  private async collectPermissions(menuIds: Set<number>): Promise<string[]> {
    if (menuIds.size === 0) {
      return [];
    }
    const menus = await this.prisma.menu.findMany({
      where: {
        status: Status.ENABLED,
        id: { in: Array.from(menuIds).map((menuId) => BigInt(menuId)) },
      },
      select: { permission: true },
    });
    const permissionSet = new Set<string>();
    menus.forEach((menu) => {
      if (menu.permission) {
        permissionSet.add(menu.permission);
      }
    });
    return Array.from(permissionSet);
  }

  /**
   * 加载用户鉴权上下文（角色码 + 权限码），供鉴权中间件使用。
   *
   * 命中进程内缓存时直接返回（TTL 30s，见 AuthCacheService）。
   * 缓存只存「存在的用户」，不存在时不缓存。
   *
   * @returns 上下文；用户不存在时返回 null
   */
  async loadAuthUser(userId: number): Promise<AuthContext | null> {
    const cached = tenantId() ? null : this.cache.get(userId);
    if (cached) {
      return cached;
    }

    // 角色通过 sys_user_role 过滤。与账号并行读取，省去单独加载关联表的往返。
    const [user, roles] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: BigInt(userId) },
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
        where: { status: Status.ENABLED, userRoles: { some: { tenantId: tenantId(), userId: BigInt(userId) } } },
        select: { id: true, roleCode: true },
        orderBy: { id: 'asc' },
      }),
    ]);
    if (!user) return null;
    const roleCodes = roles.map((role) => role.roleCode);
    const roleIds = roles.map((role) => Number(role.id));
    // 超管直通全部权限；其余按「角色并集 ∪ 用户额外授予 − 用户额外撤销」汇总
    const isPlatformSuper = !tenantId() && roleCodes.includes(SUPER_ADMIN_ROLE);
    const [deptName, effective] = await Promise.all([
      lookupDeptName(this.prisma, user.deptId),
      isPlatformSuper
        ? { menuIds: new Set<number>(), hasOverride: false }
        : resolveEffectiveMenuIds(this.prisma, Number(user.id), roleIds),
    ]);
    const permissions = isPlatformSuper ? ['*'] : await this.collectPermissions(effective.menuIds);

    const context: AuthContext = {
      effectiveMenus: tenantId() ? effective : undefined,
      userId: Number(user.id),
      username: user.username,
      roleCodes,
      permissions,
      status: Number(user.status),
      deptId: Number(user.deptId ?? 0),
      deptName,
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
    };
    if (!tenantId()) this.cache.set(userId, context);
    return context;
  }
}
