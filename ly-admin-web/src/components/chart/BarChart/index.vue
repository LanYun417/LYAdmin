<script setup lang="ts">
/**
 * BarChart 柱状图（ChartCard 的默认搭档）。
 * 模块职责：基于 useChart 的标准柱状图封装——主题联动、响应式、
 * 高亮 Tooltip 都已内建；调用方只传数据。
 *
 * 沉淀理由：仪表盘 / 报表页的柱状图是高频形态，但每个页面都重写一遍
 * series/axis/tooltip 配置既啰嗦又容易漏掉主题色适配。
 */
import { type EChartsOption } from 'echarts';
import { getChartPalette, GRID_AXIS_LABEL_FIT, hexToRgba, verticalGradient } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import { useChart } from '@/composables/useChart';

defineOptions({ name: 'BarChart' });

interface Props {
  /** 分类轴数据 */
  xData: string[];
  /** 系列数据 */
  series: Array<{ name: string; data: number[] }>;
  /** 数值轴单位（tooltip 里展示） */
  unit?: string;
  /** 是否横向柱状图（条形图） */
  horizontal?: boolean;
  highlightMax?: boolean;
  showValue?: boolean;
  minInterval?: number;
}

const props = withDefaults(defineProps<Props>(), {
  unit: '',
  horizontal: false,
});

const appStore = useAppStore();

/** 仅在指定时覆盖主题，单个系列独立计算最大值。 */
function bars(data: number[]) {
  if (!props.highlightMax) return data;
  const primary = appStore.primaryColor;
  const max = data.reduce((largest, value) => Math.max(largest, value), 0);
  const accent = verticalGradient(primary, hexToRgba(primary, 0.55));
  const other = verticalGradient(hexToRgba(primary, 0.85), hexToRgba(primary, 0.25));
  return data.map((value) => ({ value, itemStyle: { color: value === max && max > 0 ? accent : other } }));
}

/** 构建 option（首次挂载与数据变化共用同一份，避免两边漂移）。 */
function buildOption(): EChartsOption {
  const palette = getChartPalette(appStore.dark);
  const isHorizontal = props.horizontal;
  const multi = props.series.length > 1;
  return {
    tooltip: {
      trigger: 'axis',
      renderMode: 'richText',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      textStyle: { color: palette.tooltipText },
      valueFormatter: (value) => (props.unit ? `${value} ${props.unit}` : String(value)),
    },
    legend: multi ? { top: 8, textStyle: { color: palette.text } } : undefined,
    grid: { left: 8, right: 16, top: multi ? 48 : 32, bottom: 8, ...GRID_AXIS_LABEL_FIT },
    // 横向（条形）图交换 x/y 轴角色
    xAxis: isHorizontal
      ? {
          type: 'value',
          minInterval: props.minInterval,
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } },
        }
      : {
          type: 'category',
          data: props.xData,
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisTick: { show: false },
          axisLabel: { color: palette.textSecondary },
        },
    yAxis: isHorizontal
      ? {
          type: 'category',
          data: props.xData,
          axisLine: { lineStyle: { color: palette.axisLine } },
          axisTick: { show: false },
          axisLabel: { color: palette.textSecondary },
        }
      : {
          type: 'value',
          minInterval: props.minInterval,
          axisLabel: { color: palette.textSecondary },
          splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } },
        },
    series: props.series.map((item) => ({
      name: item.name,
      type: 'bar',
      data: bars(item.data),
      label: { show: props.showValue, position: isHorizontal ? 'right' : 'top', color: palette.textSecondary },
      barMaxWidth: isHorizontal ? 16 : 32,
      itemStyle: { borderRadius: isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0] },
      emphasis: { focus: 'series' },
    })),
  } as EChartsOption;
}

const { chartRef, getChart } = useChart(() => {
  getChart()?.setOption(buildOption(), { notMerge: true });
});

// 数据 / 方向变化时重绘
watch(props, () => getChart()?.setOption(buildOption(), { notMerge: true }), { deep: true });
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
