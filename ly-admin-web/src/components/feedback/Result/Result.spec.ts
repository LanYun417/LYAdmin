/**
 * Result 组件测试。
 *
 * 锁死四条规则：
 * 1. 状态映射决定图标 class 与配色变量；
 * 2. 未知状态回退 info（不崩）；
 * 3. icon/description/actions 插槽可覆盖默认；
 * 4. 不传 slots 时不渲染对应区域。
 */
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

const Result = (await import('@/components/feedback/Result/index.vue')).default;

/** 挂载 Result。 */
function mountResult(props: Record<string, unknown> = {}, slots: Record<string, string> = {}) {
  return mount(Result, { props, slots });
}

describe('Result', () => {
  it('status 决定图标 class', () => {
    const wrapper = mountResult({ status: 'success' });
    expect(wrapper.find('.result__icon i').classes()).toContain('bi-check-circle-fill');
    const error = mountResult({ status: 'error' });
    expect(error.find('.result__icon i').classes()).toContain('bi-x-circle-fill');
    const forbidden = mountResult({ status: '403' });
    expect(forbidden.find('.result__icon i').classes()).toContain('bi-shield-lock-fill');
  });

  it('未知状态回退 info 图标', () => {
    const wrapper = mountResult({ status: 'whatever' });
    expect(wrapper.find('.result__icon i').classes()).toContain('bi-info-circle-fill');
  });

  it('title 与 description 渲染', () => {
    const wrapper = mountResult({ title: '操作成功', description: '数据已保存' });
    expect(wrapper.find('.result__title').text()).toBe('操作成功');
    expect(wrapper.find('.result__description').text()).toBe('数据已保存');
  });

  it('icon / description 插槽覆盖默认', () => {
    const wrapper = mountResult(
      { status: 'success' },
      { icon: '<i class="my-icon" />', description: '<span class="my-desc">自定义</span>' },
    );
    expect(wrapper.find('.my-icon').exists()).toBe(true);
    expect(wrapper.find('.my-desc').text()).toBe('自定义');
  });

  it('actions 插槽渲染操作区；未传时不渲染', () => {
    const withActions = mountResult({}, { actions: '<button class="go-back">返回</button>' });
    expect(withActions.find('.result__actions .go-back').exists()).toBe(true);
    const withoutActions = mountResult({});
    expect(withoutActions.find('.result__actions').exists()).toBe(false);
  });

  it('附加内容插槽渲染', () => {
    const wrapper = mountResult({}, { default: '<div class="extra-info">明细</div>' });
    expect(wrapper.find('.result__extra .extra-info').exists()).toBe(true);
  });
});
