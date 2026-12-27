/**
 * DictTag 组件测试。
 *
 * 锁死四条规则：
 * 1. 有字典 → 用字典 label 渲染（不再手写 labelOf）；
 * 2. 字典未命中 → 原样显示值（排查「字典没维护却已在用」的数据问题）；
 * 3. 不传 dictType → 不发字典请求，按 value 原文 + 显式/自动着色展示；
 * 4. 同一值的自动配色稳定（哈希派生，刷新与换页都不变）。
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const getDictDataApi = vi.fn();
vi.mock('@/api/dict', () => ({ getDictDataApi: (...args: unknown[]) => getDictDataApi(...args) }));

const { clearDictCache } = await import('@/composables/useDict');
const DictTag = (await import('@/components/DictTag/index.vue')).default;

/**
 * 挂载 DictTag。
 * 测试环境没有 vite 的 Components resolver，el-tag 不会被自动注册，
 * 故用 stub 承接：渲染成带 `el-tag el-tag--<type>` class 的 span，
 * 便于断言文本与配色（真实环境里由 ElementPlusResolver 按需引入）。
 */
function mountTag(props: Record<string, unknown> = {}) {
  return mount(DictTag, {
    props,
    global: {
      stubs: {
        'el-tag': {
          name: 'ElTag',
          props: ['type', 'size', 'plain', 'title'],
          template: '<span class="el-tag" :class="type ? `el-tag--${type}` : \'\'"><slot /></span>',
        },
      },
    },
  });
}

describe('DictTag', () => {
  beforeEach(() => {
    getDictDataApi.mockReset();
    clearDictCache();
  });

  it('本地选项和表单一致处理布尔值，无需读取接口', () => {
    const tag = mountTag({
      dictType: 'flag',
      options: [{ label: '关闭', value: '0' }],
      valueType: 'boolean',
      value: false,
    });
    expect(tag.text()).toBe('关闭');
    expect(getDictDataApi).not.toHaveBeenCalled();
  });

  it('有字典：用字典标签渲染，不显示原始值', async () => {
    getDictDataApi.mockResolvedValue([
      { label: '男', value: '1' },
      { label: '女', value: '2' },
    ]);
    const wrapper = mountTag({ dictType: 'sys_user_sex', value: '1' });
    await flushPromises();
    expect(wrapper.text()).toBe('男');
    expect(getDictDataApi).toHaveBeenCalledWith('sys_user_sex');
  });

  it('字典未命中：原样显示值（便于排查未维护的字典）', async () => {
    getDictDataApi.mockResolvedValue([{ label: '男', value: '1' }]);
    const wrapper = mountTag({ dictType: 'sys_user_sex', value: '9' });
    await flushPromises();
    expect(wrapper.text()).toBe('9');
  });

  it('不传 dictType：不发字典请求，按 value 原文展示', async () => {
    const wrapper = mountTag({ value: 3 });
    await flushPromises();
    expect(wrapper.text()).toBe('3');
    expect(getDictDataApi).not.toHaveBeenCalled();
  });

  it('空值统一显示占位符 -', async () => {
    getDictDataApi.mockResolvedValue([{ label: '男', value: '1' }]);
    const wrapper = mountTag({ dictType: 'sys_user_sex', value: null });
    await flushPromises();
    expect(wrapper.text()).toBe('-');
  });

  it('自动配色稳定：同值两次挂载颜色一致', async () => {
    getDictDataApi.mockResolvedValue([{ label: '启用', value: '1' }]);
    const a = mountTag({ dictType: 'sys_common_status', value: '1' });
    const b = mountTag({ dictType: 'sys_common_status', value: '1' });
    await flushPromises();
    expect(a.find('.el-tag').classes().join()).toBe(b.find('.el-tag').classes().join());
  });

  it('显式 type 优先于自动配色', async () => {
    getDictDataApi.mockResolvedValue([{ label: '危险', value: '0' }]);
    const wrapper = mountTag({ dictType: 'sys_common_status', value: '0', type: 'danger' });
    await flushPromises();
    expect(wrapper.find('.el-tag').classes()).toContain('el-tag--danger');
  });
});
