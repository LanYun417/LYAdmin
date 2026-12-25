import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../src/common/config/config.js';
import { LogRetentionService } from '../src/common/log/log-retention.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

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
    httpLog: fakeTable('time'),
    loginLog: fakeTable('loginAt'),
    operationLog: fakeTable('createdAt'),
    taskLog: fakeTable('startedAt'),
  };
  return { db, service: new LogRetentionService(db as unknown as PrismaService) };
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
    service.onApplicationBootstrap();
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
    expect(db.httpLog.findFirst).toHaveBeenCalledTimes(1);
    expect(db.httpLog.deleteMany).not.toHaveBeenCalled();
    expect(db.loginLog.findFirst).not.toHaveBeenCalled();
    await service.onModuleDestroy();
  });

  it('按 1000 条分批清理，清理期间的新记录留到下一轮检查', async () => {
    const { db, service } = setup();
    for (let n = 0; n < 2000; n++) db.httpLog.rows.push({ id: BigInt(n + 101), at: new Date(0), status: 1 });
    service.written('httpLog');
    const first = service.flush();
    db.httpLog.rows.push({ id: 9999n, at: new Date(Date.now() + 500), status: 1 });
    service.written('httpLog');
    await first;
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

  it('某张表清理失败不影响其他表，下一轮重试', async () => {
    const { db, service } = setup();
    db.httpLog.findFirst.mockRejectedValueOnce(new Error('temporary'));
    service.onApplicationBootstrap();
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
    service.onApplicationBootstrap();
    service.written('httpLog');
    await service.cleanExpiredLogs();
    await service.onModuleDestroy();
    for (const table of Object.values(db)) {
      expect(table.findFirst).not.toHaveBeenCalled();
      expect(table.deleteMany).not.toHaveBeenCalled();
    }
  });
});
