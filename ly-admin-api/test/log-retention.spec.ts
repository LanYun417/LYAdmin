import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tenantId, withinTenant } from '../src/common/tenant/tenant-context.js';
import { config } from '../src/common/config/config.js';
import { LogRetentionService } from '../src/common/log/log-retention.service.js';
import type { FileLoggerService } from '../src/common/log/file-logger.service.js';
import { FILE_LIMIT_KEY, TOTAL_LIMIT_KEY } from '../src/common/log/log-limits.js';
import { ConfigService } from '../src/modules/config/config.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { seedConfig } from '../src/prisma/seed.service.js';

const caps = { ...config.log.maxRows };
const enabled = config.log.retentionEnabled;
const fields = {
  httpLog: 'time',
  loginLog: 'loginAt',
  operationLog: 'createdAt',
  taskLog: 'startedAt',
} as const;
type Table = keyof typeof fields;

/** 依照 Prisma 查询条件在内存执行。日期有意与主键顺序不同，并包含并列时间和主键空洞。 */
function fakeTable(field: string) {
  const recent = new Date();
  const earlier = new Date(recent.getTime() - 1000);
  const rows = [
    { id: 99n, at: earlier, status: 1 },
    { id: 1n, at: recent, status: 1 },
    { id: 20n, at: recent, status: 2 },
    { id: 5n, at: recent, status: 1 },
  ];
  if (field === 'startedAt') rows.push({ id: 50n, at: earlier, status: 0 });
  const findFirst = vi.fn(async ({ where, orderBy, skip, select }) => {
    expect(orderBy).toEqual([{ [field]: 'desc' }, { id: 'desc' }]);
    expect(select).toEqual({ [field]: true, id: true });
    const row = rows
      .filter((r) => r.status !== where?.status?.not)
      .sort((a, b) => b.at.getTime() - a.at.getTime() || Number(b.id - a.id))[skip];
    return row ? { id: row.id, [field]: row.at } : null;
  });
  const findMany = vi.fn(async ({ where, take }) => {
    const matches = rows
      .filter((r) => {
        if (r.status === where.status?.not) return false;
        if (where[field]) return r.at < where[field].lt;
        const [older, sameTime] = where.OR;
        return r.at < older[field].lt || (r.at.getTime() === sameTime[field].getTime() && r.id <= sameTime.id.lte);
      })
      .slice(0, take);
    return matches.map(({ id }) => ({ id }));
  });
  const deleteMany = vi.fn(async ({ where }) => {
    const matches = rows.filter((r) => where.id.in.includes(r.id) && r.status !== where.status?.not);
    for (const row of matches) rows.splice(rows.indexOf(row), 1);
    return { count: matches.length };
  });
  return { rows, findFirst, findMany, deleteMany };
}

function setup() {
  const db = {
    sysConfig: { findFirst: vi.fn().mockResolvedValue(null), findUnique: vi.fn(), update: vi.fn() },
    httpLog: fakeTable('time'),
    loginLog: fakeTable('loginAt'),
    operationLog: fakeTable('createdAt'),
    taskLog: fakeTable('startedAt'),
  };
  const prisma = db as unknown as PrismaService;
  const service = new LogRetentionService(prisma);
  const fileLogger = { refreshLimits: vi.fn() };
  return {
    db,
    service,
    fileLogger,
    configs: new ConfigService(prisma, service, fileLogger as unknown as FileLoggerService),
  };
}

beforeEach(() => {
  Object.assign(config.log, { retentionEnabled: true });
  for (const table of Object.keys(fields) as Table[]) Object.assign(config.log.maxRows, { [table]: 2 });
});

