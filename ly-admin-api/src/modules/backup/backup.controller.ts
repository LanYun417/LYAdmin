/**
 * 数据库备份控制器。
 * 模块职责：后台备份列表 / 立即备份 / 恢复校验 / 删除。
 *
 * 权限码：
 * - `monitor:backup:list` 查看
 * - `monitor:backup:create` 创建备份
 * - `monitor:backup:verify` 恢复校验
 * - `monitor:backup:remove` 删除
 */
import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';
import { RequirePermissions } from '../../common/auth/permission.guard.js';
import { OperationLog } from '../../common/log/operation-log.decorator.js';
import { BackupService, type BackupItem } from './backup.service.js';

/** 备份文件名路径参数（防路径穿越）。 */
export class BackupNameParamDto {
  @IsString({ message: '备份文件名非法' })
  @Matches(/^[A-Za-z0-9][A-Za-z0-9._-]*\.sql\.gz$/, { message: '备份文件名非法' })
  name!: string;
}

@Controller('backups')
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  /** 备份列表。 */
  @Get()
  @RequirePermissions('monitor:backup:list')
  list(): BackupItem[] {
    return this.backupService.list();
  }

  /** 立即创建备份。 */
  @Post()
  @RequirePermissions('monitor:backup:create')
  @OperationLog('备份管理', '创建备份')
  create(): Promise<{ name: string; output: string }> {
    return this.backupService.create();
  }

  /** 恢复校验。 */
  @Post(':name/verify')
  @RequirePermissions('monitor:backup:verify')
  @OperationLog('备份管理', '恢复校验')
  verify(@Param() params: BackupNameParamDto): Promise<{ ok: boolean; output: string }> {
    return this.backupService.verify(params.name);
  }

  /** 删除备份。 */
  @Delete(':name')
  @RequirePermissions('monitor:backup:remove')
  @OperationLog('备份管理', '删除备份')
  remove(@Param() params: BackupNameParamDto): Promise<{ __raw: true; data: null; message: string }> {
    this.backupService.remove(params.name);
    return Promise.resolve({ __raw: true, data: null, message: '删除成功' });
  }
}
