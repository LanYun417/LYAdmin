<script setup lang="ts" generic="T extends object, Q extends object = Record<string, unknown>">
import BasicDialog from '@/components/BasicDialog/index.vue';
import ProTable from '@/components/ProTable/index.vue';
import type { TableColumn, TableRequest } from '@/components/ProTable/types';
import type { FieldKey, FormField } from '@/components/ProForm/types';
import { getSessionKey } from '@/utils/auth';

/** 单选、多选都绑定行数组。跨页选择依据 rowKey，在确定前保留外部原值。 */
defineOptions({ name: 'TableSelect' });
const props = withDefaults(
  defineProps<{
    columns: TableColumn<T>[];
    request: TableRequest<T, Q>;
    rowKey: FieldKey<T>;
    labelKey: FieldKey<T>;
    searchFields?: FormField<Q>[];
    initialQuery?: Q;
    title?: string;
    multiple?: boolean;
    limit?: number;
    disabled?: boolean;
    pageSize?: number;
  }>(),
  { pageSize: 10 },
);
const selected = defineModel<T[]>({ required: true });
const emit = defineEmits<{ change: [rows: T[]] }>();
const open = ref(false);
const draft = shallowRef<T[]>([]);
const maximum = computed(() => (props.multiple ? (props.limit ?? Infinity) : 1));
function key(row: T) {
  const value = row[props.rowKey];
  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}
function checked(row: T) {
  return draft.value.some((item) => key(item) === key(row));
}
function blocked(row: T) {
  return (
    props.disabled || key(row) === undefined || (props.multiple && draft.value.length >= maximum.value && !checked(row))
  );
}
function toggle(row: T) {
  if (!open.value || blocked(row)) return;
  if (!props.multiple) draft.value = [row];
  else if (checked(row)) remove(row);
  else draft.value = [...draft.value, row];
}
function remove(row: T) {
  draft.value = draft.value.filter((item) => key(item) !== key(row));
}
function show() {
  if (props.disabled) return;
  draft.value = [...selected.value];
  open.value = true;
}
function confirm() {
  if (!open.value || props.disabled || draft.value.length > maximum.value) return;
  selected.value = [...draft.value];
  emit('change', [...draft.value]);
  open.value = false;
}
watch(
  open,
  (value) => {
    if (!value) draft.value = [];
  },
  { flush: 'sync' },
);
watch(
  [getSessionKey, () => props.disabled, () => props.rowKey, () => props.multiple],
  () => {
    open.value = false;
  },
  { flush: 'sync' },
);
</script>
<template>
  <div class="min-w-0">
    <div class="flex min-w-0 flex-wrap items-center gap-2">
      <el-button :disabled="disabled" @click="show">{{ title || '选择记录' }}</el-button>
      <span v-if="selected.length" class="break-all text-sm">{{
        selected.map((row) => row[labelKey]).join('、')
      }}</span>
    </div>
    <BasicDialog
      v-model="open"
      :title="title || '选择记录'"
      width="760px"
      destroy-on-close
      :confirm-disabled="disabled || draft.length > maximum"
      append-to-body
      @confirm="confirm"
    >
      <template v-if="open">
        <div class="mb-3 flex max-h-24 flex-wrap items-center gap-2 overflow-auto">
          <span class="text-sm text-muted">已选 {{ draft.length }} 项</span>
          <el-tag v-for="row in draft" :key="key(row)" closable @close="remove(row)">{{ row[labelKey] }}</el-tag>
        </div>
        <ProTable
          :columns="columns"
          :request="request"
          :initial-query="initialQuery"
          :search-fields="searchFields"
          :page-size="pageSize"
          :page-sizes="[pageSize]"
          pagination-layout="total, prev, pager, next"
          embedded
          :min-height="340"
          :table-min-height="220"
          :toolbar="false"
          :row-key="rowKey"
        >
          <template #leading>
            <el-table-column label="选择" width="66" align="center">
              <template #default="{ row }">
                <input
                  :type="multiple ? 'checkbox' : 'radio'"
                  :checked="checked(row)"
                  :disabled="blocked(row)"
                  :aria-label="'选择 ' + row[labelKey]"
                  class="table-select-input"
                  @change="toggle(row)"
                />
              </template>
            </el-table-column>
          </template>
        </ProTable>
      </template>
    </BasicDialog>
  </div>
</template>
<style scoped>
.table-select-input {
  width: 16px;
  height: 16px;
  vertical-align: middle;
  accent-color: var(--el-color-primary);
  cursor: pointer;
}

.table-select-input:disabled {
  cursor: not-allowed;
}
</style>
