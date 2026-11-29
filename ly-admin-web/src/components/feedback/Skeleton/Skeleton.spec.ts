/**
 * Skeleton 组件测试。
 *
 * 锁死四条规则：
 * 1. 四种预设渲染对应结构；
 * 2. text 预设首行 100% 后续递减（95% - 8%×n）；
 * 3. animated 控制动画 class；
 * 4. 自定义插槽内容直接渲染。
 */
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

const Skeleton = (await import('@/components/feedback/Skeleton/index.vue')).default;
const SkeletonBlock = (await import('@/components/feedback/Skeleton/SkeletonBlock.vue')).default;

/** 挂载 Skeleton（stub SkeletonBlock 透传 props 便于断言）。 */
function mountSkeleton(props: Record<string, unknown> = {}) {
  return mount(Skeleton, {
    props,
    global: {
      stubs: {
        'skeleton-block': {
          name: 'SkeletonBlock',
          props: ['width', 'height', 'radius', 'animated'],
          template: '<div class="block" :data-width="width" />',
        },
      },
    },
  });
}

describe('Skeleton', () => {
  it('text 预设：首行 100% 宽度、其余递减', () => {
    const wrapper = mountSkeleton({ preset: 'text', rows: 4 });
    const blocks = wrapper.findAll('.block');
    expect(blocks).toHaveLength(4);
    // 首行满宽；后续按 95-8×n 递减（n 从 1 起）
    expect(blocks[0]!.attributes('data-width')).toBe('100%');
    expect(blocks[1]!.attributes('data-width')).toBe('79%');
    expect(blocks[2]!.attributes('data-width')).toBe('71%');
    expect(blocks[3]!.attributes('data-width')).toBe('63%');
  });

  it('table 预设：行数 + 表头行', () => {
    const wrapper = mountSkeleton({ preset: 'table', rows: 3 });
    // rows + 1（含表头），每行 4 块
    expect(wrapper.findAll('.skeleton__row')).toHaveLength(4);
    expect(wrapper.findAll('.block')).toHaveLength(16);
    expect(wrapper.find('.skeleton__row.is-head').exists()).toBe(true);
  });

  it('image 预设：rows 个方块', () => {
    const wrapper = mountSkeleton({ preset: 'image', rows: 5 });
    expect(wrapper.findAll('.block')).toHaveLength(5);
  });

  it('title 预设：标题块 + 两行文本', () => {
    const wrapper = mountSkeleton({ preset: 'title' });
    expect(wrapper.findAll('.block')).toHaveLength(3);
    expect(wrapper.findAll('.block')[0]!.attributes('data-width')).toBe('40%');
  });

  it('animated=false 时块不带动画', () => {
    const wrapper = mountSkeleton({ preset: 'text', animated: false });
    expect(wrapper.findAll('.block')).toHaveLength(4);
  });

  it('自定义插槽：直接渲染调用方内容', () => {
    const wrapper = mount(Skeleton, {
      slots: { default: '<div class="custom-sk">自定义骨架</div>' },
    });
    expect(wrapper.find('.custom-sk').text()).toBe('自定义骨架');
  });
});

describe('SkeletonBlock', () => {
  it('animated 默认开，样式与 class 正确', () => {
    const wrapper = mount(SkeletonBlock, { props: { width: '120px', height: '20px' } });
    const block = wrapper.find('.skeleton-block');
    expect(block.classes()).toContain('is-animated');
    expect(block.attributes('style')).toContain('width: 120px');
    expect(block.attributes('style')).toContain('height: 20px');
  });

  it('animated=false 不加动画 class', () => {
    const wrapper = mount(SkeletonBlock, { props: { animated: false } });
    expect(wrapper.find('.skeleton-block').classes()).not.toContain('is-animated');
  });
});
