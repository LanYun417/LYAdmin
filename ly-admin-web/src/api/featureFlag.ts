/**
 * 功能开关接口。
 */
import { del, get, post, put } from './request';
import type { FeatureFlagCreatePayload, FeatureFlagItem, FeatureFlagUpdatePayload } from '@/types/api';

/** 功能开关列表 */
export function getFeatureFlagListApi(): Promise<FeatureFlagItem[]> {
  return get<FeatureFlagItem[]>('/feature-flags');
}

/** 新建功能开关 */
export function createFeatureFlagApi(data: FeatureFlagCreatePayload): Promise<FeatureFlagItem> {
  return post<FeatureFlagItem>('/feature-flags', data);
}

/** 编辑功能开关 */
export function updateFeatureFlagApi(id: number, data: FeatureFlagUpdatePayload): Promise<FeatureFlagItem> {
  return put<FeatureFlagItem>(`/feature-flags/${id}`, data);
}

/** 切换启用状态 */
export function setFeatureFlagStatusApi(id: number, enabled: number): Promise<FeatureFlagItem> {
  return put<FeatureFlagItem>(`/feature-flags/${id}/status`, { enabled });
}

/** 删除功能开关 */
export function deleteFeatureFlagApi(id: number): Promise<null> {
  return del<null>(`/feature-flags/${id}`);
}
