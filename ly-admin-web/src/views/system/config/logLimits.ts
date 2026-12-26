/** 与服务端平台内置参数对应。 */
export function fileLimitKind(key?: string): 'file' | 'total' | undefined {
  if (key === 'sys.log.file.maxSizeMiB') return 'file';
  if (key === 'sys.log.file.totalMaxSizeMiB') return 'total';
  return undefined;
}

export function logLimitUnit(key?: string): string {
  if (fileLimitKind(key)) return 'MiB';
  return /^sys\.log\.(http|operation|login|task)\.maxRows$/i.test(key ?? '') ? '条' : '';
}
