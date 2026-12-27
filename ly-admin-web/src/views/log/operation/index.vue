<script setup lang="ts">
/** 操作日志页。模块职责：按模块、操作人、结果与时间范围查询操作记录并导出 CSV。 */

import { deleteOperationLogApi, deleteOperationLogsApi, exportOperationLogsApi, getOperationLogsApi } from '@/api/log';
import { useTable } from '@/composables/useTable';
import { useBatchDelete } from '@/composables/useBatchDelete';
import { useAsyncExport } from '@/composables/useAsyncExport';
import { formatDateTime, formatDuration } from '@/utils/format';
import ExportButton from '@/components/ExportButton/index.vue';
import DiffViewer from '@/components/DiffViewer/index.vue';
import type { OperationLog } from '@/types/api';
import BasicDialog from '@/components/BasicDialog/index.vue';
import TablePage from '@/components/TablePage/index.vue';

defineOptions({ name: 'LogOperation' });

/* ------------------------------ 变更留痕 ------------------------------ */

/** 变更留痕弹窗 */
const snapshotVisible = ref(false);
const snapshotRow = ref<OperationLog | null>(null);

/** 是否记录了变更前后值（未采集的接口为 null） */
function hasSnapshot(row: OperationLog): boolean {
  return Boolean(row.diff || row.beforeData || row.afterData);
}

/** 打开变更留痕弹窗 */
function openSnapshot(row: OperationLog): void {
  snapshotRow.value = row;
  snapshotVisible.value = true;
}

const { loading, list, total, query, getList, search, reset, changePage, changePageSize } = useTable(
  (p) =>
    getOperationLogsApi({
      page: p.page,
      pageSize: p.pageSize,
      module: p.module || undefined,
      username: p.username || undefined,
      result: p.result,
      startTime: p.dateRange[0] || undefined,
      endTime: p.dateRange[1] || undefined,
    }),
  { module: '', username: '', result: undefined as number | undefined, dateRange: [] as string[] },
);

/** 单条 / 多选删除（二次确认、删除后回退空页） */
const { selected, deleting, handleSelectionChange, removeOne, removeSelected } = useBatchDelete<OperationLog>({
  batchApi: deleteOperationLogsApi,
  singleApi: deleteOperationLogApi,
  // 批量删除的确认与跳过大小时按业务名词提示
  noun: '日志',
  list,
  query,
  getList,
});

/** 同步和后台导出使用相同筛选条件，不带分页。 */
const { createAsyncExport } = useAsyncExport();
const exportQuery = computed(() => ({
  module: query.module || undefined,
  username: query.username || undefined,
  result: query.result,
  startTime: query.dateRange[0] || undefined,
  endTime: query.dateRange[1] || undefined,
}));
const download = () => exportOperationLogsApi(exportQuery.value);
const background = () => createAsyncExport('operation-log', exportQuery.value);

/** 方法列标签配色：读操作绿、新增蓝、修改黄、删除红 */
type EpTagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';
function methodTag(method: string): EpTagType {
  switch (String(method ?? '').toUpperCase()) {
    case 'GET':
      return 'success';
    case 'POST':
      return 'primary';
    case 'PUT':
    case 'PATCH':
      return 'warning';
    case 'DELETE':
      return 'danger';
    default:
      return 'info';
  }
}
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="log-operation-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="操作日志"
      :loading="loading"
      :data="list"
      :total="total"
      @search="search"
      @reset="reset"
      @size-change="changePageSize"
      @current-change="changePage"
      @selection-change="handleSelectionChange"
    >
      <template #filter>
        <el-form-item label="模块">
          <el-input v-model="query.module" placeholder="请输入模块" clearable />
        </el-form-item>
        <el-form-item label="操作人">
          <el-input v-model="query.username" placeholder="请输入操作人" clearable @keyup.enter="search" />
        </el-form-item>
      </template>

      <template #filterAdvanced>
        <el-form-item label="结果">
          <el-select v-model="query.result" placeholder="全部" clearable style="width: 140px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作时间">
          <DateRangePicker v-model="query.dateRange" />
        </el-form-item>
      </template>

      <template #toolbar>
        <div class="flex flex-wrap items-center gap-2">
          <el-button @click="getList">
            <template #icon><i class="bi bi-arrow-clockwise" /></template>刷新</el-button
          >
          <ExportButton
            permission="log:operation:export"
            file-name="操作日志"
            :request="download"
            :background="background"
          />
          <el-button
            v-permission="'log:operation:remove'"
            type="danger"
            plain
            :loading="deleting"
            :disabled="selected.length === 0"
            @click="removeSelected"
          >
            <template #icon><i class="bi bi-trash" /></template>
            删除{{ selected.length > 0 ? `（${selected.length}）` : '' }}
          </el-button>
        </div>
      </template>

      <el-table-column type="selection" width="48" align="center" />
      <el-table-column prop="module" label="模块" width="120" />
      <el-table-column prop="action" label="动作" width="110" />
      <el-table-column prop="username" label="操作人" width="120" />
      <el-table-column prop="method" label="方法" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="methodTag(row.method)" size="small">{{ row.method }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="url" label="URL" min-width="180" show-overflow-tooltip />
      <el-table-column prop="params" label="参数" min-width="200" show-overflow-tooltip />
      <el-table-column label="变更留痕" width="110" align="center">
        <template #default="{ row }">
          <el-button
            v-if="hasSnapshot(row as OperationLog)"
            type="primary"
            link
            @click="openSnapshot(row as OperationLog)"
          >
            查看变更
          </el-button>
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
      <el-table-column label="耗时" width="100" align="center">
        <template #default="{ row }">{{ formatDuration(row.duration) }}</template>
      </el-table-column>
      <el-table-column label="结果" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.result === 1 ? 'success' : 'danger'" size="small">
            {{ row.result === 1 ? '成功' : '失败' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="ip" label="IP" width="140" />
      <el-table-column prop="location" label="归属地" width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ row.location || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="80" fixed="right" align="center">
        <template #default="{ row }">
          <el-button v-permission="'log:operation:remove'" type="danger" link @click="removeOne(row as OperationLog)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </TablePage>

    <!-- 变更留痕：字段级前后对比（只对比值是否相等，不做文本 diff） -->
    <BasicDialog v-model="snapshotVisible" title="变更留痕" width="720px" :show-footer="false">
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="模块">{{ snapshotRow?.module || '-' }}</el-descriptions-item>
        <el-descriptions-item label="动作">{{ snapshotRow?.action || '-' }}</el-descriptions-item>
        <el-descriptions-item label="操作人">{{ snapshotRow?.username || '-' }}</el-descriptions-item>
        <el-descriptions-item label="时间">
          {{ snapshotRow ? formatDateTime(snapshotRow.createdAt) : '-' }}
        </el-descriptions-item>
      </el-descriptions>

      <DiffViewer
        class="mt-4"
        :diff="snapshotRow?.diff"
        :before="snapshotRow?.beforeData"
        :after="snapshotRow?.afterData"
      />
    </BasicDialog>
  </div>
</template>
