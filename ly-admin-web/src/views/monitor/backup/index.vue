<script setup lang="ts">
/**
 * 数据库备份管理页。
 * 模块职责：查看备份列表、创建备份、恢复校验、删除备份（对接 scripts/db-backup.mjs）。
 */
import { ElMessage } from '@/utils/element';
import { createBackupApi, deleteBackupApi, getBackupListApi, verifyBackupApi } from '@/api/backup';
import { formatDateTime } from '@/utils/format';
import TablePage from '@/components/TablePage/index.vue';
import ConfirmButton from '@/components/ConfirmButton/index.vue';
import { useWideActionColumn } from '@/composables/useWideActionColumn';
import type { BackupItem } from '@/types/api';

defineOptions({ name: 'MonitorBackup' });

const fixedActions = useWideActionColumn();

const loading = ref(false);
const list = ref<BackupItem[]>([]);
const creating = ref(false);
const verifyingName = ref('');

async function getList(): Promise<void> {
  loading.value = true;
  try {
    list.value = (await getBackupListApi()) ?? [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void getList();
});

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

async function handleCreate(): Promise<void> {
  creating.value = true;
  try {
    const result = await createBackupApi();
    ElMessage.success(`备份完成：${result.name}`);
    await getList();
  } finally {
    creating.value = false;
  }
}

async function handleVerify(row: BackupItem): Promise<void> {
  verifyingName.value = row.name;
  try {
    const result = await verifyBackupApi(row.name);
    if (result.ok) {
      ElMessage.success('恢复校验通过');
    } else {
      ElMessage.error(result.output || '恢复校验失败');
    }
  } finally {
    verifyingName.value = '';
  }
}

async function handleDelete(row: BackupItem): Promise<void> {
  await deleteBackupApi(row.name);
  ElMessage.success('删除成功');
  await getList();
}
</script>

<template>
  <div class="monitor-backup-page">
    <TablePage :loading="loading" :data="list" :total="list.length" :show-pagination="false">
      <template #toolbar>
        <el-button @click="getList">
          <template #icon><i class="bi bi-arrow-clockwise" /></template>
          刷新
        </el-button>
        <el-button v-permission="'monitor:backup:create'" type="primary" :loading="creating" @click="handleCreate">
          <template #icon><i class="bi bi-database-add" /></template>
          立即备份
        </el-button>
      </template>

      <el-table-column label="备份文件" prop="name" min-width="260" show-overflow-tooltip />
      <el-table-column label="大小" width="120">
        <template #default="{ row }">{{ formatBytes(row.bytes) }}</template>
      </el-table-column>
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="180" :fixed="fixedActions" align="center">
        <template #default="{ row }">
          <ConfirmButton
            v-permission="'monitor:backup:verify'"
            text="恢复校验"
            type="primary"
            link
            :name="row.name"
            message="将对「{name}」执行恢复校验（导入临时库并核对表数），确定继续吗？"
            :loading="verifyingName === row.name"
            :on-confirm="() => handleVerify(row as BackupItem)"
          />
          <ConfirmButton
            v-permission="'monitor:backup:remove'"
            text="删除"
            type="danger"
            link
            :name="row.name"
            message="确定删除备份「{name}」吗？"
            :on-confirm="() => handleDelete(row as BackupItem)"
          />
        </template>
      </el-table-column>
    </TablePage>
  </div>
</template>
