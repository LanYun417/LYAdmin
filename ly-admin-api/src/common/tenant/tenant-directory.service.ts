import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { Tenant } from '../../generated/prisma/client.js';
import { AppException } from '../exception/app.exception.js';
import { bindTenant, currentTenant, withinTenant, type TenantScope } from './tenant-context.js';

export function tenantScope(row: Tenant, version: number, requireAdminMfa = false): TenantScope {
  return {
    requireAdminMfa,
    id: row.id,
    code: row.code,
    name: row.name,
    features: row.features.split(',').filter(Boolean),
    epoch: version + '.' + row.version,
  };
}

/** 定时维护逐个处理企业，各自使用独立的数据范围和保留策略。 */
export async function forEachWorkspace(db: PrismaService, work: () => Promise<void>): Promise<void> {
  await work();
  if (currentTenant() || !db.tenant) return;
  for (const row of await db.tenant.findMany()) {
    await withinTenant(tenantScope(row, 0), work);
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
    const [setting, row] = await Promise.all([
      this.setting(),
      this.db.tenant.findUnique({ where: { id: BigInt(claims.tenantId) } }),
    ]);
    if (!setting?.enabled || !row?.enabled || (row.expiresAt && row.expiresAt.getTime() <= Date.now())) {
      throw AppException.unauthorized('企业已停用或到期');
    }
    const scope = tenantScope(row, setting.version, setting.requireAdminMfa);
    if (claims.tenantEpoch !== scope.epoch) throw AppException.unauthorized('企业设置已更新，请重新登录');
    bindTenant(scope);
  }
}
