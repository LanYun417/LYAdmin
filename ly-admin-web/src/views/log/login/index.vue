<script setup lang="ts">
/** 登录日志页。模块职责：按账号、结果与时间范围查询登录记录并导出 CSV。 */

import { deleteLoginLogApi, deleteLoginLogsApi, exportLoginLogsApi, getLoginLogsApi } from '@/api/log';
import { useTable } from '@/composables/useTable';
import { useBatchDelete } from '@/composables/useBatchDelete';
import { useAsyncExport } from '@/composables/useAsyncExport';
import { formatDateTime } from '@/utils/format';
import ExportButton from '@/components/ExportButton/index.vue';
import type { LoginLog } from '@/types/api';
import TablePage from '@/components/TablePage/index.vue';

defineOptions({ name: 'LogLogin' });

const { loading, list, total, query, getList, search, reset, changePage, changePageSize } = useTable(
  (p) =>
    getLoginLogsApi({
      page: p.page,
      pageSize: p.pageSize,
      username: p.username || undefined,
      status: p.status,
      startTime: p.dateRange[0] || undefined,
      endTime: p.dateRange[1] || undefined,
    }),
  { username: '', status: undefined as number | undefined, dateRange: [] as string[] },
);

/** 单条 / 多选删除（二次确认、删除后回退空页） */
const { selected, deleting, handleSelectionChange, removeOne, removeSelected } = useBatchDelete<LoginLog>({
  batchApi: deleteLoginLogsApi,
  singleApi: deleteLoginLogApi,
  // 批量删除的确认与跳过大小时按业务名词提示
  noun: '日志',
  list,
  query,
  getList,
});

/** 同步和后台导出使用相同筛选条件，不带分页。 */
const { createAsyncExport } = useAsyncExport();
const exportQuery = computed(() => ({
  username: query.username || undefined,
  status: query.status,
  startTime: query.dateRange[0] || undefined,
  endTime: query.dateRange[1] || undefined,
}));
const download = () => exportLoginLogsApi(exportQuery.value);
const background = () => createAsyncExport('login-log', exportQuery.value);
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="log-login-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="登录日志"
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
        <el-form-item label="账号">
          <el-input v-model="query.username" placeholder="请输入账号" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="结果">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 140px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
          </el-select>
        </el-form-item>
      </template>

      <template #filterAdvanced>
        <el-form-item label="登录时间">
          <DateRangePicker v-model="query.dateRange" />
        </el-form-item>
      </template>

      <template #toolbar>
        <div class="flex flex-wrap items-center gap-2">
          <el-button @click="getList">
            <template #icon><i class="bi bi-arrow-clockwise" /></template>刷新</el-button
          >
          <ExportButton
            permission="log:login:export"
            file-name="登录日志"
            :request="download"
            :background="background"
          />
          <el-button
            v-permission="'log:login:remove'"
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
      <el-table-column prop="username" label="账号" min-width="120" />
      <el-table-column prop="ip" label="IP 地址" width="140" />
      <el-table-column prop="location" label="归属地" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ row.location || '-' }}</template>
      </el-table-column>
      <el-table-column prop="userAgent" label="User-Agent" min-width="220" show-overflow-tooltip />
      <el-table-column label="结果" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
            {{ row.status === 1 ? '成功' : '失败' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="message" label="描述" min-width="160" show-overflow-tooltip />
      <el-table-column label="登录时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.loginAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="80" fixed="right" align="center">
        <template #default="{ row }">
          <el-button v-permission="'log:login:remove'" type="danger" link @click="removeOne(row as LoginLog)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </TablePage>
  </div>
</template>
