<script setup lang="ts">
/**
 * 分页器二次封装（基于 Element Plus `el-pagination`）。
 *
 * 设计要点（相比直接套用原始示例的改进）：
 * - 按容器实测宽度切换分页尺寸和行数，表格、弹窗及抽屉均适用。
 * - **受控式封装**：父组件通过 `v-model:current-page` / `v-model:page-size` 拥有分页状态，组件只负责
 *   把 el-pagination 的事件转译为 `update:*` 与 `size-change` / `current-change`，不再用本地 ref 去镜像 prop。
 * - **切换每页条数归零页码**：`size-change` 时同步把页码重置为 1，避免切到更大每页后停留在越界页码。
 */
withDefaults(
  defineProps<{
    /** 总条数 */
    total: number;
    /** 当前页码（v-model:current-page） */
    currentPage?: number;
    /** 每页条数（v-model:page-size） */
    pageSize?: number;
    /** 可选每页条数 */
    pageSizes?: number[];
    /** 布局 */
    layout?: string;
    /** 是否带背景色 */
    background?: boolean;
  }>(),
  {
    currentPage: 1,
    pageSize: 20,
    pageSizes: () => [20, 40, 60, 80, 100],
    layout: 'total, sizes, prev, pager, next, jumper',
    background: true,
  },
);

defineOptions({ name: 'Pagination' });

const emit = defineEmits<{
  (e: 'update:currentPage', value: number): void;
  (e: 'update:pageSize', value: number): void;
  (e: 'size-change', value: number): void;
  (e: 'current-change', value: number): void;
}>();

const container = ref<HTMLElement>();
const { width: available } = useElementSize(container);
const { width: viewport } = useWindowSize();
const width = computed(() => available.value || viewport.value);

/** 按分页器实际可用宽度调整，同时适配抽屉和展开侧栏的平板。 */
const paginationSize = computed<'small' | 'default'>(() => (width.value <= 768 ? 'small' : 'default'));

/** 每页条数变化：同步回父组件，并重置到第 1 页（避免切条数后停留在越界页码） */
function handleSizeChange(size: number): void {
  emit('update:pageSize', size);
  emit('update:currentPage', 1);
  emit('size-change', size);
}

/** 页码变化 */
function handleCurrentChange(current: number): void {
  emit('update:currentPage', current);
  emit('current-change', current);
}
</script>

<template>
  <div ref="container" class="pagination-container" :class="{ 'is-compact': width < 540 }">
    <el-pagination
      :current-page="currentPage"
      :page-size="pageSize"
      :total="total"
      :page-sizes="pageSizes"
      :layout="layout"
      :background="background"
      :size="paginationSize"
      :pager-count="width < 760 ? 5 : 7"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
    />
  </div>
</template>

<style scoped>
.pagination-container {
  flex: none;
  width: 100%;
  margin-top: 16px;
}

.pagination-container :deep(.el-pagination) {
  flex-wrap: wrap;
  row-gap: 6px;
  justify-content: flex-end;
  white-space: normal;
}

.is-compact :deep(.el-pagination) {
  justify-content: center;
}

/* 总数与每页条数共用一行，翻页按钮单独居中，不受总数字数影响。 */
.is-compact :deep(.el-pagination__total) {
  flex: 1 0 44%;
  margin: 0;
}

.is-compact :deep(.el-pagination__sizes) {
  display: flex;
  flex: 1 0 54%;
  justify-content: flex-end;
  margin: 0;
}

.is-compact :deep(.el-pagination__jump),
.is-compact :deep(.el-pagination:not(:has(.el-pagination__sizes)) .el-pagination__total) {
  flex-basis: 100%;
  justify-content: center;
  margin: 0;
}

.is-compact :deep(.el-pagination.is-background .el-pager li),
.is-compact :deep(.el-pagination.is-background button) {
  margin-inline: 1px;
}
</style>
