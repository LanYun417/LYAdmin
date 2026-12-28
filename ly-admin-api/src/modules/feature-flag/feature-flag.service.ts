/**
 * 功能开关服务。
 * 模块职责：维护业务功能开关（按 key 控制启停），并提供 isEnabled 供业务代码判断。
 *
 * 说明：开关按租户隔离（模型含 tenantId，由 PrismaService 自动约束）；
 * 需要业务接入时直接注入本服务调用 isEnabled('flag-key')。
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AppException } from '../../common/exception/app.exception.js';
import { recordAfter, recordBefore } from '../../common/log/operation-snapshot.js';
import type { CreateFeatureFlagDto, UpdateFeatureFlagDto } from './dto/feature-flag.dto.js';

export interface FeatureFlagItem {
  id: number;
  flagKey: string;
  name: string;
  description: string | null;
  enabled: number;
  updatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class FeatureFlagService {
  constructor(private readonly prisma: PrismaService) {}

  private toItem(row: {
    id: bigint;
    flagKey: string;
    name: string;
    description: string | null;
    enabled: number;
    updatedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): FeatureFlagItem {
    return {
      id: Number(row.id),
      flagKey: row.flagKey,
      name: row.name,
      description: row.description,
      enabled: row.enabled,
      updatedBy: row.updatedBy,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /** 全部开关（当前租户）。 */
  async list(): Promise<FeatureFlagItem[]> {
    const rows = await this.prisma.featureFlag.findMany({ orderBy: { id: 'asc' } });
    return rows.map((row) => this.toItem(row));
  }

  /** 新建开关；标识在租户内唯一。 */
  async create(dto: CreateFeatureFlagDto, operator: string): Promise<FeatureFlagItem> {
    const exists = await this.prisma.featureFlag.findFirst({ where: { flagKey: dto.flagKey } });
    if (exists) {
      throw AppException.conflict('开关标识已存在');
    }
    const row = await this.prisma.featureFlag.create({
      data: {
        flagKey: dto.flagKey,
        name: dto.name,
        description: dto.description ?? null,
        enabled: dto.enabled ?? 0,
        updatedBy: operator,
      },
    });
    return this.toItem(row);
  }

  /** 编辑名称/说明。 */
  async update(id: number, dto: UpdateFeatureFlagDto, operator: string): Promise<FeatureFlagItem> {
    const row = await this.prisma.featureFlag.findUnique({ where: { id: BigInt(id) } });
    if (!row) {
      throw AppException.notFound('功能开关不存在');
    }
    recordBefore({ name: row.name, description: row.description, enabled: row.enabled });
    const updated = await this.prisma.featureFlag.update({
      where: { id: BigInt(id) },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        updatedBy: operator,
      },
    });
    recordAfter({ name: updated.name, description: updated.description, enabled: updated.enabled });
    return this.toItem(updated);
  }

  /** 切换启用状态。 */
  async setEnabled(id: number, enabled: number, operator: string): Promise<FeatureFlagItem> {
    const row = await this.prisma.featureFlag.findUnique({ where: { id: BigInt(id) } });
    if (!row) {
      throw AppException.notFound('功能开关不存在');
    }
    recordBefore({ name: row.name, enabled: row.enabled });
    const updated = await this.prisma.featureFlag.update({
      where: { id: BigInt(id) },
      data: { enabled, updatedBy: operator },
    });
    recordAfter({ name: updated.name, enabled: updated.enabled });
    return this.toItem(updated);
  }

  /** 删除开关。 */
  async remove(id: number): Promise<void> {
    const row = await this.prisma.featureFlag.findUnique({ where: { id: BigInt(id) } });
    if (!row) {
      throw AppException.notFound('功能开关不存在');
    }
    await this.prisma.featureFlag.delete({ where: { id: BigInt(id) } });
  }

  /** 业务侧判断开关是否开启（不存在按关闭处理，fail-closed）。 */
  async isEnabled(flagKey: string): Promise<boolean> {
    const row = await this.prisma.featureFlag.findFirst({ where: { flagKey } });
    return row?.enabled === 1;
  }
}
