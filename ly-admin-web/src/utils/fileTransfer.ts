/** 分片/整包使用独立超时。默认网络超时 15 秒不足以传完 1 Mbps 下的 5 MiB 分片。 */
export const FILE_TRANSFER_TIMEOUT = 240_000;

/** 独立于 Vue 组件的传输退避；只用于同一标识与序号的分片或只读下载。 */
export async function transferWithRetry<T>(send: () => Promise<T>, retries: number, signal?: AbortSignal): Promise<T> {
  const limit = Number.isFinite(retries) ? Math.min(5, Math.max(0, Math.floor(retries))) : 0;
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    try {
      return await send();
    } catch (error) {
      const issue = error as { response?: { status?: number; headers?: Record<string, string> } };
      const status = issue?.response?.status;
      const retryAfter = Number(issue?.response?.headers?.['retry-after']);
      if (
        signal?.aborted ||
        attempt >= limit ||
        (status && status < 500 && status !== 408 && status !== 429) ||
        retryAfter > 5
      )
        throw error;
      const wait =
        Math.max(Number.isFinite(retryAfter) ? retryAfter * 1000 : 0, Math.min(2000, 200 * 2 ** attempt)) +
        Math.floor(Math.random() * 150);
      await new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(timer);
          signal?.removeEventListener('abort', done);
          resolve();
        };
        const timer = setTimeout(done, wait);
        signal?.addEventListener('abort', done, { once: true });
      });
    }
  }
}
