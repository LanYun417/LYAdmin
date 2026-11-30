/**
 * Timeline 组件测试 + relativeTime 工具测试。
 *
 * 锁死四条规则：
 * 1. 状态 → el-timeline-item type 映射（error→danger、active→primary、pending→info、done→success）；
 * 2. relative 格式走 relativeTime 工具；
 * 3. pending 节点 hollow；
 * 4. relativeTime 的边界（刚刚/分钟/小时/天/未来时间）。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

vi.mock('@/utils/element', () => ({
  ElMessage: { success: vi.fn(), warning: vi.fn() },
}));

const { relativeTime } = await import('@/utils/relative-time');
const Timeline = (await import('@/components/data/Timeline/index.vue')).default;

/** 挂载 Timeline（stub el-timeline 保留默认插槽）。 */
function mountTimeline(nodes: unknown[]) {
  return mount(Timeline, {
    props: { nodes: nodes as never },
    global: {
      stubs: {
        'el-timeline': { template: '<div class="tl"><slot /></div>' },
        'el-timeline-item': {
          name: 'ElTimelineItem',
          props: ['type', 'icon', 'color', 'hollow', 'size'],
          template: '<div class="tl-item"><slot /></div>',
        },
      },
    },
  });
}

const NODES = [
  { key: 1, title: '创建', status: 'done', time: '2026-11-20T09:00:00' },
  { key: 2, title: '审批中', status: 'active', time: new Date().toISOString(), timeFormat: 'relative' as const },
  { key: 3, title: '已驳回', status: 'error', time: '2026-11-22T10:00:00', description: '不符合规范' },
  { key: 4, title: '待归档', status: 'pending' },
];

describe('Timeline', () => {
  it('状态映射：done→success / active→primary / error→danger / pending→info', () => {
    const wrapper = mountTimeline(NODES);
    const items = wrapper.findAllComponents({ name: 'ElTimelineItem' });
    expect(items[0]!.props('type')).toBe('success');
    expect(items[1]!.props('type')).toBe('primary');
    expect(items[2]!.props('type')).toBe('danger');
    expect(items[3]!.props('type')).toBe('info');
  });

  it('pending 节点 hollow（视觉虚线）', () => {
    const wrapper = mountTimeline(NODES);
    const items = wrapper.findAllComponents({ name: 'ElTimelineItem' });
    expect(items[3]!.props('hollow')).toBe(true);
    expect(items[0]!.props('hollow')).toBe(false);
  });

  it('title / description / time 渲染；relative 走相对时间', () => {
    const wrapper = mountTimeline(NODES);
    expect(wrapper.text()).toContain('创建');
    expect(wrapper.text()).toContain('不符合规范');
    expect(wrapper.text()).toContain('刚刚');
  });

  it('自定义 icon / color 透传', () => {
    const wrapper = mountTimeline([{ key: 1, title: 'x', status: 'done', icon: 'bi-check', color: '#f00' }]);
    const item = wrapper.findComponent({ name: 'ElTimelineItem' });
    expect(item.props('icon')).toBe('bi-check');
    expect(item.props('color')).toBe('#f00');
  });
});

describe('relativeTime', () => {
  it('1 分钟内：刚刚', () => {
    expect(relativeTime(new Date(Date.now() - 30_000).toISOString())).toBe('刚刚');
  });

  it('N 分钟前', () => {
    expect(relativeTime(new Date(Date.now() - 5 * 60_000).toISOString())).toBe('5 分钟前');
  });

  it('N 小时前', () => {
    expect(relativeTime(new Date(Date.now() - 3 * 3_600_000).toISOString())).toBe('3 小时前');
  });

  it('N 天前', () => {
    expect(relativeTime(new Date(Date.now() - 2 * 86_400_000).toISOString())).toBe('2 天前');
  });

  it('超 30 天回落本地日期', () => {
    const old = new Date(Date.now() - 60 * 86_400_000).toISOString();
    expect(relativeTime(old)).toBe(new Date(old).toLocaleDateString());
  });

  it('无法解析时原样返回', () => {
    expect(relativeTime('not-a-date')).toBe('not-a-date');
  });

  it('未来时间（时钟漂移）显示刚刚，不显示负数', () => {
    expect(relativeTime(new Date(Date.now() + 60_000).toISOString())).toBe('刚刚');
  });
});
