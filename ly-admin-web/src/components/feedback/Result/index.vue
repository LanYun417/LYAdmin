<script setup lang="ts">
/**
 * Result 结果页（操作结果的终态展示）。
 * 模块职责：后台里「操作完成 / 失败 / 无权限 / 空列表」这类终态页的统一形态——
 * 大图标 + 标题 + 描述 + 操作区。Element Plus 没有内置 result，
 * 每个页面手写一遍图标配色和间距很容易做出四种不同的风格。
 */
defineOptions({ name: 'Result' });

/** 结果状态 → 图标与配色映射。 */
const STATUS_MAP: Record<string, { icon: string; color: string }> = {
  success: { icon: 'bi-check-circle-fill', color: 'var(--el-color-success)' },
  warning: { icon: 'bi-exclamation-triangle-fill', color: 'var(--el-color-warning)' },
  error: { icon: 'bi-x-circle-fill', color: 'var(--el-color-danger)' },
  info: { icon: 'bi-info-circle-fill', color: 'var(--el-color-primary)' },
  '404': { icon: 'bi-compass-fill', color: 'var(--el-text-color-secondary)' },
  '403': { icon: 'bi-shield-lock-fill', color: 'var(--el-color-warning)' },
  '500': { icon: 'bi-bug-fill', color: 'var(--el-color-danger)' },
};

interface Props {
  /** 结果状态：success / warning / error / info / 404 / 403 / 500 */
  status?: keyof typeof STATUS_MAP | string;
  /** 主标题 */
  title?: string;
  /** 辅助描述（可含换行） */
  description?: string;
  /** 内容区宽度 */
  width?: string;
}

withDefaults(defineProps<Props>(), {
  status: 'info',
  title: '',
  description: '',
  width: '480px',
});

/** 图标插槽：允许调用方用自己的图标覆盖默认映射。 */
defineSlots<{
  /** 主图标（覆盖默认） */
  icon?: () => unknown;
  /** 描述区（覆盖默认文本） */
  description?: () => unknown;
  /** 操作按钮区 */
  actions?: () => unknown;
  /** 附加内容（操作区下方，如详情列表） */
  default?: () => unknown;
}>();
</script>

<template>
  <div class="result" :style="{ width }">
    <!-- 图标 -->
    <div class="result__icon">
      <slot name="icon">
        <i
          class="bi"
          :class="STATUS_MAP[status as string]?.icon ?? STATUS_MAP.info.icon"
          :style="{ color: STATUS_MAP[status as string]?.color }"
        />
      </slot>
    </div>

    <!-- 标题与描述 -->
    <h3 v-if="title" class="result__title">{{ title }}</h3>
    <div v-if="description || $slots.description" class="result__description">
      <slot name="description">{{ description }}</slot>
    </div>

    <!-- 操作区 -->
    <div v-if="$slots.actions" class="result__actions">
      <slot name="actions" />
    </div>

    <!-- 附加内容 -->
    <div v-if="$slots.default" class="result__extra">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.result {
  padding: 32px 16px 40px;
  margin: 0 auto;
  text-align: center;
}

.result__icon {
  font-size: 64px;
  line-height: 1;
}

.result__title {
  margin: 16px 0 8px;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.result__description {
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-secondary);
}

.result__actions {
  margin-top: 24px;
}

.result__extra {
  margin-top: 24px;
  text-align: left;
}
</style>
