<script setup lang="ts">
/** 参数配置页。模块职责：系统参数查询与增删改，内置参数禁止删除。 */

import { ElMessage } from '@/utils/element';
import { deleteConfigApi, getConfigListApi } from '@/api/config';
import { useTable } from '@/composables/useTable';
import type { SysConfigItem } from '@/types/api';
import TablePage from '@/components/TablePage/index.vue';
import ConfigForm from './components/ConfigForm.vue';

import { hasPermission, hasRole } from '@/utils/permission';
import { useUserStore } from '@/store/modules/user';
import { fileLimitKind, logLimitUnit } from './logLimits';

defineOptions({ name: 'SystemConfig' });

const user = useUserStore();
const platformAdmin = computed(() => !user.tenant && user.userInfo?.username === 'admin' && hasRole('super_admin'));

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) =>
    getConfigListApi({
      page: p.page,
      pageSize: p.pageSize,
      configName: p.configName || undefined,
      configKey: p.configKey || undefined,
    }),
  { configName: '', configKey: '' },
);

const formVisible = ref(false);
const editId = ref<number | undefined>(undefined);

/** 新增 */
function handleAdd(): void {
  editId.value = undefined;
  formVisible.value = true;
}

/** 编辑 */
function handleEdit(row: SysConfigItem): void {
  editId.value = row.id;
  formVisible.value = true;
}

/** 删除（确认与防连点由 ConfirmButton 负责） */
async function handleDelete(row: SysConfigItem): Promise<void> {
  if (row.systemFlag === 1) {
    ElMessage.warning('内置参数不可删除');
    return;
  }
  await deleteConfigApi(row.id);
  ElMessage.success('删除成功');
  await getList();
}

/** 表单提交成功 */
function handleFormSuccess(): void {
  void getList();
}
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="config-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="参数列表"
      :loading="loading"
      :data="list"
      :total="total"
      @search="search"
      @reset="reset"
      @size-change="changePageSize"
      @current-change="changePage"
    >
      <template #filter>
        <el-form-item label="参数名称">
          <el-input v-model="query.configName" placeholder="请输入参数名称" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="参数键名">
          <el-input v-model="query.configKey" placeholder="请输入参数键名" clearable @keyup.enter="search" />
        </el-form-item>
      </template>

      <template #toolbar>
        <el-button v-permission="'system:config:add'" type="primary" @click="handleAdd">
          <template #icon><i class="bi bi-plus" /></template>
          新增参数
        </el-button>
      </template>

      <el-table-column prop="configName" label="参数名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="configKey" label="参数键名" min-width="220" show-overflow-tooltip />
      <el-table-column prop="configValue" label="参数值" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ row.configValue }} {{ logLimitUnit(row.configKey) }}</template>
      </el-table-column>
      <el-table-column label="内置" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="row.systemFlag === 1 ? 'warning' : 'info'" size="small">
            {{ row.systemFlag === 1 ? '内置' : '自定义' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
      <el-table-column
        v-if="hasPermission(['system:config:edit', 'system:config:remove'])"
        label="操作"
        width="150"
        fixed="right"
      >
        <template #default="{ row }">
          <div class="table-action">
            <span v-if="fileLimitKind(row.configKey) && !platformAdmin" class="text-muted">仅平台管理员</span>
            <el-button
              v-else
              v-permission="'system:config:edit'"
              type="primary"
              link
              @click="handleEdit(row as SysConfigItem)"
            >
              编辑
            </el-button>
            <ConfirmButton
              v-if="row.systemFlag !== 1"
              v-permission="'system:config:remove'"
              text="删除"
              type="danger"
              link
              :name="(row as SysConfigItem).configName"
              :on-confirm="() => handleDelete(row as SysConfigItem)"
            />
          </div>
        </template>
      </el-table-column>
    </TablePage>

    <ConfigForm v-model="formVisible" :config-id="editId" @success="handleFormSuccess" />
  </div>
</template>
