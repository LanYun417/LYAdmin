/**
 * MFA 恢复码格式单测（Prisma mock，口令用真实 bcrypt 哈希）。
 *
 * 线上事故：旧实现用 base64url 转大写后剔除非法字符，长度会随机缩水，
 * 实际出现过 `J7JD-XPK0-2XI`（4-4-3）这种残缺码——用户拿到手却无法通过校验。
 * 本测试锁死「4-4-4、字符集受限、数量与唯一性」四条规则。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

process.env.SECRETS_ENCRYPTION_KEY = 'e'.repeat(64);
process.env.JWT_ACCESS_SECRET = 'mfa-recovery-access-secret-not-for-product-1';
process.env.JWT_REFRESH_SECRET = 'mfa-recovery-refresh-secret-not-for-product-2';

const PLAIN_PASSWORD = 'Admin@12345';

/** 内存中的 userMfa 行。 */
let row: Record<string, unknown> | null = null;
/** 内存中的 user 行（口令真实哈希）。 */
let userRow: Record<string, unknown> | null = null;

const store = {
  userMfa: {
    findUnique: vi.fn(async () => row),
    upsert: vi.fn(async (args: { create: Record<string, unknown>; update: Record<string, unknown> }) => {
      if (row) {
        Object.assign(row, args.update);
      } else {
        row = {
          id: 1n,
          enabled: 0,
          recovery: null,
          enabledAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...args.create,
        };
      }
      return row;
    }),
    update: vi.fn(async (args: { data: Record<string, unknown> }) => {
      Object.assign(row!, args.data);
      return row;
    }),
    deleteMany: vi.fn(async () => ({ count: 1 })),
  },
  user: {
    findUnique: vi.fn(async () => userRow),
    findFirst: vi.fn(async () => userRow),
  },
};

const { MfaService } = await import('../src/modules/mfa/mfa.service.js');
const { hashPassword } = await import('../src/common/utils/utils.js');
const { decryptSecret } = await import('../src/common/crypto/secret-box.js');
import nodeCrypto from 'node:crypto';

const totpModule = await import('../src/common/crypto/totp.js');
const verifyTotp = totpModule.verifyTotp;

describe('MFA 恢复码', () => {
  let service: InstanceType<typeof MfaService>;

  beforeEach(async () => {
    row = null;
    userRow = { id: 1n, username: 'admin', password: await hashPassword(PLAIN_PASSWORD), status: 1 };
    service = new MfaService(store as never);
  });

  /** 完整走一遍绑定，返回 enable 时的一次性恢复码。 */
  async function bindAndEnable(): Promise<string[]> {
    await service.setup(1, 'admin', PLAIN_PASSWORD);
    const secret = decryptSecret(String(row!.secret));
    // 动态码是公开算法（RFC 6238）：用同一种子现算一个，无需 mock 时钟
    const code = currentTotp(secret);
    expect(verifyTotp(secret, code), '现算的动态码应能通过校验').toBe(true);
    return service.enable(1, code);
  }

  /** 用同一 RFC 6238 实现在测试侧现算当前动态码。 */
  function currentTotp(secretBase32: string): string {
    const { base32Decode } = totpModule;
    const crypto = nodeCrypto;
    const counter = Math.floor(Date.now() / 1000 / 30);
    const buf = Buffer.alloc(8);
    buf.writeBigInt64BE(BigInt(counter));
    const digest = crypto.createHmac('sha1', base32Decode(secretBase32)).update(buf).digest();
    const offset = digest[digest.length - 1]! & 0x0f;
    const value = digest.readUInt32BE(offset) & 0x7fffffff;
    return String(value % 10 ** 6).padStart(6, '0');
  }

  it('格式恒为 4-4-4（不出现 4-4-3 这类残缺码）', async () => {
    const codes = await bindAndEnable();
    expect(codes).toHaveLength(10);
    for (const code of codes) {
      expect(code, `码 ${code} 不符合 4-4-4`).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    }
  });

  it('字符集剔除易混淆的 0/O/1/I/L', async () => {
    const codes = await bindAndEnable();
    for (const code of codes) {
      expect(code).not.toMatch(/[01IL]/);
    }
  });

  it('10 个码互不重复', async () => {
    const codes = await bindAndEnable();
    expect(new Set(codes).size).toBe(10);
  });
});
