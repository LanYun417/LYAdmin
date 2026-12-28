/**
 * 数据库备份接口。
 */
import { del, get, post } from './request';
import type { BackupCreateResult, BackupItem, BackupVerifyResult } from '@/types/api';

/** 备份列表 */
export function getBackupListApi(): Promise<BackupItem[]> {
  return get<BackupItem[]>('/backups');
}

/** 立即创建备份 */
export function createBackupApi(): Promise<BackupCreateResult> {
  return post<BackupCreateResult>('/backups');
}

/** 恢复校验 */
export function verifyBackupApi(name: string): Promise<BackupVerifyResult> {
  return post<BackupVerifyResult>(`/backups/${encodeURIComponent(name)}/verify`);
}

/** 删除备份 */
export function deleteBackupApi(name: string): Promise<null> {
  return del<null>(`/backups/${encodeURIComponent(name)}`);
}
