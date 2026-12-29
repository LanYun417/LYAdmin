import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { service } from '@/api/request';
import { uploadChunkApi } from '@/api/file';
import { downloadFileResumable } from '@/utils/download';
import { FILE_TRANSFER_TIMEOUT, transferWithRetry } from '@/utils/fileTransfer';

vi.mock('@/utils/element', () => ({ ElMessage: { error: vi.fn() } }));

const adapter = service.defaults.adapter;
const download = vi.fn(() => 'blob:test');
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL = download;
      static override revokeObjectURL = vi.fn();
    },
  );
});
afterEach(() => {
  service.defaults.adapter = adapter;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('文件传输', () => {
  it('分片的暂停信号与独立超时实际到达 axios 适配器', async () => {
    const { signal } = new AbortController();
    service.defaults.adapter = async (config) => {
      expect(config.signal).toBe(signal);
      expect(config.params).toEqual({ ack: '1' });
      expect(config.timeout).toBe(FILE_TRANSFER_TIMEOUT);
      return {
        config,
        status: 200,
        statusText: 'OK',
        headers: {},
        data: { code: 200, data: { received: 1 } },
      };
    };
    const result = await uploadChunkApi({
      identifier: 'example',
      file: new Blob(['x']),
      filename: 'x.txt',
      chunkIndex: 1,
      totalSize: 2,
      totalChunks: 2,
      signal,
    });
    expect(result.received).toBe(1);
  });
  it('Range 请求透传状态与响应头，首段完成后只下载剩余的部分', async () => {
    const ranges: unknown[] = [];
    service.defaults.adapter = async (config) => {
      ranges.push(config.headers.get('Range'));
      const first = ranges.length === 1;
      return {
        config,
        status: 206,
        statusText: 'Partial Content',
        headers: { 'content-range': first ? 'bytes 0-2/5' : 'bytes 3-4/5' },
        data: new Blob([first ? 'abc' : 'de']),
      };
    };
    const onProgress = vi.fn();
    await downloadFileResumable(1, 'a.txt', { partSize: 3, onProgress });
    expect(ranges).toEqual(['bytes=0-2', 'bytes=3-4']);
    expect(onProgress.mock.calls).toEqual([
      [3, 5],
      [5, 5],
    ]);
    expect(download).toHaveBeenCalledWith(expect.objectContaining({ size: 5 }));
  });
  it('不支持 Range 时复用 200 的完整文件，避免重新下载', async () => {
    const data = new Blob(['abc']);
    const send = vi.fn(async (config) => ({ config, status: 200, statusText: 'OK', headers: {}, data }));
    service.defaults.adapter = send;
    await downloadFileResumable(1, 'a.txt');
    expect(send).toHaveBeenCalledOnce();
    expect(download).toHaveBeenCalledWith(data);
  });
  it('收到错误分段时不会拼接或保存损坏文件', async () => {
    service.defaults.adapter = async (config) => ({
      config,
      status: 206,
      statusText: 'Partial Content',
      headers: { 'content-range': 'bytes 2-3/4' },
      data: new Blob(['ab']),
    });
    await expect(downloadFileResumable(1, 'a.txt', { partSize: 2 })).rejects.toThrow('下载分段');
    expect(download).not.toHaveBeenCalled();
  });
  it.each([Infinity, NaN, -1])('非法重试次数 %s 不会触发重复发送', async (retries) => {
    const send = vi.fn().mockRejectedValue(new Error('failed'));
    await expect(transferWithRetry(send, retries)).rejects.toThrow('failed');
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('确定的业务错误不会重试，过载退避期间可取消', async () => {
    const bad = vi.fn().mockRejectedValue({ response: { status: 400 } });
    await expect(transferWithRetry(bad, 2)).rejects.toBeTruthy();
    expect(bad).toHaveBeenCalledOnce();
    const busy = vi.fn().mockRejectedValue({ response: { status: 503, headers: { 'retry-after': '1' } } });
    const abort = new AbortController();
    const pending = transferWithRetry(busy, 2, abort.signal);
    await vi.advanceTimersByTimeAsync(950);
    expect(busy).toHaveBeenCalledOnce();
    abort.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(busy).toHaveBeenCalledOnce();
  });
});