afterEach(() => {
  Object.assign(config.log, { retentionEnabled: enabled });
  Object.assign(config.log.maxRows, caps);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('数据库滚动保留', () => {
  it('启动清理各表历史积压，按时间与 id 留最新记录，保护运行中的任务', async () => {
    Object.assign(config.log.maxRows, { loginLog: 3, operationLog: 1 });
    const { db, service } = setup();
    await service.onApplicationBootstrap();
    await service.flush();
    expect(db.httpLog.rows.map((r) => r.id)).toEqual([20n, 5n]);
    expect(db.loginLog.rows.map((r) => r.id)).toEqual([1n, 20n, 5n]);
    expect(db.operationLog.rows.map((r) => r.id)).toEqual([20n]);
    expect(db.taskLog.rows.map((r) => r.id)).toEqual([20n, 5n, 50n]);
    await service.onModuleDestroy();
  });

  it('只检查有写入的表，多次写入合并一次，刚好达到上限不删', async () => {
    vi.useFakeTimers();
    Object.assign(config.log.maxRows, { httpLog: 4 });
    const { db, service } = setup();
    service.written('httpLog');
    service.written('httpLog');
    expect(db.httpLog.findFirst).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(db.sysConfig.findFirst).toHaveBeenCalledTimes(1);
    expect(db.httpLog.findFirst).toHaveBeenCalledTimes(1);
    expect(db.httpLog.deleteMany).not.toHaveBeenCalled();
    expect(db.loginLog.findFirst).not.toHaveBeenCalled();
    await service.onModuleDestroy();
  });

  it('按 1000 条分批清理，清理期间的新记录留到下一轮检查', async () => {
    const { db, service } = setup();
    for (let n = 0; n < 2000; n++) db.httpLog.rows.push({ id: BigInt(n + 101), at: new Date(0), status: 1 });
    const findFirst = db.httpLog.findFirst.getMockImplementation()!;
    db.httpLog.findFirst.mockImplementationOnce(async (query) => {
      const cutoff = await findFirst(query);
      db.httpLog.rows.push({ id: 9999n, at: new Date(Date.now() + 500), status: 1 });
      service.written('httpLog');
      return cutoff;
    });
    service.written('httpLog');
    await service.flush();
    expect(db.httpLog.deleteMany).toHaveBeenCalledTimes(3);
    expect(db.httpLog.rows.map((r) => r.id)).toEqual([20n, 5n, 9999n]);
    await service.onModuleDestroy();
    expect(db.httpLog.rows.map((r) => r.id)).toEqual([20n, 9999n]);
  });

  it('天数与条数同时生效，过期记录即使没有超过条数也要删除', async () => {
    const { db, service } = setup();
    db.loginLog.rows.splice(1);
    db.loginLog.rows[0].at = new Date(0);
    await service.cleanExpiredLogs();
    expect(db.loginLog.rows).toEqual([]);
    expect(db.httpLog.rows).toHaveLength(2);
    expect(db.taskLog.rows.find((r) => r.status === 0)).toBeDefined();
    await service.onModuleDestroy();
  });

  it('手动清理时到达的写入不会与当前任务并行清理或被遗漏', async () => {
    const { db, service } = setup();
    const manual = service.cleanExpiredLogs();
    service.written('loginLog');
    await Promise.all([manual, service.flush()]);
    expect(db.loginLog.findFirst).toHaveBeenCalledTimes(1);
    await service.onModuleDestroy();
    expect(db.loginLog.findFirst).toHaveBeenCalledTimes(2);
  });

  it('企业手动清理只接管当前空间的任务，其他企业的写入仍会处理', async () => {
    const { db, service } = setup();
    const scope = (id: bigint) => ({ id, name: 'test', code: String(id), features: [], epoch: '1.1' });
    const seen: bigint[] = [];
    db.httpLog.findFirst.mockImplementation(async () => {
      seen.push(tenantId());
      return null;
    });
    await withinTenant(scope(1n), () => service.written('httpLog'));
    await withinTenant(scope(2n), () => service.written('httpLog'));
    await withinTenant(scope(1n), () => service.cleanExpiredLogs());
    expect(seen).toEqual([1n]);
    await service.flush();
    expect(seen).toEqual([1n, 2n]);
    await service.onModuleDestroy();
  });

  it('定时维护跳过出错的企业，其他企业继续清理并在结束后报告错误', async () => {
    const { db, service } = setup();
    const rows = [1n, 2n, 3n].map((id) => ({ id, name: 'test', code: String(id), version: 1, features: 'logs' }));
    Object.assign(db, { tenant: { findMany: async () => rows } });
    const visited: bigint[] = [];
    db.httpLog.findMany.mockImplementation(async () => {
      visited.push(tenantId());
      if (tenantId() === 1n) throw new Error('temporary');
      return [];
    });
    db.httpLog.findFirst.mockResolvedValue(null);
    await expect(service.cleanExpiredLogs()).rejects.toBeInstanceOf(AggregateError);
    expect(visited).toEqual([0n, 1n, 2n, 3n]);
    await service.onModuleDestroy();
  });

  it('某张表清理失败不影响其他表，下一轮重试', async () => {
    const { db, service } = setup();
    db.httpLog.findFirst.mockRejectedValueOnce(new Error('temporary'));
    await service.onApplicationBootstrap();
    await service.flush();
    expect(db.operationLog.rows).toHaveLength(2);
    expect(db.httpLog.rows).toHaveLength(4);
    await service.flush();
    expect(db.httpLog.rows).toHaveLength(2);
    await service.onModuleDestroy();
  });

  it('关闭数据库保留清理后不自动删除，手动清理也不会删除', async () => {
    Object.assign(config.log, { retentionEnabled: false });
    const { db, service } = setup();
    await service.onApplicationBootstrap();
    service.written('httpLog');
    await service.cleanExpiredLogs();
    await service.onModuleDestroy();
    expect(db.sysConfig.findFirst).not.toHaveBeenCalled();
    for (const table of Object.keys(fields) as Table[]) {
      expect(db[table].findFirst).not.toHaveBeenCalled();
      expect(db[table].deleteMany).not.toHaveBeenCalled();
    }
  });
});

describe('参数管理中的日志保留上限', () => {
  it('文件容量仅平台初始化，企业只保留各自的数据库日志参数', async () => {
    const upsert = vi.fn();
    const prisma = { sysConfig: { upsert } } as unknown as PrismaService;
    await seedConfig(prisma);
    for (const [configKey, bytes] of [
      [FILE_LIMIT_KEY, config.log.fileMaxBytes],
      [TOTAL_LIMIT_KEY, config.log.totalMaxBytes],
    ] as const) {
      expect(upsert).toHaveBeenCalledWith({
        where: { tenantId_configKey: { tenantId: 0n, configKey } },
        create: expect.objectContaining({ configKey, configValue: String(bytes / 1024 ** 2), systemFlag: 1 }),
        update: {},
      });
    }
    upsert.mockClear();
    await withinTenant({ id: 12n, code: 'org', name: 'org', epoch: '1', features: ['config'] }, () =>
      seedConfig(prisma),
    );
    const keys = upsert.mock.calls.map(([item]) => item.create.configKey);
    expect(keys).not.toContain(FILE_LIMIT_KEY);
    expect(keys).not.toContain(TOTAL_LIMIT_KEY);
    expect(keys).toContain('sys.log.http.maxRows');
  });

  it('普通参数编辑权限不足以调整平台日志文件，非法容量不能入库', async () => {
    const { configs, db, fileLogger } = setup();
    db.sysConfig.findUnique.mockResolvedValue({ configKey: FILE_LIMIT_KEY, configValue: '100', systemFlag: 1 });
    const input = { configName: '文件容量上限', configValue: '1' };
    await expect(configs.updateConfig(1, input)).rejects.toMatchObject({ code: 403 });
    for (const configValue of ['0', '1.2', '100MiB', '1e3', '-1', '2147483648']) {
      await expect(configs.updateConfig(1, { ...input, configValue }, true)).rejects.toMatchObject({ code: 400 });
    }
    expect(db.sysConfig.update).not.toHaveBeenCalled();
    expect(fileLogger.refreshLimits).not.toHaveBeenCalled();
  });

  it('启动时为四类日志写入内置参数，仅在缺失时使用环境初始值', async () => {
    const upsert = vi.fn();
    await seedConfig({ sysConfig: { upsert } } as unknown as PrismaService);
    for (const [table, value] of Object.entries(caps)) {
      const configKey = `sys.log.${table.replace(/Log$/, '')}.maxRows`;
      expect(upsert).toHaveBeenCalledWith({
        where: { tenantId_configKey: { tenantId: 0n, configKey } },
        create: expect.objectContaining({ configKey, configValue: String(value), systemFlag: 1 }),
        update: {},
      });
    }
  });

  it('四张表独立取值，手动清理也使用系统参数', async () => {
    const { db, service } = setup();
    const limits = new Map([
      ['sys.log.http.maxRows', '1'],
      ['sys.log.operation.maxRows', '4'],
      ['sys.log.login.maxRows', '2'],
      ['sys.log.task.maxRows', '3'],
    ]);
    db.sysConfig.findFirst.mockImplementation(async ({ where }) => ({ configValue: limits.get(where.configKey) }));
    await service.cleanExpiredLogs();
    expect(db.httpLog.rows.map((r) => r.id)).toEqual([20n]);
    expect(db.operationLog.rows).toHaveLength(4);
    expect(db.loginLog.rows).toHaveLength(2);
    expect(db.taskLog.rows.map((r) => r.id)).toEqual([1n, 20n, 5n, 50n]);
    await service.onModuleDestroy();
  });

  it('修改上限后不依赖新写入，下一轮只清理对应表并保留最新记录', async () => {
    vi.useFakeTimers();
    const { db, service, configs } = setup();
    const configKey = 'sys.log.login.maxRows';
    let row = { configKey, configValue: '50000', systemFlag: 1 };
    db.sysConfig.findFirst.mockImplementation(async () => row);
    db.sysConfig.findUnique.mockImplementation(async () => row);
    db.sysConfig.update.mockImplementation(async ({ data }) => (row = { ...row, ...data }));
    expect((await configs.getConfigData(configKey))?.configValue).toBe('50000');
    await configs.updateConfig(1, { configName: '登录日志最大保留条数', configValue: ' 3 ' });
    expect((await configs.getConfigData(configKey))?.configValue).toBe('3');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(db.loginLog.rows.map((r) => r.id)).toEqual([1n, 20n, 5n]);
    expect(db.httpLog.findFirst).not.toHaveBeenCalled();
    await expect(configs.deleteConfig(1)).rejects.toThrow('内置参数不可删除');
    await service.onModuleDestroy();
  });

  it('空值、非正整数和越界值不能保存，普通参数仍可保存文本', async () => {
    const { db, service, configs } = setup();
    db.sysConfig.findUnique.mockResolvedValue({ configKey: 'sys.log.task.maxRows', configValue: '50000' });
    for (const configValue of [undefined, '', '  ', '0', '-1', '1.5', '1e3', '0xff', '2147483648', '5万']) {
      await expect(
        configs.updateConfig(1, { configName: '任务执行日志最大保留条数', configValue }),
      ).rejects.toMatchObject({ code: 400 });
    }
    expect(db.sysConfig.update).not.toHaveBeenCalled();
    const custom = { configKey: 'sys.custom', configValue: '普通文本' };
    db.sysConfig.findUnique.mockResolvedValue(custom);
    db.sysConfig.update.mockResolvedValue(custom);
    await configs.updateConfig(2, { configName: '自定义', configValue: custom.configValue });
    expect(db.sysConfig.update).toHaveBeenCalledTimes(1);
    await service.onModuleDestroy();
    expect(db.taskLog.findFirst).not.toHaveBeenCalled();
  });

  it('读取失败或参数异常时只重试，不按默认上限误删', async () => {
    const { db, service } = setup();
    db.sysConfig.findFirst
      .mockRejectedValueOnce(new Error('temporary'))
      .mockResolvedValueOnce({ configValue: '0' })
      .mockResolvedValueOnce({ configValue: '3' });
    service.written('httpLog');
    await service.flush();
    await service.flush();
    expect(db.httpLog.deleteMany).not.toHaveBeenCalled();
    await service.flush();
    expect(db.httpLog.rows).toHaveLength(3);
    await service.onModuleDestroy();
  });

  it('分批删除期间调高上限，后续批次停止按旧上限删除', async () => {
    const { db, service } = setup();
    for (let n = 0; n < 2000; n++) db.httpLog.rows.push({ id: BigInt(n + 101), at: new Date(0), status: 1 });
    db.sysConfig.findFirst.mockResolvedValueOnce({ configValue: '2' }).mockResolvedValue({ configValue: '2000' });
    service.written('httpLog');
    await service.flush();
    await service.onModuleDestroy();
    expect(db.httpLog.rows).toHaveLength(1004);
    expect(db.httpLog.findFirst).toHaveBeenCalledTimes(2);
  });
});
