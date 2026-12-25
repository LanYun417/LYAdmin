<script setup lang="ts">
/**
 * 用户管理页。
 * 模块职责：用户列表查询，以及新增 / 编辑 / 删除、启停切换、重置密码、分配角色。
 */

import { ElMessage, ElMessageBox } from '@/utils/element';
import {
  batchDeleteUsersApi,
  deleteUserApi,
  getUserListApi,
  resetUserPasswordApi,
  updateUserStatusApi,
} from '@/api/user';
import { getDeptTreeApi } from '@/api/dept';
import { getAllRolesApi } from '@/api/role';
import { useStatusDict } from '@/composables/useDict';
import { useBatchDelete } from '@/composables/useBatchDelete';
import { useTableColumns } from '@/composables/useTableColumns';
import { useTable } from '@/composables/useTable';
import { hasPermission } from '@/utils/permission';
import { formatDateTime } from '@/utils/format';
import { PASSWORD_MESSAGE, PASSWORD_REGEX } from '@/utils/validate';
import { useUserStore } from '@/store/modules/user';
import { useAppStore } from '@/store/modules/app';
import type { DeptNode, RoleBrief, UserDetail } from '@/types/api';
import TablePage from '@/components/TablePage/index.vue';
import ColumnSettings from '@/components/ColumnSettings/index.vue';
import UserForm from './components/UserForm.vue';
import AssignRoleDialog from './components/AssignRoleDialog.vue';
import UserPermissionDrawer from './components/UserPermissionDrawer.vue';
import UserImportDialog from './components/UserImportDialog.vue';
import { withUploadToken } from '@/utils/uploadToken';

defineOptions({ name: 'SystemUser' });

const appStore = useAppStore();
const userStore = useUserStore();

const roleOptions = ref<RoleBrief[]>([]);
const deptTree = ref<DeptNode[]>([]);

/** 状态字典（字典管理 → 通用状态 sys_common_status），驱动状态筛选与提示文案 */
const { statusOptions, statusLabel } = useStatusDict();

const { loading, list, total, query, search, reset, getList, changePage, changePageSize } = useTable(
  (p) =>
    getUserListApi({
      page: p.page,
      pageSize: p.pageSize,
      username: p.username || undefined,
      status: p.status,
      deptId: p.deptId,
    }),
  { username: '', status: undefined as number | undefined, deptId: undefined as number | undefined },
);

const formVisible = ref(false);
/** 粘贴名单及 CSV 批量导入弹窗 */
const importVisible = ref(false);

/** 打开导入弹窗 */
function handleImport(): void {
  importVisible.value = true;
}
const editId = ref<number | undefined>(undefined);
const assignVisible = ref(false);
const assignUserId = ref<number | undefined>(undefined);
const assignRoleIds = ref<number[]>([]);

/** 额外权限抽屉（按用户单独叠加 / 撤销权限） */
const permVisible = ref(false);
const permUserId = ref<number | undefined>(undefined);
const permUserName = ref('');

/** 加载角色下拉（仅具备 system:role:all 的角色可拉取，避免无权限角色触发 403 整页跳转） */
async function loadRoles(): Promise<void> {
  if (!hasPermission('system:role:all')) {
    return;
  }
  roleOptions.value = await getAllRolesApi();
}

/** 加载部门树（仅具备 system:dept:list 的角色可拉取，用于筛选） */
async function loadDepts(): Promise<void> {
  if (!hasPermission('system:dept:list')) {
    return;
  }
  deptTree.value = (await getDeptTreeApi()) ?? [];
}

/** 新增 */
function handleAdd(): void {
  editId.value = undefined;
  formVisible.value = true;
}

/** 编辑 */
function handleEdit(row: UserDetail): void {
  editId.value = row.id;
  formVisible.value = true;
}

/** 删除 */
/**
 * 批量删除：只在勾选后可用。超管从源头不可勾选（后端也会拦，双保险），
 * 免得用户勾了、点了、然后收到一句「超级管理员不可删除」。
 */
const { selected, deleting, handleSelectionChange, removeSelected } = useBatchDelete<UserDetail>({
  batchApi: batchDeleteUsersApi,
  singleApi: deleteUserApi,
  list,
  query,
  getList,
  noun: '用户',
});

/** 可勾选判定：超级管理员行禁用勾选 */
function selectableUser(row: UserDetail): boolean {
  return !row.isSuperAdmin;
}

/**
 * 列显隐配置（按页面持久化到 localStorage）。
 * 账号列与操作列固定：前者用于辨认行，后者关掉就没有任何操作入口了。
 */
