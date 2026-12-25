<script setup lang="ts">
/** 角色管理页。模块职责：角色列表查询与增删改，并进入菜单权限分配抽屉。 */

import { ElMessage, ElMessageBox } from '@/utils/element';
import { batchDeleteRolesApi, deleteRoleApi, getRoleListApi, resetRoleMenusApi } from '@/api/role';
import { useStatusDict } from '@/composables/useDict';
import { useBatchDelete } from '@/composables/useBatchDelete';
import { useTable } from '@/composables/useTable';
import { formatDateTime } from '@/utils/format';
import { useUserStore } from '@/store/modules/user';
import { useAppStore } from '@/store/modules/app';
import { DATA_SCOPE_OPTIONS, type Role } from '@/types/api';
import TablePage from '@/components/TablePage/index.vue';
import RoleForm from './components/RoleForm.vue';
import PermissionDrawer from './components/PermissionDrawer.vue';

import { hasPermission } from '@/utils/permission';

defineOptions({ name: 'SystemRole' });

const appStore = useAppStore();
const userStore = useUserStore();

/** 状态字典（字典管理 → 通用状态 sys_common_status），驱动状态筛选与标签文案 */
const { statusOptions } = useStatusDict();

/** 数据范围标签 */
function dataScopeLabel(value?: number): string {
  return DATA_SCOPE_OPTIONS.find((item) => item.value === value)?.label ?? '全部数据';
}

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) =>
    getRoleListApi({
      page: p.page,
      pageSize: p.pageSize,
      roleName: p.roleName || undefined,
      status: p.status,
    }),
  { roleName: '', status: undefined as number | undefined },
);

const formVisible = ref(false);
const editId = ref<number | undefined>(undefined);
const permissionVisible = ref(false);
const permissionRoleId = ref<number | undefined>(undefined);
const permissionRoleName = ref('');

/** 新增 */
function handleAdd(): void {
  editId.value = undefined;
  formVisible.value = true;
}

/** 编辑 */
function handleEdit(row: Role): void {
  editId.value = row.id;
  formVisible.value = true;
}

/** 删除 */
/**
 * 批量删除。
 * 角色页不做「不可勾选」的前置过滤（前端没有内置角色编码常量），
 * 而是让后端返回被跳过原因并展示——「内置超级管理员角色不可删除」「该角色下存在用户」
 * 这两条护栏的解释比"按钮点不动"更有用。
 */
const { selected, deleting, handleSelectionChange, removeSelected } = useBatchDelete<Role>({
  batchApi: batchDeleteRolesApi,
  singleApi: deleteRoleApi,
  list,
  query,
  getList,
  noun: '角色',
});

async function handleDelete(row: Role): Promise<void> {
  await deleteRoleApi(row.id);
  ElMessage.success('删除成功');
  await getList();
}

/** 分配权限 */
function handlePermission(row: Role): void {
  permissionRoleId.value = row.id;
  permissionRoleName.value = row.roleName;
  permissionVisible.value = true;
}

/**
 * 恢复默认授权：按种子定义重建该角色的菜单授权。
 *
 * 为什么要有这个按钮：启动种子只负责「首次创建」角色，**不再每次重启覆盖授权**
 * （那会把这里调好的权限静默回滚）。所以"想回到种子默认"必须由人显式触发——
 * 会覆盖当前授权并影响该角色下所有用户，故必须二次确认。
 */
