import { mount, flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FileUpload from '@/components/FileUpload/index.vue';
import ImageUpload from '@/components/ImageUpload/index.vue';
import { validateFiles } from '@/components/FileUpload/types';
import ImportPanel from '@/components/ImportDialog/ImportPanel.vue';
import ImportDialog from '@/components/ImportDialog/index.vue';
import { setSessionKey } from '@/utils/auth';
import type { FileItem } from '@/types/api';

const { check, upload, hash } = vi.hoisted(() => ({
  check: vi.fn(),
  upload: vi.fn(),
  hash: vi.fn((file: File) => Promise.resolve(file.name)),
}));
vi.mock('@/api/file', () => ({ checkFileApi: check, uploadFilesApi: upload }));
vi.mock('@/utils/hash', () => ({ sha256Hex: hash }));
const global = {
  stubs: {
    BasicDialog: { template: '<section><slot/></section>' },
    ElButton: { props: ['disabled', 'loading'], template: '<button :disabled="disabled || loading"><slot/></button>' },
    ElAlert: { template: '<aside><slot name="title"/></aside>' },
    ElTable: { props: ['data'], template: '<div>{{data}}</div>' },
    ElTableColumn: true,
    ElImage: true,
  },
};
const a = new File(['demo'], 'test.TXT');
const csv = new File(['a,b'], 'list.csv');
const item = { id: 6, originName: a.name } as FileItem;
function pick(input: HTMLInputElement, ...files: File[]) {
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change'));
}

describe('附件上传', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it('按整个批次校验后缀、大小、空文件和剩余名额', () => {
    expect(validateFiles([a], ['.txt'], 4, 1)).toBe('');
    expect(validateFiles([a, csv], ['.txt'], 4, 2)).toContain(csv.name);
    expect(validateFiles([a], ['.txt'], 3, 1)).toContain('不能超过');
    expect(validateFiles([a], ['.txt'], 4, 0)).toContain('最多');
    expect(validateFiles([new File([], 'a.txt')], ['.txt'], 4, 1)).toContain('为空');
  });
  it('文件中心预检命中时去重，未命中才发送内容', async () => {
    const other = new File(['data'], 'more.txt');
    check.mockResolvedValueOnce({ exists: true, file: item }).mockResolvedValueOnce({ exists: false });
    upload.mockResolvedValueOnce([{ id: 8 }]);
    const page = mount(FileUpload, { global, props: { checkDuplicate: true, showList: false } });
    pick(page.get('input').element, a, a, other);
    await flushPromises();
    expect(check).toHaveBeenCalledTimes(2);
    expect(upload.mock.calls[0][0]).toEqual([other]);
    expect(page.emitted('uploaded')?.[0][0]).toEqual([item, { id: 8 }]);
    expect(page.emitted('update:modelValue')).toBeUndefined();
    page.unmount();
  });
  it('本地不支持内容摘要时仍可走普通上传，由服务端校验文件', async () => {
    hash.mockRejectedValueOnce(new Error('Web Crypto unavailable'));
    upload.mockResolvedValueOnce([item]);
    const page = mount(FileUpload, { global, props: { checkDuplicate: true } });
    pick(page.get('input').element, a);
    await flushPromises();
    expect(check).not.toHaveBeenCalled();
    expect(upload).toHaveBeenCalledExactlyOnceWith([a], { bizType: undefined, bizId: undefined });
    expect(page.emitted('update:modelValue')).toEqual([[[item]]]);
    page.unmount();
  });
  it('服务端预检失败时停止本次上传，不再发送文件内容', async () => {
    check.mockRejectedValueOnce(new Error('precheck failed'));
    const page = mount(FileUpload, { global, props: { checkDuplicate: true } });
    pick(page.get('input').element, a);
    await flushPromises();
    expect(check).toHaveBeenCalledOnce();
    expect(upload).not.toHaveBeenCalled();
    expect(page.emitted('error')).toHaveLength(1);
    expect(page.attributes('aria-busy')).toBe('false');
    page.unmount();
  });
  it('业务归属变化时丢弃旧回包，连点不会重复上传', async () => {
    const task = Promise.withResolvers<FileItem[]>();
    const request = vi.fn(() => task.promise);
    const page = mount(FileUpload, { global, props: { bizType: 'demo', bizId: 1, request } });
    const input = page.get('input').element;
    pick(input, a);
    pick(input, a);
    expect(request).toHaveBeenCalledExactlyOnceWith([a], { bizId: 1, bizType: 'demo' });
    await page.setProps({ bizId: 2 });
    task.resolve([item]);
    await flushPromises();
    expect(page.emitted('uploaded')).toBeUndefined();
    expect(page.attributes('aria-busy')).toBe('false');
    page.unmount();
  });
  it('图片选择器限制后缀，移除只更新表单引用', async () => {
    const request = vi.fn();
    const page = mount(ImageUpload, { global, props: { modelValue: [item], request } });
    pick(page.get('input').element, a);
    await flushPromises();
    expect(page.get('[role="alert"]').text()).toContain('不支持');
    expect(request).not.toHaveBeenCalled();
    await page.get('li button').trigger('click');
    expect(page.emitted('update:modelValue')?.[0]).toEqual([[]]);
  });
});

describe('通用导入', () => {
  it('选择错误格式不发送请求，失败允许重试，成功后报告失败行且不能重复提交', async () => {
    const report = { total: 2, created: 1, failed: [{ line: 3, message: '名称为空' }] };
    const request = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(report);
    const page = mount(ImportDialog, { global, props: { request, modelValue: true } });
    const submit = page.findAll('button').at(-1)!;
    const input = page.get('input').element;
    pick(input, a);
    await flushPromises();
    expect(page.text()).toContain('不支持');
    expect(submit.element.disabled).toBe(true);
    pick(input, csv);
    await flushPromises();
    await submit.trigger('click');
    await flushPromises();
    expect(page.text()).toContain('未完成');
    await submit.trigger('click');
    await flushPromises();
    expect(page.text()).toContain('名称为空');
    expect(page.emitted('imported')).toEqual([[report]]);
    expect(submit.element.disabled).toBe(true);
    await page.setProps({ modelValue: false });
    await page.setProps({ modelValue: true });
    expect(page.text()).not.toContain('名称为空');
    page.unmount();
  });
  it('会话切换时清空文件并解除外层弹窗锁，过期回应不触发刷新', async () => {
    const task = Promise.withResolvers<{ total: number; created: number; failed: [] }>();
    const page = mount(ImportPanel, { global, props: { request: () => task.promise } });
    pick(page.get('input').element, csv);
    await flushPromises();
    await page.findAll('button').at(-1)!.trigger('click');
    setSessionKey('new-session');
    task.resolve({ total: 1, created: 1, failed: [] });
    await flushPromises();
    expect(page.emitted('update:submitting')).toEqual([[true], [false]]);
    expect(page.emitted('imported')).toBeUndefined();
    expect(page.text()).not.toContain('list.csv');
    page.unmount();
  });
});
