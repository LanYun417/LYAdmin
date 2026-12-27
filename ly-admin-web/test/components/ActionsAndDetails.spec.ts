import { mount, flushPromises } from '@vue/test-utils';
import { describe, it, vi, expect } from 'vitest';
import { reactive } from 'vue';
import CopyText from '@/components/CopyText/index.vue';
import JsonViewer from '@/components/JsonViewer/index.vue';
import { snapshotRows } from '@/components/DiffViewer/diff';
import PermissionButton from '@/components/PermissionButton/index.vue';
import ExportButton from '@/components/ExportButton/index.vue';
import FormDrawer from '@/components/FormDrawer/index.vue';
import { setSessionKey } from '@/utils/auth';

const { download, success, warning } = vi.hoisted(() => ({ download: vi.fn(), success: vi.fn(), warning: vi.fn() }));
vi.mock('@/utils/download', () => ({ downloadBlob: download }));
vi.mock('@/utils/element', () => ({ ElMessage: { success, warning, error: vi.fn() } }));
const user = reactive({ permissions: ['read'] });
vi.mock('@/store/modules/user', () => ({ useUserStore: () => user }));
const validate = vi.fn(async () => true);
const global = {
  stubs: {
    ElButton: { props: ['loading', 'disabled'], template: '<button><slot/></button>' },
    ElDrawer: { props: ['size'], template: '<section><slot/><slot name="footer"/></section>' },
    ElForm: { template: '<form><slot/></form>', methods: { validate, clearValidate: vi.fn() } },
  },
};

describe('操作按钮与抽屉', () => {
  it('权限变化立即生效，空码不显示，异步失败解锁可重试', async () => {
    const action = vi.fn().mockRejectedValueOnce(new Error('fail')).mockResolvedValueOnce(undefined);
    const page = mount(PermissionButton, { props: { permission: 'write', action }, global });
    expect(page.find('button').exists()).toBe(false);
    await page.setProps({ permission: ['write', 'read'] });
    await page.get('button').trigger('click');
    await flushPromises();
    expect(page.emitted('error')).toHaveLength(1);
    await page.get('button').trigger('click');
    await flushPromises();
    expect(page.emitted('done')).toHaveLength(1);
    user.permissions = ['*'];
    await page.setProps({ permission: [' '] });
    expect(page.find('button').exists()).toBe(false);
    user.permissions = ['read'];
    page.unmount();
  });
  it('导出防重复，切换账号后不下载旧文件，支持显式文件名和后台任务', async () => {
    const result = Promise.withResolvers<Blob>();
    const request = vi.fn(() => result.promise);
    const background = vi.fn().mockResolvedValue(undefined);
    const page = mount(ExportButton, {
      props: { permission: 'read', fileName: 'report.csv', request, background },
      global,
    });
    const [sync, task] = page.findAll('button');
    await sync.trigger('click');
    await sync.trigger('click');
    expect(request).toHaveBeenCalledTimes(1);
    setSessionKey('changed');
    const file = new Blob(['ok']);
    result.resolve(file);
    await flushPromises();
    expect(download).not.toHaveBeenCalled();
    await sync.trigger('click');
    await flushPromises();
    expect(download).toHaveBeenCalledExactlyOnceWith(file, 'report.csv');
    await task.trigger('click');
    expect(background).toHaveBeenCalledTimes(1);
    page.unmount();
  });
  it('表单抽屉校验通过后提交一次并关闭', async () => {
    const task = Promise.withResolvers<void>();
    const submit = vi.fn(() => task.promise);
    const page = mount(FormDrawer, { props: { modelValue: true, onConfirm: submit, form: {} }, global });
    const button = page.findAll('button').at(-1)!;
    await button.trigger('click');
    await button.trigger('click');
    expect(submit).toHaveBeenCalledTimes(1);
    expect(page.emitted('update:modelValue')).toBeUndefined();
    task.resolve();
    await flushPromises();
    expect(page.emitted('update:modelValue')).toEqual([[false]]);
  });
});

describe('可读详情', () => {
  it('对比新旧日志，异常对象不会破坏其余字段', () => {
    expect(
      snapshotRows({ name: { from: '甲', to: '乙' }, city: '__added__', other: '__deleted__', missing: null }),
    ).toEqual([
      { field: 'name', before: '甲', after: '乙', changed: true },
      { field: 'city', before: '-', after: '（新增）', changed: true },
      { field: 'other', before: '（已删除）', after: '-', changed: true },
    ]);
    expect(snapshotRows('bad', '{"count":1,"equal":0}', { count: '1', equal: 0 })).toEqual([
      { field: 'count', before: '1', after: '1', changed: true },
      { field: 'equal', before: '0', after: '0', changed: false },
    ]);
    expect(snapshotRows(undefined, null, '{"constructor":42}')[0].before).toBe('-');
  });
  it('JSON 作为文本渲染，兼容大整数及循环引用', async () => {
    const page = mount(JsonViewer, { props: { value: { name: '<img src=x>', id: 123n } }, global });
    expect(page.find('img').exists()).toBe(false);
    expect(page.get('pre').text()).toContain('123');
    const item: Record<string, unknown> = {};
    item.self = item;
    await page.setProps({ value: item });
    expect(page.text()).toContain('无法序列化');
  });
  it('剪贴板被禁用时保留可选文本', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValueOnce(new Error('blocked')) } });
    try {
      const page = mount(CopyText, { props: { text: 'ABC' }, global });
      await page.get('button').trigger('click');
      await flushPromises();
      expect(page.emitted('error')).toHaveLength(1);
      expect(page.text()).toContain('ABC');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
