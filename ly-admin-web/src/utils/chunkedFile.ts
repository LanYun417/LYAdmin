/**
 * 分片上传的纯逻辑（无框架依赖，可单测）。
 *
 * 与后端契约（ly-admin-api `/files/chunk*`）：
 * - 分片大小 5MB（与 `UPLOAD_CHUNK_SIZE` 默认值一致，末片取余数）；
 * - 上传标识 = 文件「采样哈希」：头 / 中 / 尾各取最多 2MB 拼接后算 SHA-256。
 *   这是**有意的取舍**：10GB 文件先算全量哈希才能秒传，代价不可接受；
 *   真正的秒传发生在合并时（服务端流式全量哈希），采样哈希只做暂存目录名；
 * - 序号从 0 开始，恢复上传前先查 status 对齐已收分片。
 */
import { transferWithRetry } from './fileTransfer';
import type { FileItem } from '@/types/api';

/** 分片大小（字节，与后端 UPLOAD_CHUNK_SIZE 默认值一致）。 */
export const CHUNK_SIZE = 5 * 1024 * 1024;

/** 采样哈希的每段上限（字节）：头 / 中 / 尾各取最多 2MB。 */
export const SAMPLE_SEGMENT_BYTES = 2 * 1024 * 1024;

/** 单个分片及其序号。 */
export interface FileChunk {
  index: number;
  blob: Blob;
  size: number;
}

/** 上传阶段。 */
export type ChunkUploadPhase = 'idle' | 'hashing' | 'uploading' | 'paused' | 'merging' | 'done' | 'error' | 'canceled';

/** 单个文件的上传状态（UI 直接渲染）。 */
export interface ChunkUploadState {
  /** 上传标识（采样哈希，与企业和上传者一起确定服务端暂存目录） */
  identifier: string;
  file: File;
  phase: ChunkUploadPhase;
  /** 已上传分片数 */
  uploadedChunks: number;
  totalChunks: number;
  /** 已上传字节（按实际分片大小累计，包含续传对齐的历史分片） */
  uploadedBytes: number;
  error: string | null;
}

/** 控制器依赖（由调用方注入真实 API，测试传假实现）。 */
export interface ChunkUploadDeps {
  uploadChunk: (input: {
    file: Blob;
    identifier: string;
    chunkIndex: number;
    totalChunks: number;
    filename: string;
    totalSize: number;
    signal?: AbortSignal;
  }) => Promise<{ received: number; uploaded?: number[] }>;
  status: (identifier: string, signal?: AbortSignal) => Promise<{ uploaded: number[]; maxTotalSize?: number }>;
  merge: (input: {
    identifier: string;
    totalChunks: number;
    filename: string;
    totalSize: number;
    mimeType?: string;
  }) => Promise<FileItem>;
  cancel: (identifier: string) => Promise<null>;
  /** 状态变更回调（相位 / 进度推进时触发）。 */
  onState?: (state: ChunkUploadState) => void;
  /** 完成回调。 */
  onDone?: (item: FileItem) => void;
  /** 失败回调（相位进入 error 时调用一次）。 */
  onError?: (message: string) => void;
  /** 并发上传数（默认 3，检测到弱网或节省流量时为 1）。 */
  concurrency?: number;
  /** 单分片失败重试次数（默认 2）。 */
  retries?: number;
}

/** 把文件切成「序号 + Blob」列表（末片取余数）。 */
export function splitIntoChunks(file: File | Blob, chunkSize: number = CHUNK_SIZE): FileChunk[] {
  if (chunkSize <= 0) {
    return [{ index: 0, blob: file, size: file.size }];
  }
  const chunks: FileChunk[] = [];
  for (let start = 0, index = 0; start < file.size; start += chunkSize, index += 1) {
    const end = Math.min(start + chunkSize, file.size);
    chunks.push({ index, blob: file.slice(start, end), size: end - start });
  }
  return chunks;
}

/**
 * 采样哈希：头 / 中 / 尾各取最多 `SAMPLE_SEGMENT_BYTES` 拼接后算 SHA-256。
 * 小文件（≤ 单段容量）只取一次全量；三段重叠时哈希结果依然确定（只是多算了重复字节），
 * 换取「中小文件绝不漏采中段」的简单正确性。
 */
export async function sampledFileHash(file: File | Blob): Promise<string> {
  const size = file.size;
  const starts = [
    0,
    Math.max(0, Math.floor((size - SAMPLE_SEGMENT_BYTES) / 2)),
    Math.max(0, size - SAMPLE_SEGMENT_BYTES),
  ];
  const parts: Blob[] = [];
  for (const start of new Set(starts)) {
    const end = Math.min(start + SAMPLE_SEGMENT_BYTES, size);
    if (end > start) {
      parts.push(file.slice(start, end));
    }
  }
  const buffer = await new Blob(parts).arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/** 进度百分比（0-100 整数）。 */
export function uploadPercent(state: ChunkUploadState): number {
  if (state.totalChunks === 0) {
    return 0;
  }
  return Math.min(100, Math.round((state.uploadedChunks / state.totalChunks) * 100));
}

/** 人类可读的文件大小。 */
export function formatChunkFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}

/**
 * 单个文件的分片上传控制器（状态机 + 并发 + 重试 + 暂停/恢复/取消）。
 *
 * 用法：UI 每选一个大文件就 new 一个，调 start()；按钮绑 pause/resume/cancel。
 * 所有网络调用走注入的 deps，因此测试可以用假 API 完整驱动。
 */
