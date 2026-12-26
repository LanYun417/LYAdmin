import { config } from '../config/config.js';
import { AppException } from '../exception/app.exception.js';

export type LogTable = keyof typeof config.log.maxRows;

/** 初始化内置参数、保存时校验和清理时取值共用同一份键名。 */
export const LOG_ROW_LIMITS = {
  httpLog: { configKey: 'sys.log.http.maxRows', configName: 'HTTP 访问日志最大保留条数' },
  operationLog: { configKey: 'sys.log.operation.maxRows', configName: '操作日志最大保留条数' },
  loginLog: { configKey: 'sys.log.login.maxRows', configName: '登录日志最大保留条数' },
  taskLog: { configKey: 'sys.log.task.maxRows', configName: '任务执行日志最大保留条数' },
} satisfies Record<LogTable, { configKey: string; configName: string }>;

export const LOG_TABLES = Object.keys(LOG_ROW_LIMITS) as LogTable[];

export function logTableForKey(key: string): LogTable | undefined {
  return LOG_TABLES.find((table) => LOG_ROW_LIMITS[table].configKey.toLowerCase() === key.toLowerCase());
}

/** 只接受十进制正整数，避免空值、浮点数或科学计数法被转换成意外的删除阈值。 */
export function parseLogLimit(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value > 0 && value <= 2_147_483_647 ? value : null;
}

const MIB = 1024 ** 2;
export const FILE_LIMIT_KEY = 'sys.log.file.maxSizeMiB';
export const TOTAL_LIMIT_KEY = 'sys.log.file.totalMaxSizeMiB';

/** 文件和归档由整个平台共享，只有平台空间初始化这两个键。 */
export const FILE_LIMIT_SEEDS = [
  {
    configKey: FILE_LIMIT_KEY,
    configName: '单个日志文件大小上限',
    configValue: String(config.log.fileMaxBytes / MIB),
    remark: '单位为 MiB。继续写入会超限时自动新建分片，已写入的文件不重新切分。',
  },
  {
    configKey: TOTAL_LIMIT_KEY,
    configName: '日志文件总容量上限',
    configValue: String(config.log.totalMaxBytes / MIB),
    remark: '单位为 MiB。原始日志和压缩归档共用总容量，超限后优先删除最旧的文件。',
  },
];

export function isFileLimitKey(key: string): boolean {
  return FILE_LIMIT_SEEDS.some(({ configKey }) => configKey.toLowerCase() === key.toLowerCase());
}

/** 读写校验使用相同规则。缺失或不合法时禁止按更小的默认值清理。 */
export function parseFileLimits(rows: { configKey: string; configValue: string }[]) {
  const values = new Map(rows.map(({ configKey, configValue }) => [configKey, configValue]));
  const file = parseLogLimit(values.get(FILE_LIMIT_KEY) ?? '');
  const total = parseLogLimit(values.get(TOTAL_LIMIT_KEY) ?? '');
  if (!file || !total) throw AppException.badRequest('日志文件容量必须是 1 到 2147483647 之间的整数（MiB）');
  if (file > total) throw AppException.badRequest('日志文件总容量不能小于单个文件上限');
  return { fileMaxBytes: file * MIB, totalMaxBytes: total * MIB };
}
