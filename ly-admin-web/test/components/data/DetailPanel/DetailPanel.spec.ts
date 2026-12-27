/**
 * DetailPanel 组件测试。
 *
 * 锁死五条规则：
 * 1. 字段按 sections 声明渲染（标签 + 值）；
 * 2. type=tag 渲染 el-tag 并应用 tagType；
 * 3. type=copy 渲染复制按钮；
 * 4. 空值统一占位 '-'，可用 placeholder 覆盖；
 * 5. type=date 调用调用方 format，type=json 折叠渲染。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

// DetailField 经 @/utils/element 拉 element-plus 样式，测试环境不解析 css，
// 与其它组件测试同样 mock 掉（本测试不校验复制提示）
vi.mock('@/utils/element', () => ({
  ElMessage: { success: vi.fn(), warning: vi.fn(), error: vi.fn() },
  ElMessageBox: { confirm: vi.fn() },
}));

const DetailPanel = (await import('@/components/data/DetailPanel/index.vue')).default;

/** 挂载 DetailPanel（stub el-descriptions 渲染 label + 默认插槽）。 */
function mountPanel(sections: unknown[], column?: 1 | 2 | 3) {
  return mount(DetailPanel, {
    props: { sections: sections as never, ...(column ? { column } : {}) },
    global: {
      stubs: {
        ElButton: { template: '<button><slot /></button>' },
        'el-descriptions': {
          name: 'ElDescriptions',
          props: ['column', 'border', 'size'],
          template: '<div class="desc"><slot /></div>',
        },
        'el-descriptions-item': {
          name: 'ElDescriptionsItem',
          props: ['label', 'span'],
          template:
            '<div class="desc-item"><span class="desc-label">{{ label }}</span><span class="desc-value"><slot /></span></div>',
        },
        // 测试环境无 EP 组件解析：stub el-tag 落到可断言 class
        'el-tag': {
          name: 'ElTag',
          props: ['type', 'size'],
          template: '<span class="el-tag" :class="type ? `el-tag--${type}` : \'\'"><slot /></span>',
        },
      },
    },
  });
}

describe('DetailPanel', () => {
  const base = [
    {
      title: '基础信息',
      fields: [
        { key: 'username', label: '账号', value: 'admin', type: 'copy' },
        { key: 'nickname', label: '昵称', value: '超级管理员' },
        { key: 'status', label: '状态', value: '启用', type: 'tag', tagType: 'success' },
        { key: 'phone', label: '手机号', value: null },
        {
          key: 'createdAt',
          label: '创建时间',
          value: '2026-11-20T09:30:00',
          type: 'date',
          format: (v: unknown) => `fmt:${String(v)}`,
        },
        { key: 'scopes', label: '权限', value: { a: [1] }, type: 'json' },
      ],
    },
  ];

  it('按声明渲染全部字段的标签与值', () => {
    const wrapper = mountPanel(base);
    const labels = wrapper.findAll('.desc-label').map((item) => item.text());
    expect(labels).toEqual(['账号', '昵称', '状态', '手机号', '创建时间', '权限']);
    expect(wrapper.text()).toContain('超级管理员');
  });

  it('type=tag 使用对应 tagType', () => {
    const wrapper = mountPanel(base);
    const tag = wrapper.find('.el-tag');
    expect(tag.exists()).toBe(true);
    expect(tag.classes()).toContain('el-tag--success');
  });

  it('type=copy 渲染复制按钮', () => {
    const wrapper = mountPanel(base);
    expect(wrapper.find('.detail-field--copy').exists()).toBe(true);
    expect(wrapper.find('button[aria-label="复制"]').exists()).toBe(true);
  });

  it('空值占位默认 - 且可被 placeholder 覆盖', () => {
    const wrapper = mountPanel([{ fields: [{ key: 'a', label: '空字段', value: null }] }]);
    expect(wrapper.find('.detail-field--empty').text()).toBe('-');
    const wrapper2 = mountPanel([{ fields: [{ key: 'a', label: '空字段', value: null, placeholder: '未填写' }] }]);
    expect(wrapper2.find('.detail-field--empty').text()).toBe('未填写');
  });

  it('type=date 走调用方 format；type=json 折叠渲染', () => {
    const wrapper = mountPanel(base);
    expect(wrapper.text()).toContain('fmt:2026-11-20T09:30:00');
    expect(wrapper.find('.detail-field__json').exists()).toBe(true);
  });

  it('span 透传给 el-descriptions-item', () => {
    const wrapper = mountPanel([{ fields: [{ key: 'a', label: '宽字段', value: 'x', span: 2 }] }]);
    expect(wrapper.findComponent({ name: 'ElDescriptionsItem' }).props('span')).toBe(2);
  });
});
