import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import DictSelect from '@/components/DictSelect/index.vue';
import DictRadio from '@/components/DictRadio/index.vue';
import DictCheckbox from '@/components/DictCheckbox/index.vue';
import { clearDictCache, refreshDictCache } from '@/composables/useDict';

const load = vi.hoisted(() => vi.fn());
vi.mock('@/api/dict', () => ({ getDictDataApi: load }));

const group = { props: ['modelValue'], template: '<div><slot /></div>' };
const item = { name: 'OptionStub', props: ['value', 'label'], template: '<span>{{ label }}<slot /></span>' };
const global = {
  stubs: {
    ElSelect: group,
    ElRadioGroup: group,
    ElCheckboxGroup: group,
    ElOption: item,
    ElRadio: item,
    ElCheckbox: item,
  },
};
const options = [
  { label: '禁用', value: '0' },
  { label: '启用', value: '1' },
];
const dictType = 'sys_common_status';

describe('字典控件', () => {
  beforeEach(() => {
    clearDictCache();
    load.mockReset();
  });

  it('下拉、单选与多选共用请求，0 保持为 number，刷新后同步', async () => {
    load.mockResolvedValueOnce(options);
    const a = mount(DictSelect, { props: { dictType }, global });
    const b = mount(DictRadio, { props: { dictType }, global });
    const c = mount(DictCheckbox, { props: { dictType, modelValue: [] }, global });
    await flushPromises();
    expect(load).toHaveBeenCalledTimes(1);
    for (const wrapper of [a, b, c]) {
      expect(wrapper.getComponent({ name: 'OptionStub' }).props('value')).toBe(0);
      expect(wrapper.text()).toContain('禁用');
    }
    load.mockResolvedValue([{ value: '0', label: '暂停' }]);
    refreshDictCache(dictType);
    await flushPromises();
    for (const wrapper of [a, b, c]) expect(wrapper.text()).toBe('暂停');
    clearDictCache();
    await flushPromises();
    expect(a.text()).toBe('');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('类型切换和会话清理后忽略过期响应', async () => {
    let done!: (value: typeof options) => void;
    load.mockReturnValueOnce(
      new Promise<typeof options>((resolve) => {
        done = resolve;
      }),
    );
    const a = mount(DictSelect, { props: { dictType }, global });
    clearDictCache();
    load.mockResolvedValue([{ value: '1', label: '新企业' }]);
    const b = mount(DictSelect, { props: { dictType }, global });
    await flushPromises();
    await a.setProps({ dictType: '' });
    done(options);
    await flushPromises();
    expect(a.text()).toBe('');
    expect(b.text()).toBe('新企业');
  });

  it('本地数据不请求服务端，过滤无效和重复的数值键', async () => {
    const a = mount(DictSelect, {
      props: {
        dictType,
        options: [
          ...options,
          { value: '', label: '空' },
          { value: '00', label: '重复' },
          { value: 'bad', label: '坏值' },
        ],
      },
      global,
    });
    expect(a.text()).toBe('禁用启用');
    await a.setProps({ valueType: 'boolean' });
    expect(a.getComponent({ name: 'OptionStub' }).props('value')).toBe(false);
    await a.setProps({ valueType: 'string' });
    expect(a.getComponent({ name: 'OptionStub' }).props('value')).toBe('0');
    expect(load).not.toHaveBeenCalled();
  });
});
