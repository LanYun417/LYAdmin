import { DataScope } from '../../common/config/constants.js';
import { config } from '../../common/config/config.js';
import type { AuthUserContext } from '../../common/types.js';
import { Injectable } from '@nestjs/common';
import type { Tenant } from '../../generated/prisma/client.js';
import { assertPasswordNotContainsAccount } from '../../common/auth/password-policy.js';
import { AppException } from '../../common/exception/app.exception.js';
import { TENANT_ADMIN, FEATURES, tenantMenuFilter, withinTenant } from '../../common/tenant/tenant-context.js';
import { tenantScope } from '../../common/tenant/tenant-directory.service.js';
import { hashPassword } from '../../common/utils/utils.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { seedConfig, seedDict } from '../../prisma/seed.service.js';
import type { CreateTenantDto, TenantSettingsDto } from './tenants.dto.js';

function settings(dto: TenantSettingsDto) {
  return {
    name: dto.name,
    enabled: dto.enabled,
    userLimit: dto.userLimit,
    expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    features: dto.features.join(','),
  };
}

function present(row: Tenant, userCount: number) {
  return {
    id: Number(row.id),
    code: row.code,
    name: row.name,
    enabled: row.enabled,
    expiresAt: row.expiresAt,
    userLimit: row.userLimit,
    userCount,
    adminName: row.adminName,
    features: row.features.split(',').filter(Boolean),
    createdAt: row.createdAt,
  };
}

@Injectable()
export class TenantsService {
  constructor(private readonly db: PrismaService) {}

  async overview(mfaVerified = false) {
    const [mode, rows, counts] = await Promise.all([
      this.db.tenantSetting.findUnique({ where: { id: 1 } }),
      this.db.tenant.findMany({ orderBy: { id: 'desc' } }),
      // 平台仅汇总企业人数，不返回各企业用户明细。
      this.db.$queryRaw<
        Array<{ tenant_id: bigint; total: bigint }>
      >`SELECT tenant_id, COUNT(*) AS total FROM sys_user WHERE tenant_id > 0 GROUP BY tenant_id`,
    ]);
    const usage = new Map(counts.map((r) => [r.tenant_id, Number(r.total)]));
    return {
      enabled: mode?.enabled ?? false,
      requireAdminMfa: mode?.requireAdminMfa ?? false,
      mfaAvailable: config.mfa.enabled,
      mfaVerified,
      items: rows.map((row) => present(row, usage.get(row.id) ?? 0)),
    };
  }

  async setAdminMfa(enabled: boolean, user: AuthUserContext) {
    if (!config.mfa.enabled) throw AppException.conflict('请先配置二次验证所需的密钥');
    if (!user.mfaVerified) throw AppException.forbidden('请先绑定二次验证并使用动态码重新登录');
    const enrolled = await this.db.userMfa.findUnique({
      where: { id: BigInt(user.userId) },
      select: { enabled: true },
    });
    if (enrolled?.enabled !== 1) throw AppException.forbidden('请先绑定二次验证');
    const mode = await this.db.tenantSetting.upsert({
      where: { id: 1 },
      create: { id: 1, requireAdminMfa: enabled },
      update: { requireAdminMfa: enabled },
    });
    return { enabled: mode.requireAdminMfa };
  }

  async setMode(enabled: boolean) {
    const row = await this.db.tenantSetting.upsert({
      where: { id: 1 },
      create: { id: 1, enabled },
      update: { enabled, version: { increment: 1 } },
    });
    return { enabled: row.enabled };
  }

  async create(dto: CreateTenantDto) {
    const code = dto.code.toLowerCase();
    const mode = await this.db.tenantSetting.findUnique({ where: { id: 1 } });
    if (!mode?.enabled) throw AppException.conflict('请先启用多租户');
    if (await this.db.tenant.findUnique({ where: { code } })) throw AppException.conflict('企业编码已存在');
    assertPasswordNotContainsAccount(dto.password, dto.adminName);
    const password = await hashPassword(dto.password);
    return this.db.$transaction(
      async (tx) => {
        // 开通过程与总开关互斥，防止计算口令期间平台已关闭企业入口。
        const [active] = await tx.$queryRaw<
          Array<{ version: number }>
        >`SELECT version FROM sys_tenant_setting WHERE id=1 AND enabled=1 LOCK IN SHARE MODE`;
        if (!active || active.version !== mode.version) throw AppException.conflict('平台设置已变更，请刷新后重试');
        const row = await tx.tenant.create({ data: { ...settings(dto), code, adminName: dto.adminName } });
        // 先拿到平台允许下发的菜单模板。企业实际可见的集合仍受当前功能开关限制。
        const menus = await tx.menu.findMany({
          where: tenantMenuFilter([...FEATURES]),
          select: { id: true, path: true },
        });
        await withinTenant(tenantScope(row, mode.version), async () => {
          const dept = await tx.dept.create({ data: { deptName: dto.name.slice(0, 50) } });
          const admin = await tx.role.create({ data: { roleCode: TENANT_ADMIN, roleName: '企业管理员', sort: 1 } });
          const staff = await tx.role.create({
            data: { roleCode: 'staff', roleName: '普通员工', dataScope: DataScope.SELF, sort: 2 },
          });
          const user = await tx.user.create({
            data: { username: dto.adminName, nickname: '企业管理员', deptId: dept.id, password, mustChangePassword: 1 },
          });
          await tx.userRole.create({ data: { userId: user.id, roleId: admin.id } });
          await tx.roleMenu.createMany({
            data: [
              ...menus.map((m) => ({ roleId: admin.id, menuId: m.id })),
              ...menus
                .filter((m) => m.path === '/home' || m.path === '/profile')
                .map((m) => ({ roleId: staff.id, menuId: m.id })),
            ],
          });
          await seedDict(tx);
          await seedConfig(tx);
        });
        return present(row, 1);
      },
      { timeout: 15000 },
    );
  }

  async update(id: number, dto: TenantSettingsDto) {
    return this.db.$transaction(async (tx) => {
      // 在一致性读建立快照之前锁定，和并发添加用户使用同一把企业行锁。
      const [existing] = await tx.$queryRaw<
        Array<{ id: bigint }>
      >`SELECT id FROM sys_tenant WHERE id=${BigInt(id)} FOR UPDATE`;
      if (!existing) throw AppException.notFound('企业不存在');
      const updated = await tx.tenant.update({
        where: { id: existing.id },
        data: { ...settings(dto), version: { increment: 1 } },
      });
      const count = await withinTenant(tenantScope(updated, 0), () => tx.user.count());
      if (dto.userLimit < count) throw AppException.conflict('用户上限不能小于企业当前人数');
      return present(updated, count);
    });
  }
}