export class ChunkUploadController {
  /** 已上传序号集合（进度与续传对齐的唯一事实来源）。 */
  private readonly marked = new Set<number>();
  /** 每次恢复都分配新的信号。旧请求即使忽略 abort 并晚到，也不能推进新一轮状态。 */
  private run?: AbortController;
  private readonly deps: ChunkUploadDeps & { concurrency: number; retries: number };
  private readonly chunks: FileChunk[];

  readonly state: ChunkUploadState;

  constructor(file: File, deps: ChunkUploadDeps) {
    const connection = (
      globalThis.navigator as
        (Navigator & { connection?: { saveData?: boolean; effectiveType?: string; downlink?: number } }) | undefined
    )?.connection;
    const slow =
      connection?.saveData ||
      ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '') ||
      (connection?.downlink ?? Infinity) < 2;
    const concurrency = deps.concurrency ?? (slow ? 1 : 3);
    this.deps = {
      ...deps,
      concurrency: Number.isFinite(concurrency) ? Math.max(1, Math.floor(concurrency)) : 1,
      retries: deps.retries ?? 2,
    };
    this.chunks = splitIntoChunks(file);
    this.state = {
      identifier: '',
      file,
      phase: 'idle',
      uploadedChunks: 0,
      totalChunks: this.chunks.length,
      uploadedBytes: 0,
      error: null,
    };
  }

  /** 开始上传（哈希 → 续传对齐 → 并发上传 → 合并）。 */
  async start(): Promise<void> {
    if (!['idle', 'paused', 'error'].includes(this.state.phase)) return;
    const run = new AbortController();
    this.run = run;
    const { signal } = run;
    this.state.error = null;
    try {
      this.setPhase('hashing');
      const identifier = this.state.identifier || (await sampledFileHash(this.state.file));
      if (signal.aborted) return;
      this.state.identifier = identifier;
      const { uploaded, maxTotalSize } = await this.deps.status(identifier, signal);
      if (signal.aborted) return;
      if (maxTotalSize !== undefined && this.state.file.size > maxTotalSize) {
        throw new Error(`文件超过分片上传上限（${maxTotalSize.toLocaleString()} 字节）`);
      }
      // 暂停期间服务端可能已经清理过期分片，进度以本次查询为准。
      this.resetProgress();
      for (const index of uploaded) this.markUploaded(index, false);
      if (this.marked.size < this.chunks.length) {
        this.setPhase('uploading');
        await this.uploadPending(signal);
      }
      if (!signal.aborted) await this.runMerge();
    } catch (error) {
      if (signal.aborted) return;
      run.abort();
      this.fail(error);
    } finally {
      if (this.run === run) this.run = undefined;
    }
  }

  pause(): void {
    if (this.state.phase !== 'uploading') return;
    this.run?.abort();
    this.setPhase('paused');
  }

  async resume(): Promise<void> {
    if (this.state.phase === 'paused') await this.start();
  }

  async cancel(options: { localOnly?: boolean } = {}): Promise<void> {
    // 已提交的合并可能已经写入数据库，不显示虚假的取消成功。
    if (this.state.phase === 'merging' || this.state.phase === 'canceled') return;
    this.run?.abort();
    if (this.state.phase !== 'done') {
      this.resetProgress();
      this.setPhase('canceled');
    }
    // 会话结束时只能本地中止，不能用新账号清理同标识的分片。
    if (!options.localOnly && this.state.identifier)
      await this.deps.cancel(this.state.identifier).catch(() => undefined);
  }

  private async uploadPending(signal: AbortSignal): Promise<void> {
    const pending = this.chunks.filter((chunk) => !this.marked.has(chunk.index));
    let cursor = 0;
    const worker = async () => {
      while (!signal.aborted && cursor < pending.length) {
        const chunk = pending[cursor++];
        const ack = await transferWithRetry(
          () =>
            this.deps.uploadChunk({
              file: chunk.blob,
              identifier: this.state.identifier,
              chunkIndex: chunk.index,
              totalChunks: this.state.totalChunks,
              filename: this.state.file.name,
              totalSize: this.state.file.size,
              signal,
            }),
          this.deps.retries,
          signal,
        );
        if (signal.aborted) return;
        if (ack.received !== chunk.index) throw new Error('服务端确认的分片序号与请求不一致');
        this.markUploaded(chunk.index);
      }
    };
    await Promise.all(Array.from({ length: Math.min(pending.length, this.deps.concurrency) }, worker));
  }

  /** 合并 → 完成（秒传命中由服务端判定并返回既有记录）。 */
  private async runMerge(): Promise<void> {
    this.setPhase('merging');
    const item = await this.deps.merge({
      identifier: this.state.identifier,
      totalChunks: this.state.totalChunks,
      filename: this.state.file.name,
      totalSize: this.state.file.size,
      mimeType: this.state.file.type || undefined,
    });
    this.setPhase('done');
    this.deps.onDone?.(item);
  }

  private resetProgress(): void {
    this.marked.clear();
    this.state.uploadedBytes = 0;
    this.state.uploadedChunks = 0;
  }

  /** 每个有效序号只累计一次，续传对齐和正常上传都是线性开销。 */
  private markUploaded(index: number, notify = true): void {
    const chunk = this.chunks[index];
    if (!chunk || this.marked.has(index)) return;
    this.marked.add(index);
    this.state.uploadedChunks = this.marked.size;
    this.state.uploadedBytes += chunk.size;
    if (notify) this.deps.onState?.({ ...this.state });
  }

  private setPhase(phase: ChunkUploadPhase): void {
    this.state.phase = phase;
    this.deps.onState?.({ ...this.state });
  }

  private fail(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    this.state.error = message;
    this.setPhase('error');
    this.deps.onError?.(message);
  }
}
