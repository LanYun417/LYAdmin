import type { config } from '../config/config.js';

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
export function parseLogRowLimit(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value > 0 && value <= 2_147_483_647 ? value : null;
}
