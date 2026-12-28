/**
 * 实体变更历史服务。
 * 模块职责：记录与查询「某条记录从 A 改到 B」的字段级历史，供审计追溯。
 *
 * 写入由 OperationLogInterceptor 在操作日志落库时一并触发（复用同一次请求的
 * before/after 快照与 diff），业务服务无需额外埋点；查询走管理端接口。
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { buildPageResult, parsePagination, readString } from '../../common/utils/utils.js';
import type { Prisma } from '../../generated/prisma/client.js';

/** 写入一条实体变更历史的入参。 */
export interface EntityHistoryInput {
  entityType: string;
  entityId: string;
  action: string;
  changes: Record<string, unknown> | null;
  operator?: string | null;
  traceId?: string | null;
}

/** 列表项。 */
export interface EntityHistoryItem {
  id: number;
  entityType: string;
  entityId: string;
  action: string;
  changes: Record<string, unknown> | null;
  operator: string | null;
  traceId: string | null;
  createdAt: Date;
}

@Injectable()
export class EntityHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** 落一条变更历史（拦截器在操作日志落库时调用）。 */
  async record(input: EntityHistoryInput): Promise<void> {
    await this.prisma.entityHistory.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        action: input.action,
        changes: (input.changes ?? undefined) as Prisma.InputJsonValue | undefined,
        operator: input.operator ?? null,
        traceId: input.traceId ?? null,
      },
    });
  }

  /** 分页查询变更历史，支持按实体类型/实体标识/动作/操作人筛选。 */
  async list(
    query: Record<string, unknown>,
  ): Promise<{ list: EntityHistoryItem[]; total: number; page: number; pageSize: number }> {
    const { page, pageSize, offset, limit } = parsePagination(query);
    const entityType = readString(query.entityType);
    const entityId = readString(query.entityId);
    const action = readString(query.action);
    const operator = readString(query.operator);

    const where: Prisma.EntityHistoryWhereInput = {
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId: { contains: entityId } } : {}),
      ...(action ? { action: { contains: action } } : {}),
      ...(operator ? { operator: { contains: operator } } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.entityHistory.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: offset,
        take: limit,
      }),
      this.prisma.entityHistory.count({ where }),
    ]);

    const list: EntityHistoryItem[] = rows.map((row) => ({
      id: Number(row.id),
      entityType: row.entityType,
      entityId: row.entityId,
      action: row.action,
      changes: (row.changes as Record<string, unknown> | null) ?? null,
      operator: row.operator,
      traceId: row.traceId,
      createdAt: row.createdAt,
    }));

    return buildPageResult(list, total, page, pageSize);
  }

  /** 单条历史详情。 */
  async detail(id: number): Promise<EntityHistoryItem | null> {
    const row = await this.prisma.entityHistory.findUnique({ where: { id: BigInt(id) } });
    if (!row) {
      return null;
    }
    return {
      id: Number(row.id),
      entityType: row.entityType,
      entityId: row.entityId,
      action: row.action,
      changes: (row.changes as Record<string, unknown> | null) ?? null,
      operator: row.operator,
      traceId: row.traceId,
      createdAt: row.createdAt,
    };
  }
}
