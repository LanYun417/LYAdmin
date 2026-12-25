import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { CurrentUser, type AuthenticatedRequest } from '../../common/auth/auth.guard.js';
import type { AuthUserContext } from '../../common/types.js';
import { SUPER_ADMIN_ROLE } from '../../common/config/constants.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { OperationLog } from '../../common/log/operation-log.decorator.js';
import { tenantId } from '../../common/tenant/tenant-context.js';
import { SseService } from '../sse/sse.service.js';
import { TenantsService } from './tenants.service.js';
import { CreateTenantDto, TenantModeDto, TenantSettingsDto } from './tenants.dto.js';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return (
      tenantId() === 0n &&
      !!req.authContext &&
      !req.authContext.mustChangePassword &&
      req.user?.username === 'admin' &&
      req.user.roles.includes(SUPER_ADMIN_ROLE) &&
      !!req.headers.authorization?.startsWith('Bearer ') &&
      !req.headers.authorization.startsWith('Bearer lyak_')
    );
  }
}

@Controller('tenants')
@UseGuards(PlatformAdminGuard)
export class TenantsController {
  constructor(
    private readonly service: TenantsService,
    private readonly streams: SseService,
  ) {}

  /** 平台租户列表与总开关 */
  @Get()
  overview(@CurrentUser() user: AuthUserContext) {
    return this.service.overview(user.mfaVerified);
  }

  /** 要求平台超级管理员和企业管理员完成二次验证 */
  @Put('admin-mfa')
  @OperationLog('租户管理', '设置管理员二次验证')
  async adminMfa(@Body() dto: TenantModeDto, @CurrentUser() user: AuthUserContext) {
    const result = await this.service.setAdminMfa(dto.enabled, user);
    this.streams.closeCompanyStreams();
    return result;
  }

  /** 启用或关闭多租户 */
  @Put('mode')
  @OperationLog('租户管理', '切换多租户')
  async mode(@Body() dto: TenantModeDto) {
    const result = await this.service.setMode(dto.enabled);
    this.streams.closeCompanyStreams();
    return result;
  }

  /** 开通企业及管理员 */
  @Post()
  @OperationLog('租户管理', '开通企业')
  create(@Body() dto: CreateTenantDto) {
    return this.service.create(dto);
  }

  /** 修改企业状态、有效期、人数上限及功能 */
  @Put(':id')
  @OperationLog('租户管理', '编辑企业')
  async update(@Param() params: IdParamDto, @Body() dto: TenantSettingsDto) {
    const result = await this.service.update(params.id, dto);
    this.streams.closeCompanyStreams(BigInt(params.id));
    return result;
  }
}