async function handleResetMenus(row: Role): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `确定把角色「${row.roleName}」的菜单授权恢复为种子默认吗？当前授权将被覆盖，并影响该角色下的所有用户。`,
      '恢复默认授权',
      { type: 'warning', confirmButtonText: '恢复', cancelButtonText: '取消' },
    );
  } catch {
    return;
  }
  const result = await resetRoleMenusApi([row.id]);
  const [done] = result.reset;
  if (done) {
    ElMessage.success(`已恢复「${done.roleName}」的默认授权，共 ${done.count} 项`);
  } else {
    ElMessage.warning(result.skipped[0]?.reason ?? '没有可恢复的角色');
  }
  await getList();
}
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="role-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="角色列表"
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
        <el-form-item label="角色名称">
          <el-input v-model="query.roleName" placeholder="请输入角色名称" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
      </template>

      <template #toolbar>
        <div class="flex flex-wrap items-center gap-2">
          <el-button
            v-permission="'system:role:remove'"
            type="danger"
            plain
            :disabled="selected.length === 0"
            :loading="deleting"
            @click="removeSelected"
          >
            批量删除{{ selected.length > 0 ? `（${selected.length}）` : '' }}
          </el-button>
          <el-button v-permission="'system:role:add'" type="primary" @click="handleAdd">
            <template #icon><i class="bi bi-plus" /></template>
            新增角色
          </el-button>
        </div>
      </template>

      <el-table-column type="selection" width="48" align="center" />
      <el-table-column prop="roleName" label="角色名称" min-width="140" />
      <el-table-column prop="roleCode" label="角色编码" min-width="140" />
      <el-table-column prop="sort" label="排序" width="80" align="center" />
      <el-table-column label="状态" width="90" align="center">
        <template #default="{ row }">
          <DictTag dict-type="sys_common_status" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column label="数据范围" width="130" align="center">
        <template #default="{ row }">{{ dataScopeLabel((row as Role).dataScope) }}</template>
      </el-table-column>
      <el-table-column label="设备上限" width="100" align="center">
        <template #default="{ row }">
          <span>{{
            row.maxDevices === null || row.maxDevices === undefined
              ? '全局'
              : row.maxDevices === 0
                ? '不限制'
                : row.maxDevices
          }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
      <el-table-column label="创建时间" width="180">
        <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
      </el-table-column>
      <!-- 操作列：移动端只保留「编辑」，其余操作收进「更多」下拉；无任何操作权限时整列隐藏 -->
      <el-table-column
        v-if="hasPermission(['system:role:edit', 'system:role:assignMenu', 'system:role:remove'])"
        label="操作"
        :width="appStore.isMobile ? 120 : 300"
        fixed="right"
      >
        <template #default="{ row }">
          <span v-if="userStore.tenant && row.roleCode === 'tenant_admin'" class="text-muted">由平台管理</span>
          <div v-else class="table-action">
            <el-button v-permission="'system:role:edit'" type="primary" link @click="handleEdit(row as Role)">
              编辑
            </el-button>
            <template v-if="appStore.isMobile">
              <el-dropdown trigger="click">
                <el-button type="primary" link>更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-permission="'system:role:assignMenu'">
                      <el-button type="warning" link @click="handlePermission(row as Role)">菜单权限</el-button>
                    </el-dropdown-item>
                    <el-dropdown-item v-if="!userStore.tenant" v-permission="'system:role:assignMenu'">
                      <el-button type="info" link @click="handleResetMenus(row as Role)">恢复默认授权</el-button>
                    </el-dropdown-item>
                    <el-dropdown-item v-permission="'system:role:remove'" divided>
                      <ConfirmButton
                        text="删除"
                        type="danger"
                        link
                        :name="(row as Role).roleName"
                        :on-confirm="() => handleDelete(row as Role)"
                      />
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <template v-else>
              <el-button
                v-permission="'system:role:assignMenu'"
                type="warning"
                link
                @click="handlePermission(row as Role)"
              >
                权限
              </el-button>
              <el-button
                v-if="!userStore.tenant"
                v-permission="'system:role:assignMenu'"
                type="info"
                link
                @click="handleResetMenus(row as Role)"
              >
                恢复默认
              </el-button>
              <ConfirmButton
                v-permission="'system:role:remove'"
                text="删除"
                type="danger"
                link
                :name="(row as Role).roleName"
                :on-confirm="() => handleDelete(row as Role)"
              />
            </template>
          </div>
        </template>
      </el-table-column>
    </TablePage>

    <RoleForm v-model="formVisible" :role-id="editId" @success="getList" />

    <PermissionDrawer v-model="permissionVisible" :role-id="permissionRoleId" :role-name="permissionRoleName" />
  </div>
</template>
