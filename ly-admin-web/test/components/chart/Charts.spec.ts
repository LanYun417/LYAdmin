/**
 * 图表组件（Pie / Funnel / Gauge）测试。
 *
 * 图表类组件的价值全在「option 构建」上（渲染由 ECharts 负责），
 * 故这类测试的共同模式：mock useChart 拿到 render 回调，手动执行后
 * 断言 setOption 收到的结构。
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { mount as mountWrapper } from '@vue/test-utils';

/** 捕获 useChart 的 render 回调与 setOption。 */
const captured: { render?: () => void; options: unknown[] } = { options: [] };
const setOption = vi.fn((option: unknown) => {
  captured.options.push(option);
  return {};
});
const off = vi.fn();
const on = vi.fn();

vi.mock('@/composables/useChart', () => ({
  useChart: (render: () => void) => {
    captured.render = render;
    return { chartRef: ref(null), getChart: () => ({ setOption, off, on }) };
  },
}));

// store / 主题依赖 mock 掉，避免真实 pinia 与主题副作用
vi.mock('@/store/modules/app', () => ({
  useAppStore: () => ({ dark: false, primaryColor: '#409eff' }),
}));

const { ref } = await import('vue');
const BarChart = (await import('@/components/chart/BarChart/index.vue')).default;
const PieChart = (await import('@/components/chart/PieChart/index.vue')).default;
const FunnelChart = (await import('@/components/chart/FunnelChart/index.vue')).default;
const GaugeChart = (await import('@/components/chart/GaugeChart/index.vue')).default;

/** 挂载图表组件（组件只跑 buildOption，渲染被 useChart mock 接管）。 */
function mount(component: unknown, props: Record<string, unknown>) {
  return mountWrapper(component, { props, global: { stubs: { 'el-tag': true } } });
}

describe('PieChart', () => {
  beforeEach(() => {
    captured.options = [];
    setOption.mockClear();
  });

  it('环形图默认开：radius 双值 + 中心合计 graphic', () => {
    mount(PieChart, {
      data: [
        { name: 'A', value: 60 },
        { name: 'B', value: 40 },
      ],
    });
    captured.render!();
    const option = captured.options[0] as { series: Array<{ radius: unknown }>; graphic: unknown[] };
    expect(option.series[0]!.radius).toEqual(['45%', '70%']);
    // 中心两个文案：合计数字 + 标签
    expect(option.graphic).toHaveLength(2);
    expect((option.graphic[0] as { style: { text: string } }).style.text).toBe('100');
  });

  it('实心饼图模式：radius 单值、无中心文案', () => {
    mount(PieChart, { data: [{ name: 'A', value: 60 }], doughnut: false });
    captured.render!();
    const option = captured.options[0] as { series: Array<{ radius: unknown }>; graphic: unknown[] };
    expect(option.series[0]!.radius).toBe('70%');
    expect(option.graphic).toHaveLength(0);
  });

  it('使用 CHART_COLORS 色板', () => {
    mount(PieChart, { data: [{ name: 'A', value: 1 }] });
    captured.render!();
    const option = captured.options[0] as { color: string[] };
    expect(option.color.length).toBeGreaterThanOrEqual(8);
    expect(option.color[0]).toBe('#5B8FF9');
  });
});

it('Top N 的百分比和中心合计使用全部数据，切换配置后清除旧图形', async () => {
  const data = [
    { name: 'B', value: 10 },
    { name: 'A', value: 30 },
  ];
  const wrapper = mountWrapper(PieChart, { props: { data, topN: 1, rose: true } });
  captured.render!();
  const option = captured.options.at(-1) as {
    series: Array<{ data: unknown[] }>;
    tooltip: { formatter: (value: unknown) => string };
    graphic: Array<{ style: { text: string } }>;
  };
  expect(option.series[0].data).toEqual([data[1]]);
  expect(option.tooltip.formatter(data[1])).toContain('75.0%');
  expect(option.graphic[0].style.text).toBe('40');
  expect(data[0].name).toBe('B');
  await wrapper.setProps({ doughnut: false, topN: 2 });
  expect(setOption).toHaveBeenLastCalledWith(expect.objectContaining({ graphic: [] }), { notMerge: true });
});

it('柱图高亮与单位可动态变更', async () => {
  const wrapper = mountWrapper(BarChart, {
    props: { xData: ['甲', '乙'], series: [{ name: '数量', data: [1, 2] }], highlightMax: true },
  });
  captured.render!();
  const option = captured.options.at(-1) as { series: Array<{ data: Array<{ itemStyle: unknown }> }> };
  expect(option.series[0].data[0].itemStyle).not.toEqual(option.series[0].data[1].itemStyle);
  await wrapper.setProps({ unit: '人', highlightMax: false });
  const next = captured.options.at(-1) as { tooltip: { valueFormatter: (n: number) => string } };
  expect(next.tooltip.valueFormatter(3)).toBe('3 人');
});

describe('FunnelChart', () => {
  beforeEach(() => {
    captured.options = [];
    setOption.mockClear();
  });

  it('sort: none（漏斗顺序即业务语义，不重排）', () => {
    mount(FunnelChart, {
      data: [
        { name: '曝光', value: 1000 },
        { name: '点击', value: 200 },
      ],
    });
    captured.render!();
    const option = captured.options[0] as { series: Array<{ sort: string; data: unknown[] }> };
    expect(option.series[0]!.sort).toBe('none');
    expect(option.series[0]!.data).toHaveLength(2);
  });

  it('tooltip formatter 输出转化率（相对首项）', () => {
    mount(FunnelChart, {
      data: [
        { name: '曝光', value: 1000 },
        { name: '点击', value: 250 },
      ],
    });
    captured.render!();
    const option = captured.options[0] as { tooltip: { formatter: (p: unknown) => string } };
    const text = option.tooltip.formatter({ name: '点击', value: 250 });
    expect(text).toContain('25.0%');
  });
});

describe('GaugeChart', () => {
  beforeEach(() => {
    captured.options = [];
    setOption.mockClear();
  });

  it('detail formatter 带单位与小数位', () => {
    mount(GaugeChart, { name: '磁盘使用率', value: 66.5, digits: 1, unit: '%' });
    captured.render!();
    const option = captured.options[0] as { series: Array<{ detail: { formatter: (v: number) => string } }> };
    expect(option.series[0]!.detail.formatter(66.5)).toBe('66.5%');
  });

  it('阈值配色：低值红 / 中间黄 / 高值绿', () => {
    const progressColor = (value: number): unknown => {
      captured.options = [];
      mount(GaugeChart, { name: 'x', value });
      captured.render!();
      const option = captured.options[0] as { series: Array<{ progress: { itemStyle: { color: unknown } } }> };
      return option.series[0]!.progress.itemStyle.color;
    };
    expect(progressColor(30)).toBe('#F56C6C');
    expect(progressColor(70)).toBe('#E6A23C');
    expect(progressColor(95)).toBe('#67C23A');
  });

  it('自定义 min/max（非 0-100 量程）', () => {
    mount(GaugeChart, { name: 'QPS', value: 800, min: 0, max: 2000, unit: ' qps' });
    captured.render!();
    const option = captured.options[0] as { series: Array<{ min: number; max: number }> };
    expect(option.series[0]!.min).toBe(0);
    expect(option.series[0]!.max).toBe(2000);
  });
});
