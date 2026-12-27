<script setup lang="ts" generic="T extends object, Q extends object = Record<string, unknown>">
import TablePage from '@/components/TablePage/index.vue';
import TableToolbar from '@/components/TableToolbar/index.vue';
import FieldControl from '@/components/ProForm/FieldControl.vue';
import type { FormField } from '@/components/ProForm/types';
import { useTable } from '@/composables/useTable';
import { useTableColumns } from '@/composables/useTableColumns';
import type { TableColumn, TableRequest } from './types';

defineOptions({ name: 'ProTable', inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    title?: string;
    columns: TableColumn<T>[];
    request: TableRequest<T, Q>;
    initialQuery?: Q;
    searchFields?: FormField<Q>[];
    pageSize?: number;
    pageSizes?: number[];
    immediate?: boolean;
    toolbar?: boolean;
    columnSettings?: boolean;
    storageKey?: string;
  }>(),
  { immediate: true, toolbar: true, columnSettings: true },
);
const {
  query: state,
  loading,
  error,
  list,
  total,
  paginated,
  search,
  reset,
  refresh,
  getList,
  changePage,
  changePageSize,
} = useTable<T, Q>((params) => props.request(params), props.initialQuery ?? ({} as Q), {
  immediate: props.immediate,
  defaultPageSize: props.pageSize,
});
const query = computed(() => state);
function updateFilter(prop: keyof Q, value: unknown) {
  Reflect.set(state, prop, value);
}
const options = computed(() =>
  props.columns.map((c) => ({ key: c.prop, label: c.label, fixed: c.required, defaultVisible: c.defaultVisible })),
);
const { visible, applyVisible, reset: resetColumns, isVisible } = useTableColumns(() => props.storageKey, options);
const displayed = computed(() => props.columns.filter((column) => isVisible(column.prop)));
const sizes = computed(
  () => props.pageSizes ?? Array.from(new Set([props.pageSize ?? 20, 20, 40, 60, 80, 100])).sort((a, b) => a - b),
);
function cell(column: TableColumn<T>, row: T, index: number) {
  return column.formatter ? column.formatter(row, index) : (row[column.prop] ?? '-');
}
defineExpose({ query, list, total, loading, error, reload: getList, refresh, search, reset });
</script>
<template>
  <TablePage
    v-bind="$attrs"
    :title="title"
    :data="error ? [] : list"
    :loading="loading"
    :total="total"
    :current-page="query.page"
    :page-size="query.pageSize"
    :page-sizes="sizes"
    :show-pagination="paginated"
    @search="search"
    @reset="reset"
    @current-change="changePage"
    @size-change="changePageSize"
  >
    <template v-if="searchFields?.length || $slots.filter" #filter>
      <el-form-item v-for="field in searchFields" :key="field.prop" :label="field.label">
        <div class="pro-table-filter">
          <FieldControl
            :field="field"
            :model-value="query[field.prop]"
            @update:model-value="updateFilter(field.prop, $event)"
          />
        </div>
      </el-form-item>
      <slot name="filter" :query="query" :search="search" />
    </template>
    <template v-if="$slots.title" #title><slot name="title" :total="total" /></template>
    <template v-if="toolbar" #toolbar>
      <TableToolbar
        :loading="loading"
        :columns="columnSettings ? options : undefined"
        :model-value="visible"
        @refresh="refresh"
        @update:model-value="applyVisible"
        @reset="resetColumns"
      >
        <slot name="toolbar" :refresh="refresh" :query="query" :list="list" />
      </TableToolbar>
    </template>
    <slot name="leading" :list="list" />
    <el-table-column
      v-for="col in displayed"
      :key="col.prop"
      :prop="col.prop"
      :label="col.label"
      :width="col.width"
      :min-width="col.minWidth"
      :align="col.align"
      :show-overflow-tooltip="col.tooltip"
    >
      <template #default="{ row, $index }">
        <slot :name="'cell-' + col.prop" :row="row as T" :index="$index" :value="row[col.prop]">{{
          cell(col, row, $index)
        }}</slot>
      </template>
    </el-table-column>
    <slot :refresh="refresh" :query="query" />
    <template #empty>
      <div v-if="error" role="alert">加载失败 <el-button type="primary" link @click="refresh">重试</el-button></div>
      <slot v-else name="empty">{{ loading ? '加载中…' : '暂无数据' }}</slot>
    </template>
  </TablePage>
</template>
<style scoped>
.pro-table-filter {
  width: 190px;
  max-width: 100%;
}

.pro-table-filter :deep(:is(.el-input-number, .el-date-editor, .el-select)) {
  width: 100%;
}
</style>
