<script setup lang="ts">
/**
 * ChartCard 图表卡片容器。
 * 模块职责：把「标题 + 右上角操作 + loading + 空态」这套每个图表页面都要
 * 重写的外壳收敛掉——调用方只提供 option/series 或任意图表内容。
 *
 * 与直接写 el-card 的差别：
 * - loading 期间用骨架占位而非遮罩盖住标题（图表区有明显的"高度预期"）；
 * - 空态统一为「图标 + 文案」并继承卡片高度，不会塌陷成一条；
 * - 高度/最小高度可控，多卡并排时一致。
 */
import ChartEmpty from './ChartEmpty.vue';

defineOptions({ name: 'ChartCard' });

interface Props {
  /** 卡片标题 */
  title?: string;
  /** 卡片描述（标题下方的小字，可省略） */
  description?: string;
  /** 加载态 */
  loading?: boolean;
  /** 是否空态（无数据时为 true，显示占位图标与文案） */
  empty?: boolean;
  /** 空态文案 */
  emptyText?: string;
  /** 图表区高度（CSS 值） */
  height?: string;
  /** 图表区最小高度 */
  minHeight?: string;
  /** 卡片阴影（always / hover / never） */
  shadow?: 'always' | 'hover' | 'never';
}

withDefaults(defineProps<Props>(), {
  title: '',
  description: '',
  loading: false,
  empty: false,
  emptyText: '暂无数据',
  height: '300px',
  minHeight: '160px',
  shadow: 'never',
});
</script>

<template>
  <el-card :shadow="shadow" class="chart-card" v-bind="$attrs">
    <!-- 头部：标题 + 描述 + 操作插槽 -->
    <template v-if="title || $slots.extra" #header>
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="text-[15px] font-semibold text-ink">{{ title }}</span>
            <span v-if="description" class="text-xs text-muted">{{ description }}</span>
          </div>
        </div>
        <div v-if="$slots.extra" class="shrink-0">
          <slot name="extra" />
        </div>
      </div>
    </template>

    <!-- 内容区：固定高度容器，避免 loading/空态切换时布局跳动 -->
    <div class="chart-card__body" :style="{ height, minHeight }">
      <div v-if="loading" class="chart-card__skeleton">
        <span class="chart-card__skeleton-bar" />
        <span class="chart-card__skeleton-bar" />
        <span class="chart-card__skeleton-bar" />
        <span class="chart-card__skeleton-bar" />
        <span class="chart-card__skeleton-bar" />
        <span class="chart-card__skeleton-bar" />
      </div>
      <slot v-else-if="!empty" />
      <ChartEmpty v-else :text="emptyText" />
    </div>
  </el-card>
</template>

<style scoped>
/* 高度容器：内部图表 / 骨架 / 空态三者切换不改变卡片高度 */
.chart-card__body {
  position: relative;
  width: 100%;
}

/* 骨架屏：七条波纹模拟图表起伏，纯 CSS（不引骨架屏组件库） */
.chart-card__skeleton {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  height: 100%;
  padding: 8px 4px;
}

.chart-card__skeleton-bar {
  flex: 1;
  background: linear-gradient(180deg, var(--el-fill-color) 0%, var(--el-fill-color-light) 100%);
  border-radius: 4px 4px 0 0;
  animation: skeleton-wave 1.4s ease-in-out infinite;
}

.chart-card__skeleton-bar:nth-child(1) {
  height: 45%;
  animation-delay: 0s;
}

.chart-card__skeleton-bar:nth-child(2) {
  height: 70%;
  animation-delay: 0.1s;
}

.chart-card__skeleton-bar:nth-child(3) {
  height: 35%;
  animation-delay: 0.2s;
}

.chart-card__skeleton-bar:nth-child(4) {
  height: 85%;
  animation-delay: 0.3s;
}

.chart-card__skeleton-bar:nth-child(5) {
  height: 60%;
  animation-delay: 0.4s;
}

.chart-card__skeleton-bar:nth-child(6) {
  height: 95%;
  animation-delay: 0.5s;
}

@keyframes skeleton-wave {
  0%,
  100% {
    opacity: 1;
    transform: scaleY(1);
  }

  50% {
    opacity: 0.6;
    transform: scaleY(0.7);
  }
}
</style>
