import { mount, flushPromises } from '@vue/test-utils';
import { computed, defineComponent, h, ref, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { formatAmount } from '@/components/AmountInput/decimal';
import AmountInput from '@/components/AmountInput/index.vue';
import ProForm from '@/components/ProForm/index.vue';
import ProTable from '@/components/ProTable/index.vue';
import TableSelect from '@/components/TableSelect/index.vue';
import EditableTable from '@/components/EditableTable/index.vue';
import { useTableColumns } from '@/composables/useTableColumns';
import { storage } from '@/utils/storage';
import { setSessionKey } from '@/utils/auth';

vi.mock('@/composables/useDict', () => ({ useDict: () => ({ options: ref([]) }) }));
interface Item {
  id: number;
  name: string;
}
const row = ref({ id: 1, name: '甲' });
const global = {
  stubs: {
    ElDatePicker: true,
    ElInputNumber: true,
    ElOption: true,
    ElSelect: true,
    ElSwitch: true,
    ElButton: { template: '<button><slot/></button>' },
    ElTag: { template: '<span><slot/></span>' },
    ElInput: {
      props: ['modelValue'],
      template: '<input :value="modelValue" @input="$emit(\'update:modelValue\',$event.target.value)" />',
    },
    ElFormItem: { template: '<div><slot/></div>' },
    ElTable: { template: '<div><slot/></div>' },
    ElTableColumn: defineComponent({
      setup: (_, context) => () => h('div', context.slots.default?.({ row: row.value, $index: 0 })),
    }),
    TablePage: {
      name: 'TablePage',
      props: ['showPagination'],
      template: '<div><slot name="filter"/><slot/><slot name="empty"/></div>',
    },
    BasicDialog: {
      props: ['modelValue'],
      template:
        '<div v-if="modelValue"><slot/><button class="cancel" @click="$emit(\'update:modelValue\',false)"/> <button class="ok" @click="$emit(\'confirm\')"/></div>',
    },
  },
};

describe('十进制金额', () => {
  it('不经浮点数，不默默截位，整数、小数和负数格式可控', () => {
    expect(formatAmount('0009007199254740993.01')).toBe('9007199254740993.01');
    expect(formatAmount('.5')).toBe('0.50');
    expect(formatAmount('-.5', 3, true)).toBe('-0.500');
    expect(formatAmount('-0', 2, true)).toBe('0.00');
    expect(formatAmount('0.001')).toBeUndefined();
    expect(formatAmount('-1')).toBeUndefined();
    expect(formatAmount('5.1', 0)).toBeUndefined();
    expect(formatAmount('1e2')).toBeUndefined();
    expect(formatAmount('')).toBe('');
  });
  it('输入中允许小数点，失焦补齐，超精度不更新模型', async () => {
    const page = mount(AmountInput, { global });
    const input = page.get('input');
    await input.setValue('12.');
    await input.setValue('12.5');
    await input.trigger('blur');
    expect(input.element.value).toBe('12.50');
    await input.setValue('12.555');
    expect(page.emitted('invalid')).toEqual([['12.555']]);
    expect(page.emitted('update:modelValue')?.at(-1)).toEqual(['12.50']);
  });
});

describe('表格与表单', () => {
  it('列偏好仅保留已声明的键，固定列始终可见，临时模式不读写上个页面', async () => {
    storage.set('columns:demo', { owner: false, amount: false, missing: true });
    const key = ref<string | undefined>('demo');
    const columns = computed(() => [
      { key: 'owner', label: '姓名', fixed: true },
      { key: 'amount', label: '金额' },
    ]);
    const api = useTableColumns(key, columns);
    expect(api.visible.value).toEqual({ owner: true, amount: false });
    api.applyVisible({ owner: false, amount: false, wrong: true });
    expect(storage.get('columns:demo', {})).toEqual({ owner: true, amount: false });
    key.value = undefined;
    await nextTick();
    expect(api.isVisible('amount')).toBe(true);
    api.reset();
    expect(storage.get('columns:demo', {})).toEqual({ owner: true, amount: false });
    storage.remove('columns:demo');
  });
  it('表格失败可重试，数组响应隐藏分页，输入查询和重置分别生效', async () => {
    const request = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue([row.value]);
    const page = mount(ProTable<Item, { kw: string }>, {
      global,
      props: { request, columns: [], initialQuery: { kw: '' }, searchFields: [{ prop: 'kw', label: '名称' }] },
    });
    await flushPromises();
    await page.get('[role="alert"] button').trigger('click');
    await flushPromises();
    const table = page.getComponent({ name: 'TablePage' });
    expect(table.props('showPagination')).toBe(false);
    await page.get('input').setValue('甲');
    table.vm.$emit('search');
    await flushPromises();
    expect(request).toHaveBeenLastCalledWith({ kw: '甲', page: 1, pageSize: 20 });
    table.vm.$emit('reset');
    await flushPromises();
    expect(request).toHaveBeenLastCalledWith({ kw: '', page: 1, pageSize: 20 });
    page.unmount();
  });
  it('弹窗内只生成字段，输入产生新对象并保留其余键', async () => {
    const model = { name: '甲', id: 3 };
    const page = mount(ProForm<Item>, {
      global,
      props: { fieldsOnly: true, modelValue: model, fields: [{ prop: 'name', label: '名称' }] },
    });
    expect(page.find('form').exists()).toBe(false);
    await page.get('input').setValue('乙');
    expect(page.emitted('update:modelValue')?.[0]).toEqual([{ id: 3, name: '乙' }]);
    expect(model.name).toBe('甲');
  });
  it('明细编辑不修改原始对象，已达上限不可再新增', async () => {
    row.value = { id: 1, name: '甲' };
    const createRow = vi.fn(() => ({ id: 2, name: '新' }));
    const page = mount(EditableTable<Item>, {
      global,
      props: { columns: [{ prop: 'name', label: '名称' }], modelValue: [row.value], rowKey: 'id', limit: 1, createRow },
    });
    await page.get('input').setValue('乙');
    expect(page.emitted('update:modelValue')?.[0]).toEqual([[{ id: 1, name: '乙' }]]);
    expect(row.value.name).toBe('甲');
    await page.findAll('button').at(-1)!.trigger('click');
    expect(createRow).not.toHaveBeenCalled();
    await page.get('button').trigger('click');
    expect(page.emitted('remove')).toEqual([[{ id: 1, name: '乙' }]]);
  });
  it('表格选择跨页保留草稿，取消和切换会话都不回写，确认才提交', async () => {
    const a = { id: 1, name: '甲' },
      b = { id: 2, name: '乙' };
    row.value = a;
    const page = mount(TableSelect<Item>, {
      global,
      props: {
        modelValue: [],
        multiple: true,
        columns: [],
        request: async () => [row.value],
        rowKey: 'id',
        labelKey: 'name',
      },
    });
    await page.get('button').trigger('click');
    await page.get('input').setValue(true);
    row.value = b;
    await nextTick();
    await page.get('input').setValue(true);
    expect(page.text()).toContain('已选 2 项');
    await page.get('.cancel').trigger('click');
    expect(page.emitted('change')).toBeUndefined();
    await page.get('button').trigger('click');
    expect(page.text()).toContain('已选 0 项');
    await page.get('input').setValue(true);
    setSessionKey('table-select-test');
    await nextTick();
    expect(page.find('input').exists()).toBe(false);
    await page.get('button').trigger('click');
    await page.get('input').setValue(true);
    await page.get('.ok').trigger('click');
    expect(page.emitted('update:modelValue')).toEqual([[[b]]]);
    page.unmount();
  });
});
