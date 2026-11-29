/**
 * 相对时间格式化（「刚刚 / N 分钟前 / N 小时前 / N 天前」）。
 * 独立工具文件：Timeline 组件与其它需要相对时间的地方共用，
 * 也便于单测直接引用纯函数（不必挂组件实例）。
 */

/** 解析失败时原样返回输入。 */
function invalid(input: string): string {
  return input;
}

/**
 * 相对时间展示。
 * @param input ISO 时间串或 Date 可解析字符串
 * @returns 「刚刚 / N 分钟前 / N 小时前 / N 天前」；超 30 天回落本地日期
 */
export function relativeTime(input: string): string {
  const then = new Date(input).getTime();
  if (Number.isNaN(then)) {
    return invalid(input);
  }
  const diff = Date.now() - then;
  // 未来时间（时钟漂移）也按「刚刚」处理，不显示负数
  if (diff < 0) {
    return '刚刚';
  }
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) {
    return '刚刚';
  }
  if (diff < hour) {
    return `${Math.floor(diff / minute)} 分钟前`;
  }
  if (diff < day) {
    return `${Math.floor(diff / hour)} 小时前`;
  }
  if (diff < 30 * day) {
    return `${Math.floor(diff / day)} 天前`;
  }
  return new Date(then).toLocaleDateString();
}
