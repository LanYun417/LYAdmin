/**
 * 认证控制器。
 * 模块职责：解析请求参数、调用认证服务，交由全局拦截器组装统一响应。
 */
import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AppException } from '../../common/exception/app.exception.js';
import { CaptchaService } from '../../common/auth/captcha.service.js';
import { LoginRateLimiterService } from '../../common/auth/login-rate-limit.service.js';
import { OperationLog } from '../../common/log/operation-log.decorator.js';
import { setFileSession } from '../../common/file/tenant-assets.js';
import { CurrentUser, Public, extractToken, type AuthenticatedRequest } from '../../common/auth/auth.guard.js';
import { getClientIp } from '../../common/log/operation-log.interceptor.js';
import {
  checkLoginOrigin,
  clearBrowserSession,
  loginResponse,
  refreshCredential,
  refreshResponse,
} from '../../common/auth/browser-session.js';
import type { AuthUserContext } from '../../common/types.js';
import { AuthService } from './auth.service.js';
import { LoginDto, RefreshDto } from './dto/auth.dto.js';
import { MfaVerifyLoginDto } from '../mfa/dto/mfa.dto.js';
import { MenuService } from '../menu/menu.service.js';
import { TenantDirectory } from '../../common/tenant/tenant-directory.service.js';
import { currentTenant } from '../../common/tenant/tenant-context.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly captchaService: CaptchaService,
    private readonly menuService: MenuService,
    private readonly rateLimiter: LoginRateLimiterService,
    private readonly tenants: TenantDirectory,
  ) {}

  /** 登录页只公开是否显示企业编码，不公开企业清单 */
  @Public()
  @Get('tenant-mode')
  async tenantMode() {
    return { enabled: (await this.tenants.setting())?.enabled ?? false };
  }

  /** 图形验证码：公开接口（登录前获取）。 */
  @Public()
  @Get('captcha')
  async captcha(): Promise<unknown> {
    return this.captchaService.createCaptcha();
  }

  /**
   * 登录。
   * 挂载频率限制：连续失败 5 次 / 5 分钟 → 锁定 15 分钟（返回 429）。
   */
  @Public()
  @Post('login')
  @OperationLog('认证', '登录')
  async login(@Body() dto: LoginDto, @Req() req: Request): Promise<unknown> {
    checkLoginOrigin(req);
    await this.tenants.bindLogin(dto.tenantCode);
    await this.rateLimiter.assertNotLocked(req);
    const userAgent = String(req.headers['user-agent'] ?? '');
    const ip = getClientIp(req);

    try {
      const result = await this.authService.login(
        dto.username,
        dto.password,
        dto.captchaId,
        dto.captchaCode,
        ip,
        userAgent,
      );
      // 登录成功清零失败计数
      await this.rateLimiter.clear(req);
      return { __raw: true, data: loginResponse(req, result), message: '登录成功' };
    } catch (error) {
      // 仅账号密码类失败计入频率限制；验证码错误不计入（避免验证码被爆破无谓锁号）
      if (error instanceof AppException && error.code === 401) {
        await this.rateLimiter.recordFailure(req);
      }
      throw error;
    }
  }

  /** 刷新 Token。 */
  @Public()
  @Post('refresh')
  async refresh(@Body() dto: RefreshDto, @Req() req: Request): Promise<unknown> {
    const pair = await this.authService.refresh(refreshCredential(req, dto.refreshToken));
    setFileSession(req, pair.accessToken);
    return refreshResponse(req, pair);
  }

  /**
   * 二次验证（MFA）登录。
   * 登录接口返回 `mfaRequired: true` 时，前端引导用户输入 authenticator
   * 动态码 / 恢复码，连同 `mfaToken` 一起提交到这里换取正式双 Token。
   */
  @Public()
  @Post('mfa/verify')
  @OperationLog('认证', '二次验证登录')
  async mfaVerify(@Body() dto: MfaVerifyLoginDto, @Req() req: Request): Promise<unknown> {
    checkLoginOrigin(req);
    const userAgent = String(req.headers['user-agent'] ?? '');
    const ip = getClientIp(req);
    const result = await this.authService.verifyMfaLogin(dto.mfaToken, dto.code, ip, userAgent);
    return { __raw: true, data: loginResponse(req, result), message: '登录成功' };
  }

  /** 登出。 */
  @Post('logout')
  async logout(@CurrentUser() user: AuthUserContext, @Req() req: AuthenticatedRequest): Promise<null> {
    // 带上当前会话 id：登出后在线用户列表要立即少一条（会话记录与令牌黑名单是两件事）
    await this.authService.logout(user.userId, req.tokenSid);
    clearBrowserSession(req);
    setFileSession(req);
    return null;
  }

  /** 当前用户信息。 */
  @Get('profile')
  async profile(@CurrentUser() user: AuthUserContext, @Req() req: AuthenticatedRequest): Promise<unknown> {
    // 复用鉴权中间件已加载的上下文，避免重复 loadAuthUser
    const profile = await this.authService.getProfile(user.userId, req.authContext ?? null);
    const tenant = currentTenant();
    const needsMfa = !!user.adminMfaRequired && !user.mfaVerified;
    setFileSession(req, needsMfa ? null : extractToken(req));
    return {
      ...profile,
      permissions: needsMfa ? [] : profile.permissions,
      adminMfaRequired: !!user.adminMfaRequired,
      needsMfa,
      tenant: tenant ? { code: tenant.code, name: tenant.name } : null,
    };
  }

  /** 当前用户菜单树（仅目录/菜单节点，按角色 + 用户级额外权限覆盖过滤）。 */
  @Get('menus')
  async menus(@CurrentUser() user: AuthUserContext, @Req() req: AuthenticatedRequest): Promise<unknown> {
    const menus = await this.menuService.getMenusForUser(user.userId, user.roles, req.authContext?.effectiveMenus);
    if (user.adminMfaRequired && !user.mfaVerified) return menus.filter((menu) => menu.path === '/profile');
    return user.username === 'admin' && user.roles.includes('super_admin') && !currentTenant()
      ? menus
      : menus.filter((menu) => menu.path !== '/tenants');
  }

  /** 当前用户权限码列表。 */
  @Get('permissions')
  async permissions(@CurrentUser() user: AuthUserContext): Promise<unknown> {
    return this.authService.getPermissions(user.userId);
  }
}
