<script setup lang="ts">
/**
 * DetailField 详情字段渲染（DetailPanel 的内部单元，单独导出以便复用）。
 * 模块职责：把「值 → 可读形态」的分支逻辑集中一处：
 * text 原文 / tag 标签 / date 时间 / json 折叠 / copy 可复制 / empty 占位。
 */
import CopyText from '@/components/CopyText/index.vue';
import JsonViewer from '@/components/JsonViewer/index.vue';
import { displayJson } from '@/utils/displayJson';
import type { DetailFieldConfig } from './index.vue';

defineOptions({ name: 'DetailField' });

const { field } = defineProps<{ field: DetailFieldConfig }>();

/** 是否空值（null / undefined / 空串都算空，走占位）。 */
function isEmpty(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

/** 展示文本（date 走调用方 format，其它转字符串 / JSON.stringify）。 */
function displayText(config: DetailFieldConfig): string {
  if (isEmpty(config.value)) {
    return config.placeholder ?? '-';
  }
  if (config.type === 'date' && config.format) {
    return config.format(config.value);
  }
  if (typeof config.value === 'object') {
    return displayJson(config.value);
  }
  return String(config.value);
}
</script>

<template>
  <!-- 空值占位 -->
  <span v-if="isEmpty(field.value)" class="detail-field detail-field--empty">
    {{ field.placeholder ?? '-' }}
  </span>

  <!-- 标签 -->
  <el-tag v-else-if="field.type === 'tag'" :type="field.tagType ?? 'info'" size="small">
    {{ displayText(field) }}
  </el-tag>

  <!-- 可复制（API Key / ID 类字段） -->
  <CopyText v-else-if="field.type === 'copy'" class="detail-field detail-field--copy" :text="displayText(field)" />
  <JsonViewer v-else-if="field.type === 'json'" class="detail-field__json" :value="field.value" />

  <!-- 普通文本（长文本允许换行，不撑破布局） -->
  <span v-else class="detail-field" :class="{ 'detail-field--wrap': String(field.value ?? '').length > 40 }">
    {{ displayText(field) }}
  </span>
</template>

<style scoped>
.detail-field--empty {
  color: var(--el-text-color-placeholder);
}

.detail-field--wrap {
  word-break: break-all;
  white-space: pre-wrap;
}
</style>
