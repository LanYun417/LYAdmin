/**
 * ECharts 生命周期组合式封装。
 * 模块职责：收敛「按需加载 → init → setOption → resize → 主题切换重绘 → dispose」这条
 * 每个图表组件都要重写一遍的链路（首页三个图表组件此前各写了一份）。
 *
 * 性能优化（2026-12-05）：
 * - echarts 由静态 import 改为动态 import()：echarts 块（约 565 KB 原始 / 180 KB gzip）
 *   不再进入首屏入口，只有真正要画图时才下载；
 * - 再用 IntersectionObserver 延迟到图表滚入视口才触发加载，首页下方的三个图表
 *   在用户没滚动前完全不下载 echarts，首屏 JS 体积显著下降。
 *
 * 用法（不变）：
 * ```ts
 * const { chartRef, getChart } = useChart(() => {
 *   getChart()?.setOption(buildOption())
 * })
 * ```
 *
 * 职责边界：只管生命周期与响应式，**option 内容由调用方决定**
 * （各图表的 series/tooltip 差异太大，下沉只会造出一个几百行的上帝组件）。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { throttle } from 'lodash-es';
import { useResizeObserver } from '@vueuse/core';
import type { ECharts, EChartsInitOpts } from 'echarts/core';
import { useAppStore } from '@/store/modules/app';

/** 动态 import 的类型：与echarts.ts 的默认导出同构（仅类型，不触发加载）。 */
type EchartsModule = typeof import('@/utils/echarts').default;

/** useChart 返回值。 */
export interface UseChartResult {
  /** 绑定到容器 div 的 ref（模板 ref 到 div 前的可空态） */
  chartRef: Ref<HTMLDivElement | undefined>;
  /** 当前实例；echarts 尚未加载 / 组件已销毁时为 null */
  getChart: () => ECharts | null;
}

/**
 * 使用 ECharts（懒加载 + 视口懒初始化）。
 * @param render 渲染回调：实例就绪、主题色/暗黑模式变化时触发；
 *                数据变化由调用方自行 watch 后调用 getChart()?.setOption()
 * @param options echarts.init 的额外选项（如 renderer）
 */
export function useChart(render: () => void, options?: EChartsInitOpts): UseChartResult {
  const chartRef = ref<HTMLDivElement>();
  const appStore = useAppStore();
  let instance: ECharts | null = null;
  /** 组件是否已卸载：动态 import 是异步的，可能在卸载后才 resolve。 */
  let disposed = false;
  /** echarts 是否正在/已经加载，避免重复触发 import。 */
  let loading = false;
  /** 取消 IntersectionObserver 监听的句柄。 */
  let stopObserve: (() => void) | undefined;

  /** 仅在实例存在时渲染（销毁后的迟到 watch 不再触碰已释放实例）。 */
  const safeRender = (): void => {
    if (instance && !disposed) {
      render();
    }
  };

  /**
   * 加载 echarts 并初始化图表。
   * 由 IntersectionObserver 在进入视口时调用；不支持观察器时退化为主线程立即加载。
   */
  const loadAndInit = async (): Promise<void> => {
    if (disposed || loading || instance) {
      return;
    }
    loading = true;
    try {
      const module: EchartsModule = (await import('@/utils/echarts')).default;
      // await 期间用户可能已切走页面，必须再次检查，否则会对已卸载的 DOM 调 init
      if (disposed || !chartRef.value) {
        return;
      }
      instance = module.init(chartRef.value, undefined, options);
      // 数据可能在 echarts 加载期间就变了（调用方的 watch 因 getChart() 为 null 而空转），
      // 这里主动渲染一次，把最新数据补上。
      safeRender();
    } finally {
      loading = false;
    }
  };

  /**
   * 自适应尺寸。
   * 用 lodash-es 的 throttle 限频：窗口拖拽、侧边栏折叠 / 展开等场景下，
   * ResizeObserver 会在短时间内高频触发，直接同步调用 echarts.resize() 会带来大量重排。
   */
  const resize = throttle(() => instance?.resize(), 100, { leading: true, trailing: true });

  useResizeObserver(chartRef, resize);

  onMounted(() => {
    const el = chartRef.value;
    if (!el) {
      return;
    }
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            void loadAndInit();
          }
        },
        // 提前 200px 开始加载，用户滚动到图表时基本已就绪，避免看到空白占位
        { rootMargin: '200px' },
      );
      observer.observe(el);
      stopObserve = () => observer.disconnect();
    } else {
      // 降级：测试环境（jsdom）或不支持观察器的浏览器，保持原有「挂载即加载」行为
      void loadAndInit();
    }
  });

  onBeforeUnmount(() => {
    disposed = true;
    stopObserve?.();
    resize.cancel();
    instance?.dispose();
    instance = null;
  });

  // 暗黑模式与主题色变化时重绘（canvas 读不到 CSS 变量，必须 JS 侧重算 option）
  // 若此时 echarts 尚未加载，safeRender 为空操作；loadAndInit 完成后会补一次渲染。
  watch(() => [appStore.dark, appStore.primaryColor], safeRender);

  return { chartRef, getChart: () => instance };
}
