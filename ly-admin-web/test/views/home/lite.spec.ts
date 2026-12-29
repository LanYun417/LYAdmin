import { mount } from '@vue/test-utils';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { i18n } from '@/locales';
import { preferLiteCharts } from '@/views/home/connection';
import LiteTrend from '@/views/home/components/LiteTrend.vue';
import LiteRanking from '@/views/home/components/LiteRanking.vue';

const global = { plugins: [i18n] };
describe('弱网首页', () => {
  afterEach(() => vi.restoreAllMocks());
  it('节省流量、低速网络或足量的慢速冷加载样本才建议轻量模式', () => {
    vi.spyOn(performance, 'now').mockReturnValue(30_000);
    expect(preferLiteCharts({ saveData: true }, [])).toBe(true);
    expect(preferLiteCharts({ effectiveType: '3g' }, [])).toBe(true);
    expect(preferLiteCharts({ downlink: 1.5 }, [])).toBe(true);
    expect(preferLiteCharts({}, [])).toBe(false);
    const resource = {
      name: location.origin + '/assets/main.js',
      startTime: 26_000,
      responseEnd: 28_000,
      transferSize: 128 * 1024,
    };
    expect(preferLiteCharts({}, [resource])).toBe(true);
    for (const partial of [
      { startTime: 10_000 },
      { transferSize: 0 },
      { transferSize: 20 * 1024 },
      { name: location.origin + '/api/test' },
      { name: 'https://example.org/assets/app.js' },
      { responseEnd: 26_100 },
    ]) {
      expect(preferLiteCharts({}, [{ ...resource, ...partial }])).toBe(false);
    }
  });
  it('趋势默认显示最后一天，键盘与范围切换后读数同步；零值和单日均有有效坐标', async () => {
    const chart = mount(LiteTrend, {
      global,
      props: {
        dates: ['01-01', '01-02'],
        series: [
          { name: '请求', values: [8, 0] },
          { name: '错误', values: [2, 0] },
        ],
      },
    });
    const input = chart.get('input');
    expect(input.attributes('aria-valuetext')).toBe('01-02 · 请求 0 · 错误 0');
    await input.setValue(0);
    expect(input.attributes('aria-valuetext')).toContain('01-01 · 请求 8 · 错误 2');
    await chart.setProps({ dates: ['01-03'], series: [{ name: '请求', values: [0] }] });
    expect(chart.get('polyline').attributes('points')).toBe('50,100');
    await chart.setProps({ dates: [] });
    expect(chart.text()).toBe('暂无数据');
    chart.unmount();
  });
  it('排名占比按全部项目计算，不改变接口数组，空数据与全零有兜底', async () => {
    const data = [
      { name: 'A', value: 1 },
      { name: 'B', value: 3 },
    ];
    const ranking = mount(LiteRanking, { global, props: { top: 1, data } });
    expect(ranking.text()).toContain('共 4 条');
    expect(ranking.text()).toContain('75.0%');
    expect(ranking.text()).not.toContain('A');
    expect(data[0].name).toEqual('A');
    await ranking.setProps({ data: [{ name: 'A', value: 0 }] });
    expect(ranking.html()).not.toMatch(/NaN|Infinity/);
    await ranking.setProps({ data: [] });
    expect(ranking.text()).toBe('暂无数据');
    ranking.unmount();
  });
});
