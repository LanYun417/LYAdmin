/**
 * storage 工具测试。
 *
 * 锁死七条规则：
 * 1. JSON 透明存取（对象/数组/字符串/数字/布尔/null）；
 * 2. 不存在 → fallback；
 * 3. 脏数据（非法 JSON）→ fallback 不上抛；
 * 4. TTL：过期返回 fallback 且顺手清理；
 * 5. clearByPrefix 只清指定前缀；
 * 6. 历史裸值（非 envelope 格式）兼容读取；
 * 7. localStorage 抛错时降级内存（会话内仍可用）。
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

/**
 * storage 有**模块级状态**（降级标志、降级内存 Map）——跨用例残留会
 * 互相污染（如降级用例写入的内存在下一用例仍可读）。故每个用例都
 * resetModules + 重新 import，拿到干净的模块实例。
 */
let storage: typeof import('@/utils/storage').storage;

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  vi.restoreAllMocks();
  storage = (await import('@/utils/storage')).storage;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('storage get/set', () => {
  it('JSON 透明存取：对象/数组/字符串/数字/布尔/null', () => {
    storage.set('obj', { a: 1, b: [2, 3] });
    storage.set('arr', [1, 'x', false]);
    storage.set('str', 'hello');
    storage.set('num', 42);
    storage.set('bool', true);
    storage.set('null', null);

    expect(storage.get('obj', null)).toEqual({ a: 1, b: [2, 3] });
    expect(storage.get('arr', null)).toEqual([1, 'x', false]);
    expect(storage.get('str', '')).toBe('hello');
    expect(storage.get('num', 0)).toBe(42);
    expect(storage.get('bool', false)).toBe(true);
    expect(storage.get('null', 'fallback')).toBe(null);
  });

  it('key 自动加前缀（不污染其它站点的同名键）', () => {
    storage.set('foo', 1);
    expect(localStorage.getItem('ly_admin_foo')).not.toBeNull();
    expect(localStorage.getItem('foo')).toBeNull();
  });

  it('不存在 → fallback', () => {
    expect(storage.get('missing', { d: 1 })).toEqual({ d: 1 });
    expect(storage.get('missing2', 'x')).toBe('x');
  });

  it('remove 后再 get 回 fallback', () => {
    storage.set('k', 'v');
    storage.remove('k');
    expect(storage.get('k', 'fallback')).toBe('fallback');
  });
});

describe('脏数据容错', () => {
  it('非法 JSON → fallback 不上抛', () => {
    localStorage.setItem('ly_admin_dirty', '{not json');
    expect(storage.get('dirty', 'fallback')).toBe('fallback');
  });

  it('历史裸值（非 envelope）兼容读取', () => {
    // 模拟旧代码直接写入的裸 JSON
    localStorage.setItem('ly_admin_legacy', JSON.stringify({ a: 1 }));
    expect(storage.get('legacy', null)).toEqual({ a: 1 });
  });
});

describe('TTL', () => {
  it('未过期正常返回', () => {
    storage.set('ttl', 'v', { ttl: 60_000 });
    expect(storage.get('ttl', 'x')).toBe('v');
  });

  it('已过期返回 fallback 并顺手清理键', () => {
    storage.set('ttl', 'v', { ttl: 60_000 });
    // 时钟拨到写入 61 秒后，越过 TTL
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000);
    expect(storage.get('ttl', 'expired')).toBe('expired');
    expect(localStorage.getItem('ly_admin_ttl')).toBeNull();
  });
});

describe('clearByPrefix', () => {
  it('只清指定前缀的键，返回清理数量', () => {
    storage.set('a', 1);
    storage.set('b', 2);
    localStorage.setItem('other_key', '3'); // 非本封装写入

    const removed = storage.clearByPrefix('ly_admin_');
    expect(removed).toBe(2);
    expect(localStorage.getItem('ly_admin_a')).toBeNull();
    expect(localStorage.getItem('ly_admin_b')).toBeNull();
    expect(localStorage.getItem('other_key')).toBe('3'); // 不动他人数据
  });
});

describe('登出清理的保留清单', () => {
  it('默认保留主题偏好（ly_admin_theme），其余 ly_admin_ 键清掉', () => {
    storage.set('token', 'x');
    storage.set('columns:user', { a: true });
    localStorage.setItem('ly_admin_theme', 'dark'); // VueUse useDark 写入
    localStorage.setItem('ly_admin_user', '{"n":1}'); // pinia persist 写入

    const removed = storage.clearByPrefix();
    expect(removed).toBe(3); // token + columns:user + user
    expect(localStorage.getItem('ly_admin_theme')).toBe('dark'); // 主题保留
    expect(localStorage.getItem('ly_admin_token')).toBeNull();
    expect(localStorage.getItem('ly_admin_columns:user')).toBeNull();
    expect(localStorage.getItem('ly_admin_user')).toBeNull();
  });

  it('显式 exclude 覆盖默认清单（需要连主题一起清的场景）', () => {
    storage.set('token', 'x');
    localStorage.setItem('ly_admin_theme', 'dark');
    storage.clearByPrefix('ly_admin_', []);
    expect(localStorage.getItem('ly_admin_theme')).toBeNull();
    expect(localStorage.getItem('ly_admin_token')).toBeNull();
  });
});

describe('降级（隐私模式 / 存储溢出）', () => {
  it('setItem 抛错时降级内存：会话内仍可读写', () => {
    // 模拟隐私模式：所有写操作抛错
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    // 首次 setItem 会因探针失败进入降级（内部只告警一次）
    storage.set('k', 'v');
    // 探测也走 setItem → 同样抛错 → 继续降级
    expect(storage.get('k', 'fallback')).toBe('v');

    setSpy.mockRestore();
  });

  it('getItem 抛错时返回 fallback（不炸业务）', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(storage.get('k', 'fallback')).toBe('fallback');
    spy.mockRestore();
  });
});
