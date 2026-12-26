<script setup lang="ts">
/** 单序列趋势折线图。模块职责：渲染一条折线（登录次数 / 活跃用户等）并标注峰值点。 */

import { useChart } from '@/composables/useChart';
import { GRID_AXIS_LABEL_FIT, getChartPalette, hexToRgba, verticalGradient } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import type { LoginTrend } from '@/types/api';

defineOptions({ name: 'TrendChart' });

const props = withDefaults(
  defineProps<{
    /** 趋势数据（dates ↔ counts 一一对应） */
    data: LoginTrend;
    /** 序列名称（tooltip / 图例 / 峰值标注用） */
    name?: string;
  }>(),
  { name: '登录次数' },
);

const appStore = useAppStore();
const { chartRef, getChart } = useChart(render);

/** 渲染图表 */
function render(): void {
  const chart = getChart();
  if (!chart) {
    return;
  }
  const palette = getChartPalette(appStore.dark);
  const primary = appStore.primaryColor;
  const hasData = props.data.counts.length > 0;

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      textStyle: { color: palette.tooltipText },
      axisPointer: { type: 'line', lineStyle: { color: hexToRgba(primary, 0.4) } },
    },
    grid: { left: 8, right: 16, top: 40, bottom: 8, ...GRID_AXIS_LABEL_FIT },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.data.dates,
      axisLine: { lineStyle: { color: palette.axisLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.textSecondary, fontSize: 12, margin: 12 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: palette.textSecondary, fontSize: 12 },
      splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } },
    },
    series: [
      {
        name: props.name,
        type: 'line',
        smooth: 0.4,
        symbol: 'circle',
        symbolSize: 8,
        showSymbol: false,
        lineStyle: { width: 3, color: primary },
        itemStyle: { color: primary, borderColor: palette.cardBg, borderWidth: 2 },
        emphasis: { focus: 'series' },
        areaStyle: {
          color: verticalGradient(hexToRgba(primary, 0.32), hexToRgba(primary, 0.02)),
        },
        markPoint: hasData
          ? {
              symbol: 'pin',
              symbolSize: 48,
              itemStyle: { color: primary },
              label: { fontSize: 11, color: '#ffffff' },
              data: [{ type: 'max', name: '峰值' }],
            }
          : undefined,
        data: props.data.counts,
      },
    ],
  });
}

watch(() => props.data, render);
</script>

<template>
  <div ref="chartRef" class="w-full h-75" />
</template>
