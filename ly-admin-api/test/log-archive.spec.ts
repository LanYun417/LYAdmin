/**
 * 日志归档单测（真实临时目录 + 真实 tar，不 mock 子进程）。
 *
 * 为什么要测：归档是「跑完就删源文件」的破坏性操作，且是定时任务正规化后
 * 唯一依赖外部二进制的任务；Windows 上 GNU tar 曾因「盘符路径被当成主机:路径」
 * 直接失败（退出码 2，源文件还差点被删）。这些边界必须由测试钉住：
 * 打包是否成功、源文件是否在删除后才删、空跑是否零副作用。
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { config } from '../src/common/config/config.js';
import { FileLoggerService } from '../src/common/log/file-logger.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type LogConfig = {
  dir: string;
  archiveDir: string;
  keepSourceAfterArchive: boolean;
  tarBin: string;
  fileMaxBytes: number;
  totalMaxBytes: number;
};

const original: LogConfig = {
  dir: config.log.dir,
  archiveDir: config.log.archiveDir,
  keepSourceAfterArchive: config.log.keepSourceAfterArchive,
  tarBin: config.log.tarBin,
  fileMaxBytes: config.log.fileMaxBytes,
  totalMaxBytes: config.log.totalMaxBytes,
};

/** 昨日日期串（被归档的目标）。 */
const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

let rootDir: string;
let logDir: string;
let archiveDir: string;
/** 每个用例结束后等待批量写入完成再回收临时目录。 */
let service: FileLoggerService;

/** 造一个昨天的日志文件。 */
function writeYesterdayLog(kind: string): string {
  const file = join(logDir, `${kind}-${yesterday}.log`);
  writeFileSync(file, `${kind} line\n`);
  return file;
}

beforeEach(() => {
  rootDir = mkdtempSync(join(tmpdir(), 'ly-log-archive-'));
  logDir = join(rootDir, 'logs');
  archiveDir = join(rootDir, 'logs', 'archive');
  mkdirSync(logDir, { recursive: true });
  const mutable = config.log as unknown as LogConfig;
  mutable.dir = logDir;
  mutable.archiveDir = archiveDir;
  mutable.keepSourceAfterArchive = false;
  mutable.tarBin = 'tar';
});

afterEach(async () => {
  await service?.onModuleDestroy();
  rmSync(rootDir, { recursive: true, force: true });
  Object.assign(config.log, original);
});

describe('FileLoggerService 日志归档', () => {
  it('打包全部数字分片，忽略非本服务命名的文件', async () => {
    writeYesterdayLog('access');
    const extra = `access-${yesterday}.10.log`;
    const other = `access-${yesterday}.backup.log`;
    writeFileSync(join(logDir, extra), 'extra');
    writeFileSync(join(logDir, other), 'keep');
    service = new FileLoggerService({} as PrismaService);
    await service.archiveYesterday();
    const listing = execFileSync('tar', ['-tzf', `${yesterday}.tar.gz`], {
      cwd: join(archiveDir, yesterday),
      encoding: 'utf8',
    });
    expect(listing.trim().split(/\r?\n/)).toEqual([`access-${yesterday}.log`, extra]);
    expect(existsSync(join(logDir, extra))).toBe(false);
    expect(existsSync(join(logDir, other))).toBe(true);
  });

  it('压缩失败不删除原始分片，不留下损坏归档', async () => {
    const file = writeYesterdayLog('access');
    Object.assign(config.log, { tarBin: join(rootDir, 'unused-tar') });
    service = new FileLoggerService({} as PrismaService);
    await expect(service.archiveYesterday()).rejects.toThrow('未找到 tar');
    expect(existsSync(file)).toBe(true);
    expect(readdirSync(join(archiveDir, yesterday))).toEqual([]);
  });

  it('打包昨日日志为 tar.gz，且默认删除源文件', async () => {
    writeYesterdayLog('app');
    writeYesterdayLog('error');
    service = new FileLoggerService({} as unknown as PrismaService);

    await service.archiveYesterday();

    const tarPath = join(archiveDir, yesterday, `${yesterday}.tar.gz`);
    expect(existsSync(tarPath)).toBe(true);
    expect(existsSync(join(logDir, `app-${yesterday}.log`))).toBe(false);
    expect(existsSync(join(logDir, `error-${yesterday}.log`))).toBe(false);
  });

  it('LOG_ARCHIVE_KEEP_SOURCE=true 时保留源文件', async () => {
    (config.log as unknown as LogConfig).keepSourceAfterArchive = true;
    writeYesterdayLog('access');
    service = new FileLoggerService({} as unknown as PrismaService);

    await service.archiveYesterday();

    expect(existsSync(join(archiveDir, yesterday, `${yesterday}.tar.gz`))).toBe(true);
    expect(existsSync(join(logDir, `access-${yesterday}.log`))).toBe(true);
  });

  it('只打包昨天的文件，不动当天与更早的日志', async () => {
    writeYesterdayLog('app');
    writeFileSync(join(logDir, `app-${dayjs().format('YYYY-MM-DD')}.log`), 'today\n');
    writeFileSync(join(logDir, `app-${dayjs().subtract(3, 'day').format('YYYY-MM-DD')}.log`), 'old\n');
    service = new FileLoggerService({} as unknown as PrismaService);

    await service.archiveYesterday();

    expect(existsSync(join(archiveDir, yesterday, `${yesterday}.tar.gz`))).toBe(true);
    expect(existsSync(join(logDir, `app-${dayjs().format('YYYY-MM-DD')}.log`))).toBe(true);
    expect(existsSync(join(logDir, `app-${dayjs().subtract(3, 'day').format('YYYY-MM-DD')}.log`))).toBe(true);
  });

  it('没有昨日日志时空跑返回，且不产生任何目录', async () => {
    service = new FileLoggerService({} as unknown as PrismaService);

    await service.archiveYesterday();

    expect(existsSync(archiveDir)).toBe(false);
    expect(readdirSync(rootDir)).toEqual(['logs']);
  });
});

