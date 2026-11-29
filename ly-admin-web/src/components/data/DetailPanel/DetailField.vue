<script setup lang="ts">
/**
 * DetailField 详情字段渲染（DetailPanel 的内部单元，单独导出以便复用）。
 * 模块职责：把「值 → 可读形态」的分支逻辑集中一处：
 * text 原文 / tag 标签 / date 时间 / json 折叠 / copy 可复制 / empty 占位。
 */
import { ElMessage } from '@/utils/element';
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
    return JSON.stringify(config.value);
  }
  return String(config.value);
}

/** 复制到剪贴板（失败时提示手动复制，不静默）。 */
async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success('已复制');
  } catch {
    ElMessage.warning('复制失败，请手动选择复制');
  }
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
  <span v-else-if="field.type === 'copy'" class="detail-field detail-field--copy">
    <span class="detail-field__text">{{ displayText(field) }}</span>
    <el-button link type="primary" class="detail-field__copy-btn" @click="copyText(displayText(field))">
      <i class="bi bi-clipboard" />
    </el-button>
  </span>

  <!-- JSON 折叠（长对象 / 数组） -->
  <el-collapse v-else-if="field.type === 'json'" class="detail-field__json">
    <el-collapse-item title="查看详情">
      <pre class="detail-field__pre">{{ JSON.stringify(field.value, null, 2) }}</pre>
    </el-collapse-item>
  </el-collapse>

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

.detail-field--copy {
  display: inline-flex;
  gap: 4px;
  align-items: center;
}

.detail-field__text {
  font-family: var(--el-font-family-mono, monospace);
  word-break: break-all;
}

.detail-field__copy-btn {
  padding: 0;
}

.detail-field__pre {
  max-height: 240px;
  padding: 8px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  background: var(--el-fill-color-light);
  border-radius: 4px;
}

.detail-field__json {
  width: 100%;
}
</style>
