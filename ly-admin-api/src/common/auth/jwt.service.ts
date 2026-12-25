/**
 * JWT 服务：签发与校验 accessToken / refreshToken。
 * 模块职责：统一密钥与有效期来源。
 *
 * 为何用 jose 而非 jsonwebtoken：
 * - 纯 ESM，与本项目 `"type": "module"` 天然契合，无需 CJS interop；
 * - TS 原生编写，类型完备，无需社区维护的 @types；
 * - 错误分类清晰（`errors.JWTExpired` / `errors.JWTInvalid`），
 *   便于给出「登录已过期」与「访问令牌无效」的差异化文案。
 */
import { Injectable } from '@nestjs/common';
import { errors as joseErrors, jwtVerify, SignJWT } from 'jose';
import { config } from '../config/config.js';
import { currentTenant } from '../tenant/tenant-context.js';
import { TenantDirectory } from '../tenant/tenant-directory.service.js';
import type { JwtPayload, JwtUserPayload } from '../types.js';

/** 把密钥字符串转为 jose 所需的 Uint8Array。 */
function toSecretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

@Injectable()
export class JwtService {
  constructor(private readonly tenants: TenantDirectory) {}

  private tenantClaims() {
    const scope = currentTenant();
    return scope ? { tenantId: Number(scope.id), tenantEpoch: scope.epoch } : {};
  }
  /** accessToken 有效期（供响应体透出，如需展示过期时间）。 */
  readonly accessExpiresIn = config.jwt.accessExpiresIn;
  readonly refreshExpiresIn = config.jwt.refreshExpiresIn;

  private readonly accessKey = toSecretKey(config.jwt.accessSecret);
  private readonly refreshKey = toSecretKey(config.jwt.refreshSecret);

  /**
   * 签发 accessToken（默认 2h）。
   *
   * 载荷形状：顶层直接放 `userId` / `username`，
   * 外加 jose 自动写入的 `iat` / `exp`（鉴权判定依赖 `iat`）；
   * `sid` 存在时会话可被在线用户页强制下线，缺省表示该令牌不参与会话管理。
   */
  async signAccessToken(payload: JwtUserPayload, sid?: string): Promise<string> {
    return this.sign(payload, this.accessKey, config.jwt.accessExpiresIn, sid);
  }

  /** 签发 refreshToken（默认 7d）。 */
  async signRefreshToken(payload: JwtUserPayload, sid?: string): Promise<string> {
    return this.sign(payload, this.refreshKey, config.jwt.refreshExpiresIn, sid);
  }

  /** 统一签发：三处（access / refresh）只有密钥与有效期不同，抽出来避免各写一遍 sid 处理。 */
  private async sign(payload: JwtUserPayload, key: Uint8Array, expiresIn: string, sid?: string): Promise<string> {
    const claims: Record<string, unknown> = {
      userId: payload.userId,
      username: payload.username,
      ...(payload.mfaVerified === true ? { mfaVerified: true } : {}),
      ...this.tenantClaims(),
    };
    if (sid) {
      claims.sid = sid;
    }
    return new SignJWT(claims)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(key);
  }

  /**
   * 签发 MFA 挑战令牌（登录第一因子通过后、第二因子验证前的短时令牌）。
   * 载荷带 `purpose: 'mfa-challenge'`，有效期按配置（默认 5 分钟）；
   * 该令牌**不能**访问任何业务接口（AuthGuard 会拒绝带 purpose 的令牌）。
   */
  async signMfaChallengeToken(payload: JwtUserPayload, expiresMinutes: number): Promise<string> {
    const claims: Record<string, unknown> = {
      userId: payload.userId,
      username: payload.username,
      purpose: 'mfa-challenge',
      ...this.tenantClaims(),
    };
    return new SignJWT(claims)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(`${expiresMinutes}m`)
      .sign(this.accessKey);
  }

  /**
   * 校验 MFA 挑战令牌；purpose 不符直接视为无效（防止拿普通 accessToken 当挑战用）。
   * @throws jose.errors.JWTExpired / JWTInvalid
   */
  async verifyMfaChallengeToken(token: string): Promise<JwtPayload> {
    const { payload } = await jwtVerify(token, this.accessKey);
    if (payload.purpose !== 'mfa-challenge') {
      throw new joseErrors.JWTInvalid('令牌用途不符');
    }
    await this.tenants.bindClaims(payload);
    return {
      userId: Number(payload.userId),
      username: typeof payload.username === 'string' ? payload.username : '',
      iat: Number(payload.iat ?? 0),
      exp: Number(payload.exp ?? 0),
      purpose: 'mfa-challenge',
    };
  }

  /**
   * 校验并解码 accessToken。
   * @throws jose.errors.JWTExpired 令牌已过期
   * @throws jose.errors.JWTInvalid 令牌无效（签名不符 / 结构错误）
   */
  async verifyAccessToken(token: string): Promise<JwtPayload> {
    const { payload } = await jwtVerify(token, this.accessKey);
    await this.tenants.bindClaims(payload);
    return {
      userId: Number(payload.userId),
      username: typeof payload.username === 'string' ? payload.username : '',
      iat: Number(payload.iat ?? 0),
      exp: Number(payload.exp ?? 0),
      sid: typeof payload.sid === 'string' ? payload.sid : undefined,
      mfaVerified: payload.mfaVerified === true,
      purpose: typeof payload.purpose === 'string' ? payload.purpose : undefined,
    };
  }

  /**
   * 校验并解码 refreshToken。
   * @throws jose.errors.JWTExpired / jose.errors.JWTInvalid（已过期 / 无效）
   */
  async verifyRefreshToken(token: string): Promise<JwtPayload> {
    const { payload } = await jwtVerify(token, this.refreshKey);
    await this.tenants.bindClaims(payload);
    return {
      userId: Number(payload.userId),
      username: typeof payload.username === 'string' ? payload.username : '',
      iat: Number(payload.iat ?? 0),
      exp: Number(payload.exp ?? 0),
      sid: typeof payload.sid === 'string' ? payload.sid : undefined,
      mfaVerified: payload.mfaVerified === true,
    };
  }

  /** 判断是否为「令牌过期」错误（用于给出更精确的提示文案）。 */
  isExpiredError(error: unknown): boolean {
    return error instanceof joseErrors.JWTExpired;
  }

  /** 判断是否为「令牌无效」错误。 */
  isInvalidError(error: unknown): boolean {
    return error instanceof joseErrors.JWTInvalid;
  }
}
