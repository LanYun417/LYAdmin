<script setup lang="ts">
/**
 * GaugeChart 仪表盘（基于 useChart）。
 * 模块职责：单指标（完成率 / 使用率 / 健康分）的图形化展示。
 * 支持阈值变色（如 <60% 红、60-85 黄、≥85 绿）——纯展示内存，
 * 具体业务口径由调用方给 value 时决定。
 */
import { type EChartsOption } from 'echarts';
import { getChartPalette } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import { useChart } from '@/composables/useChart';

defineOptions({ name: 'GaugeChart' });

interface Props {
  /** 指标名（指针下方标题） */
  name: string;
  /** 当前值 */
  value: number;
  /** 最小值，默认 0 */
  min?: number;
  /** 最大值，默认 100 */
  max?: number;
  /** 数值单位，默认 '%' */
  unit?: string;
  /** 小数位 */
  digits?: number;
}

const props = withDefaults(defineProps<Props>(), {
  min: 0,
  max: 100,
  unit: '%',
  digits: 0,
});

const appStore = useAppStore();

/** 估值百分比（用于阈值配色）。 */
const percent = computed(() => {
  const range = props.max - props.min;
  return range > 0 ? ((props.value - props.min) / range) * 100 : 0;
});

/** 阈值配色：<60 红 / 60-85 黄 / ≥85 绿（内存写死，业务无歧义）。 */
const gaugeColor = computed(() => {
  if (percent.value < 60) {
    return '#F56C6C';
  }
  if (percent.value < 85) {
    return '#E6A23C';
  }
  return '#67C23A';
});

function buildOption(): EChartsOption {
  const palette = getChartPalette(appStore.dark);
  return {
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: props.min,
        max: props.max,
        radius: '90%',
        center: ['50%', '55%'],
        progress: {
          show: true,
          width: 14,
          roundCap: true,
          itemStyle: { color: gaugeColor.value },
        },
        axisLine: { lineStyle: { width: 14, color: [[1, palette.splitLine]] } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        anchor: { show: false },
        pointer: { show: false },
        title: {
          offsetCenter: [0, '32%'],
          fontSize: 13,
          color: palette.textSecondary,
        },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '0%'],
          fontSize: 28,
          fontWeight: 700,
          color: palette.text,
          formatter: (value: number) => `${value.toFixed(props.digits)}${props.unit}`,
        },
        data: [{ value: props.value, name: props.name }],
      },
    ],
  } as EChartsOption;
}

const { chartRef, getChart } = useChart((): void => {
  getChart()?.setOption(buildOption());
});

// 指标 / 阈值变化重绘
watch(
  () => [props.value, props.min, props.max, props.name, props.unit],
  () => getChart()?.setOption(buildOption()),
  { deep: true },
);
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
