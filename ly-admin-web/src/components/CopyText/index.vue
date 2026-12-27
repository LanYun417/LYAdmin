<script setup lang="ts">
import { ElMessage } from '@/utils/element';

defineOptions({ name: 'CopyText' });
const props = defineProps<{ text: string; label?: string; hideText?: boolean }>();
const emit = defineEmits<{ copied: []; error: [] }>();
const pending = ref(false);
async function copy() {
  if (pending.value || !props.text) return;
  pending.value = true;
  try {
    await navigator.clipboard.writeText(props.text);
    ElMessage.success('已复制');
    emit('copied');
  } catch {
    ElMessage.warning('复制失败，请手动选择复制');
    emit('error');
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <span class="copy-text">
    <span v-if="!hideText" class="copy-text__content">{{ text }}</span>
    <el-button
      link
      type="primary"
      class="copy-text__button"
      :disabled="!text || pending"
      :aria-label="label || '复制'"
      @click="copy"
    >
      <i class="bi bi-clipboard" aria-hidden="true" />{{ label }}
    </el-button>
  </span>
</template>
<style scoped>
.copy-text {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  max-width: 100%;
}

.copy-text__content {
  font-family: var(--el-font-family-mono, monospace);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.copy-text__button {
  flex-shrink: 0;
  padding: 0;
}
</style>
