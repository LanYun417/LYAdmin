/**
 * 实体变更历史接口。
 */
import { get } from './request';
import type { EntityHistoryItem, EntityHistoryQuery, PageResult } from '@/types/api';

/** 变更历史分页列表 */
export function getEntityHistoryListApi(params: EntityHistoryQuery): Promise<PageResult<EntityHistoryItem>> {
  return get<PageResult<EntityHistoryItem>>('/entity-histories', params);
}
