import { describe, expect, it, vi } from 'vitest';
import { AuthCacheService } from '../src/common/auth/auth-cache.service.js';
import { DataScopeService } from '../src/common/auth/data-scope.service.js';
import { HttpLogQueueService } from '../src/common/log/http-log-queue.service.js';
import { tenantId, withinTenant } from '../src/common/tenant/tenant-context.js';
import { DataScope } from '../src/common/config/constants.js';
import { config } from '../src/common/config/config.js';

/** 构造一条满足 createMany 形状的访问日志（仅测试用，字段值不参与断言）。 */
function httpLogRecord() {
  return {
    time: new Date(),
    method: 'GET',
    url: '/api/test',
    statusCode: 200,
    duration: 1,
    ip: null,
    userAgent: null,
    userId: 1n,
    username: 'admin',
    deptId: 0n,
    deptName: null,
    query: {},
    reqBody: null,
    resBody: null,
  };
}

describe('HttpLogQueueService', () => {
  it('多家企业同时写入时限制并发并保留各自的上下文', async () => {
    const seen: bigint[] = [];
    let active = 0,
      peak = 0;
    const createMany = async () => {
      peak = Math.max(peak, ++active);
      await new Promise<void>((resolve) => setImmediate(resolve));
      seen.push(tenantId());
      active--;
    };
    const service = new HttpLogQueueService({ httpLog: { createMany } } as never, { written: vi.fn() } as never);
    const ids = [1n, 2n, 3n, 4n, 5n, 6n];
    for (const id of ids)
      await withinTenant({ id, code: String(id), name: 'test', epoch: '1', features: [] }, () =>
        service.enqueue(httpLogRecord()),
      );
    await service.onModuleDestroy();
    expect(peak).toBe(config.db.connectionLimit >= 4 ? 2 : 1);
    expect(new Set(seen)).toEqual(new Set(ids));
  });
  it('数据库慢时每批最多写 50 条，队列满后保留最新记录并在退出时排空', async () => {
    const original = config.log.httpQueueMaxSize;
    Object.assign(config.log, { httpQueueMaxSize: 51 });
    try {
      const batches: number[][] = [];
      const createMany = async ({ data }: { data: { duration: number }[] }) => {
        batches.push(data.map((r) => r.duration));
        return { count: data.length };
      };
      const service = new HttpLogQueueService({ httpLog: { createMany } } as never, { written: vi.fn() } as never);
      for (let i = 0; i < 120; i++) service.enqueue({ ...httpLogRecord(), duration: i });
      await service.onModuleDestroy();
      expect(batches.map((b) => b.length)).toEqual([50, 50, 1]);
      expect(batches[1][0]).toBe(69);
      expect(batches[2]).toEqual([119]);
    } finally {
      Object.assign(config.log, { httpQueueMaxSize: original });
    }
  });
  it('合并多次 enqueue，flush 时一次 createMany 写入', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 2 });
    const written = vi.fn();
    const service = new HttpLogQueueService({ httpLog: { createMany } } as never, { written } as never);

    service.enqueue(httpLogRecord());
    service.enqueue(httpLogRecord());
    expect(createMany).not.toHaveBeenCalled();

    await service.flush();
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany.mock.calls[0][0].data).toHaveLength(2);
    expect(written).toHaveBeenCalledWith('httpLog');

    await service.onModuleDestroy();
  });

  it('达到阈值立即刷盘', async () => {
    const createMany = vi.fn().mockResolvedValue({ count: 50 });
    const service = new HttpLogQueueService({ httpLog: { createMany } } as never, { written: vi.fn() } as never);

    for (let i = 0; i < 50; i += 1) {
      service.enqueue(httpLogRecord());
    }
    // enqueue 内部以 void 触发，等待微任务队列让 createMany 落地
    await Promise.resolve();
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany.mock.calls[0][0].data).toHaveLength(50);

    await service.onModuleDestroy();
  });
});

describe('AuthCacheService 菜单树缓存', () => {
  it('可写入/读取，并在全量 invalidate 后清空', () => {
    const cache = new AuthCacheService();
    const tree = [{ id: 1, parentId: 0, menuName: '首页', menuType: 'C' }] as never;

    cache.setMenuTree('super', tree);
    expect(cache.getMenuTree('super')).toBe(tree);

    cache.invalidate();
    expect(cache.getMenuTree('super')).toBeNull();
  });
});

describe('DataScopeService 部门结构缓存', () => {
  it('仅自定义范围查询关联表，跨企业切换不复用其他企业的部门，授权为空时仅限本人', async () => {
    const user = { userId: 1, username: 'u', roles: ['member'], permissions: [], status: 1, deptId: 2, deptName: null };
    const role = vi
      .fn()
      .mockResolvedValueOnce([{ id: 1n, dataScope: DataScope.ALL }])
      .mockResolvedValueOnce([{ id: 1n, dataScope: DataScope.SELF }])
      .mockResolvedValueOnce([])
      .mockResolvedValue([
        { id: 1n, dataScope: DataScope.CUSTOM },
        { id: 2n, dataScope: DataScope.DEPT_AND_CHILD },
      ]);
    const links = vi.fn().mockResolvedValue([{ deptId: 1n }, { deptId: 2n }]);
    const dept = vi
      .fn()
      .mockResolvedValueOnce([
        { id: 1n, parentId: 0n },
        { id: 2n, parentId: 1n },
        { id: 3n, parentId: 2n },
      ])
      .mockResolvedValueOnce([{ id: 5n, parentId: 0n }]);
    const service = new DataScopeService({
      role: { findMany: role },
      roleDept: { findMany: links },
      dept: { findMany: dept },
    } as never);
    const get = (id: bigint) =>
      withinTenant({ id, code: String(id), name: String(id), features: [], epoch: '1' }, () =>
        service.getDataScope(user),
      );
    const self = { mode: 'self', userId: 1 };
    expect(await get(1n)).toEqual({ mode: 'all' });
    expect(await get(1n)).toEqual(self);
    expect(await get(1n)).toEqual(self);
    expect(links).not.toHaveBeenCalled();
    expect(dept).not.toHaveBeenCalled();
    const scope = await get(1n);
    expect(scope.mode).toBe('dept');
    if (scope.mode === 'dept') expect(scope.deptIds.sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(links).toHaveBeenCalledWith({ where: { roleId: { in: [1n] } }, select: { deptId: true } });
    expect(await get(2n)).toEqual(self);
    expect(dept).toHaveBeenCalledTimes(2);
  });

  it('连续计算只加载一次部门表，invalidate 后重新加载', async () => {
    const deptFindMany = vi.fn().mockResolvedValue([{ id: 1n, parentId: 0n, sort: 0 }]);
    const roleFindMany = vi.fn().mockResolvedValue([{ dataScope: 3, roleDepts: [] }]);
    const service = new DataScopeService({
      dept: { findMany: deptFindMany },
      role: { findMany: roleFindMany },
    } as never);
    const user = {
      userId: 1,
      username: 'u',
      roles: ['r'],
      permissions: [],
      status: 1,
      deptId: 1,
      deptName: null,
      tokenIat: 0,
    } as never;

    await service.getDataScope(user);
    await service.getDataScope(user);
    expect(deptFindMany).toHaveBeenCalledTimes(1);

    service.invalidateDeptCache();
    await service.getDataScope(user);
    expect(deptFindMany).toHaveBeenCalledTimes(2);
  });
});
