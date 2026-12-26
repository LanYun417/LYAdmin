/**
 * 数据权限服务（RBAC 增强）。
 * 模块职责：依据用户所属角色的 dataScope 计算可见数据范围，供列表查询注入过滤条件。
 *
 * 返回判别联合（discriminated union），由调用方翻译成 Prisma where 条件：
 * - `{ mode:'all' }`  → 不加过滤
 * - `{ mode:'dept', deptIds }` → `deptId in deptIds`
 * - `{ mode:'self', userId }` → `id = userId`
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DataScope, Status, SUPER_ADMIN_ROLE } from '../config/constants.js';
import { tenantId } from '../tenant/tenant-context.js';
import type { AuthUserContext } from '../types.js';

/** 数据范围结果。 */
export type DataScopeResult = { mode: 'all' } | { mode: 'dept'; deptIds: number[] } | { mode: 'self'; userId: number };

/** 部门树缓存 TTL：60 秒（部门结构变更低频，增删改时主动失效）。 */
const DEPT_CACHE_TTL_MS = 60_000;

type DeptChildren = Map<number, number[]>;

@Injectable()
export class DataScopeService {
  /** 仅缓存一个企业的部门索引，角色授权仍随请求查询。 */
  private deptCache: { tenant: bigint; children: DeptChildren; expiresAt: number } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  invalidateDeptCache(): void {
    this.deptCache = null;
  }

  /** 按父部门建立索引，所有授权根节点共用一次遍历。 */
  private async loadChildren(): Promise<DeptChildren> {
    const tenant = tenantId();
    if (this.deptCache?.tenant === tenant && this.deptCache.expiresAt > Date.now()) {
      return this.deptCache.children;
    }
    const rows = await this.prisma.dept.findMany({ select: { id: true, parentId: true } });
    const children: DeptChildren = new Map(rows.map((row) => [Number(row.id), []]));
    for (const row of rows) {
      children.get(Number(row.parentId))?.push(Number(row.id));
    }
    this.deptCache = { tenant, children, expiresAt: Date.now() + DEPT_CACHE_TTL_MS };
    return children;
  }

  /** 多个角色取部门并集。授权重叠时，每个部门只遍历一次。 */
  private async collectDescendantIds(roots: number[]): Promise<number[]> {
    if (!roots.length) return [];
    const children = await this.loadChildren();
    const seen = new Set<number>();
    const pending = [...roots];
    while (pending.length) {
      const id = pending.pop()!;
      const descendants = children.get(id);
      if (!descendants || seen.has(id)) continue;
      seen.add(id);
      for (const child of descendants) pending.push(child);
    }
    return [...seen];
  }

  /** 仅在存在自定义部门角色时读取关联表。不再命中有效角色或部门时收敛到本人。 */
  async getDataScope(authUser: AuthUserContext): Promise<DataScopeResult> {
    if (!tenantId() && authUser.roles.includes(SUPER_ADMIN_ROLE)) return { mode: 'all' };
    const self = { mode: 'self', userId: authUser.userId } as const;
    if (!authUser.roles.length) return self;
    const roles = await this.prisma.role.findMany({
      where: { roleCode: { in: authUser.roles }, status: Status.ENABLED },
      select: { id: true, dataScope: true },
    });
    if (roles.some((role) => role.dataScope === DataScope.ALL)) return { mode: 'all' };

    const roots: number[] = [];
    if (authUser.deptId > 0 && roles.some((role) => role.dataScope === DataScope.DEPT_AND_CHILD)) {
      roots.push(authUser.deptId);
    }
    const customIds = roles.filter((role) => role.dataScope === DataScope.CUSTOM).map((role) => role.id);
    if (customIds.length) {
      const links = await this.prisma.roleDept.findMany({
        where: { roleId: { in: customIds } },
        select: { deptId: true },
      });
      for (const link of links) roots.push(Number(link.deptId));
    }
    const deptIds = await this.collectDescendantIds(roots);
    return deptIds.length ? { mode: 'dept', deptIds } : self;
  }
}
