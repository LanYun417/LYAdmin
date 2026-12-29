import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthCacheService } from '../src/common/auth/auth-cache.service.js';
import { MenuService } from '../src/modules/menu/menu.service.js';
import { AsyncCache } from '../src/common/utils/async-cache.js';
import { tenantId, withinTenant } from '../src/common/tenant/tenant-context.js';
import { forEachWorkspace } from '../src/common/tenant/tenant-directory.service.js';
import { DashboardService } from '../src/modules/dashboard/dashboard.service.js';
import { LogsService } from '../src/modules/logs/logs.service.js';
import type { AuthContext } from '../src/common/types.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

const scope = (id: bigint, epoch = '1.1') => ({ id, code: String(id), name: String(id), epoch, features: ['logs'] });
afterEach(() => {
  vi.useRealTimers();
});

describe('聚合查询缓存', () => {
  it('共享进行中的查询，失败允许重试，旧请求不能清掉替代条目', async () => {
    const cache = new AsyncCache<number>(1000, 2);
    let fail!: (error: Error) => void;
    const stale = new Promise<number>((_, reject) => {
      fail = reject;
    });
    const load = vi.fn(() => stale);
    const old = cache.get('a', load);
    expect(cache.get('a', load)).toBe(old);
    cache.invalidatePrefix('a');
    const current = cache.get('a', async () => 2);
    fail(new Error('old'));
    await expect(old).rejects.toThrow('old');
    expect(load).toHaveBeenCalledTimes(1);
    expect(cache.get('a', load)).toBe(current);
    await expect(
      cache.get('b', async () => {
        throw new Error('temporary');
      }),
    ).rejects.toThrow('temporary');
    expect(await cache.get('b', async () => 3)).toBe(3);
    await cache.get('c', async () => 4);
    expect(await cache.get('a', async () => 5)).toBe(5);
  });

  it('查询耗时超过 TTL 也不重复发起，完成后再过期', async () => {
    vi.useFakeTimers();
    const cache = new AsyncCache<number>(100, 2);
    const pending = cache.get('a', async () => 1);
    vi.advanceTimersByTime(200);
    expect(cache.get('a', async () => 2)).toBe(pending);
    await pending;
    expect(cache.get('a', async () => 2)).toBe(pending);
    vi.advanceTimersByTime(101);
    expect(await cache.get('a', async () => 3)).toBe(3);
  });

  it('同企业同版本只合并同时到达的鉴权读取，完成即释放', async () => {
    const auth = new AuthCacheService();
    const load = vi.fn(async () => ({ userId: 1, username: String(tenantId()) }) as AuthContext);
    const read = (id: bigint, epoch = '1.1') => withinTenant(scope(id, epoch), () => auth.loadUser(1, load));
    const values = await Promise.all([read(1n), read(1n), read(2n), read(1n, '1.2')]);
    expect(values.map((v) => v?.username)).toEqual(['1', '1', '2', '1']);
    expect(load).toHaveBeenCalledTimes(3);
    await read(1n);
    expect(load).toHaveBeenCalledTimes(4);
  });

  it('并发变更权限不允许旧缓存重新生效，查询失败可重试', async () => {
    const auth = new AuthCacheService();
    let finish!: (v: AuthContext) => void;
    const pending = auth.loadUser(
      1,
      () =>
        new Promise<AuthContext>((resolve) => {
          finish = resolve;
        }),
    );
    await Promise.resolve();
    auth.invalidate(1);
    const fresh = { userId: 1, username: 'new' } as AuthContext;
    await auth.loadUser(1, async () => fresh);
    finish({ userId: 1, username: 'old' } as AuthContext);
    await pending;
    expect(auth.get(1)).toBe(fresh);
    const oldMenu = auth.loadMenuTree('staff||u1', async () => []);
    auth.invalidate(1);
    await oldMenu;
    expect(auth.getMenuTree('staff||u1')).toBeNull();
    await expect(
      auth.loadUser(2, async () => {
        throw Error('unavailable');
      }),
    ).rejects.toThrow('unavailable');
    expect(await auth.loadUser(2, async () => null)).toBeNull();
  });

  it('首页登录趋势和活跃趋势共用一次 SQL，按天数、企业、配置版本和日期隔离', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 10, 23, 59, 58));
    const query = vi.fn(async () => [{ day: '2026-06-10', total: tenantId() + 5n, active: tenantId() }]);
    const service = new DashboardService({ $queryRaw: query } as unknown as PrismaService);
    const [a, b] = await Promise.all(
      [1n, 2n].map((id) =>
        withinTenant(scope(id), () => Promise.all([service.getLoginTrend(), service.getActiveUserTrend()])),
      ),
    );
    expect(query).toHaveBeenCalledTimes(2);
    expect(a.map((x) => x.counts.at(-1))).toEqual([6, 1]);
    expect(b.map((x) => x.counts.at(-1))).toEqual([7, 2]);
    await withinTenant(scope(1n), () => service.getLoginTrend(30));
    await withinTenant(scope(1n, '1.2'), () => service.getLoginTrend());
    await service.getLoginTrend();
    expect(query).toHaveBeenCalledTimes(5);
    vi.advanceTimersByTime(3000);
    const nextDay = await withinTenant(scope(1n), () => service.getLoginTrend());
    expect(nextDay.counts.at(-1)).toBe(0);
    expect(query).toHaveBeenCalledTimes(6);
    vi.advanceTimersByTime(10_001);
    await withinTenant(scope(1n), () => service.getLoginTrend());
    expect(query).toHaveBeenCalledTimes(7);
  });

  it('部分趋势查询失败时保留同批其他统计，重试只需重新查询失败项', async () => {
    const query = vi.fn(async () => []);
    const service = new DashboardService({ $queryRaw: query } as unknown as PrismaService);
    vi.spyOn(service, 'getRequestTrend').mockRejectedValueOnce(new Error('temporary'));
    const partial = await service.getTrends(7);
    expect(partial.requests).toBeNull();
    expect(partial.active?.dates).toHaveLength(7);
    expect(partial.logins?.dates).toHaveLength(7);
    expect(query).toHaveBeenCalledTimes(1);
    const full = await service.getTrends(7);
    expect(full.requests?.dates).toHaveLength(7);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('企业菜单复用本次鉴权结果，单独授权和不同企业的菜单缓存各自独立', async () => {
    const findMany = vi.fn(async () => []);
    const menus = new MenuService({ menu: { findMany } } as unknown as PrismaService, new AuthCacheService());
    const get = (company: bigint, user: number, id: number, hasOverride: boolean) =>
      withinTenant(scope(company), () =>
        menus.getMenusForUser(user, ['staff'], { menuIds: new Set([id]), hasOverride }),
      );
    await get(1n, 2, 10, false);
    await get(1n, 3, 10, false);
    await get(1n, 4, 11, true);
    await get(1n, 5, 12, true);
    await get(2n, 6, 13, false);
    expect(findMany).toHaveBeenCalledTimes(4);
    for (const [i, id] of [10n, 11n, 12n, 13n].entries()) {
      expect(findMany).toHaveBeenNthCalledWith(
        i + 1,
        expect.objectContaining({
          where: expect.objectContaining({ OR: expect.arrayContaining([{ id: { in: [id] } }]) }),
        }),
      );
    }
  });

  it('HTTP 总数按企业和条件合并，删除只使本企业失效，第一页不启用事务', async () => {
    const httpLog = {
      count: vi.fn(async () => Number(tenantId())),
      findMany: vi.fn(async () => []),
      deleteMany: vi.fn(),
    };
    const logs = new LogsService({ httpLog } as unknown as PrismaService);
    const list = (id: bigint, page = 1, method = 'GET') =>
      withinTenant(scope(id), () => logs.listHttpLogs({ page, method }));
    const pages = await Promise.all([list(1n), list(1n, 2), list(10n), list(1n, 1, 'POST')]);
    expect(pages).toMatchObject([{ total: 1 }, { total: 1 }, { total: 10 }, { total: 1 }]);
    expect(httpLog.count).toHaveBeenCalledTimes(3);
    await withinTenant(scope(1n), () => logs.clearHttpLogs());
    await list(10n);
    expect(httpLog.count).toHaveBeenCalledTimes(3);
    await list(1n);
    expect(httpLog.count).toHaveBeenCalledTimes(4);
  });
});

describe('分批维护企业', () => {
  it('使用主键续查，跨页不重复，最多并行两个企业且保持独立上下文', async () => {
    const rows = Array.from({ length: 203 }, (_, i) => ({ ...scope(BigInt(i * 2 + 1)), features: 'logs', version: 1 }));
    const findMany = vi.fn(async ({ where, take }) => rows.filter((r) => r.id > where.id.gt).slice(0, take));
    const db = { tenant: { findMany } } as unknown as PrismaService;
    const seen: bigint[] = [];
    let active = 0;
    let peak = 0;
    const work = async () => {
      const id = tenantId();
      peak = Math.max(peak, ++active);
      await Promise.resolve();
      expect(tenantId()).toBe(id);
      seen.push(id);
      active--;
    };
    await forEachWorkspace(db, work, 2);
    expect(peak).toBe(2);
    expect(seen).toEqual([0n, ...rows.map((r) => r.id)]);
    expect(findMany).toHaveBeenCalledTimes(3);
    await withinTenant(scope(7n), () => forEachWorkspace(db, work, 2));
    expect(seen.at(-1)).toBe(7n);
    expect(findMany).toHaveBeenCalledTimes(3);
  });
});
