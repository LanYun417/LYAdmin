/**
 * localStorage 统一封装。
 * 模块职责：把「JSON 序列化 / 隐私模式容错 / key 前缀 / 过期清理」这些
 * 散落在 auth.ts、useTableColumns、tagsView 三处的通用逻辑收敛到一处。
 *
 * 设计取舍：
 * - **容错降级为内存 Map**：隐私模式 / 存储配额溢出时 localStorage 直接抛错，
 *   这里 catch 住并降级——业务代码照常读写（会话内有效），不会把登录、
 *   列显隐持久化这类流程炸掉。
 * - **key 前缀统一**（默认 `ly_admin_`）：便于整站清理与排查；
 *   `clearByPrefix` 让「登出一键清所有本地状态」成为一行。
 * - **值域默认 JSON**：字符串按 JSON 存取，`get` 时 parse 失败按「不存在」处理
 *  （历史脏数据或被手工篡改时静默降级为 fallback，不向上抛）。
 */

/** 统一 key 前缀。 */
const KEY_PREFIX = 'ly_admin_';

/** 降级用的内存存储（localStorage 不可用时维持会话内可用性）。 */
const memoryStore = new Map<string, string>();

/** localStorage 是否已降级（同一会话只提示一次）。 */
let degraded = false;
let degradedWarned = false;

/**
 * 探测 localStorage 可用性（首次写一个探测键，失败即降级）。
 * 不在模块顶层探测：SSR / 测试环境 construc 时期 document 可能不存在，
 * 且顶层探测会让每个 import 本模块的测试都付出一次探测成本。
 */
function isLocalStorageAvailable(): boolean {
  try {
    const probe = `${KEY_PREFIX}__probe__`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    degraded = false;
    return true;
  } catch {
    degraded = true;
    return false;
  }
}

/** 降级时一次性告警（控制台，不打断业务）。 */
function warnDegraded(): void {
  if (degraded && !degradedWarned) {
    degradedWarned = true;
    console.warn(
      '[storage] localStorage 不可用（隐私模式 / 配额溢出），已降级为内存存储：本次会话内有效，刷新后丢失。',
    );
  }
}

/** 读取原始字符串（不经过 JSON，仅供内部与登出清理用）。 */
function rawGet(key: string): string | null {
  if (typeof localStorage === 'undefined') {
    return memoryStore.get(key) ?? null;
  }
  if (!isLocalStorageAvailable()) {
    return memoryStore.get(key) ?? null;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    degraded = true;
    return memoryStore.get(key) ?? null;
  }
}

/** 写入原始字符串。 */
function rawSet(key: string, value: string): void {
  if (typeof localStorage === 'undefined') {
    memoryStore.set(key, value);
    return;
  }
  if (!isLocalStorageAvailable()) {
    memoryStore.set(key, value);
    warnDegraded();
    return;
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    // 配额溢出：降级内存（保证本次会话功能可用），下次读取走 rawGet 的降级分支
    degraded = true;
    memoryStore.set(key, value);
    warnDegraded();
  }
}

/** 删除键。 */
function rawRemove(key: string): void {
  memoryStore.delete(key);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key);
    } catch {
      degraded = true;
    }
  }
}

/** 包装选项。 */
export interface StorageOptions {
  /** 过期毫秒数（从写入时刻起算），默认不过期 */
  ttl?: number;
}

/** 单条存储结构。 */
interface StorageEnvelope<T> {
  /** 写入时间戳（ms） */
  _t: number;
  /** 过期毫秒数（写入时确定；读取时据此判定，get 无需再传 ttl） */
  _ttl?: number;
  /** 原始值（JSON） */
  v: T;
}

/**
 * 读取（JSON 反序列化）。
 * TTL 在**写入时**确定并随值存储（{@link storageSet} 的 options.tttl），
 * 读取端无需再传参数：过期即返回 fallback 并顺手清理。
 *
 * @param key 键名（自动加前缀）
 * @param fallback 不存在 / 解析失败 / 已过期时的返回值
 * @returns 存储的值，或 fallback
 */
