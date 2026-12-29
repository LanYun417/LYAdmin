import { Blob, File } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ChunkUploadDialog from '@/views/files/components/ChunkUploadDialog.vue';
import { cancelChunksApi, chunkStatusApi, mergeChunksApi, uploadChunkApi } from '@/api/file';
import { clearSession, setSessionKey } from '@/utils/auth';

vi.mock('@/utils/element', () => ({ ElMessage: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/api/file', () => ({
  uploadChunkApi: vi.fn(),
  mergeChunksApi: vi.fn(),
  chunkStatusApi: vi.fn(async () => ({ uploaded: [] })),
  cancelChunksApi: vi.fn(async () => null),
}));

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each(['换号', '退出', '卸载'])('%s时中止当前传输并清空等待队列，旧响应不会触发合并', async (action) => {
  vi.stubGlobal('crypto', webcrypto);
  vi.stubGlobal('Blob', Blob);
  setSessionKey('first');
  let finish!: () => void;
  vi.mocked(uploadChunkApi).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ received: 0 });
      }),
  );
  const page = mount(ChunkUploadDialog, {
    props: { modelValue: true },
    global: {
      stubs: { BasicDialog: { template: '<div><slot /></div>' }, ElIcon: true, ElButton: true, ElProgress: true },
    },
  });
  const input = page.get('input[type=file]');
  Object.defineProperty(input.element, 'files', {
    value: [new File(['one'], 'one.txt'), new File(['two'], 'two.txt')],
  });
  await input.trigger('change');
  await vi.waitFor(() => expect(uploadChunkApi).toHaveBeenCalledTimes(1));
  const [request] = vi.mocked(uploadChunkApi).mock.calls[0];
  expect(request.signal?.aborted).toBe(false);
  if (action === '换号') setSessionKey('second');
  else if (action === '退出') clearSession();
  else page.unmount();
  expect(request.signal?.aborted).toBe(true);
  finish();
  await flushPromises();
  expect(mergeChunksApi).not.toHaveBeenCalled();
  expect(cancelChunksApi).not.toHaveBeenCalled();
  expect(chunkStatusApi).toHaveBeenCalledTimes(1);
  expect(uploadChunkApi).toHaveBeenCalledTimes(1);
  expect(page.emitted('uploaded')).toBeUndefined();
  if (action !== '卸载') page.unmount();
});
