/**
 * 多因素认证（TOTP）服务。
 * 模块职责：绑定 / 解绑二次验证、恢复码签发与核销、登录第二因子校验。
 *
 * 口径：
 * - 种子两段式：`setup` 只写入「未启用」的种子并返回 otpauth URL，用户在
 *   authenticator 里添加后回填动态码，`enable` 校验通过才真正启用——
 *   防止「扫码失败/中途放弃」留下一个启用着的死密钥；
 * - 恢复码一次性：核销即从哈希集合中移除，避免同一个码被重复使用；
 * - 降级：SECRETS_ENCRYPTION_KEY 未配置时整个模块禁用（配置中心已把关），
 *   控制器不会注册路由之外的调用；服务内部对解密失败一律抛业务异常。
 */
import { randomBytes } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AppException } from '../../common/exception/app.exception.js';
import { comparePassword, hashPassword } from '../../common/utils/utils.js';
import { buildOtpAuthUrl, generateTotpSecret, verifyTotp } from '../../common/crypto/totp.js';
import { decryptSecret, encryptSecret } from '../../common/crypto/secret-box.js';
import { config } from '../../common/config/config.js';
import { currentTenant } from '../../common/tenant/tenant-context.js';

/** 一次性恢复码数量。 */
const RECOVERY_CODE_COUNT = 10;
/** 恢复码分组显示宽度（展示用，存储用完整串）。 */
const RECOVERY_GROUP_SIZE = 4;
/** 恢复码分组数量。 */
const RECOVERY_GROUP_COUNT = 3;
/** 恢复码字符集（剔除易混淆的 0/O、1/I/L，降低人工抄写误判）。 */
const RECOVERY_CODE_CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** 对外状态（不含种子本身）。 */
export interface MfaStatus {
  /** 是否已启用 */
  enabled: boolean;
  /** 是否已有未确认的种子（setup 后、enable 前） */
  pending: boolean;
  /** 剩余可用恢复码数量 */
  recoveryRemaining: number;
  /** 启用时间（未启用为 null） */
  enabledAt: Date | null;
}

