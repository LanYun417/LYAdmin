<script setup lang="ts">
/**
 * 任务队列页。
 * 模块职责：队列任务列表（状态/重试/退避时间）、重放、手动消费。
 */

import { ElMessage } from '@/utils/element';
import { consumeQueueApi, listQueueJobsApi, replayJobApi } from '@/api/queue';
import { useTable } from '@/composables/useTable';
import { formatDateTime } from '@/utils/format';
import TablePage from '@/components/TablePage/index.vue';
import type { QueueJob } from '@/types/api';

defineOptions({ name: 'SystemQueue' });

/** 状态标签映射。 */
const STATUS_LABELS: Record<string, { label: string; type: 'success' | 'warning' | 'danger' | 'info' }> = {
  pending: { label: '待执行', type: 'info' },
  running: { label: '执行中', type: 'warning' },
  done: { label: '成功', type: 'success' },
  dead: { label: '已放弃', type: 'danger' },
};

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) =>
    listQueueJobsApi({
      page: p.page,
      pageSize: p.pageSize,
      status: p.status || undefined,
      type: p.type || undefined,
    }).then((res) => ({ ...res, page: p.page, pageSize: p.pageSize })),
  { status: '', type: '' },
);

/** 重放 */
async function handleReplay(row: QueueJob): Promise<void> {
  await replayJobApi(row.id);
  ElMessage.success('已重放');
  await getList();
}

/** 手动消费一次 */
async function handleConsume(): Promise<void> {
  try {
    const result = await consumeQueueApi();
    if (result.processed === 0) {
      ElMessage.info('当前没有到期任务');
    } else {
      ElMessage.success(
        `已处理 ${result.processed} 个（成功 ${result.succeeded} / 待重试 ${result.failed} / 放弃 ${result.dead}）`,
      );
    }
    await getList();
  } catch {
    // 拦截器统一处理
  }
}
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="queue-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="任务队列"
      :loading="loading"
      :data="list"
      :total="total"
      @search="search"
      @reset="reset"
      @size-change="changePageSize"
      @current-change="changePage"
    >
      <template #filter>
        <el-form-item label="任务类型">
          <el-input v-model="query.type" placeholder="请输入任务类型" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 140px">
            <el-option label="待执行" value="pending" />
            <el-option label="执行中" value="running" />
            <el-option label="成功" value="done" />
            <el-option label="已放弃" value="dead" />
          </el-select>
        </el-form-item>
      </template>

      <template #toolbar>
        <el-button v-permission="'system:queue:add'" @click="handleConsume">
          <template #icon><i class="bi bi-play" /></template>
          手动消费
        </el-button>
      </template>

      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="type" label="类型" min-width="150" show-overflow-tooltip />
      <el-table-column prop="title" label="标题" min-width="150" show-overflow-tooltip />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="STATUS_LABELS[row.status]?.type ?? 'info'" size="small">
            {{ STATUS_LABELS[row.status]?.label ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="尝试次数" width="100" align="center">
        <template #default="{ row }">{{ row.attempts }} / {{ row.maxAttempts }}</template>
      </el-table-column>
      <el-table-column label="下次执行" width="180">
        <template #default="{ row }">{{ formatDateTime(row.availAt) }}</template>
      </el-table-column>
      <el-table-column label="错误" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="text-danger">{{ row.lastError || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <ConfirmButton
            v-if="row.status === 'dead' || row.status === 'done'"
            v-permission="'system:queue:replay'"
            text="重放"
            type="primary"
            link
            :name="(row as QueueJob).title"
            confirm-message="确定重放任务「{name}」吗？将清空尝试次数并立即重新入队。"
            :on-confirm="() => handleReplay(row as QueueJob)"
          />
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
    </TablePage>
  </div>
</template>
