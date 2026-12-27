import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ConfigForm from '@/views/system/config/components/ConfigForm.vue';

const { detail, update, confirm } = vi.hoisted(() => ({
  detail: vi.fn(),
  update: vi.fn(),
  confirm: vi.fn(),
}));
vi.mock('@/api/config', () => ({ getConfigDetailApi: detail, updateConfigApi: update, createConfigApi: vi.fn() }));
vi.mock('@/utils/element', () => ({ ElMessage: { success: vi.fn() }, ElMessageBox: { confirm } }));

async function edit(configKey: string, configValue = '50000') {
  detail.mockResolvedValue({ configKey, configValue, configName: '测试参数' });
  const wrapper = mount(ConfigForm, {
    props: { modelValue: false, configId: 8 },
    global: {
      stubs: {
        FormDialog: {
          name: 'FormDialog',
          props: ['onConfirm', 'rules', 'form'],
          template: '<div><slot /></div>',
        },
        ElFormItem: { template: '<div><slot /></div>' },
        ElAlert: true,
        ElInput: {
          inheritAttrs: false,
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><slot name="append" />',
        },
      },
    },
  });
  await wrapper.setProps({ modelValue: true });
  await flushPromises();
  const dialog = wrapper.getComponent({ name: 'FormDialog' });
  return { wrapper, submit: dialog.props('onConfirm'), validate: dialog.props('rules').configValue[0].validator };
}

beforeEach(() => vi.resetAllMocks());

describe('参数管理', () => {
  it.each([
    ['sys.log.file.maxSizeMiB', '100', '50', '已有文件不会重新切分'],
    ['sys.log.file.totalMaxSizeMiB', '2048', '1024', '删除最旧的日志文件和压缩归档'],
  ])('%s 按 MiB 校验并展示对应的缩容影响', async (key, previousValue, configValue, impact) => {
    const { wrapper, validate, submit } = await edit(key, previousValue);
    expect(wrapper.text()).toContain('MiB');
    const callback = vi.fn();
    validate({}, '1.5', callback);
    expect(callback).toHaveBeenCalledWith(expect.any(Error));
    await wrapper.findAll('input')[2].setValue(configValue);
    confirm.mockRejectedValueOnce('cancel');
    await expect(submit()).rejects.toBe('cancel');
    expect(confirm.mock.calls[0][0]).toContain(impact);
    expect(update).not.toHaveBeenCalled();
    await submit();
    expect(update).toHaveBeenCalledWith(8, expect.objectContaining({ previousValue, configValue }));
  });

  it.each(['http', 'operation', 'login', 'task'])('%s 日志上限按条数校验', async (key) => {
    const { wrapper, validate } = await edit(`sys.log.${key}.maxRows`);
    expect(wrapper.text()).toContain('条');
    const callback = vi.fn();
    for (const value of ['0', '', '1.2', '5e4', '2147483648']) {
      validate({}, value, callback);
      expect(callback).toHaveBeenLastCalledWith(expect.any(Error));
    }
    validate({}, '50000', callback);
    expect(callback).toHaveBeenLastCalledWith();
  });

  it('下调时允许取消，确认后才提交', async () => {
    const { wrapper, submit } = await edit('sys.log.login.maxRows');
    await wrapper.findAll('input')[2].setValue('20000');
    confirm.mockRejectedValueOnce('cancel');
    await expect(submit()).rejects.toBe('cancel');
    expect(update).not.toHaveBeenCalled();
    await submit();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledWith(8, expect.objectContaining({ configValue: '20000' }));
  });

  it('调高不提示删除，其他参数仍可输入普通文本', async () => {
    const limit = await edit('sys.log.task.maxRows');
    await limit.wrapper.findAll('input')[2].setValue('60000');
    await limit.submit();
    const other = await edit('sys.custom');
    expect(other.wrapper.text()).not.toContain('条');
    const callback = vi.fn();
    other.validate({}, '普通文本', callback);
    expect(callback).toHaveBeenCalledWith();
    expect(confirm).not.toHaveBeenCalled();
  });
});
