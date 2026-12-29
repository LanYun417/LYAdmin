/** 只使用浏览器本地信号，不额外请求测速资源。没有可用数据时保留完整图表。 */
interface Connection {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

export function preferLiteCharts(
  connection: Connection | undefined = (navigator as Navigator & { connection?: Connection }).connection,
  entries: Pick<
    PerformanceResourceTiming,
    'name' | 'transferSize' | 'startTime' | 'responseEnd'
  >[] = (performance.getEntriesByType?.('resource') ?? []) as PerformanceResourceTiming[],
): boolean {
  if (connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '')) return true;
  if (connection?.downlink && connection.downlink < 2) return true;
  // 冷启动时只统计刚刚传输的同源构建资源。缓存命中、旧页面记录和小样本不参与判断。
  let size = 0,
    first = Infinity,
    last = 0;
  const cutoff = performance.now() - 15000;
  for (const item of entries) {
    if (!item.name.startsWith(location.origin + '/assets/') || !item.transferSize || item.startTime < cutoff) continue;
    size += item.transferSize;
    first = Math.min(first, item.startTime);
    last = Math.max(last, item.responseEnd);
  }
  return size >= 96 * 1024 && last - first >= 750 && (size * 1000) / (last - first) < 220 * 1024;
}
