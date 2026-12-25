import { currentTenant, withinTenant, type TenantScope } from '../tenant/tenant-context.js';
import { forEachWorkspace } from '../tenant/tenant-directory.service.js';
import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { config } from '../config/config.js';
import { TaskRunStatus } from '../config/constants.js';
import { LOG_ROW_LIMITS, LOG_TABLES, parseLogRowLimit, type LogTable } from './log-row-limits.js';

const BATCH = 1000;
const CHECK_INTERVAL_MS = 10_000;
// 维护最多并行两项，小连接池仍串行，给业务查询留出连接。
const CLEANUP_CONCURRENCY = config.db.connectionLimit >= 6 ? 2 : 1;

const idPage = { select: { id: true }, take: BATCH } as const;

/** 先取主键再分批删，避免 MySQL 在同一条 DELETE 中重复打开目标表。 */
async function removeBatches(
  find: () => Promise<{ id: bigint }[]>,
  remove: (ids: bigint[]) => Promise<unknown>,
  shouldContinue?: () => Promise<boolean>,
): Promise<void> {
  for (;;) {
    const rows = await find();
    if (!rows.length) return;
    await remove(rows.map(({ id }) => id));
    if (rows.length < BATCH) return;
    await new Promise<void>((resolve) => setImmediate(resolve));
    if (shouldContinue && !(await shouldContinue())) return;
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
  private readonly dirty = new Map<string, { table: LogTable; scope?: TenantScope }>();
  private timer?: NodeJS.Timeout;
  private pending?: Promise<void>;
  private stopped = false;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap(): void | Promise<void> {
    // 升级或调低限额后，即使某张表没有新流量也会清理历史积压。
    if (!config.log.retentionEnabled) return;
    return forEachWorkspace(this.prisma, async () => {
      for (const table of LOG_TABLES) this.written(table);
    });
  }

  written(table: LogTable): void {
    if (!config.log.retentionEnabled || this.stopped) return;
    this.mark(table, currentTenant());
    this.schedule();
  }

  private mark(table: LogTable, scope?: TenantScope): void {
    this.dirty.set((scope?.id ?? 0n) + ':' + table, { table, scope });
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
    const tables = [...this.dirty.values()];
    this.dirty.clear();
    this.pending = this.trimTables(tables).finally(() => {
      this.pending = undefined;
      this.schedule();
    });
    return this.pending;
  }

  private async trimTables(tables: Array<{ table: LogTable; scope?: TenantScope }>): Promise<void> {
    const queue = tables.values();
    const drain = async () => {
      for (const { table, scope } of queue) {
        try {
          await withinTenant(scope, () => this.trim(table));
        } catch (error) {
          this.logger.warn(`${table} 条数清理失败，将重试: ${error instanceof Error ? error.message : String(error)}`);
          this.mark(table, scope);
        }
      }
    };
    await Promise.all(Array.from({ length: CLEANUP_CONCURRENCY }, drain));
  }

  async onModuleDestroy(): Promise<void> {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    await this.pending;
    if (this.dirty.size) await this.flush();
  }

  /** 合并写入后再读参数，避免逐条查库。取值失败时交给上层重试，不能误用更小的默认值。 */
  private async maxRows(table: LogTable): Promise<number> {
    const { configKey } = LOG_ROW_LIMITS[table];
    const row = await this.prisma.sysConfig.findFirst({ where: { configKey }, select: { configValue: true } });
    if (!row) return config.log.maxRows[table];
    const limit = parseLogRowLimit(row.configValue);
    if (limit === null) throw new Error(`系统参数 ${configKey} 无效，请在参数管理中设置正整数`);
    return limit;
  }

  private async trim(table: LogTable): Promise<void> {
    if (!config.log.retentionEnabled) return;
    const skip = await this.maxRows(table);
    // 清理大量积压时，其他实例也可能调高上限。后续批次不能沿用旧的删除边界。
    const sameLimit = async () => {
      if ((await this.maxRows(table)) === skip) return true;
      this.written(table);
      return false;
    };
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
          () => this.prisma.httpLog.findMany({ ...idPage, orderBy: [{ time: 'asc' }, { id: 'asc' }], where }),
          (ids) => this.prisma.httpLog.deleteMany({ where: { id: { in: ids } } }),
          sameLimit,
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
          () => this.prisma.operationLog.findMany({ ...idPage, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], where }),
          (ids) => this.prisma.operationLog.deleteMany({ where: { id: { in: ids } } }),
          sameLimit,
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
          () => this.prisma.loginLog.findMany({ ...idPage, orderBy: [{ loginAt: 'asc' }, { id: 'asc' }], where }),
          (ids) => this.prisma.loginLog.deleteMany({ where: { id: { in: ids } } }),
          sameLimit,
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
          () => this.prisma.taskLog.findMany({ ...idPage, orderBy: [{ startedAt: 'asc' }, { id: 'asc' }], where }),
          (ids) => this.prisma.taskLog.deleteMany({ where: { id: { in: ids }, status } }),
          sameLimit,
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
    // 个别企业清理失败时继续处理其他企业，结束后仍向调用方报告失败。
    const failures: unknown[] = [];
    this.pending = forEachWorkspace(
      this.prisma,
      async () => {
        const scope = currentTenant();
        // 只接管已开始处理的空间；其他企业的待办以及清理期间的新写入仍由下一轮处理。
        for (const table of LOG_TABLES) this.dirty.delete((scope?.id ?? 0n) + ':' + table);
        try {
          await this.cleanAll();
        } catch (error) {
          for (const table of LOG_TABLES) this.mark(table, scope);
          failures.push(error);
        }
      },
      CLEANUP_CONCURRENCY,
    )
      .then(() => {
        if (failures.length) throw new AggregateError(failures, '部分空间的日志清理失败');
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
      () => this.prisma.httpLog.findMany({ ...idPage, orderBy: [{ time: 'asc' }, { id: 'asc' }], where: { time } }),
      (ids) => this.prisma.httpLog.deleteMany({ where: { id: { in: ids } } }),
    );
    await removeBatches(
      () =>
        this.prisma.operationLog.findMany({
          ...idPage,
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          where: { createdAt },
        }),
      (ids) => this.prisma.operationLog.deleteMany({ where: { id: { in: ids } } }),
    );
    await removeBatches(
      () =>
        this.prisma.loginLog.findMany({ ...idPage, orderBy: [{ loginAt: 'asc' }, { id: 'asc' }], where: { loginAt } }),
      (ids) => this.prisma.loginLog.deleteMany({ where: { id: { in: ids } } }),
    );
    for (const table of LOG_TABLES) await this.trim(table);
  }
}