export function storageGet<T>(key: string, fallback: T): T {
  const raw = rawGet(KEY_PREFIX + key);
  if (raw === null) {
    return fallback;
  }
  try {
    const envelope = JSON.parse(raw) as StorageEnvelope<T>;
    // 兼容裸值（非本封装写入的历史数据）：无 _t 字段时视为长期有效
    if (!envelope || typeof envelope !== 'object' || !('_t' in envelope)) {
      return raw === 'null' ? (fallback as T) : (JSON.parse(raw) as T);
    }
    if (envelope._ttl !== undefined && Date.now() - envelope._t > envelope._ttl) {
      // 已过期：顺手清掉，避免无限堆积
      rawRemove(KEY_PREFIX + key);
      return fallback;
    }
    return envelope.v as T;
  } catch {
    // 解析失败（脏数据 / 手工篡改）：返回 fallback 不上抛
    return fallback;
  }
}

/**
 * 写入（JSON 序列化）。
 * @param key 键名（自动加前缀）
 * @param value 任意可 JSON 序列化的值
 * @param options.ttl 过期毫秒数（可选；过期判定见 {@link storageGet}）
 */
export function storageSet<T>(key: string, value: T, options?: StorageOptions): void {
  const envelope: StorageEnvelope<T> = {
    _t: Date.now(),
    v: value,
    ...(options?.ttl !== undefined ? { _ttl: options.ttl } : {}),
  };
  rawSet(KEY_PREFIX + key, JSON.stringify(envelope));
}

/** 删除。 */
export function storageRemove(key: string): void {
  rawRemove(KEY_PREFIX + key);
}

/** 登出清理时**不清**的键前缀（用户级偏好，跟着账号走，不随登出重置）。 */
const LOGOUT_KEEP_PREFIXES = ['ly_admin_theme'];

/**
 * 按前缀批量清理（登出一键清本地状态）。
 *
 * 语义上用于「登出」：默认清 ly_admin_ 前缀，但保留 {@link LOGOUT_KEEP_PREFIXES}
 * 里的用户级偏好（如主题）——同一个人登出再登录，深色模式不该被重置。
 * 需要精确控制时传 exclude 覆盖默认排除清单。
 *
 * @param prefix 键名前缀（完整键前缀；默认清本封装写入的全部键）
 * @param exclude 保留清单（键以这些前缀开头则不清理）；默认 LOGOUT_KEEP_PREFIXES
 * @returns 清理的键数量
 */
export function storageClearByPrefix(
  prefix: string = KEY_PREFIX,
  exclude: readonly string[] = LOGOUT_KEEP_PREFIXES,
): number {
  const shouldRemove = (key: string): boolean =>
    key.startsWith(prefix) && !exclude.some((keep) => key.startsWith(keep));

  if (typeof localStorage === 'undefined') {
    let count = 0;
    for (const key of Array.from(memoryStore.keys())) {
      if (shouldRemove(key)) {
        memoryStore.delete(key);
        count += 1;
      }
    }
    return count;
  }
  let count = 0;
  try {
    const victims: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && shouldRemove(key)) {
        victims.push(key);
      }
    }
    victims.forEach((key) => localStorage.removeItem(key));
    count = victims.length;
  } catch {
    degraded = true;
    return count;
  }
  // 同步清内存（降级态下 localStorage.key 遍历拿不到内存键）
  for (const key of Array.from(memoryStore.keys())) {
    if (shouldRemove(key)) {
      memoryStore.delete(key);
      count += 1;
    }
  }
  return count;
}

/** 统一导出的存储工具（命名空间形式，便于 { storage.get } 点用）。 */
export const storage = {
  get: storageGet,
  set: storageSet,
  remove: storageRemove,
  clearByPrefix: storageClearByPrefix,
  /** 当前是否处于降级态（内存存储） */
  isDegraded: (): boolean => degraded,
  /** 统一 key 前缀（登录清理等场景需要拼自己的键） */
  PREFIX: KEY_PREFIX,
};

export default storage;
