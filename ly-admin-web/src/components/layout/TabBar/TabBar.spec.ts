/**
 * TabBar 组件测试。
 *
 * 锁死六条规则：
 * 1. 点击页签 emit update:modelValue；
 * 2. affix 页签不渲染关闭按钮，非 affix 渲染；
 * 3. 点击关闭按钮 emit close；
 * 4. 右键非 affix 页签打开菜单，「关闭其他」可点并 emit close-others；
 * 5. 右键 affix 页签：关闭类菜单项禁用，刷新可用；
 * 6. 激活态样式跟随 modelValue。
 */
import { describe, expect, it } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const TabBar = (await import('@/components/layout/TabBar/index.vue')).default;

const TABS = [
  { path: '/home', title: '首页', affix: true },
  { path: '/users', title: '用户管理' },
  { path: '/roles', title: '角色管理' },
];

/** 挂载 TabBar。 */
function mountBar() {
  return mount(TabBar, {
    props: { tabs: TABS, modelValue: '/home' },
    global: { stubs: { teleport: true } },
  });
}

describe('TabBar', () => {
  it('点击页签 emit update:modelValue', async () => {
    const wrapper = mountBar();
    await wrapper.findAll('.tab-bar__item')[1]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['/users']]);
  });

  it('affix 页签不渲染关闭按钮；非 affix 渲染', () => {
    const wrapper = mountBar();
    const items = wrapper.findAll('.tab-bar__item');
    expect(items[0]!.find('.tab-bar__close').exists()).toBe(false);
    expect(items[1]!.find('.tab-bar__close').exists()).toBe(true);
  });

  it('点击关闭按钮 emit close', async () => {
    const wrapper = mountBar();
    await wrapper.findAll('.tab-bar__item')[1]!.find('.tab-bar__close').trigger('click');
    expect(wrapper.emitted('close')).toEqual([['/users']]);
  });

  it('右键非 affix 页签打开菜单，「关闭其他」可点并 emit', async () => {
    const wrapper = mountBar();
    await wrapper.findAll('.tab-bar__item')[1]!.trigger('contextmenu');
    await flushPromises();
    expect(wrapper.find('.tab-bar__menu').exists()).toBe(true);

    const items = wrapper.findAll('.tab-bar__menu li');
    expect(items[0]!.classes()).not.toContain('is-disabled');
    await items[0]!.trigger('click');
    expect(wrapper.emitted('close-others')).toEqual([['/users']]);
  });

  it('右键 affix 页签：关闭类菜单项禁用，刷新可用', async () => {
    const wrapper = mountBar();
    await wrapper.findAll('.tab-bar__item')[0]!.trigger('contextmenu');
    await flushPromises();
    const items = wrapper.findAll('.tab-bar__menu li');
    expect(items[0]!.classes()).toContain('is-disabled');
    expect(items[1]!.classes()).toContain('is-disabled');
    expect(items[2]!.classes()).toContain('is-disabled');
    expect(items[3]!.classes()).not.toContain('is-disabled');
    await items[3]!.trigger('click');
    expect(wrapper.emitted('refresh')).toEqual([['/home']]);
  });

  it('激活态样式跟随 modelValue', () => {
    const wrapper = mountBar();
    const items = wrapper.findAll('.tab-bar__item');
    expect(items[0]!.classes()).toContain('is-active');
    expect(items[1]!.classes()).not.toContain('is-active');
  });
});
