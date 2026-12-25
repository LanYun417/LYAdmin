import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { config } from '../config/config.js';
import { TaskRunStatus } from '../config/constants.js';

type LogTable = keyof typeof config.log.maxRows;
const TABLES = Object.keys(config.log.maxRows) as LogTable[];
const BATCH = 1000;
const CHECK_INTERVAL_MS = 10_000;

const idPage = { select: { id: true }, take: BATCH } as const;

/** 先取主键再分批删，避免 MySQL 在同一条 DELETE 中重复打开目标表。 */
async function removeBatches(
  find: () => Promise<{ id: bigint }[]>,
  remove: (ids: bigint[]) => Promise<unknown>,
): Promise<void> {
  for (;;) {
    const rows = await find();
    if (!rows.length) return;
    await remove(rows.map(({ id }) => id));
    if (rows.length < BATCH) return;
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

/**
 * 入库成功后按表合并检查，不在请求链路里逐条 COUNT。
 * 用真实记录的时间和 id 找到第 N+1 条，删除该条及更早记录。不能按最大 id 减 N，
 * 因为批量删除、回滚都可能令自增 id 不连续。
 */
@Injectable()
export class LogRetentionService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(LogRetentionService.name);
  private readonly dirty = new Set<LogTable>();
  private timer?: NodeJS.Timeout;
  private pending?: Promise<void>;
  private stopped = false;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap(): void {
    // 升级或调低限额后，即使某张表没有新流量也会清理历史积压。
    for (const table of TABLES) this.written(table);
  }

  written(table: LogTable): void {
    if (!config.log.retentionEnabled || this.stopped) return;
    this.dirty.add(table);
    this.schedule();
  }

  private schedule(): void {
    if (!this.dirty.size || this.stopped || this.timer || this.pending) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.flush();
    }, CHECK_INTERVAL_MS);
    this.timer.unref();
  }

  /** 本轮快照之外的写入留到下一轮，每个表独立重试。 */
  flush(): Promise<void> {
    if (this.pending) return this.pending;
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    const tables = [...this.dirty];
    this.dirty.clear();
    this.pending = this.trimTables(tables).finally(() => {
      this.pending = undefined;
      this.schedule();
    });
    return this.pending;
  }

  private async trimTables(tables: LogTable[]): Promise<void> {
    for (const table of tables) {
      try {
        await this.trim(table);
      } catch (error) {
        this.logger.warn(`${table} 条数清理失败，将重试: ${error instanceof Error ? error.message : String(error)}`);
        this.dirty.add(table);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    await this.pending;
    if (this.dirty.size) await this.flush();
  }

  private async trim(table: LogTable): Promise<void> {
    if (!config.log.retentionEnabled) return;
    const skip = config.log.maxRows[table];
    switch (table) {
      case 'httpLog': {
        const cutoff = await this.prisma.httpLog.findFirst({
          orderBy: [{ time: 'desc' }, { id: 'desc' }],
          skip,
          select: { time: true, id: true },
        });
        if (!cutoff) return;
        const where = { OR: [{ time: { lt: cutoff.time } }, { time: cutoff.time, id: { lte: cutoff.id } }] };
        return removeBatches(
          () => this.prisma.httpLog.findMany({ ...idPage, where }),
          (ids) => this.prisma.httpLog.deleteMany({ where: { id: { in: ids } } }),
        );
      }
      case 'operationLog': {
        const cutoff = await this.prisma.operationLog.findFirst({
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip,
          select: { createdAt: true, id: true },
        });
        if (!cutoff) return;
        const where = {
          OR: [{ createdAt: { lt: cutoff.createdAt } }, { createdAt: cutoff.createdAt, id: { lte: cutoff.id } }],
        };
        return removeBatches(
          () => this.prisma.operationLog.findMany({ ...idPage, where }),
          (ids) => this.prisma.operationLog.deleteMany({ where: { id: { in: ids } } }),
        );
      }
      case 'loginLog': {
        const cutoff = await this.prisma.loginLog.findFirst({
          orderBy: [{ loginAt: 'desc' }, { id: 'desc' }],
          skip,
          select: { loginAt: true, id: true },
        });
        if (!cutoff) return;
        const where = {
          OR: [{ loginAt: { lt: cutoff.loginAt } }, { loginAt: cutoff.loginAt, id: { lte: cutoff.id } }],
        };
        return removeBatches(
          () => this.prisma.loginLog.findMany({ ...idPage, where }),
          (ids) => this.prisma.loginLog.deleteMany({ where: { id: { in: ids } } }),
        );
      }
      case 'taskLog': {
        // 任务尚在执行时还需要按 id 更新终态，只对已结束的记录应用上限。
        const status = { not: TaskRunStatus.RUNNING };
        const cutoff = await this.prisma.taskLog.findFirst({
          where: { status },
          orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
          skip,
          select: { startedAt: true, id: true },
        });
        if (!cutoff) return;
        const where = {
          status,
          OR: [{ startedAt: { lt: cutoff.startedAt } }, { startedAt: cutoff.startedAt, id: { lte: cutoff.id } }],
        };
        return removeBatches(
          () => this.prisma.taskLog.findMany({ ...idPage, where }),
          (ids) => this.prisma.taskLog.deleteMany({ where: { id: { in: ids }, status } }),
        );
      }
    }
  }

  /** 每日任务或管理端手动触发时同时执行天数与条数清理。 */
  async cleanExpiredLogs(): Promise<void> {
    if (!config.log.retentionEnabled) return;
    while (this.pending) await this.pending;
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
    // 与写入触发的检查共用执行位，避免同时扫描、删除同一批记录。
    this.dirty.clear();
    this.pending = this.cleanAll()
      .catch((error: unknown) => {
        for (const table of TABLES) this.dirty.add(table);
        throw error;
      })
      .finally(() => {
        this.pending = undefined;
        this.schedule();
      });
    await this.pending;
  }

  private async cleanAll(): Promise<void> {
    const before = (days: number) => new Date(Date.now() - days * 86_400_000);
    const time = { lt: before(config.log.httpLogRetentionDays) };
    const createdAt = { lt: before(config.log.operationLogRetentionDays) };
    const loginAt = { lt: before(config.log.loginLogRetentionDays) };
    await removeBatches(
      () => this.prisma.httpLog.findMany({ ...idPage, where: { time } }),
      (ids) => this.prisma.httpLog.deleteMany({ where: { id: { in: ids } } }),
    );
    await removeBatches(
      () => this.prisma.operationLog.findMany({ ...idPage, where: { createdAt } }),
      (ids) => this.prisma.operationLog.deleteMany({ where: { id: { in: ids } } }),
    );
    await removeBatches(
      () => this.prisma.loginLog.findMany({ ...idPage, where: { loginAt } }),
      (ids) => this.prisma.loginLog.deleteMany({ where: { id: { in: ids } } }),
    );
    for (const table of TABLES) await this.trim(table);
  }
}
