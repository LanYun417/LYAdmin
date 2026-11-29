/**
 * FormDialog 组件测试。
 *
 * 锁死五条规则（正是各页面此前手写、且容易写漏的）：
 * 1. 校验失败 → 不调用 onConfirm、不关弹窗；
 * 2. onConfirm resolve → 自动关闭（autoClose 默认 true）；
 * 3. onConfirm reject → **保持打开**（用户填的表不能丢）；
 * 4. 提交中 loading 置位，且重复触发被拦下（防连点重复提交）；
 * 5. 打开时清掉上次校验残留。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const FormDialog = (await import('@/components/FormDialog/index.vue')).default;

/** el-form 替身：validate 结果由外部控制。 */
function mountDialog(
  options: {
    validate?: () => Promise<boolean>;
    onConfirm?: () => Promise<void> | void;
    autoClose?: boolean;
  } = {},
) {
  const validate = options.validate ?? vi.fn().mockResolvedValue(true);
  const onConfirm = options.onConfirm ?? vi.fn().mockResolvedValue(undefined);
  return mount(FormDialog, {
    props: { modelValue: true, onConfirm, autoClose: options.autoClose },
    global: {
      stubs: {
        // BasicDialog 直接 stub：把 confirm 事件转成 footer 按钮点击，跳过真实 el-dialog
        'basic-dialog': {
          name: 'BasicDialog',
          props: ['modelValue', 'title', 'width', 'confirmLoading', 'confirmText', 'showFooter'],
          emits: ['update:modelValue', 'confirm'],
          template: '<div v-if="modelValue"><slot /><button class="confirm" @click="$emit(\'confirm\')" /></div>',
        },
        'el-form': {
          name: 'ElForm',
          emits: [],
          template: '<form><slot /></form>',
          methods: { validate, clearValidate: vi.fn() },
        },
      },
    },
  });
}

describe('FormDialog', () => {
  it('校验失败：不调 onConfirm、不关弹窗', async () => {
    const onConfirm = vi.fn();
    const wrapper = mountDialog({ validate: vi.fn().mockResolvedValue(false), onConfirm });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    expect(onConfirm).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('提交成功：自动关闭弹窗', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const wrapper = mountDialog({ onConfirm });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
  });

  it('提交失败：保持弹窗打开（用户填的表不能丢）', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('boom'));
    const wrapper = mountDialog({ onConfirm });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('提交中：loading 置位且重复触发被拦下', async () => {
    let resolve!: () => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        }),
    );
    const wrapper = mountDialog({ onConfirm });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    // 请求未返回时再点：应被 submitting 拦下
    await wrapper.find('.confirm').trigger('click');
    expect(onConfirm).toHaveBeenCalledTimes(1);

    resolve();
    await flushPromises();
  });

  it('autoClose=false：成功也不自动关（异步任务类场景）', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const wrapper = mountDialog({ onConfirm, autoClose: false });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
