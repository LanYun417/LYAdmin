import { flushPromises, mount } from '@vue/test-utils';
import { createRouter, createMemoryHistory } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Tenants from '@/views/tenants/index.vue';

const { confirm, list, mode, create, adminMfa } = vi.hoisted(() => ({
  adminMfa: vi.fn(),
  confirm: vi.fn(),
  list: vi.fn(),
  mode: vi.fn(),
  create: vi.fn(),
}));
vi.mock('@/api/tenants', () => ({
  listTenantsApi: list,
  setTenantModeApi: mode,
  setAdminMfaApi: adminMfa,
  createTenantApi: create,
  featureNames: {},
}));
vi.mock('@/utils/element', () => ({ ElMessage: { success: vi.fn() }, ElMessageBox: { confirm } }));

async function renderPage() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: Tenants }] });
  const wrapper = mount(Tenants, {
    global: {
      plugins: [router],
      directives: { loading: () => {} },
      stubs: {
        ElCard: { template: '<section><slot/></section>' },
        ElSwitch: {
          name: 'ElSwitch',
          props: ['modelValue', 'disabled'],
          template: '<button class="toggle" @click="$emit(\'change\')"/>',
        },
        ElButton: { props: ['disabled'], template: '<button :disabled="disabled"><slot/></button>' },
        BasicDialog: {
          name: 'BasicDialog',
          props: ['modelValue'],
          template: '<div v-if="modelValue"><slot/><button class="submit" @click="$emit(\'confirm\')"/></div>',
        },
        ElForm: {
          name: 'ElForm',
          props: ['model'],
          template: '<div/>',
          methods: { validate: () => Promise.resolve(true), clearValidate: () => {} },
        },
        ElTable: true,
        ElInput: true,
        ElPagination: true,
        ElTableColumn: true,
        ElTag: true,
        ElFormItem: true,
        ElInputNumber: true,
        ElDatePicker: true,
        ElCheckbox: true,
        ElCheckboxGroup: true,
        ElAlert: true,
      },
    },
  });
  await flushPromises();
  return wrapper;
}

describe('租户管理', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    list.mockResolvedValue({ enabled: false, items: [] });
    mode.mockImplementation(async (enabled: boolean) => ({ enabled }));
  });
  it('关闭时禁用开通入口，取消确认保留原状态', async () => {
    const page = await renderPage();
    expect(page.text()).toContain('仅允许平台账号登录');
    expect(page.findAll('button').find((b) => b.text() === '开通企业')!.element.disabled).toBe(true);
    confirm.mockRejectedValueOnce('cancel');
    await page.get('.toggle').trigger('click');
    await flushPromises();
    expect(mode).not.toHaveBeenCalled();
    expect(page.getComponent({ name: 'ElSwitch' }).props('modelValue')).toBe(false);
  });
  it('未完成二次验证时提供绑定入口，不能启用全员管理员策略', async () => {
    list.mockResolvedValueOnce({
      items: [],
      enabled: true,
      mfaAvailable: true,
      mfaVerified: false,
      requireAdminMfa: false,
    });
    const page = await renderPage();
    expect(page.text()).toContain('前往个人中心');
    expect(page.findAllComponents({ name: 'ElSwitch' })[1].props('disabled')).toBe(true);
    await page.findAll('.toggle')[1].trigger('click');
    expect(adminMfa).not.toHaveBeenCalled();
  });
  it('管理员二次验证与多租户开关相互独立', async () => {
    list.mockResolvedValueOnce({
      items: [],
      enabled: false,
      mfaAvailable: true,
      mfaVerified: true,
      requireAdminMfa: false,
    });
    const page = await renderPage();
    confirm.mockResolvedValueOnce('confirm');
    adminMfa.mockResolvedValueOnce({ enabled: true });
    await page.findAll('.toggle')[1].trigger('click');
    await flushPromises();
    expect(adminMfa).toHaveBeenCalledWith(true);
    expect(mode).not.toHaveBeenCalled();
    expect(page.findAllComponents({ name: 'ElSwitch' })[1].props('modelValue')).toBe(true);
  });
  it('确认开启后可开通公司，默认包含员工管理并支持功能设置', async () => {
    const page = await renderPage();
    confirm.mockResolvedValueOnce('confirm');
    await page.get('.toggle').trigger('click');
    await flushPromises();
    expect(mode).toHaveBeenCalledWith(true);
    await page
      .findAll('button')
      .find((b) => b.text() === '开通企业')!
      .trigger('click');
    const model = page.getComponent({ name: 'ElForm' }).props('model');
    Object.assign(model, { name: '测试企业', code: 'acme', password: 'demo-value' });
    create.mockResolvedValueOnce({ id: 10, name: model.name, code: model.code, adminName: model.adminName });
    await page.get('.submit').trigger('click');
    await flushPromises();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'acme',
        adminName: 'admin',
        name: '测试企业',
        enabled: true,
        expiresAt: null,
        features: ['notice', 'files', 'logs'],
      }),
    );
    expect(page.getComponent({ name: 'BasicDialog' }).props('modelValue')).toBe(false);
  });
});
