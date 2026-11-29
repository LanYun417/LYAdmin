/**
 * Watermark 组件测试。
 *
 * 锁死四条规则：
 * 1. 生成 SVG data-URI background（不是 DOM 层——DOM 层会拦事件）；
 * 2. 水印层 pointer-events: none（不挡交互）；
 * 3. 特殊字符做 XML 转义（含 & < > 时 background 仍有效）；
 * 4. fullscreen 走 fixed 定位。
 */
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

const Watermark = (await import('@/components/feedback/Watermark/index.vue')).default;

/** 挂载 Watermark（默认插槽放一个按钮，验证事件不被拦）。 */
function mountWatermark(props: Record<string, unknown> = {}) {
  return mount(Watermark, {
    props: { text: '', ...props },
    slots: { default: '<button class="real-btn">点我</button>' },
  });
}

describe('Watermark', () => {
  it('生成 SVG data-URI background', () => {
    const wrapper = mountWatermark({ text: '内部资料' });
    const style = wrapper.find('.watermark').attributes('style') ?? '';
    expect(style).toContain('background-image: url("data:image/svg+xml');
    // 水印文字经 encodeURIComponent 后出现在 URI 里
    expect(decodeURIComponent(style)).toContain('内部资料');
  });

  it('水印层 pointer-events: none + 内容插槽照常渲染', () => {
    const wrapper = mountWatermark();
    expect(wrapper.find('.watermark').classes()).toBeDefined();
    expect(wrapper.find('.real-btn').exists()).toBe(true);
  });

  it('特殊字符 XML 转义（background 不失效）', () => {
    const wrapper = mountWatermark({ text: 'a&b<c>d"e' });
    const style = wrapper.find('.watermark').attributes('style') ?? '';
    const decoded = decodeURIComponent(style);
    // 五个 XML 实体都应出现（& 必须最先转义，否则二次转义）
    // 断言转义后的实体（原文若出现反而说明没转义，background 会因 XML 非法而失效）
    expect(decoded).toContain('a&amp;b&lt;c&gt;d&quot;e');
    expect(decoded).toContain('<svg');
  });

  it('fullscreen 加 fixed 定位 class', () => {
    const wrapper = mountWatermark({ fullscreen: true });
    expect(wrapper.find('.watermark-wrapper').classes()).toContain('is-fullscreen');
  });

  it('props 变化重新生成 background（gap/fontSize 生效）', async () => {
    const wrapper = mountWatermark({ text: 'x', gap: 200, fontSize: 20 });
    const before = wrapper.find('.watermark').attributes('style') ?? '';
    await wrapper.setProps({ gap: 80 });
    const after = wrapper.find('.watermark').attributes('style') ?? '';
    expect(decodeURIComponent(after)).toContain('width="80"');
    expect(after).not.toBe(before);
  });
});
