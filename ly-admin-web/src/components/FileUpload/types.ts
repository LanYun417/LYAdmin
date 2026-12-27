import type { FileItem } from '@/types/api';

export type UploadFiles = (files: File[], biz?: { bizType?: string; bizId?: number }) => Promise<FileItem[]>;

export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
export const FILE_EXTENSIONS = [...IMAGE_EXTENSIONS, '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.zip'];

/** 仅给用户即时反馈。最终的格式、文件内容、限额和归属由服务端核验。 */
export function validateFiles(files: File[], accept: string[], maxBytes: number, remaining: number): string {
  if (!files.length) return '请选择文件';
  if (files.length > remaining) return '本次最多可选择 ' + Math.max(0, remaining) + ' 个文件';
  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (!accept.some((ext) => lower.endsWith(ext.toLowerCase()))) return '不支持该文件类型，' + file.name;
    if (file.size === 0) return '文件内容为空，' + file.name;
    if (file.size > maxBytes) return '单个文件不能超过 ' + +(maxBytes / 1024 ** 2).toFixed(2) + ' MB';
  }
  return '';
}
