import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import UserListImport from '@/views/system/user/components/UserListImport.vue';

const { submit, validate } = vi.hoisted(() => ({ submit: vi.fn(), validate: vi.fn() }));
// 组件接收页面提供的候选项，不应重复加载。
vi.mock('@/api/dept', () => ({ getDeptTreeApi: vi.fn() }));
vi.mock('@/api/role', () => ({ getAllRolesApi: vi.fn() }));
vi.mock('@/api/user', () => ({ importUserListApi: submit }));
vi.mock('@/utils/permission', () => ({ hasRole: () => false }));

function openForm() {
  const wrapper = mount(UserListImport, {
    props: {
      submitting: false,
      deptTree: [],
      roleOptions: [
        { id: 1, roleCode: 'super_admin', roleName: '超级管理员', status: 1 },
        { id: 2, roleCode: 'staff', roleName: '员工', status: 1 },
        { id: 3, roleCode: 'disabled', roleName: '已停用', status: 0 },
      ],
    },
    global: {
      stubs: {
        ElForm: {
          name: 'ElForm',
          props: ['model', 'rules'],
          template: '<form><slot /></form>',
          methods: { validate },
        },
        ElFormItem: { template: '<div><slot name="label" /><slot /></div>' },
        ElButton: { template: '<button type="button"><slot /></button>' },
        ElInput: true,
        ElTreeSelect: true,
        ElSelect: { template: '<div><slot /></div>' },
        ElOption: { props: ['label'], template: '<span>{{label}}</span>' },
        ElAlert: { template: '<div><slot name="title" /></div>' },
        ElTable: { name: 'ElTable', props: ['data'], template: '<div />' },
        ElTableColumn: true,
      },
    },
  });
  const model = () => wrapper.getComponent({ name: 'ElForm' }).props('model');
  return { wrapper, model };
}

beforeEach(() => {
  vi.resetAllMocks();
  validate.mockResolvedValue(true);
});

describe('名单导入', () => {
  it('共用岗位、角色和密码，成功后只回填跳过的原行并清空口令', async () => {
    const { wrapper, model } = openForm();
    const payload = { userRoster: '张三\n\n李四\n李四', deptId: 5, roleIds: [2], password: 'Demo_7382' };
    Object.assign(model(), payload);
    await flushPromises();
    expect(wrapper.text()).toContain('3 / 500 人');
    expect(wrapper.text()).toContain('登录账号和昵称都使用该姓名');
    expect(wrapper.text()).toContain('员工');
    expect(wrapper.text()).not.toContain('超级管理员');
    expect(wrapper.text()).not.toContain('已停用');
    const failed = [
      { line: 3, username: '李四', message: '账号已存在' },
      { line: 4, username: '李四', message: '与第 3 行的姓名重复' },
    ];
    submit.mockResolvedValue({ total: 3, created: 1, failed });
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(submit).toHaveBeenCalledWith(payload);
    expect(wrapper.emitted('imported')).toHaveLength(1);
    expect(wrapper.text()).toContain('成功导入 1 人，跳过 2 人');
    expect(wrapper.getComponent({ name: 'ElTable' }).props('data')).toEqual(failed);
    await wrapper.get('button').trigger('click');
    expect(model()).toEqual({ ...payload, userRoster: '李四\n李四', password: '' });
  });

  it('超上限或校验不通过时不发请求', async () => {
    const { wrapper, model } = openForm();
    model().userRoster = 'alpha\n'.repeat(501);
    await wrapper.get('form').trigger('submit');
    expect(wrapper.text()).toContain('请分批导入');
    expect(validate).not.toHaveBeenCalled();
    model().userRoster = 'alpha';
    validate.mockRejectedValueOnce(new Error('invalid'));
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(submit).not.toHaveBeenCalled();
  });

  it('全部被跳过时显示结果，不触发列表刷新', async () => {
    const { wrapper, model } = openForm();
    model().userRoster = 'alpha';
    submit.mockResolvedValue({ total: 1, created: 0, failed: [{ line: 1, username: 'alpha', message: '账号已存在' }] });
    await wrapper.get('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('成功导入 0 人，跳过 1 人');
    expect(wrapper.emitted('imported')).toBeUndefined();
  });
});
