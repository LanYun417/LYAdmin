/**
 * ChartCard 组件测试。
 *
 * 锁死四条规则：
 * 1. loading 时显示骨架且不渲染插槽内容（避免图表在假 loading 后重复渲染）；
 * 2. empty 时显示空态占位（不塌陷成一条）；
 * 3. 数据正常时插槽内容渲染、无骨架无空态；
 * 4. loading 优先于 empty（先加载后判空，避免加载中闪空态）。
 */
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

const ChartCard = (await import('@/components/chart/ChartCard/index.vue')).default;

/** 挂载 ChartCard（stub el-card 透传 header 与默认插槽，避免 EP 内部 DOM）。 */
function mountCard(props: Record<string, unknown> = {}, slots: Record<string, string> = {}) {
  return mount(ChartCard, {
    props: { title: '测试图表', ...props },
    slots,
    global: {
      stubs: {
        ElIcon: true,
        'el-card': {
          name: 'ElCard',
          props: ['shadow'],
          emits: [],
          template:
            '<div class="card"><header v-if="$slots.header"><slot name="header" /></header><div class="card__body"><slot /></div></div>',
        },
      },
    },
  });
}

describe('ChartCard', () => {
  it('正常状态：渲染插槽内容，无骨架无空态', () => {
    const wrapper = mountCard({}, { default: '<div class="my-chart">图表</div>' });
    expect(wrapper.find('.my-chart').exists()).toBe(true);
    expect(wrapper.find('.chart-card__skeleton').exists()).toBe(false);
    expect(wrapper.find('.chart-empty').exists()).toBe(false);
  });

  it('loading：显示骨架且不渲染插槽', () => {
    const wrapper = mountCard({ loading: true }, { default: '<div class="my-chart">图表</div>' });
    expect(wrapper.find('.my-chart').exists()).toBe(false);
    expect(wrapper.find('.chart-card__skeleton').exists()).toBe(true);
    // 骨架有固定条数（6 条），保证高度稳定
    expect(wrapper.findAll('.chart-card__skeleton-bar')).toHaveLength(6);
  });

  it('empty：显示空态文案', () => {
    const wrapper = mountCard({ empty: true, emptyText: '这一段没有数据' }, { default: '<div class="my-chart" />' });
    expect(wrapper.find('.my-chart').exists()).toBe(false);
    expect(wrapper.find('.chart-empty__text').text()).toBe('这一段没有数据');
  });

  it('loading 优先于 empty（加载中不闪空态）', () => {
    const wrapper = mountCard({ loading: true, empty: true });
    expect(wrapper.find('.chart-card__skeleton').exists()).toBe(true);
    expect(wrapper.find('.chart-empty').exists()).toBe(false);
  });

  it('extra 操作插槽渲染在头部', () => {
    const wrapper = mountCard({}, { extra: '<button class="my-extra">导出</button>' });
    expect(wrapper.find('.my-extra').exists()).toBe(true);
  });
});