const {
  columns: columnOptions,
  visible: columnVisible,
  isVisible,
  applyVisible: applyColumns,
  reset: resetColumns,
} = useTableColumns('system-user', [
  { key: 'avatar', label: '头像' },
  { key: 'username', label: '账号', fixed: true },
  { key: 'nickname', label: '昵称' },
  { key: 'dept', label: '部门 / 岗位' },
  { key: 'roles', label: '角色' },
  { key: 'email', label: '邮箱' },
  { key: 'phone', label: '手机号' },
  { key: 'gender', label: '性别' },
  { key: 'status', label: '状态' },
  { key: 'maxDevices', label: '设备上限' },
  { key: 'lastLogin', label: '最后登录' },
  { key: 'action', label: '操作', fixed: true },
]);

/** 删除用户（确认与防连点由 ConfirmButton 负责）。 */
async function handleDelete(row: UserDetail): Promise<void> {
  if (row.isSuperAdmin) {
    ElMessage.warning('超级管理员不可删除');
    return;
  }
  await deleteUserApi(row.id);
  ElMessage.success('删除成功');
  await getList();
}

/**
 * 切换启用状态。
 * 该操作需 system:user:edit 权限；开关位于表格插槽内，且需处理「无权限时回滚视觉状态」，
 * 故用函数显式判定而非 v-permission 指令。操作前二次确认，取消则不变更。
 */
/**
 * 切换启用状态：只做请求与列表刷新。
 * 确认弹窗、失败回滚、防连点由 StatusSwitch 统一负责；
 * 无权限时组件已经禁用开关，这里的守卫是「接口直调」场景的双保险。
 */
async function handleStatusChange(row: UserDetail, next?: boolean): Promise<void> {
  if (row.isSuperAdmin) {
    ElMessage.warning('超级管理员不可禁用');
    return;
  }
  if (!hasPermission('system:user:edit')) {
    ElMessage.warning('无操作权限，无法修改用户状态');
    return;
  }
  const status = next === undefined ? (row.status === 1 ? 0 : 1) : next ? 1 : 0;
  await updateUserStatusApi(row.id, status);
  row.status = status;
  ElMessage.success(`已${statusLabel(status)}`);
  await getList();
}

/** 重置密码 */
async function handleResetPwd(row: UserDetail): Promise<void> {
  try {
    const { value } = await ElMessageBox.prompt(`请输入「${row.username}」的新密码`, '重置密码', {
      inputPattern: PASSWORD_REGEX,
      inputErrorMessage: PASSWORD_MESSAGE,
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    });
    await resetUserPasswordApi(row.id, value);
    ElMessage.success('密码重置成功');
  } catch {
    // 取消或失败
  }
}

/** 分配角色 */
function handleAssignRole(row: UserDetail): void {
  assignUserId.value = row.id;
  assignRoleIds.value = row.roles?.map((role) => role.id) ?? [];
  assignVisible.value = true;
}

/** 额外权限：在该用户角色权限之上单独叠加 / 撤销，不影响其角色下的其他人 */
function handlePermission(row: UserDetail): void {
  permUserId.value = row.id;
  permUserName.value = row.nickname || row.username;
  permVisible.value = true;
}

/** 表单提交成功 */
function handleFormSuccess(): void {
  void getList();
}

