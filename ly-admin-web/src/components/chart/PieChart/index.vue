<script setup lang="ts">
/**
 * PieChart 饼图 / 环形图（基于 useChart）。
 * 模块职责：占比类数据的标准封装——内置 CHART_COLORS 色板、中心合计
 * 文案（环形图模式）、点击事件，主题暗黑适配由 chartTheme 负责。
 */
import { type EChartsOption } from 'echarts';
import { getChartPalette, CHART_COLORS } from '@/utils/chartTheme';
import { useAppStore } from '@/store/modules/app';
import { useChart } from '@/composables/useChart';

defineOptions({ name: 'PieChart' });

interface Props {
  /** 数据项 */
  data: Array<{ name: string; value: number }>;
  /** 环形图（中心显示合计），否则实心饼图 */
  doughnut?: boolean;
  /** 中心标题（环形图模式，默认「合计」） */
  centerLabel?: string;
  /** 是否显示图例 */
  legend?: boolean;
  /** 展示前 N 项，合计和百分比仍以全部数据为准。 */
  topN?: number;
  rose?: boolean;
  unit?: string;
}

const props = withDefaults(defineProps<Props>(), {
  doughnut: true,
  centerLabel: '合计',
  legend: true,
});

const emit = defineEmits<{
  /** 点击扇区（name 为数据项名） */
  (e: 'click', name: string): void;
}>();

const appStore = useAppStore();

/** 合计（环形图中心展示）。 */
const total = computed(() => props.data.reduce((sum, item) => sum + (item.value || 0), 0));

const items = computed(() =>
  props.topN && props.topN > 0 ? [...props.data].sort((a, b) => b.value - a.value).slice(0, props.topN) : props.data,
);
function percentage(value: number) {
  return total.value > 0 ? `${((value / total.value) * 100).toFixed(1)}%` : '0%';
}

function buildOption(): EChartsOption {
  const palette = getChartPalette(appStore.dark);
  return {
    color: [...CHART_COLORS],
    tooltip: {
      trigger: 'item',
      renderMode: 'richText',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      textStyle: { color: palette.tooltipText },
      formatter: (params: { name: string; value: number }) =>
        `${params.name}：${params.value}${props.unit ?? ''}（${percentage(params.value)}）`,
    },
    legend: props.legend
      ? {
          bottom: 0,
          icon: 'circle',
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: palette.textSecondary, fontSize: 12 },
        }
      : undefined,
    series: [
      {
        name: props.centerLabel,
        type: 'pie',
        radius: props.doughnut ? (props.rose ? ['32%', '72%'] : ['45%', '70%']) : '70%',
        roseType: props.rose ? 'radius' : false,
        clockwise: !props.rose,
        center: props.legend ? ['50%', '44%'] : ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: palette.cardBg, borderWidth: 2, borderRadius: 4 },
        label: {
          show: props.rose,
          color: palette.text,
          formatter: (params: { name: string; value: number }) => `${params.name} ${percentage(params.value)}`,
        },
        labelLine: { length: 12, length2: 8, lineStyle: { color: palette.axisLine } },
        emphasis: {
          scaleSize: 6,
          label: { show: true, fontSize: 14, fontWeight: 600, color: palette.text },
        },
        data: items.value,
      },
    ],
    // 环形图中心的合计文案（graphic 而非 title：可精确控制在圆心）
    graphic: props.doughnut
      ? [
          {
            type: 'text',
            left: 'center',
            top: props.legend ? '38%' : '44%',
            silent: true,
            style: {
              text: String(total.value),
              textAlign: 'center',
              fill: palette.text,
              fontSize: 24,
              fontWeight: 700,
            },
          },
          {
            type: 'text',
            left: 'center',
            top: props.legend ? '50%' : '56%',
            silent: true,
            style: { text: props.centerLabel, textAlign: 'center', fill: palette.textSecondary, fontSize: 12 },
          },
        ]
      : [],
  } as EChartsOption;
}

const { chartRef, getChart } = useChart((): void => {
  const instance = getChart();
  if (!instance) {
    return;
  }
  instance.setOption(buildOption(), { notMerge: true });
  instance.off('click');
  instance.on('click', (params: { name?: string }) => {
    if (params.name) {
      emit('click', params.name);
    }
  });
});

// 数据 / 模式变化重绘
watch(props, () => getChart()?.setOption(buildOption(), { notMerge: true }), { deep: true });
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
