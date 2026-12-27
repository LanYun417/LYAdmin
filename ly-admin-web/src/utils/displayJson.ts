/** 详情展示只产生文本，不渲染后端返回的 HTML。 */
export function displayJson(value: unknown, indent = 0): string {
  if (typeof value === 'string') {
    if (!indent) return value;
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return String(value);
    }
  }
  try {
    return (
      JSON.stringify(value, (_, item: unknown) => (typeof item === 'bigint' ? item.toString() : item), indent) ?? '-'
    );
  } catch {
    return '（数据无法序列化）';
  }
}
