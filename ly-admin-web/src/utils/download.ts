/**
 * 浏览器端文件下载工具。
 */
import { transferWithRetry } from './fileTransfer';
import { downloadFileRangeApi } from '@/api/file';

/**
 * 触发浏览器下载一个 Blob。
 *
 * 实现方式：基于 Blob 创建临时对象 URL，挂到隐藏的临时 `<a>` 上并触发点击，
 * 下载触发后立即移除 `<a>` 并调用 `URL.revokeObjectURL` 释放对象 URL，
 * 避免内存泄漏（对象 URL 会一直占用内存直到被显式释放）。
 *
 * @param blob 待下载的二进制内容
 * @param filename 下载文件名（建议包含扩展名）
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // 延迟释放对象 URL：若在 click() 后立即 revoke，部分浏览器会判定下载被取消
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 分片（Range）下载：首段读取总大小 → 分段拉取（失败可重试同段）→ Blob 组装落盘。
 *
 * 说明：
 * - 服务端下载基于 Express `res.download`（send 库），原生支持 Range，
 *   e2e 已验证 206 + Content-Range（见 files-chunk.e2e-spec.ts）；
 * - 每段失败自动重试同一区间（断点续传语义），重试耗尽才整体报错；
 * - 已完成的段由浏览器 Blob 保存，拼装文件时仍需考虑大文件的内存上限。
 * - 服务端不支持 Range 时直接使用返回的 200 全量响应。
 *
 * @param id 文件 id
 * @param filename 落盘文件名
 * @param options.partSize 分段大小（默认 4 MiB）
 * @param options.onProgress 进度回调（已加载字节 / 总字节）
 * @param options.signal 外部中断信号
 */
export async function downloadFileResumable(
  id: number,
  filename: string,
  options: {
    partSize?: number;
    onProgress?: (loaded: number, total: number) => void;
    signal?: AbortSignal;
  } = {},
): Promise<void> {
  const partSize = options.partSize ?? 4 * 1024 * 1024;
  if (!Number.isSafeInteger(partSize) || partSize < 1) throw new RangeError('分段大小必须为正整数');
  const parts: Blob[] = [];
  let loaded = 0;
  let total: number | undefined;
  // 首段同时得到总大小。小文件一次请求即完成，避免先下载 1 字节再重复请求整个文件。
  while (total === undefined || loaded < total) {
    const end = Math.min(loaded + partSize, total ?? Infinity) - 1;
    const response = await transferWithRetry(
      () => downloadFileRangeApi(id, `bytes=${loaded}-${end}`, options.signal),
      2,
      options.signal,
    );
    options.signal?.throwIfAborted();
    if (response.status === 200) {
      downloadBlob(response.data, filename);
      options.onProgress?.(response.data.size, response.data.size);
      return;
    }
    const range = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(String(response.headers['content-range'] ?? ''));
    const size = Number(range?.[3]);
    if (
      response.status !== 206 ||
      !range ||
      !Number.isSafeInteger(size) ||
      size <= loaded ||
      (total !== undefined && total !== size) ||
      Number(range[1]) !== loaded ||
      Number(range[2]) !== Math.min(end, size - 1) ||
      response.data.size !== Number(range[2]) - loaded + 1
    ) {
      throw new Error('下载分段与请求不一致，请重新下载');
    }
    total = size;
    parts.push(response.data);
    loaded += response.data.size;
    options.onProgress?.(loaded, total);
  }
  downloadBlob(parts.length === 1 ? parts[0] : new Blob(parts), filename);
}
