interface Entry<T> {
  expiresAt: number;
  result: Promise<T>;
}

/** 有界的进程内查询缓存。相同请求共享正在执行的查询，失败立即释放，过期后重新计算。 */
export class AsyncCache<T> {
  private readonly entries = new Map<string, Entry<T>>();

  constructor(
    private readonly ttlMs: number,
    private readonly capacity: number,
  ) {}

  get(key: string, load: () => Promise<T>): Promise<T> {
    const hit = this.entries.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.result;
    this.entries.delete(key);
    if (this.entries.size >= this.capacity) {
      const first = this.entries.keys().next();
      if (!first.done) this.entries.delete(first.value);
    }
    const result = Promise.resolve().then(load);
    const entry = { result, expiresAt: Date.now() + this.ttlMs };
    this.entries.set(key, entry);
    // 失效后旧查询可能才结束，不能覆盖或移除替代它的新查询。
    void result.catch(() => {
      if (this.entries.get(key) === entry) this.entries.delete(key);
    });
    return result;
  }

  invalidatePrefix(prefix: string): void {
    for (const key of this.entries.keys()) {
      if (key.startsWith(prefix)) this.entries.delete(key);
    }
  }
}
