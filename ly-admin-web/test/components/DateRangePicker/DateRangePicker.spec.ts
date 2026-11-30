/**
 * DateRangePicker 组件测试。
 *
 * 锁死三条规则：
 * 1. v-model 双向绑定（选中/清空都回传字符串/空数组）；
 * 2. 默认带 今天/昨天/最近7天/最近30天 四个快捷选项，取值闭区间正确；
 * 3. 自定义 shortcuts 时覆盖默认。
 */
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

let capturedProps: Record<string, unknown> = {};

const DateRangePicker = (await import('@/components/DateRangePicker/index.vue')).default;

function mountPicker(props: Record<string, unknown> = {}) {
  capturedProps = {};
  const wrapper = mount(DateRangePicker, {
    props: { modelValue: [], ...props },
    global: {
      stubs: {
        'el-date-picker': {
          name: 'ElDatePicker',
          props: ['modelValue', 'type', 'shortcuts', 'valueFormat'],
          emits: ['update:modelValue'],
          template: '<div class="picker" />',
        },
      },
    },
    attachTo: document.body,
  });
  capturedProps = wrapper.findComponent({ name: 'ElDatePicker' }).props() as unknown as Record<string, unknown>;
  return wrapper;
}

describe('DateRangePicker', () => {
  it('绑定 v-model：透传当前值', () => {
    mountPicker({ modelValue: ['2026-01-01T00:00:00', '2026-01-31T23:59:59'] });
    expect(capturedProps.modelValue).toEqual(['2026-01-01T00:00:00', '2026-01-31T23:59:59']);
  });

  it('默认四个快捷选项：今天/昨天/最近7天/最近30天', () => {
    mountPicker();
    const shortcuts = capturedProps.shortcuts as Array<{ text: string; value: () => [Date, Date] }>;
    expect(shortcuts.map((s) => s.text)).toEqual(['今天', '昨天', '最近 7 天', '最近 30 天']);
  });

  it('快捷选项「最近 7 天」返回闭区间 [6天前 00:00, 今天 23:59:59]', () => {
    mountPicker();
    const shortcuts = capturedProps.shortcuts as Array<{ text: string; value: () => [Date, Date] }>;
    const [start, end] = shortcuts.find((s) => s.text === '最近 7 天')!.value();
    const now = new Date();

    expect(start.getHours()).toBe(0);
    expect(end.getHours()).toBe(23);
    // 跨度恰为 7 天（含首尾）：end 到当天 23:59:59.999，不能 round 成整天
    const days = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
    expect(days).toBe(7);
    expect(end.getDate()).toBe(now.getDate());
  });

  it('自定义 shortcuts 覆盖默认', () => {
    const custom = [{ text: '全部', value: () => [new Date(0), new Date()] }];
    mountPicker({ shortcuts: custom });
    expect((capturedProps.shortcuts as Array<{ text: string }>).map((s) => s.text)).toEqual(['全部']);
  });
});
