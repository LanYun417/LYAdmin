import { AppException } from '../exception/app.exception.js';
import { currentTenant } from './tenant-context.js';
import type { Prisma } from '../../generated/prisma/client.js';

/** 在写事务首次读取数据前锁定企业，单个新增、名单和 CSV 导入共用人数上限。 */
export async function checkUserLimit(tx: Prisma.TransactionClient, incoming: number) {
  const scope = currentTenant();
  if (!scope) return;
  const [mode] = await tx.$queryRaw<
    Array<{ version: number }>
  >`SELECT version FROM sys_tenant_setting WHERE id=1 AND enabled=1 LOCK IN SHARE MODE`;
  const [row] = await tx.$queryRaw<
    Array<{ user_limit: number; version: number }>
  >`SELECT user_limit,version FROM sys_tenant
    WHERE id = ${scope.id} AND enabled = 1 AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(3)) FOR UPDATE`;
  if (!mode || !row || scope.epoch !== mode.version + '.' + row.version)
    throw AppException.forbidden('企业已停用、到期或设置已变更');
  const current = await tx.user.count();
  if (current + incoming > row.user_limit) {
    throw AppException.conflict(
      `企业人数上限为 ${row.user_limit} 人，剩余 ${Math.max(0, row.user_limit - current)} 个名额`,
    );
  }
}
