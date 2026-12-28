/**
 * 功能开关控制器。
 * 模块职责：功能开关的增删改查与启停。
 *
 * 权限码：
 * - `system:feature:list` 查看
 * - `system:feature:edit` 新增/编辑/启停
 * - `system:feature:remove` 删除
 */
import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { RequirePermissions } from '../../common/auth/permission.guard.js';
import { OperationLog } from '../../common/log/operation-log.decorator.js';
import { CurrentUser } from '../../common/auth/auth.guard.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import type { AuthUserContext } from '../../common/types.js';
import { FeatureFlagService, type FeatureFlagItem } from './feature-flag.service.js';
import { CreateFeatureFlagDto, UpdateFeatureFlagDto, UpdateFeatureFlagStatusDto } from './dto/feature-flag.dto.js';

@Controller('feature-flags')
export class FeatureFlagController {
  constructor(private readonly featureFlagService: FeatureFlagService) {}

  /** 功能开关列表。 */
  @Get()
  @RequirePermissions('system:feature:list')
  list(): Promise<FeatureFlagItem[]> {
    return this.featureFlagService.list();
  }

  /** 新建功能开关。 */
  @Post()
  @RequirePermissions('system:feature:edit')
  @OperationLog('功能开关', '新增')
  create(@Body() dto: CreateFeatureFlagDto, @CurrentUser() user: AuthUserContext): Promise<FeatureFlagItem> {
    return this.featureFlagService.create(dto, user.username);
  }

  /** 编辑功能开关。 */
  @Put(':id')
  @RequirePermissions('system:feature:edit')
  @OperationLog('功能开关', '编辑')
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateFeatureFlagDto,
    @CurrentUser() user: AuthUserContext,
  ): Promise<FeatureFlagItem> {
    return this.featureFlagService.update(params.id, dto, user.username);
  }

  /** 切换启用状态。 */
  @Put(':id/status')
  @RequirePermissions('system:feature:edit')
  @OperationLog('功能开关', '切换状态')
  setEnabled(
    @Param() params: IdParamDto,
    @Body() dto: UpdateFeatureFlagStatusDto,
    @CurrentUser() user: AuthUserContext,
  ): Promise<FeatureFlagItem> {
    return this.featureFlagService.setEnabled(params.id, dto.enabled, user.username);
  }

  /** 删除功能开关。 */
  @Delete(':id')
  @RequirePermissions('system:feature:remove')
  @OperationLog('功能开关', '删除')
  async remove(@Param() params: IdParamDto): Promise<{ __raw: true; data: null; message: string }> {
    await this.featureFlagService.remove(params.id);
    return { __raw: true, data: null, message: '删除成功' };
  }
}