@Injectable()
export class MfaService {
  private readonly logger = new Logger(MfaService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** 查询当前用户的 MFA 状态。 */
  async getStatus(userId: number): Promise<MfaStatus> {
    const row = await this.prisma.userMfa.findUnique({ where: { id: BigInt(userId) } });
    if (!row) {
      return { enabled: false, pending: false, recoveryRemaining: 0, enabledAt: null };
    }
    return {
      enabled: Number(row.enabled) === 1,
      pending: Number(row.enabled) === 0,
      recoveryRemaining: this.readRecovery(row.recovery).length,
      enabledAt: row.enabledAt,
    };
  }

  /**
   * 开始绑定：校验登录口令后生成种子（未启用状态）。
   * 已启用的账号必须先解绑——避免「拿着旧密钥又生成新密钥」的歧义。
   */
  async setup(userId: number, username: string, password: string): Promise<{ secret: string; otpauthUrl: string }> {
    await this.assertPassword(userId, password);
    const existing = await this.prisma.userMfa.findUnique({ where: { id: BigInt(userId) } });
    if (existing && Number(existing.enabled) === 1) {
      throw AppException.conflict('二次验证已启用，如需更换请先解绑');
    }
    const secret = generateTotpSecret(randomBytes);
    await this.prisma.userMfa.upsert({
      where: { id: BigInt(userId) },
      update: { secret: encryptSecret(secret), enabled: 0, recovery: null, enabledAt: null },
      create: { id: BigInt(userId), secret: encryptSecret(secret), enabled: 0 },
    });
    const tenant = currentTenant();
    const otpauthUrl = buildOtpAuthUrl({
      account: tenant ? tenant.code + ' / ' + username : username,
      issuer: config.mfa.issuer,
      secretBase32: secret,
    });
    return { secret, otpauthUrl };
  }

  /**
   * 确认绑定：校验 authenticator 回填的动态码，通过后启用并签发恢复码。
   * @returns 恢复码（仅此一次明文返回，之后只存哈希）
   */
  async enable(userId: number, code: string): Promise<string[]> {
    const row = await this.prisma.userMfa.findUnique({ where: { id: BigInt(userId) } });
    if (!row) {
      throw AppException.badRequest('请先开始绑定二次验证');
    }
    if (Number(row.enabled) === 1) {
      throw AppException.conflict('二次验证已启用');
    }
    const secret = decryptSecret(row.secret);
    if (!verifyTotp(secret, code)) {
      throw AppException.badRequest('动态码错误，请检查 authenticator 时间与输入');
    }
    const recovery = await this.generateRecoveryCodes();
    await this.prisma.userMfa.update({
      where: { id: BigInt(userId) },
      data: { enabled: 1, recovery: JSON.stringify(recovery.hashes), enabledAt: new Date() },
    });
    this.logger.log(`用户 ${userId} 启用二次验证`);
    return recovery.codes;
  }

  /** 解绑：校验登录口令后删除绑定（恢复码一并失效）。 */
  async disable(userId: number, password: string): Promise<void> {
    await this.assertPassword(userId, password);
    await this.prisma.userMfa.deleteMany({ where: { id: BigInt(userId) } });
    this.logger.log(`用户 ${userId} 解绑二次验证`);
  }

  /** 重新签发恢复码（需通过一次动态码校验）。旧码全部作废。 */
  async regenerateRecovery(userId: number, code: string): Promise<string[]> {
    const row = await this.prisma.userMfa.findUnique({ where: { id: BigInt(userId) } });
    if (!row || Number(row.enabled) !== 1) {
      throw AppException.badRequest('二次验证未启用');
    }
    const secret = decryptSecret(row.secret);
    if (!verifyTotp(secret, code)) {
      throw AppException.badRequest('动态码错误');
    }
    const recovery = await this.generateRecoveryCodes();
    await this.prisma.userMfa.update({
      where: { id: BigInt(userId) },
      data: { recovery: JSON.stringify(recovery.hashes) },
    });
    return recovery.codes;
  }

  /** 登录第二因子校验：动态码或恢复码（核销）。 */
  async verifyLoginCode(userId: number, code: string): Promise<void> {
    const row = await this.prisma.userMfa.findUnique({ where: { id: BigInt(userId) } });
    if (!row || Number(row.enabled) !== 1) {
      throw AppException.unauthorized('二次验证状态已变更，请重新登录');
    }
    const secret = decryptSecret(row.secret);
    if (verifyTotp(secret, code)) {
      return;
    }
    // 恢复码路径：命中即核销（移除该哈希）
    const hashes = this.readRecovery(row.recovery);
    for (const hash of hashes) {
      if (await comparePassword(code, hash)) {
        const remaining = hashes.filter((item) => item !== hash);
        const consumed = await this.prisma.userMfa.updateMany({
          where: { id: BigInt(userId), enabled: 1, recovery: row.recovery },
          data: { recovery: JSON.stringify(remaining) },
        });
        if (consumed.count !== 1) throw AppException.unauthorized('恢复码状态已变更，请重试');
        this.logger.log(`用户 ${userId} 使用恢复码登录，剩余 ${remaining.length} 个`);
        return;
      }
    }
    throw AppException.unauthorized('动态码或恢复码错误');
  }

  /** 是否已启用（登录流程快速判定，查不到记录即未启用）。 */
  async isEnabled(userId: number): Promise<boolean> {
    const row = await this.prisma.userMfa.findUnique({
      where: { id: BigInt(userId) },
      select: { enabled: true },
    });
    return Number(row?.enabled ?? 0) === 1;
  }

  /** 校验登录口令（复用 bcrypt 比对，错误时抛 401）。 */
  private async assertPassword(userId: number, password: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) },
      select: { password: true },
    });
    if (!user || !(await comparePassword(password, user.password))) {
      throw AppException.unauthorized('登录口令错误');
    }
  }

  /** 读取恢复码哈希数组（坏 JSON 视为空，不让脏数据堵死流程）。 */
  private readRecovery(raw: string | null): string[] {
    if (!raw) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }

  /** 生成恢复码（明文给用户，库内只留 bcrypt 哈希）。 */
  private async generateRecoveryCodes(): Promise<{ codes: string[]; hashes: string[] }> {
    const codes: string[] = [];
    const hashes: string[] = [];
    for (let i = 0; i < RECOVERY_CODE_COUNT; i += 1) {
      // 从随机字节直接按位映射到字符集，**每个字符都确定有效**：
      // 旧实现用 base64url 再剔除非法字符，长度会随机缩水（出现过 4-4-3 的残缺码，
      // 用户拿到手却无法通过校验），这里改为「取足 N 个字符」，杜绝长度不足。
      const chars: string[] = [];
      while (chars.length < RECOVERY_GROUP_SIZE * RECOVERY_GROUP_COUNT) {
        const bytes = randomBytes(RECOVERY_GROUP_SIZE * RECOVERY_GROUP_COUNT - chars.length);
        for (const byte of bytes) {
          chars.push(RECOVERY_CODE_CHARSET[byte % RECOVERY_CODE_CHARSET.length] ?? 'A');
          if (chars.length >= RECOVERY_GROUP_SIZE * RECOVERY_GROUP_COUNT) {
            break;
          }
        }
      }
      const grouped: string[] = [];
      for (let offset = 0; offset < chars.length; offset += RECOVERY_GROUP_SIZE) {
        grouped.push(chars.slice(offset, offset + RECOVERY_GROUP_SIZE).join(''));
      }
      const code = grouped.join('-');
      codes.push(code);
      hashes.push(await hashPassword(code));
    }
    return { codes, hashes };
  }
}
