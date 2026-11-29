/**
 * ECharts 生命周期组合式封装。
 * 模块职责：收敛「init → setOption → resize → 主题切换重绘 → dispose」这条
 * 每个图表组件都要重写一遍的链路（首页三个图表组件此前各写了一份）。
 *
 * 用法：
 * ```ts
 * const { chartRef } = useChart(() => {
 *   chart.value?.setOption({ ... })   // 或传 render 回调里直接拿实例
 * });
 * ```
 *
 * 职责边界：只管生命周期与响应式，**option 内容由调用方决定**
 * （各图表的 series/tooltip 差异太大，下沉只会造出一个几百行的上帝组件）。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { throttle } from 'lodash-es';
import { useResizeObserver } from '@vueuse/core';
import echarts from '@/utils/echarts';
import { useAppStore } from '@/store/modules/app';

/** useChart 返回值。 */
export interface UseChartResult {
  /** 绑定到容器 div 的 ref（模板 ref 到 div 前的可空态） */
  chartRef: Ref<HTMLDivElement | undefined>;
  /** 当前实例（未挂载 / 已销毁时为 null） */
  getChart: () => ReturnType<typeof echarts.init> | null;
}

/**
 * 使用 ECharts。
 * @param render 渲染回调：首次挂载、主题色/暗黑模式变化时触发；
 *                数据变化由调用方自行 watch 后调用 getChart()?.setOption()
 * @param options echarts.init 的额外选项（如 renderer）
 */
export function useChart(render: () => void, options?: Parameters<typeof echarts.init>[2]): UseChartResult {
  const chartRef = ref<HTMLDivElement>();
  const appStore = useAppStore();
  let instance: ReturnType<typeof echarts.init> | null = null;

  /** 仅在实例存在时渲染（销毁后的迟到 watch 不再触碰已释放实例）。 */
  const safeRender = (): void => {
    if (instance) {
      render();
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
    if (chartRef.value) {
      instance = echarts.init(chartRef.value, undefined, options);
      safeRender();
    }
  });

  onBeforeUnmount(() => {
    resize.cancel();
    instance?.dispose();
    instance = null;
  });

  // 暗黑模式与主题色变化时重绘（canvas 读不到 CSS 变量，必须 JS 侧重算 option）
  watch(() => [appStore.dark, appStore.primaryColor], safeRender);

  return { chartRef, getChart: () => instance };
}