onMounted(() => {
  void loadRoles();
  void loadDepts();
});
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="user-page">
    <TablePage
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      title="用户列表"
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
        <el-form-item label="用户名">
          <el-input v-model="query.username" placeholder="请输入用户名" clearable @keyup.enter="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="部门">
          <el-tree-select
            v-model="query.deptId"
            :data="deptTree"
            :props="{ label: 'deptName', children: 'children' }"
            node-key="id"
            check-strictly
            :render-after-expand="false"
            placeholder="全部"
            clearable
            style="width: 180px"
          />
        </el-form-item>
      </template>

      <template #toolbar>
        <div class="flex flex-wrap items-center gap-2">
          <el-button v-permission="'system:user:add'" plain @click="handleImport">
            <template #icon><i class="bi bi-upload" /></template>
            批量导入
          </el-button>
          <el-button
            v-permission="'system:user:remove'"
            type="danger"
            plain
            :disabled="selected.length === 0"
            :loading="deleting"
            @click="removeSelected"
          >
            批量删除{{ selected.length > 0 ? `（${selected.length}）` : '' }}
          </el-button>
          <el-button v-permission="'system:user:add'" type="primary" @click="handleAdd">
            <template #icon><i class="bi bi-plus" /></template>
            新增用户
          </el-button>
          <ColumnSettings
            :columns="columnOptions"
            :model-value="columnVisible"
            @update:model-value="applyColumns"
            @reset="resetColumns"
          />
        </div>
      </template>

      <el-table-column type="selection" width="48" align="center" :selectable="selectableUser" />
      <el-table-column v-if="isVisible('avatar')" label="头像" width="80" align="center">
        <template #default="{ row }">
          <el-avatar :size="36" :src="withUploadToken(row.avatar)">
            <el-icon aria-hidden="true"><i class="bi bi-person-fill" /></el-icon>
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column prop="username" label="账号" min-width="120" />
      <el-table-column v-if="isVisible('nickname')" prop="nickname" label="昵称" min-width="120" />
      <el-table-column v-if="isVisible('dept')" label="部门 / 岗位" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ row.deptName || '-' }}</template>
      </el-table-column>
      <el-table-column v-if="isVisible('roles')" label="角色" min-width="180">
        <template #default="{ row }">
          <el-tag v-for="role in row.roles || []" :key="role.id" size="small" class="mr-1">
            {{ role.roleName }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column v-if="isVisible('email')" prop="email" label="邮箱" min-width="180" show-overflow-tooltip />
      <el-table-column v-if="isVisible('phone')" prop="phone" label="手机号" width="130" />
      <el-table-column v-if="isVisible('gender')" label="性别" width="80" align="center">
        <template #default="{ row }">
          <DictTag dict-type="sys_user_sex" :value="row.gender" />
        </template>
      </el-table-column>
      <el-table-column v-if="isVisible('status')" label="状态" width="90" align="center">
        <template #default="{ row }">
          <StatusSwitch
            :model-value="(row as UserDetail).status === 1"
            :disabled="(row as UserDetail).isSuperAdmin"
            fail-message="操作失败"
            :on-change="(next) => handleStatusChange(row as UserDetail, next)"
          />
        </template>
      </el-table-column>
      <el-table-column v-if="isVisible('maxDevices')" label="设备上限" width="100" align="center">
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
      <el-table-column v-if="isVisible('lastLogin')" label="最后登录" width="180">
        <template #default="{ row }">{{ formatDateTime(row.lastLoginAt) }}</template>
      </el-table-column>
      <!-- 操作列：移动端只保留「编辑」，其余操作收进「更多」下拉，避免按钮换行挤压；
         当前用户没有任何操作权限时整列隐藏，不再保留一列空白。 -->
      <el-table-column
        v-if="
          hasPermission([
            'system:user:edit',
            'system:user:assignRole',
            'system:user:assignPerm',
            'system:user:resetPwd',
            'system:user:remove',
          ]) && isVisible('action')
        "
        label="操作"
        :width="appStore.isMobile ? 120 : 340"
        fixed="right"
      >
        <template #default="{ row }">
          <span v-if="userStore.tenant && row.isSuperAdmin" class="text-muted">由平台管理</span>
          <div v-else class="table-action">
            <el-button v-permission="'system:user:edit'" type="primary" link @click="handleEdit(row as UserDetail)">
              编辑
            </el-button>
            <template v-if="appStore.isMobile">
              <el-dropdown trigger="click">
                <el-button type="primary" link>更多</el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-permission="'system:user:assignRole'">
                      <el-button type="warning" link @click="handleAssignRole(row as UserDetail)">分配角色</el-button>
                    </el-dropdown-item>
                    <el-dropdown-item v-permission="'system:user:assignPerm'">
                      <el-button type="success" link @click="handlePermission(row as UserDetail)">单独授权</el-button>
                    </el-dropdown-item>
                    <el-dropdown-item v-permission="'system:user:resetPwd'">
                      <el-button type="info" link @click="handleResetPwd(row as UserDetail)">重置密码</el-button>
                    </el-dropdown-item>
                    <el-dropdown-item v-permission="'system:user:remove'" divided :disabled="row.isSuperAdmin">
                      <ConfirmButton
                        text="删除"
                        type="danger"
                        link
                        :disabled="(row as UserDetail).isSuperAdmin"
                        :name="(row as UserDetail).username"
                        :on-confirm="() => handleDelete(row as UserDetail)"
                      />
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </template>
            <template v-else>
              <el-button
                v-permission="'system:user:assignRole'"
                type="warning"
                link
                @click="handleAssignRole(row as UserDetail)"
              >
                角色
              </el-button>
              <el-button
                v-permission="'system:user:assignPerm'"
                type="success"
                link
                @click="handlePermission(row as UserDetail)"
              >
                权限
              </el-button>
              <el-button
                v-permission="'system:user:resetPwd'"
                type="info"
                link
                @click="handleResetPwd(row as UserDetail)"
              >
                重置
              </el-button>
              <ConfirmButton
                v-permission="'system:user:remove'"
                text="删除"
                type="danger"
                link
                :disabled="(row as UserDetail).isSuperAdmin"
                :name="(row as UserDetail).username"
                :on-confirm="() => handleDelete(row as UserDetail)"
              />
            </template>
          </div>
        </template>
      </el-table-column>
    </TablePage>

    <UserImportDialog v-model="importVisible" :dept-tree="deptTree" :role-options="roleOptions" @imported="getList" />
    <UserForm v-model="formVisible" :user-id="editId" :role-options="roleOptions" @success="handleFormSuccess" />

    <AssignRoleDialog
      v-model="assignVisible"
      :user-id="assignUserId"
      :role-ids="assignRoleIds"
      :role-options="roleOptions"
      @success="handleFormSuccess"
    />

    <UserPermissionDrawer
      v-model="permVisible"
      :user-id="permUserId"
      :user-name="permUserName"
      @success="handleFormSuccess"
    />
  </div>
</template>
