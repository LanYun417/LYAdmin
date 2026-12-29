/**
 * 用户有效菜单解析（RBAC + 用户级覆盖）。
 *
 * 语义：某用户的**有效菜单 id 集合** =（其所有角色的菜单并集 ∪ 额外授予）− 额外撤销。
 * 该口径被两处共用，务必保持同源，否则会出现「有权限码但看不到菜单」或反之：
 * - `AuthUserService`：把有效菜单的 `permission` 汇成权限码（接口级鉴权）；
 * - `MenuService`：把有效菜单构建成侧边栏菜单树（前端动态路由）。
 */
import type { PrismaService } from '../../prisma/prisma.service.js';
import { UserMenuType } from '../config/constants.js';

/** 用户级菜单覆盖记录（已归一为 number）。 */
export interface MenuOverride {
  menuId: number;
  type: number;
}

/** 有效菜单解析结果。 */
export interface EffectiveMenus {
  /** 有效菜单 id 集合 */
  menuIds: Set<number>;
  /** 是否存在用户级覆盖（菜单树缓存键据此决定能否按「角色组合」共享） */
  hasOverride: boolean;
}

/** 读取用户的菜单覆盖记录（grant / revoke）。 */
export async function loadUserMenuOverrides(prisma: PrismaService, userId: number): Promise<MenuOverride[]> {
  const rows = await prisma.userMenu.findMany({
    where: { userId: BigInt(userId) },
    select: { menuId: true, type: true },
  });
  return rows.map((row) => ({ menuId: Number(row.menuId), type: Number(row.type) }));
}

/** 合并有效菜单：角色菜单并集 ∪ GRANT − REVOKE。 */
export function mergeEffectiveMenuIds(roleMenuIds: Iterable<number>, overrides: MenuOverride[]): Set<number> {
  const menuIds = new Set<number>(roleMenuIds);
  overrides.forEach((override) => {
    if (override.type === UserMenuType.GRANT) {
      menuIds.add(override.menuId);
    } else {
      menuIds.delete(override.menuId);
    }
  });
  return menuIds;
}

/**
 * 便捷解析：按 userId + roleIds 计算有效菜单集合。
 *
 * @param prisma Prisma 客户端
 * @param userId 用户 id
 * @param roleIds 用户持有的角色 id（非超管）
 */
export async function resolveEffectiveMenuIds(
  prisma: PrismaService,
  userId: number,
  roleIds: number[],
): Promise<EffectiveMenus> {
  const [overrides, rows] = await Promise.all([
    loadUserMenuOverrides(prisma, userId),
    roleIds.length
      ? prisma.roleMenu.findMany({
          where: { roleId: { in: roleIds.map((id) => BigInt(id)) } },
          select: { menuId: true },
        })
      : [],
  ]);

  return {
    menuIds: mergeEffectiveMenuIds(
      rows.map((row) => Number(row.menuId)),
      overrides,
    ),
    hasOverride: overrides.length > 0,
  };
}

/** 同一企业的一批账号共享两次查询。授权 / 撤销始终按 userId 区分，角色菜单也只取该用户的角色。 */
export async function resolveMenuBatch(
  prisma: PrismaService,
  accounts: Map<bigint, bigint[]>,
): Promise<Map<bigint, EffectiveMenus>> {
  const result = new Map<bigint, EffectiveMenus>();
  if (!accounts.size) return result;
  if (accounts.size === 1) {
    const [userId, roleIds] = accounts.entries().next().value!;
    result.set(userId, await resolveEffectiveMenuIds(prisma, Number(userId), roleIds.map(Number)));
    return result;
  }
  const roleIds = [...new Set([...accounts.values()].flat())];
  const [overrides, links] = await Promise.all([
    prisma.userMenu.findMany({
      where: { userId: { in: [...accounts.keys()] } },
      select: { userId: true, menuId: true, type: true },
    }),
    roleIds.length
      ? prisma.roleMenu.findMany({ where: { roleId: { in: roleIds } }, select: { roleId: true, menuId: true } })
      : [],
  ]);
  const byRole = new Map<bigint, number[]>();
  for (const link of links) {
    const list = byRole.get(link.roleId) ?? [];
    list.push(Number(link.menuId));
    byRole.set(link.roleId, list);
  }
  const byUser = new Map<bigint, MenuOverride[]>();
  for (const entry of overrides) {
    const list = byUser.get(entry.userId) ?? [];
    list.push({ menuId: Number(entry.menuId), type: Number(entry.type) });
    byUser.set(entry.userId, list);
  }
  for (const [userId, roles] of accounts) {
    const extra = byUser.get(userId) ?? [];
    result.set(userId, {
      menuIds: mergeEffectiveMenuIds(
        roles.flatMap((id) => byRole.get(id) ?? []),
        extra,
      ),
      hasOverride: extra.length > 0,
    });
  }
  return result;
}
