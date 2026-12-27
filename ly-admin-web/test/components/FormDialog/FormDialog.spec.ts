/**
 * FormDialog 组件测试。
 *
 * 覆盖这些交互（正是各页面此前手写、且容易写漏的）：
 * 1. 校验失败 → 不调用 onConfirm、不关弹窗；
 * 2. onConfirm resolve → 自动关闭（autoClose 默认 true）；
 * 3. onConfirm reject → **保持打开**（用户填的表不能丢）；
 * 4. 提交中 loading 置位，且重复触发被拦下（防连点重复提交）；
 * 5. autoClose=false：成功也不自动关（异步任务类场景）；
 * 6. form 与 rules 必须透传到内层 el-form —— 否则校验规则静默失效
 *    （实测踩坑：漏传 :model 时 validate() 全部通过）。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import type { FormRules } from 'element-plus';

const FormDialog = (await import('@/components/FormDialog/index.vue')).default;

/** el-form 替身：validate 结果由外部控制。 */
function mountDialog(
  options: {
    validate?: () => Promise<boolean>;
    onConfirm?: () => Promise<void> | void;
    autoClose?: boolean;
    form?: Record<string, unknown>;
    rules?: FormRules;
  } = {},
) {
  const validate = options.validate ?? vi.fn().mockResolvedValue(true);
  const onConfirm = options.onConfirm ?? vi.fn().mockResolvedValue(undefined);
  return mount(FormDialog, {
    props: {
      modelValue: true,
      onConfirm,
      autoClose: options.autoClose,
      form: options.form,
      rules: options.rules,
    },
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
          props: ['model', 'rules', 'labelWidth'],
          emits: [],
          template: '<form class="el-form-stub"><slot /></form>',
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

  it('异步校验尚未完成时连点，只校验和提交一次', async () => {
    let finish!: (ok: boolean) => void;
    const validate = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        }),
    );
    const onConfirm = vi.fn();
    const wrapper = mountDialog({ validate, onConfirm });
    await wrapper.get('.confirm').trigger('click');
    await wrapper.get('.confirm').trigger('click');
    expect(validate).toHaveBeenCalledTimes(1);
    expect(wrapper.findComponent({ name: 'BasicDialog' }).props('confirmLoading')).toBe(true);
    finish(true);
    await flushPromises();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
  });

  it('校验拒绝后能重新提交', async () => {
    const validate = vi.fn().mockRejectedValueOnce(new Error('invalid')).mockResolvedValue(true);
    const onConfirm = vi.fn();
    const wrapper = mountDialog({ validate, onConfirm });
    await wrapper.get('.confirm').trigger('click');
    await flushPromises();
    expect(onConfirm).not.toHaveBeenCalled();
    await wrapper.get('.confirm').trigger('click');
    await flushPromises();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('关闭重开后，旧校验完成不会提交新表单', async () => {
    let finish!: (ok: boolean) => void;
    const validate = () =>
      new Promise<boolean>((resolve) => {
        finish = resolve;
      });
    const onConfirm = vi.fn();
    const wrapper = mountDialog({ validate, onConfirm });
    await wrapper.get('.confirm').trigger('click');
    await wrapper.setProps({ modelValue: false });
    await wrapper.setProps({ modelValue: true });
    finish(true);
    await flushPromises();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('旧请求返回不关闭新弹窗，也不解除新提交的锁', async () => {
    const releases: Array<() => void> = [];
    const onConfirm = vi.fn(() => new Promise<void>((done) => releases.push(done)));
    const wrapper = mountDialog({ onConfirm });
    await wrapper.get('.confirm').trigger('click');
    await flushPromises();
    await wrapper.setProps({ modelValue: false });
    await wrapper.setProps({ modelValue: true });
    await wrapper.get('.confirm').trigger('click');
    await flushPromises();
    releases[0]();
    await flushPromises();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await wrapper.get('.confirm').trigger('click');
    await flushPromises();
    expect(onConfirm).toHaveBeenCalledTimes(2);
    releases[1]();
    await flushPromises();
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]]);
  });

  it('autoClose=false：成功也不自动关（异步任务类场景）', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const wrapper = mountDialog({ onConfirm, autoClose: false });
    await wrapper.find('.confirm').trigger('click');
    await flushPromises();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('form 与 rules 透传到内层 el-form（否则校验规则静默失效）', () => {
    const form = { configName: '' };
    const rules: FormRules = { configName: [{ required: true }] };
    const wrapper = mountDialog({ form, rules });
    const inner = wrapper.findComponent({ name: 'ElForm' });
    expect(inner.props('model')).toBe(form);
    expect(inner.props('rules')).toBe(rules);
  });
});