describe('文件容量限制', () => {
  const day = dayjs().format('YYYY-MM-DD');
  const message = '日志'.repeat(20);
  const rowBytes = Buffer.byteLength(JSON.stringify({ time: new Date().toISOString(), message, n: 1 }) + '\n');

  it('按 UTF-8 字节数切分，不拆行，重启后接着最后一片写', async () => {
    Object.assign(config.log, { fileMaxBytes: rowBytes * 2 });
    service = new FileLoggerService({} as PrismaService);
    for (const n of [1, 2, 3]) service.access({ message, n });
    await service.onModuleDestroy();
    expect(statSync(join(logDir, `access-${day}.log`)).size).toBe(rowBytes * 2);
    service = new FileLoggerService({} as PrismaService);
    for (const n of [4, 5]) service.access({ message, n });
    const text = await service.readLogFile('access', new Date());
    expect(
      text
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line).n),
    ).toEqual([1, 2, 3, 4, 5]);
    expect(statSync(join(logDir, `access-${day}.1.log`)).size).toBe(rowBytes * 2);
    expect(statSync(join(logDir, `access-${day}.2.log`)).size).toBe(rowBytes);
  });

  it('历史归档、旧日志、当日分片共享总预算，淘汰最旧文件，保留其他文件', async () => {
    Object.assign(config.log, { fileMaxBytes: rowBytes, totalMaxBytes: 2 * rowBytes });
    const old = dayjs().subtract(2, 'day').format('YYYY-MM-DD');
    mkdirSync(join(archiveDir, old), { recursive: true });
    const archive = join(archiveDir, old, `${old}.tar.gz`);
    const unrelated = join(archiveDir, old, 'user-backup.tar.gz');
    writeFileSync(archive, Buffer.alloc(rowBytes));
    writeFileSync(unrelated, Buffer.alloc(rowBytes * 4));
    const source = writeYesterdayLog('db');
    service = new FileLoggerService({} as PrismaService);
    service.access({ message, n: 1 });
    await service.flush();
    expect(existsSync(archive)).toBe(false);
    expect(existsSync(source)).toBe(true);
    for (const n of [2, 3]) service.access({ message, n });
    const text = await service.readLogFile('access', new Date());
    expect(
      text
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line).n),
    ).toEqual([2, 3]);
    expect(existsSync(source)).toBe(false);
    expect(existsSync(unrelated)).toBe(true);
  });

  it('单条内容超限时用有效 JSON 标注，后续记录照常写入', async () => {
    Object.assign(config.log, { fileMaxBytes: rowBytes });
    service = new FileLoggerService({} as PrismaService);
    service.access({ message: message.repeat(10) });
    service.access({ message, n: 1 });
    const text = await service.readLogFile('access', new Date());
    const rows = text
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(rows[0]).toMatchObject({ truncated: true });
    expect(rows[1]).toMatchObject({ message, n: 1 });
    expect(statSync(join(logDir, `access-${day}.log`)).size).toBeLessThanOrEqual(rowBytes);
  });
});
