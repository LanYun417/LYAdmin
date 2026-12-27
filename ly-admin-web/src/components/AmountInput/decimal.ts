/** 只处理十进制文本。绝不经 Number 或四舍五入改变金额。 */
export function decimalPlaces(precision: number) {
  return Number.isInteger(precision) ? Math.min(18, Math.max(0, precision)) : 2;
}
export function formatAmount(input: string, precision = 2, negative = false): string | undefined {
  const places = decimalPlaces(precision);
  const text = input.trim();
  if (text === '') return '';
  if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || (!negative && text.startsWith('-'))) return;
  const [whole, fraction = ''] = text.replace(/^-/, '').split('.');
  const integer = whole.replace(/^0+(?=\d)/, '') || '0';
  if (fraction.length > places) return;
  const sign = text.startsWith('-') && /[1-9]/.test(text) ? '-' : '';
  return sign + integer + (places ? '.' + fraction.padEnd(places, '0') : '');
}
