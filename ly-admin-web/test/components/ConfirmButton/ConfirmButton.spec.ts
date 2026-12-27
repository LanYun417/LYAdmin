/**
 * ConfirmButton 组件测试。
 *
 * 锁死四条规则：
 * 1. 点击先弹确认；取消 → 不调 onConfirm、不 emit done；
 * 2. 确认后调 onConfirm，resolve 后 emit done（调用方在此刷新列表）；
 * 3. reject → 不 emit done，按钮恢复可用（防连点锁不死）；
 * 4. 确认文案带目标名（{name} 占位符），避免删错行。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';

const confirmMock = vi.fn();
vi.mock('@/utils/element', () => ({
  ElMessage: { error: vi.fn(), success: vi.fn() },
  ElMessageBox: { confirm: (...args: unknown[]) => confirmMock(...args) },
}));

const ConfirmButton = (await import('@/components/ConfirmButton/index.vue')).default;

function mountButton(
  options: {
    onConfirm?: () => Promise<void> | void;
    message?: string;
    name?: string;
  } = {},
) {
  const onConfirm = options.onConfirm ?? vi.fn().mockResolvedValue(undefined);
  return mount(ConfirmButton, {
    props: { onConfirm, message: options.message, name: options.name },
    global: {
      stubs: {
        'el-button': {
          name: 'ElButton',
          props: ['type', 'size', 'link', 'disabled', 'loading'],
          emits: ['click'],
          template: '<button class="btn" @click="$emit(\'click\')"><slot /></button>',
        },
      },
    },
  });
}

describe('ConfirmButton', () => {
  it('确认框打开期间连点只触发一次，卸载后不再执行操作', async () => {
    let finish!: () => void;
    confirmMock.mockClear().mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const onConfirm = vi.fn();
    const wrapper = mountButton({ onConfirm });
    await wrapper.get('.btn').trigger('click');
    await wrapper.get('.btn').trigger('click');
    expect(confirmMock).toHaveBeenCalledTimes(1);
    wrapper.unmount();
    finish();
    await flushPromises();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('确认被取消：不调 onConfirm、不 emit done', async () => {
    confirmMock.mockRejectedValueOnce(new Error('cancel'));
    const onConfirm = vi.fn();
    const wrapper = mountButton({ onConfirm });
    await wrapper.find('.btn').trigger('click');
    await flushPromises();

    expect(onConfirm).not.toHaveBeenCalled();
    expect(wrapper.emitted('done')).toBeUndefined();
  });

  it('确认通过：调 onConfirm 并 emit done', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const wrapper = mountButton({ onConfirm });
    await wrapper.find('.btn').trigger('click');
    await flushPromises();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('done')).toEqual([[]]);
  });

  it('onConfirm 失败：不 emit done，按钮恢复可用', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    const onConfirm = vi.fn().mockRejectedValue(new Error('boom'));
    const wrapper = mountButton({ onConfirm });
    await wrapper.find('.btn').trigger('click');
    await flushPromises();

    expect(wrapper.emitted('done')).toBeUndefined();
    // 再次点击仍可发起（没有死锁在 loading）
    await wrapper.find('.btn').trigger('click');
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('确认文案带目标名：{name} 被替换', async () => {
    confirmMock.mockResolvedValueOnce(undefined);
    const wrapper = mountButton({
      onConfirm: vi.fn().mockResolvedValue(undefined),
      message: '确定删除「{name}」吗？',
      name: 'admin',
    });
    await wrapper.find('.btn').trigger('click');
    await flushPromises();

    expect(confirmMock).toHaveBeenCalledWith('确定删除「admin」吗？', '提示', { type: 'warning' });
  });
});
