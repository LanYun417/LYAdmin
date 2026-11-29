<script setup lang="ts">
/**
 * ChartEmpty 图表空态（ChartCard 内置子组件）。
 * 抽成独立文件是为了让「裸 el-card + 图表」的场景也能直接用它，
 * 不必为了一个空态把整个 ChartCard 搬进来。
 */
defineOptions({ name: 'ChartEmpty' });

withDefaults(defineProps<{ text?: string }>(), { text: '暂无数据' });
</script>

<template>
  <div class="chart-empty">
    <el-icon class="chart-empty__icon" aria-hidden="true"><i class="bi bi-bar-chart-line" /></el-icon>
    <span class="chart-empty__text">{{ text }}</span>
  </div>
</template>

<style scoped>
.chart-empty {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--el-text-color-secondary);
}

.chart-empty__icon {
  font-size: 32px;
  opacity: 0.6;
}

.chart-empty__text {
  font-size: 13px;
}
</style>
