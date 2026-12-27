<script setup lang="ts" generic="T extends object">
import FieldControl from '@/components/ProForm/FieldControl.vue';
import type { FieldKey } from '@/components/ProForm/types';
import type { EditableColumn } from './types';

/** 只改本地草稿，保存、删除确认与行间业务校验交给父级。 */
defineOptions({ name: 'EditableTable' });
const props = defineProps<{
  columns: EditableColumn<T>[];
  rowKey: FieldKey<T>;
  createRow?: () => T;
  disabled?: boolean;
  limit?: number;
}>();
const rows = defineModel<T[]>({ required: true });
const emit = defineEmits<{ add: [row: T]; remove: [row: T]; change: [row: T, field: FieldKey<T>] }>();
const canAdd = computed(
  () => !props.disabled && props.createRow && (props.limit === undefined || rows.value.length < props.limit),
);
function add() {
  if (!canAdd.value || !props.createRow) return;
  const row = props.createRow();
  rows.value = [...rows.value, row];
  emit('add', row);
}
function remove(index: number) {
  const row = rows.value[index];
  if (!row || props.disabled) return;
  rows.value = rows.value.filter((_, i) => i !== index);
  emit('remove', row);
}
function update(index: number, col: EditableColumn<T>, value: unknown) {
  const current = rows.value[index];
  if (!current || props.disabled || col.readonly || col.disabled) return;
  const next = { ...current, [col.prop]: value };
  rows.value = rows.value.map((row, i) => (index === i ? next : row));
  emit('change', next, col.prop);
}
</script>
<template>
  <div class="editable-table w-full min-w-0">
    <el-table :data="rows" border :row-key="rowKey">
      <el-table-column v-for="col in columns" :key="col.prop" :label="col.label" :min-width="col.minWidth || 160">
        <template #default="{ row, $index }">
          <slot
            :name="'cell-' + col.prop"
            :row="row as T"
            :value="row[col.prop]"
            :index="$index"
            :update="(value: unknown) => update($index, col, value)"
          >
            <span v-if="col.readonly || disabled">{{ row[col.prop] ?? '-' }}</span>
            <FieldControl
              v-else
              :field="col"
              :model-value="row[col.prop]"
              @update:model-value="update($index, col, $event)"
            />
          </slot>
        </template>
      </el-table-column>
      <el-table-column v-if="!disabled" label="操作" width="80" align="center">
        <template #default="{ $index }">
          <el-button link type="danger" :aria-label="'移除第 ' + ($index + 1) + ' 行'" @click="remove($index)"
            >移除</el-button
          >
        </template>
      </el-table-column>
    </el-table>
    <el-button v-if="createRow && !disabled" class="mt-2" plain :disabled="!canAdd" @click="add">
      <i class="bi bi-plus" aria-hidden="true" />添加一行
    </el-button>
  </div>
</template>
<style scoped>
.editable-table :deep(:is(.el-input-number, .el-date-editor)) {
  width: 100%;
}
</style>
