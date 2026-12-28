<script setup lang="ts">
/**
 * 实体变更历史页。
 * 模块职责：按记录维度查看字段级变更（实体类型 / 实体标识 / 动作 / 操作人）。
 */
import { getEntityHistoryListApi } from '@/api/entityHistory';
import { useTable } from '@/composables/useTable';
import { formatDateTime } from '@/utils/format';
import TablePage from '@/components/TablePage/index.vue';
import { useWideActionColumn } from '@/composables/useWideActionColumn';
import type { EntityHistoryItem } from '@/types/api';

defineOptions({ name: 'SystemEntityHistory' });

const fixedActions = useWideActionColumn();

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) =>
    getEntityHistoryListApi({
      page: p.page,
      pageSize: p.pageSize,
      entityType: p.entityType.trim() || undefined,
      entityId: p.entityId.trim() || undefined,
      action: p.action.trim() || undefined,
      operator: p.operator.trim() || undefined,
    }),
  { entityType: '', entityId: '', action: '', operator: '' },
);

const detailVisible = ref(false);
const detailRow = ref<EntityHistoryItem | null>(null);

function openDetail(row: EntityHistoryItem): void {
  detailRow.value = row;
  detailVisible.value = true;
}
</script>

<template>
  <div class="system-entity-history-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      :loading="loading"
      :data="list"
      :total="total"
      @search="search"
      @reset="reset"
      @size-change="changePageSize"
      @current-change="changePage"
    >
      <template #filter>
        <el-form-item label="实体类型">
          <el-input v-model="query.entityType" placeholder="如 users" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="实体标识">
          <el-input v-model="query.entityId" placeholder="记录 ID" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="动作">
          <el-input v-model="query.action" placeholder="如 编辑" clearable style="width: 120px" />
        </el-form-item>
        <el-form-item label="操作人">
          <el-input v-model="query.operator" placeholder="账号" clearable style="width: 120px" />
        </el-form-item>
      </template>

      <template #toolbar>
        <el-button @click="getList">
          <template #icon><i class="bi bi-arrow-clockwise" /></template>
          刷新
        </el-button>
      </template>

      <el-table-column label="ID" prop="id" width="80" />
      <el-table-column label="实体类型" prop="entityType" width="120" />
      <el-table-column label="实体标识" prop="entityId" width="110" />
      <el-table-column label="动作" prop="action" width="120" />
      <el-table-column label="操作人" prop="operator" width="110">
        <template #default="{ row }">
          <span v-if="row.operator">{{ row.operator }}</span>
          <span v-else class="text-faint">—</span>
        </template>
      </el-table-column>
      <el-table-column label="变更时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="120" :fixed="fixedActions" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="openDetail(row as EntityHistoryItem)">查看变更</el-button>
        </template>
      </el-table-column>
    </TablePage>

    <el-dialog v-model="detailVisible" title="变更详情" width="640px" append-to-body>
      <template v-if="detailRow">
        <div class="mb-3 text-sm text-muted">
          {{ detailRow.entityType }} #{{ detailRow.entityId }} · {{ detailRow.action }} ·
          {{ formatDateTime(detailRow.createdAt) }}
        </div>
        <pre class="change-json">{{ JSON.stringify(detailRow.changes, null, 2) }}</pre>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.change-json {
  max-height: 420px;
  padding: 12px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-primary);
  background: var(--el-fill-color-light);
  border-radius: 8px;
}
</style>
