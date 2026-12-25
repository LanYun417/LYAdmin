import { Injectable } from '@nestjs/common';
import { TENANT_ADMIN, tenantId } from '../../common/tenant/tenant-context.js';
import { checkUserLimit } from '../../common/tenant/tenant-limits.js';
import { AuthCacheService } from '../../common/auth/auth-cache.service.js';
import { DataScopeService } from '../../common/auth/data-scope.service.js';
import { assertPasswordNotContainsAccount } from '../../common/auth/password-policy.js';
import { Status, SUPER_ADMIN_ROLE } from '../../common/config/constants.js';
import { AppException } from '../../common/exception/app.exception.js';
import { recordAfter } from '../../common/log/operation-snapshot.js';
import type { AuthUserContext } from '../../common/types.js';
import { hashPassword } from '../../common/utils/utils.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ImportUserListDto } from './dto/users.dto.js';
import type { ImportResult, ImportRowError } from './users-import.service.js';

const MAX_USERS = 500;
const HASH_CONCURRENCY = 4;
/** 姓名允许汉字、其他语言的字母、姓名中的空格和间隔符，不把文字拆成账号和昵称。 */
const NAME_PATTERN = /^\p{L}[\p{L}\p{M}\p{N}\p{Zs}·・.'’-]*$/u;

interface Candidate {
  line: number;
  username: string;
}

/** 名单允许部分成功，与 CSV 的整批校验独立。空行不计人数，错误保留原始行号。 */
@Injectable()
export class UserListImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authCache: AuthCacheService,
    private readonly dataScope: DataScopeService,
  ) {}

  async importList(input: ImportUserListDto, operator: AuthUserContext): Promise<ImportResult> {
    const superAdmin = operator.roles.includes(SUPER_ADMIN_ROLE);
    if (!superAdmin && !operator.permissions.includes('system:user:assignRole')) {
      throw AppException.forbidden('名单导入需要分配角色权限');
    }
    const lines = input.userRoster
      .split(/\r\n?|\n/)
      .map((text, index) => ({ username: text.trim(), line: index + 1 }))
      .filter((row) => row.username);
    if (!lines.length) throw AppException.badRequest('名单不能为空，请每行填写一个姓名');
    if (lines.length > MAX_USERS) throw AppException.badRequest(`每次最多导入 ${MAX_USERS} 人，请分批导入`);

    const scope = await this.dataScope.getDataScope(operator);
    if (scope.mode === 'self' || (scope.mode === 'dept' && !scope.deptIds.includes(input.deptId))) {
      throw AppException.forbidden('所选部门或岗位不在可管理范围内');
    }
    const roleIds = input.roleIds.map(BigInt);
    const deptId = BigInt(input.deptId);
    await this.checkAssignments(this.prisma, deptId, roleIds, superAdmin);

    const failed: ImportRowError[] = [];
    const candidates: Candidate[] = [];
    const seen = new Map<string, number>();
    for (const { username, line } of lines) {
      if (Array.from(username).length > 50) {
        failed.push({ line, username, message: '姓名不能超过 50 个字符' });
        continue;
      }
      if (!NAME_PATTERN.test(username)) {
        failed.push({ line, username, message: '姓名格式有误，请每行只填写一个姓名' });
        continue;
      }
      const key = username.toLowerCase();
      const first = seen.get(key);
      if (first !== undefined) {
        failed.push({ line, username, message: `与第 ${first} 行的姓名重复` });
        continue;
      }
      try {
        assertPasswordNotContainsAccount(input.password, username);
      } catch (error) {
        if (!(error instanceof AppException)) throw error;
        failed.push({ line, username, message: error.message });
        continue;
      }
      seen.set(key, line);
      candidates.push({ line, username });
    }

    const pending = await this.excludeExisting(candidates, failed);
    // 每人单独加盐。限制并发，且在事务外完成耗时的密码哈希。
    const hashed: Array<Candidate & { password: string }> = [];
    for (let i = 0; i < pending.length; i += HASH_CONCURRENCY) {
      const batch = pending.slice(i, i + HASH_CONCURRENCY);
      hashed.push(
        ...(await Promise.all(batch.map(async (row) => ({ ...row, password: await hashPassword(input.password) })))),
      );
    }

    let created = 0;
    if (hashed.length) {
      try {
        created = await this.writeUsers(hashed, deptId, roleIds, superAdmin);
      } catch (error) {
        // 预查和入库之间可能有并发新增。唯一键冲突会回滚整批，排除新占用的账号后重试一次。
        if (!(error instanceof Error && 'code' in error && error.code === 'P2002')) throw error;
        const remaining = await this.excludeExisting(hashed, failed);
        if (remaining.length === hashed.length) throw error;
        if (remaining.length) created = await this.writeUsers(remaining, deptId, roleIds, superAdmin);
      }
      if (created) this.authCache.invalidate();
    }
    failed.sort((a, b) => a.line - b.line);
    recordAfter({ total: lines.length, created, skipped: failed.length });
    return { total: lines.length, created, failed };
  }

  private async checkAssignments(
    db: Pick<PrismaService, 'dept' | 'role'>,
    deptId: bigint,
    roleIds: bigint[],
    superAdmin: boolean,
  ): Promise<void> {
    if (deptId) {
      const dept = await db.dept.findUnique({ where: { id: deptId }, select: { status: true } });
      if (dept?.status !== Status.ENABLED) throw AppException.badRequest('所选部门或岗位不存在或已停用');
    }
    const roles = await db.role.findMany({
      where: { id: { in: roleIds }, status: Status.ENABLED },
      select: { roleCode: true },
    });
    if (roles.length !== roleIds.length) throw AppException.badRequest('所选角色不存在或已停用');
    if (tenantId() && roles.some((r) => r.roleCode === TENANT_ADMIN))
      throw AppException.forbidden('不能批量分配企业管理员角色');
    if (!superAdmin && roles.some((role) => role.roleCode === SUPER_ADMIN_ROLE)) {
      throw AppException.forbidden('仅超级管理员可分配超级管理员角色');
    }
  }

  private async excludeExisting<T extends Candidate>(rows: T[], failed: ImportRowError[]): Promise<T[]> {
    if (!rows.length) return [];
    const existing = await this.prisma.user.findMany({
      where: { username: { in: rows.map((row) => row.username) } },
      select: { username: true },
    });
    const taken = new Set(existing.map((user) => user.username.toLowerCase()));
    return rows.filter(({ line, username }) => {
      if (!taken.has(username.toLowerCase())) return true;
      failed.push({ line, username, message: '账号已存在' });
      return false;
    });
  }

  private async writeUsers(
    rows: Array<Candidate & { password: string }>,
    deptId: bigint,
    roleIds: bigint[],
    superAdmin: boolean,
  ): Promise<number> {
    return this.prisma.$transaction(async (tx) => {
      await checkUserLimit(tx, rows.length);
      // 密码计算期间岗位或角色可能已被停用，写入前复核。
      await this.checkAssignments(tx, deptId, roleIds, superAdmin);
      // 禁止 skipDuplicates。只有整批新增成功后，才能按账号取回新用户 ID 并赋权。
      await tx.user.createMany({
        data: rows.map(({ username, password }) => ({
          username,
          nickname: username,
          password,
          deptId,
          status: Status.ENABLED,
          mustChangePassword: 1,
        })),
      });
      const users = await tx.user.findMany({
        where: { username: { in: rows.map((row) => row.username) } },
        select: { id: true },
      });
      if (users.length !== rows.length) throw AppException.conflict('新增账号数量不符，导入已回滚');
      await tx.userRole.createMany({
        data: users.flatMap(({ id }) => roleIds.map((roleId) => ({ userId: id, roleId }))),
      });
      return users.length;
    });
  }
}
