/**
 * useChart 懒加载回归测试。
 *
 * 锁死三条规则（2026-12-05 首屏体积优化引入）：
 * 1. echarts 不在模块加载时引入，图表未进入视口时绝不加载；
 * 2. 进入视口后才动态 import 并 init，且会补一次 render（数据在加载期间变化不丢）；
 * 3. 组件在动态 import resolve 前就卸载时，不对已卸载 DOM 调 init（竞态保护）。
 *
 * 用 fake IntersectionObserver 精确控制「入视口」时机；echarts 工具模块用 vi.mock
 * 换成 spy，验证调用次数而不真的初始化 canvas（jsdom 无 canvas 实现）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';

/** mock 的 echarts 实例，记录 init / dispose / setOption。 */
const echartsMock = vi.hoisted(() => ({
  init: vi.fn(() => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() })),
}));
vi.mock('@/utils/echarts', () => ({ default: echartsMock }));

const { useChart } = await import('@/composables/useChart');

/** 受控的 IntersectionObserver：手动触发回调模拟「进入视口」。 */
let observers: FakeObserver[] = [];
class FakeObserver {
  callback: IntersectionObserverCallback;
  observed: Element[] = [];
  disconnected = false;
  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    observers.push(this);
  }
  observe(el: Element): void {
    this.observed.push(el);
  }
  disconnect(): void {
    this.disconnected = true;
  }
  /** 模拟元素进入视口。 */
  enter(): void {
    this.callback(
      [{ isIntersecting: true, target: this.observed[0] } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

/** 测试载体：把 useChart 的 ref 和 getChart 暴露出来，渲染一个占位 div。 */
function makeHarness(render: () => void) {
  let api: ReturnType<typeof useChart> | undefined;
  const Comp = defineComponent({
    setup() {
      api = useChart(render);
      return () => h('div', { ref: api!.chartRef, 'data-testid': 'chart' });
    },
  });
  return { Comp, getApi: () => api! };
}

const originalIO = globalThis.IntersectionObserver;

beforeEach(() => {
  setActivePinia(createPinia());
  observers = [];
  echartsMock.init.mockClear();
  globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  globalThis.IntersectionObserver = originalIO;
});

describe('useChart 懒加载', () => {
  it('未进入视口时不加载 echarts、不 init', async () => {
    const render = vi.fn();
    const { Comp } = makeHarness(render);
    const wrapper = mount(Comp);
    await nextTick();

    expect(observers).toHaveLength(1);
    expect(observers[0].observed[0]).toBe(wrapper.find('[data-testid="chart"]').element);
    expect(echartsMock.init).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it('进入视口后才动态加载并 init，且补一次 render', async () => {
    const render = vi.fn();
    const { Comp } = makeHarness(render);
    mount(Comp);
    await nextTick();

    observers[0].enter();
    await flushPromises();

    expect(echartsMock.init).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenCalledTimes(1);
    expect(observers[0].disconnected).toBe(true);
  });

  it('进入视口后重复触发不再 init（disconnect 生效）', async () => {
    const { Comp } = makeHarness(vi.fn());
    mount(Comp);
    await nextTick();

    observers[0].enter();
    await flushPromises();
    observers[0].enter();
    await flushPromises();

    expect(echartsMock.init).toHaveBeenCalledTimes(1);
  });

  it('无 IntersectionObserver 时降级为挂载即加载', async () => {
    // @ts-expect-error 模拟不支持观察器的环境
    globalThis.IntersectionObserver = undefined;
    const { Comp } = makeHarness(vi.fn());
    mount(Comp);
    await flushPromises();

    expect(echartsMock.init).toHaveBeenCalledTimes(1);
  });

  it('卸载后才 resolve 的加载不对已卸载 DOM init', async () => {
    const { Comp } = makeHarness(vi.fn());
    const wrapper = mount(Comp);
    await nextTick();

    observers[0].enter();
    // 不 await flushPromises：模拟 import 还在进行中就卸载
    wrapper.unmount();
    await flushPromises();

    expect(echartsMock.init).not.toHaveBeenCalled();
  });
});
