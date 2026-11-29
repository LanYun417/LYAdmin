<script setup lang="ts">
/**
 * Skeleton 骨架屏（通用内容占位）。
 * 模块职责：首屏加载 / 数据拉取期间的内容占位。Element Plus 无 skeleton 内置，
 * 这里提供四种最常见形态（文本 / 标题段落 / 表格 / 图片方块），
 * 并暴露一个 `SkeletonBlock` 供自由组合。
 *
 * 与 ChartCard 内建骨架的差别：ChartCard 的骨架是「图表条」专用；
 * 本组件面向任意内容区（详情、表单、列表）。
 */
import SkeletonBlock from './SkeletonBlock.vue';

defineOptions({ name: 'Skeleton' });

/** 预设形态。 */
export type SkeletonPreset = 'text' | 'title' | 'table' | 'image';

interface Props {
  /** 预设形态 */
  preset?: SkeletonPreset;
  /** 重复行数（text/table 有效） */
  rows?: number;
  /** 是否显示动画 */
  animated?: boolean;
}

withDefaults(defineProps<Props>(), {
  preset: 'text',
  rows: 4,
  animated: true,
});

/** 自定义组合时用：单块骨架。 */
defineSlots<{ default?: () => unknown }>();
</script>

<template>
  <!-- 自定义组合：调用方用 SkeletonBlock 自己拼 -->
  <div v-if="$slots.default" class="skeleton">
    <slot />
  </div>

  <!-- 文本：首行满宽 + 其余行按 90/80/70% 递减 -->
  <div v-else-if="preset === 'text'" class="skeleton">
    <skeleton-block
      v-for="index in rows"
      :key="index"
      :animated="animated"
      :width="index === 1 ? '100%' : `${95 - index * 8}%`"
      height="14px"
    />
  </div>

  <!-- 标题段落：标题块 + 两行文本 -->
  <div v-else-if="preset === 'title'" class="skeleton">
    <skeleton-block :animated="animated" width="40%" height="20px" />
    <div class="mt-3 flex flex-col gap-2">
      <skeleton-block :animated="animated" width="90%" height="14px" />
      <skeleton-block :animated="animated" width="75%" height="14px" />
    </div>
  </div>

  <!-- 表格：表头行 + N 数据行 -->
  <div v-else-if="preset === 'table'" class="skeleton skeleton--table">
    <div v-for="index in rows + 1" :key="index" class="skeleton__row" :class="{ 'is-head': index === 1 }">
      <skeleton-block v-for="col in 4" :key="col" :animated="animated" height="14px" />
    </div>
  </div>

  <!-- 图片方块：网格 -->
  <div v-else-if="preset === 'image'" class="skeleton skeleton--image">
    <skeleton-block v-for="index in rows" :key="index" :animated="animated" height="96px" radius="8px" />
  </div>
</template>

<style scoped>
.skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.skeleton--table {
  gap: 0;
}

.skeleton__row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.skeleton__row.is-head {
  border-bottom: 2px solid var(--el-border-color);
}

.skeleton__row:last-child {
  border-bottom: none;
}

.skeleton--image {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}
</style>
