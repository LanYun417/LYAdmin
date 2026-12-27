<script setup lang="ts">
/**
 * FunnelChart 漏斗图（基于 useChart）。
 * 模块职责：转化 / 流失分析的标准封装。漏斗项自上而下按传入顺序排列，
 * 每项显示名称、数值与相对首项的转化率。
 */
import { type EChartsOption } from 'echarts';
import { getChartPalette } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import { useChart } from '@/composables/useChart';

defineOptions({ name: 'FunnelChart' });

interface Props {
  /** 漏斗项（顺序即层级，首项为 100% 基准） */
  data: Array<{ name: string; value: number }>;
}

const props = defineProps<Props>();

const appStore = useAppStore();

function buildOption(): EChartsOption {
  const palette = getChartPalette(appStore.dark);
  return {
    tooltip: {
      trigger: 'item',
      renderMode: 'richText',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      textStyle: { color: palette.tooltipText },
      formatter: (params: { name: string; value: number }) => {
        // 相对首项的转化率（漏斗语义）
        const first = props.data[0]?.value ?? 1;
        const rate = first > 0 ? ((params.value / first) * 100).toFixed(1) : '0.0';
        return `${params.name}：${params.value}（转化率 ${rate}%）`;
      },
    },
    series: [
      {
        name: '漏斗',
        type: 'funnel',
        left: '10%',
        right: '10%',
        top: 16,
        bottom: 16,
        minSize: '12%',
        maxSize: '100%',
        sort: 'none', // 保持传入顺序（漏斗顺序即业务语义）
        gap: 2,
        label: { show: true, position: 'inside', color: '#ffffff', fontSize: 12 },
        itemStyle: { borderColor: palette.cardBg, borderWidth: 1 },
        emphasis: { label: { fontSize: 14, fontWeight: 600 } },
        data: props.data,
      },
    ],
  } as EChartsOption;
}

const { chartRef, getChart } = useChart((): void => {
  getChart()?.setOption(buildOption());
});

// 数据变化重绘
watch(
  () => props.data,
  () => getChart()?.setOption(buildOption()),
  { deep: true },
);
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
