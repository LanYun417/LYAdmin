/**
 * 实体变更历史控制器。
 * 模块职责：对外提供按记录维度的变更历史查询（只读）。
 *
 * 权限码：
 * - `system:history:list` 查看变更历史
 */
import { Controller, Get, Param, Query } from '@nestjs/common';
import { RequirePermissions } from '../../common/auth/permission.guard.js';
import { AppException } from '../../common/exception/app.exception.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { EntityHistoryService, type EntityHistoryItem } from './entity-history.service.js';

@Controller('entity-histories')
export class EntityHistoryController {
  constructor(private readonly entityHistoryService: EntityHistoryService) {}

  /** 变更历史分页列表。 */
  @Get()
  @RequirePermissions('system:history:list')
  list(
    @Query() query: Record<string, unknown>,
  ): Promise<{ list: EntityHistoryItem[]; total: number; page: number; pageSize: number }> {
    return this.entityHistoryService.list(query);
  }

  /** 单条变更历史详情。 */
  @Get(':id')
  @RequirePermissions('system:history:list')
  async detail(@Param() params: IdParamDto): Promise<EntityHistoryItem> {
    const item = await this.entityHistoryService.detail(params.id);
    if (!item) {
      throw AppException.notFound('变更历史不存在');
    }
    return item;
  }
}
