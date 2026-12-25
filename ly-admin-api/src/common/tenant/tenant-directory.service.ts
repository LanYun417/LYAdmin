import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Tenant } from '../../generated/prisma/client.js';
import { AppException } from '../exception/app.exception.js';
import { bindTenant, currentTenant, withinTenant, type TenantScope } from './tenant-context.js';

type Workspace = Pick<Tenant, 'id' | 'code' | 'name' | 'version' | 'features'>;

export function tenantScope(row: Workspace, version: number, requireAdminMfa = false): TenantScope {
  return {
    requireAdminMfa,
    id: row.id,
    code: row.code,
    name: row.name,
    features: row.features.split(',').filter(Boolean),
    epoch: version + '.' + row.version,
  };
}

/** 后台维护按主键分批取企业。默认串行，调用方可为互不影响的任务设置并发上限。 */
export async function forEachWorkspace(
  db: PrismaService,
  work: () => Promise<void>,
  concurrency: 1 | 2 = 1,
): Promise<void> {
  await work();
  if (currentTenant() || !db.tenant) return;
  const pageSize = 100;
  let after = 0n;
  for (;;) {
    const rows = await db.tenant.findMany({
      where: { id: { gt: after } },
      orderBy: { id: 'asc' },
      take: pageSize,
      select: { id: true, code: true, name: true, version: true, features: true },
    });
    for (let i = 0; i < rows.length; i += concurrency) {
      const results = await Promise.allSettled(
        rows.slice(i, i + concurrency).map((row) => withinTenant(tenantScope(row, 0), work)),
      );
      const error = results.find((result) => result.status === 'rejected');
      if (error) throw error.reason;
    }
    if (rows.length < pageSize) return;
    after = rows[rows.length - 1]!.id;
  }
}

@Injectable()
export class TenantDirectory {
  constructor(private readonly db: PrismaService) {}

  async setting() {
    return this.db.tenantSetting.findUnique({ where: { id: 1 } });
  }

  async bindLogin(code?: string): Promise<void> {
    if (!code?.trim()) return;
    const setting = await this.setting();
    if (!setting?.enabled) throw AppException.badRequest('多租户已关闭，请联系平台管理员');
    const row = await this.db.tenant.findUnique({ where: { code: code.trim().toLowerCase() } });
    if (!row?.enabled || (row.expiresAt && row.expiresAt.getTime() <= Date.now())) {
      throw AppException.badRequest('企业编码无效或企业不可用');
    }
    bindTenant(tenantScope(row, setting.version, setting.requireAdminMfa));
  }

  /** 在验签后使用签名内的企业信息，每次复核开关、状态、到期时间和版本。 */
  async bindClaims(claims: Record<string, unknown>): Promise<void> {
    const bound = currentTenant();
    if (bound && claims.tenantId === Number(bound.id) && claims.tenantEpoch === bound.epoch) return;
    if (claims.tenantId === undefined && !bound) return;
    if (bound || typeof claims.tenantId !== 'number' || !Number.isSafeInteger(claims.tenantId) || claims.tenantId < 1) {
      throw AppException.unauthorized('企业会话无效');
    }
    // 单条查询读取企业和平台开关，保证是同一时刻的状态。停用、策略或版本变更不走缓存。
    const [row] = await this.db.$queryRaw<
      Array<
        Workspace & {
          expiresAt: Date | null;
          platformVersion: number;
          requireAdminMfa: number | boolean;
        }
      >
    >`
      SELECT t.id, t.code, t.name, t.version, t.features, t.expires_at AS expiresAt,
             s.version AS platformVersion, s.require_admin_mfa AS requireAdminMfa
      FROM sys_tenant AS t JOIN sys_tenant_setting AS s ON s.id = 1
      WHERE t.id = ${BigInt(claims.tenantId)} AND t.enabled = 1 AND s.enabled = 1
    `;
    if (!row || (row.expiresAt && row.expiresAt.getTime() <= Date.now())) {
      throw AppException.unauthorized('企业已停用或到期');
    }
    const scope = tenantScope(row, row.platformVersion, Boolean(row.requireAdminMfa));
    if (claims.tenantEpoch !== scope.epoch) throw AppException.unauthorized('企业设置已更新，请重新登录');
    bindTenant(scope);
  }
}
