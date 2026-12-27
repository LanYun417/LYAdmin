/**
 * StatusSwitch 组件测试。
 *
 * 锁死四条规则（正是各页面此前手写、且容易写漏的）：
 * 1. 切换前弹确认；取消 → 回发 update:modelValue 原值，不发 change；
 * 2. 确认后先乐观更新再发 change；change 的 Promise resolve 才算完成；
 * 3. change reject → 回滚到切换前的值；
 * 4. 请求进行中再点击被拦下，change 只调用一次。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const confirmMock = vi.fn();
const messageError = vi.fn();
vi.mock('@/utils/element', () => ({
  ElMessage: { error: (...args: unknown[]) => messageError(...args) },
  ElMessageBox: { confirm: (...args: unknown[]) => confirmMock(...args) },
}));

const StatusSwitch = (await import('@/components/StatusSwitch/index.vue')).default;

/** el-switch 的测试替身：点击时取反当前值并派发 change（与真实组件行为一致）。 */
const STUB = {
  'el-switch': {
    name: 'ElSwitch',
    props: ['modelValue', 'disabled', 'loading'],
    emits: ['change', 'update:modelValue'],
    template: '<button class="sw" :data-checked="String(modelValue)" @click="$emit(\'change\', !modelValue)" />',
  },
};

/** 点击开关：取反当前值触发 change。 */
async function clickSwitch(wrapper: ReturnType<typeof mount>): Promise<void> {
  await wrapper.find('.sw').trigger('click');
  await flushPromises();
}

describe('StatusSwitch', () => {
  it('确认文字包含动作和目标，确认期间行发生变化时不再提交', async () => {
    const pending = Promise.withResolvers<void>();
    confirmMock.mockClear().mockReturnValueOnce(pending.promise);
    const onChange = vi.fn();
    const wrapper = mount(StatusSwitch, {
      props: { name: 'A$&', modelValue: true, confirmMessage: '确定{action}「{name}」吗？', onChange },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);
    expect(confirmMock.mock.calls[0][0]).toBe('确定禁用「A$&」吗？');
    await wrapper.setProps({ name: '乙' });
    pending.resolve();
    await flushPromises();
    expect(onChange).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
  it('等待确认期间连续操作仅有一个确认框', async () => {
    let finish!: () => void;
    confirmMock.mockClear().mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const onChange = vi.fn();
    const wrapper = mount(StatusSwitch, {
      props: { modelValue: true, onChange },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);
    await clickSwitch(wrapper);
    expect(confirmMock).toHaveBeenCalledTimes(1);
    finish();
    await flushPromises();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('确认被取消：回发原值，且不触发 change', async () => {
    confirmMock.mockRejectedValueOnce(new Error('cancel'));
    const change = vi.fn();
    const wrapper = mount(StatusSwitch, {
      props: { modelValue: true, onChange: change },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);

    expect(change).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]]);
  });

  it('确认通过：先乐观更新，再发 change', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    const change = vi.fn().mockResolvedValue(undefined);
    const wrapper = mount(StatusSwitch, {
      props: { modelValue: true, onChange: change },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false]);
    expect(change).toHaveBeenCalledWith(false);
  });

  it('change 失败：回滚到切换前的值', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    const change = vi.fn().mockRejectedValue(new Error('boom'));
    const wrapper = mount(StatusSwitch, {
      props: { modelValue: true, onChange: change, failMessage: '操作失败' },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([true]);
    expect(messageError).toHaveBeenCalledWith('操作失败');
  });

  it('请求进行中：开关禁用，防连点', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    let resolve!: () => void;
    const change = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const wrapper = mount(StatusSwitch, {
      props: { modelValue: true, onChange: change },
      global: { stubs: STUB },
    });
    await clickSwitch(wrapper);
    // 请求未返回时再点一次：应被 pending 拦下
    await clickSwitch(wrapper);
    expect(change).toHaveBeenCalledTimes(1);

    resolve();
    await flushPromises();
  });
});
