/** 小屏上让宽操作列随表格水平滚动，以免固定列挡住大部分数据。 */
export function useWideActionColumn() {
  const canPin = useMediaQuery('(min-width: 481px)');
  return computed(() => (canPin.value ? 'right' : false));
}
