<script setup lang="ts">
/**
 * 定时任务管理页。
 * 模块职责：查看任务定义与调度状态、查看执行历史、手动触发任务。
 *
 * 任务定义在服务端代码里（唯一事实来源），本页只做「观察 + 手动触发」，
 * 不提供新增/编辑任务——那会让代码与页面出现两套口径。
 */
import { ElMessage } from '@/utils/element';
import { getTaskListApi, runTaskApi, updateTaskConfigApi } from '@/api/task';
import { formatDateTime, formatDuration } from '@/utils/format';
import TablePage from '@/components/TablePage/index.vue';
import type { TaskItem } from '@/types/api';
import TaskLogDrawer from './components/TaskLogDrawer.vue';
import { useWideActionColumn } from '@/composables/useWideActionColumn';

defineOptions({ name: 'SystemTask' });

const fixedActions = useWideActionColumn();

const loading = ref(false);
const list = ref<TaskItem[]>([]);

/** 正在手动执行的任务名（用于按钮 loading 与防重复点击） */
const runningName = ref<string>('');

/** 执行记录抽屉 */
const logVisible = ref(false);
const logTaskName = ref('');
const logTaskTitle = ref('');

/** 执行状态 → 标签样式与短名 */
const STATUS_TAG: Record<number, { type: 'primary' | 'success' | 'danger' | 'warning'; label: string }> = {
  0: { type: 'warning', label: '执行中' },
  1: { type: 'success', label: '成功' },
  2: { type: 'danger', label: '失败' },
};

/** 拉取任务列表 */
async function getList(): Promise<void> {
  loading.value = true;
  try {
    list.value = (await getTaskListApi()) ?? [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void getList();
});

/** 打开执行记录抽屉 */
function handleViewLogs(row: TaskItem): void {
  logTaskName.value = row.name;
  logTaskTitle.value = row.title;
  logVisible.value = true;
}

/**
 * 手动触发任务：只发请求（确认由 ConfirmButton 负责）。
 * 同步等待服务端执行完毕（任务本身耗时很短），期间按钮自带 loading。
 */
async function handleRun(row: TaskItem): Promise<void> {
  runningName.value = row.name;
  try {
    const result = await runTaskApi(row.name);
    ElMessage.success(`「${result.title}」执行成功，耗时 ${formatDuration(result.durationMs)}`);
  } finally {
    runningName.value = '';
    await getList();
  }
}

/** 任务配置弹窗 */
const configVisible = ref(false);
const configSaving = ref(false);
const configTaskName = ref('');
const configTaskTitle = ref('');
const configForm = reactive({ cron: '', enabled: true, maxRetries: 0 });

function openConfig(row: TaskItem): void {
  configTaskName.value = row.name;
  configTaskTitle.value = row.title;
  configForm.cron = row.cron;
  configForm.enabled = row.enabled;
  configForm.maxRetries = row.maxRetries ?? 0;
  configVisible.value = true;
}

async function handleSaveConfig(): Promise<void> {
  if (configSaving.value) {
    return;
  }
  const cron = configForm.cron.trim();
  if (!cron) {
    ElMessage.error('请填写 cron 表达式');
    return;
  }
  configSaving.value = true;
  try {
    await updateTaskConfigApi(configTaskName.value, {
      cron,
      enabled: configForm.enabled,
      maxRetries: configForm.maxRetries,
    });
    ElMessage.success('配置已保存，调度已更新');
    configVisible.value = false;
    await getList();
  } finally {
    configSaving.value = false;
  }
}
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="system-task-page">
    <!-- 任务列表不分页：showPagination 关掉后仍保留统一骨架 -->
    <TablePage title="定时任务" :loading="loading" :total="list.length" :show-pagination="false" :data="list">
      <template #toolbar>
        <el-button @click="getList">
          <template #icon><i class="bi bi-arrow-clockwise" /></template>
          刷新
        </el-button>
      </template>

      <el-table-column label="任务名称" min-width="150">
        <template #default="{ row }">
          <div class="font-medium text-ink">{{ row.title }}</div>
          <div class="mt-0.5 text-xs text-faint">{{ row.name }}</div>
        </template>
      </el-table-column>
      <el-table-column label="说明" prop="description" min-width="240" show-overflow-tooltip />
      <el-table-column label="调度表达式" width="150">
        <template #default="{ row }">
          <code class="rounded bg-fill-light px-1.5 py-0.5 text-xs text-ink-regular">{{ row.cron }}</code>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag v-if="!row.enabled" type="info" size="small">已停用</el-tag>
          <el-tag v-else-if="row.running" type="warning" size="small">执行中</el-tag>
          <el-tag v-else type="success" size="small">运行中</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="下次执行" width="170">
        <template #default="{ row }">
          <span v-if="row.nextRunAt">{{ formatDateTime(row.nextRunAt) }}</span>
          <span v-else class="text-faint">—</span>
        </template>
      </el-table-column>
      <el-table-column label="上次执行" width="180">
        <template #default="{ row }">
          <div v-if="row.lastRun" class="flex items-center gap-1.5">
            <el-tag :type="STATUS_TAG[row.lastRun.status]?.type ?? 'primary'" size="small">
              {{ STATUS_TAG[row.lastRun.status]?.label ?? '未知' }}
            </el-tag>
            <span class="text-xs text-muted">{{ formatDateTime(row.lastRun.startedAt) }}</span>
          </div>
          <span v-else class="text-faint">从未执行</span>
        </template>
      </el-table-column>
      <el-table-column label="重试" width="70" align="center">
        <template #default="{ row }">{{ row.maxRetries ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="操作" width="210" :fixed="fixedActions" align="center">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleViewLogs(row as TaskItem)">执行记录</el-button>
          <el-button v-permission="'system:task:edit'" type="warning" link @click="openConfig(row as TaskItem)">
            配置
          </el-button>
          <ConfirmButton
            v-permission="'system:task:run'"
            text="立即执行"
            type="success"
            link
            :name="(row as TaskItem).title"
            message="确定立即执行任务「{name}」吗？"
            :disabled="!row.enabled || row.running"
            :on-confirm="() => handleRun(row as TaskItem)"
          />
        </template>
      </el-table-column>
    </TablePage>

    <el-dialog v-model="configVisible" :title="`任务配置：${configTaskTitle}`" width="460px" append-to-body>
      <el-form label-width="90px">
        <el-form-item label="cron 表达式" required>
          <el-input v-model="configForm.cron" placeholder="如 0 5 0 * * *" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="configForm.enabled" />
        </el-form-item>
        <el-form-item label="失败重试">
          <el-input-number v-model="configForm.maxRetries" :min="0" :max="5" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="configVisible = false">取消</el-button>
        <el-button type="primary" :loading="configSaving" @click="handleSaveConfig">保存</el-button>
      </template>
    </el-dialog>

    <TaskLogDrawer v-model="logVisible" :task-name="logTaskName" :task-title="logTaskTitle" />
  </div>
</template>
