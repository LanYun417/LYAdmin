<script setup lang="ts">
/**
 * 功能开关管理页。
 * 模块职责：维护业务功能开关（新增/编辑/启停/删除），业务侧通过 flagKey 判断开关状态。
 */
import { ElMessage } from '@/utils/element';
import {
  createFeatureFlagApi,
  deleteFeatureFlagApi,
  getFeatureFlagListApi,
  setFeatureFlagStatusApi,
  updateFeatureFlagApi,
} from '@/api/featureFlag';
import { formatDateTime } from '@/utils/format';
import TablePage from '@/components/TablePage/index.vue';
import ConfirmButton from '@/components/ConfirmButton/index.vue';
import { useWideActionColumn } from '@/composables/useWideActionColumn';
import type { FeatureFlagItem } from '@/types/api';

defineOptions({ name: 'SystemFeatureFlag' });

const fixedActions = useWideActionColumn();

const loading = ref(false);
const list = ref<FeatureFlagItem[]>([]);

const dialogVisible = ref(false);
const dialogMode = ref<'create' | 'edit'>('create');
const editingId = ref<number | null>(null);
const submitting = ref(false);
const form = reactive({ flagKey: '', name: '', description: '', enabled: 0 });

async function getList(): Promise<void> {
  loading.value = true;
  try {
    list.value = (await getFeatureFlagListApi()) ?? [];
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  void getList();
});

function openCreate(): void {
  dialogMode.value = 'create';
  editingId.value = null;
  form.flagKey = '';
  form.name = '';
  form.description = '';
  form.enabled = 0;
  dialogVisible.value = true;
}

function openEdit(row: FeatureFlagItem): void {
  dialogMode.value = 'edit';
  editingId.value = row.id;
  form.flagKey = row.flagKey;
  form.name = row.name;
  form.description = row.description ?? '';
  form.enabled = row.enabled;
  dialogVisible.value = true;
}

async function handleSubmit(): Promise<void> {
  if (submitting.value) {
    return;
  }
  if (!form.name.trim()) {
    ElMessage.error('请填写开关名称');
    return;
  }
  if (dialogMode.value === 'create' && !/^[a-z][a-z0-9-]*$/.test(form.flagKey.trim())) {
    ElMessage.error('开关标识需以小写字母开头，仅含小写字母、数字和短横线');
    return;
  }
  submitting.value = true;
  try {
    if (dialogMode.value === 'create') {
      await createFeatureFlagApi({
        flagKey: form.flagKey.trim(),
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        enabled: form.enabled,
      });
      ElMessage.success('创建成功');
    } else if (editingId.value !== null) {
      await updateFeatureFlagApi(editingId.value, {
        name: form.name.trim(),
        description: form.description.trim(),
      });
      ElMessage.success('保存成功');
    }
    dialogVisible.value = false;
    await getList();
  } finally {
    submitting.value = false;
  }
}

async function handleToggle(row: FeatureFlagItem): Promise<void> {
  await setFeatureFlagStatusApi(row.id, row.enabled === 1 ? 0 : 1);
  ElMessage.success(row.enabled === 1 ? '已停用' : '已启用');
  await getList();
}

async function handleDelete(row: FeatureFlagItem): Promise<void> {
  await deleteFeatureFlagApi(row.id);
  ElMessage.success('删除成功');
  await getList();
}
</script>

<template>
  <div class="system-feature-flag-page">
    <TablePage :loading="loading" :data="list" :total="list.length" :show-pagination="false">
      <template #toolbar>
        <el-button @click="getList">
          <template #icon><i class="bi bi-arrow-clockwise" /></template>
          刷新
        </el-button>
        <el-button v-permission="'system:feature:edit'" type="primary" @click="openCreate">
          <template #icon><i class="bi bi-plus-lg" /></template>
          新建开关
        </el-button>
      </template>

      <el-table-column label="开关标识" prop="flagKey" min-width="160">
        <template #default="{ row }">
          <code class="rounded bg-fill-light px-1.5 py-0.5 text-xs text-ink-regular">{{ row.flagKey }}</code>
        </template>
      </el-table-column>
      <el-table-column label="名称" prop="name" min-width="140" show-overflow-tooltip />
      <el-table-column label="说明" prop="description" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <span v-if="row.description">{{ row.description }}</span>
          <span v-else class="text-faint">—</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small">
            {{ row.enabled === 1 ? '已启用' : '已停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" width="170">
        <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="200" :fixed="fixedActions" align="center">
        <template #default="{ row }">
          <el-button v-permission="'system:feature:edit'" type="primary" link @click="openEdit(row as FeatureFlagItem)">
            编辑
          </el-button>
          <ConfirmButton
            v-permission="'system:feature:edit'"
            :text="row.enabled === 1 ? '停用' : '启用'"
            :type="row.enabled === 1 ? 'warning' : 'success'"
            link
            :name="row.name"
            :message="row.enabled === 1 ? '确定停用开关「{name}」吗？' : '确定启用开关「{name}」吗？'"
            :on-confirm="() => handleToggle(row as FeatureFlagItem)"
          />
          <ConfirmButton
            v-permission="'system:feature:remove'"
            text="删除"
            type="danger"
            link
            :name="row.name"
            message="确定删除开关「{name}」吗？"
            :on-confirm="() => handleDelete(row as FeatureFlagItem)"
          />
        </template>
      </el-table-column>
    </TablePage>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'create' ? '新建功能开关' : '编辑功能开关'"
      width="480px"
      append-to-body
    >
      <el-form label-width="90px">
        <el-form-item label="开关标识" required>
          <el-input v-model="form.flagKey" :disabled="dialogMode === 'edit'" placeholder="如 order-export" />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" placeholder="请输入开关名称" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="开关用途说明" />
        </el-form-item>
        <el-form-item v-if="dialogMode === 'create'" label="初始状态">
          <el-switch v-model="form.enabled" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>
