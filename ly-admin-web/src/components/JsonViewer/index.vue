<script setup lang="ts">
import { displayJson } from '@/utils/displayJson';
import CopyText from '@/components/CopyText/index.vue';

defineOptions({ name: 'JsonViewer' });
const props = defineProps<{ value: unknown; title?: string; expanded?: boolean; copyable?: boolean }>();
const text = computed(() => displayJson(props.value, 2));
</script>
<template>
  <details class="json-viewer" :open="expanded">
    <summary>{{ title || '查看详情' }}</summary>
    <CopyText v-if="copyable" :text="text" hide-text label="复制 JSON" />
    <pre>{{ text }}</pre>
  </details>
</template>
<style scoped>
.json-viewer {
  width: 100%;
  min-width: 0;
}

summary {
  color: var(--el-color-primary);
  cursor: pointer;
}

pre {
  max-height: 320px;
  padding: 12px;
  margin: 6px 0;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  background: var(--el-fill-color-light);
  border-radius: 4px;
}
</style>
