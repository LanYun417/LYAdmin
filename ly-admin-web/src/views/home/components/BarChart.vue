<script setup lang="ts">
/** 各角色用户数柱状图。模块职责：按角色维度渲染用户数，最大值柱高亮，跟随主题重绘。 */

import { useChart } from '@/composables/useChart';
import { GRID_AXIS_LABEL_FIT, getChartPalette, hexToRgba, verticalGradient } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import type { RoleUserCount } from '@/types/api';

defineOptions({ name: 'BarChart' });

const props = defineProps<{
  /** 各角色用户数 */
  data: RoleUserCount;
}>();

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
  const counts = props.data.counts;
  const max = counts.length ? Math.max(...counts) : 0;

  // 普通柱用主题色渐变，最大值柱用更饱和的高亮渐变
  const data = counts.map((value) => ({
    value,
    itemStyle: {
      color:
        value === max && max > 0
          ? verticalGradient(primary, hexToRgba(primary, 0.55))
          : verticalGradient(hexToRgba(primary, 0.85), hexToRgba(primary, 0.25)),
    },
  }));

  chart.setOption({
    tooltip: {
      trigger: 'axis',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      textStyle: { color: palette.tooltipText },
      axisPointer: { type: 'shadow', shadowStyle: { color: hexToRgba(primary, 0.06) } },
    },
    grid: { left: 8, right: 16, top: 32, bottom: 8, ...GRID_AXIS_LABEL_FIT },
    xAxis: {
      type: 'category',
      data: props.data.names,
      axisLine: { lineStyle: { color: palette.axisLine } },
      axisTick: { show: false },
      axisLabel: { color: palette.textSecondary, fontSize: 12, interval: 0, margin: 12 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { color: palette.textSecondary, fontSize: 12 },
      splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } },
    },
    series: [
      {
        name: '用户数',
        type: 'bar',
        barMaxWidth: 36,
        itemStyle: { borderRadius: [6, 6, 0, 0] },
        label: { show: true, position: 'top', color: palette.textSecondary, fontSize: 12 },
        emphasis: { itemStyle: { shadowBlur: 12, shadowColor: hexToRgba(primary, 0.35) } },
        data,
      },
    ],
  });
}

watch(() => props.data, render);
</script>

<template>
  <div ref="chartRef" class="w-full h-75" />
</template>
