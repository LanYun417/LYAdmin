<script setup lang="ts">
import ColumnSettings from '@/components/ColumnSettings/index.vue';
import type { TableColumnOption } from '@/composables/useTableColumns';
defineOptions({ name: 'TableToolbar' });
defineProps<{ loading?: boolean; columns?: TableColumnOption[]; modelValue?: Record<string, boolean> }>();
const emit = defineEmits<{ refresh: []; reset: []; 'update:modelValue': [value: Record<string, boolean>] }>();
</script>
<template>
  <div class="table-toolbar flex min-w-0 flex-wrap items-center gap-2">
    <slot />
    <el-button title="刷新" aria-label="刷新" :loading="loading" @click="emit('refresh')">
      <template #icon><i class="bi bi-arrow-clockwise" aria-hidden="true" /></template>
    </el-button>
    <ColumnSettings
      v-if="columns?.length && modelValue"
      :columns="columns"
      :model-value="modelValue"
      @update:model-value="emit('update:modelValue', $event)"
      @reset="emit('reset')"
    />
  </div>
</template>
<style scoped>
.table-toolbar :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
