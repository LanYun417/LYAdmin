<script setup lang="ts">
/**
 * SkeletonBlock 单块骨架（Skeleton 的组合单元，单独导出以便复用）。
 * 纯 CSS 动画：背景色在「基色 → 高亮」之间呼吸，不依赖任何动画库。
 */
defineOptions({ name: 'SkeletonBlock' });

interface Props {
  /** 宽度（CSS 值） */
  width?: string;
  /** 高度（CSS 值） */
  height?: string;
  /** 圆角（CSS 值） */
  radius?: string;
  /** 是否显示呼吸动画 */
  animated?: boolean;
}

withDefaults(defineProps<Props>(), {
  width: '100%',
  height: '14px',
  radius: '4px',
  animated: true,
});
</script>

<template>
  <div class="skeleton-block" :class="{ 'is-animated': animated }" :style="{ width, height, borderRadius: radius }" />
</template>

<style scoped>
.skeleton-block {
  background-color: var(--el-fill-color);
}

.skeleton-block.is-animated {
  animation: skeleton-breath 1.6s ease-in-out infinite;
}

@keyframes skeleton-breath {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.55;
  }
}
</style>
