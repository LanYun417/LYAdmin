<script setup lang="ts">
/** 菜单管理页。模块职责：以树表展示菜单并支持新增、编辑、删除。 */

import { ElMessage } from '@/utils/element';
import { deleteMenuApi, getMenuListApi } from '@/api/menu';
import type { MenuNode } from '@/types/api';
import TablePage from '@/components/TablePage/index.vue';
import MenuForm from './components/MenuForm.vue';

import { hasPermission } from '@/utils/permission';

defineOptions({ name: 'SystemMenu' });

const loading = ref(false);
const menuTree = ref<MenuNode[]>([]);
const formVisible = ref(false);
const editId = ref<number | undefined>(undefined);

/** 加载菜单树 */
async function loadTree(): Promise<void> {
  loading.value = true;
  try {
    const res = await getMenuListApi({ tree: 1 });
    menuTree.value = res ?? [];
  } finally {
    loading.value = false;
  }
}

/** 新增 */
function handleAdd(): void {
  editId.value = undefined;
  formVisible.value = true;
}

/** 编辑 */
function handleEdit(row: MenuNode): void {
  editId.value = row.id;
  formVisible.value = true;
}

/** 删除（确认与防连点由 ConfirmButton 负责） */
async function handleDelete(row: MenuNode): Promise<void> {
  await deleteMenuApi(row.id);
  ElMessage.success('删除成功');
  await loadTree();
}

/** 类型标签 */
function typeLabel(type: string): string {
  if (type === 'M') {
    return '目录';
  }
  if (type === 'C') {
    return '菜单';
  }
  return '按钮';
}

/** 类型标签颜色 */
function typeTagType(type: string): 'primary' | 'success' | 'warning' {
  if (type === 'M') {
    return 'primary';
  }
  if (type === 'C') {
    return 'success';
  }
  return 'warning';
}

/** 菜单节点总数（展平计数，用于卡片标题旁的总数展示） */
const menuCount = computed(() => {
  let count = 0;
  const walk = (nodes: MenuNode[]): void => {
    for (const node of nodes) {
      count += 1;
      if (node.children?.length) {
        walk(node.children);
      }
    }
  };
  walk(menuTree.value);
  return count;
});

onMounted(() => {
  void loadTree();
});
</script>

<template>
  <!-- 保持单根：AppMain 的 <transition> 要求页面只有一个根元素 -->
  <div class="menu-page">
    <!-- 树表不分页：showPagination 关掉后仍保留统一骨架 -->
    <TablePage title="菜单列表" :loading="loading" :total="menuCount" :show-pagination="false">
      <template #toolbar>
        <div class="flex flex-wrap items-center gap-2">
          <el-button @click="loadTree">
            <template #icon><i class="bi bi-arrow-clockwise" /></template>
            刷新
          </el-button>
          <el-button v-permission="'system:menu:add'" type="primary" @click="handleAdd">
            <template #icon><i class="bi bi-plus" /></template>
            新增菜单
          </el-button>
        </div>
      </template>

      <el-table :data="menuTree" row-key="id" :tree-props="{ children: 'children' }" default-expand-all border>
        <el-table-column prop="menuName" label="菜单名称" min-width="180" />
        <el-table-column prop="menuNameEn" label="英文名称" min-width="140" show-overflow-tooltip />
        <el-table-column label="类型" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="typeTagType(row.menuType)" size="small">
              {{ typeLabel(row.menuType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="图标" width="80" align="center">
          <template #default="{ row }">
            <el-icon v-if="row.icon" aria-hidden="true"><i :class="`bi bi-${row.icon}`" /></el-icon>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路由路径" min-width="150" show-overflow-tooltip />
        <el-table-column prop="component" label="组件路径" min-width="180" show-overflow-tooltip />
        <el-table-column prop="permission" label="权限标识" min-width="160" show-overflow-tooltip />
        <el-table-column prop="sort" label="排序" width="80" align="center" />
        <el-table-column label="显示" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.visible === 1 ? 'success' : 'info'" size="small">
              {{ row.visible === 1 ? '显示' : '隐藏' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default="{ row }">
            <DictTag dict-type="sys_common_status" :value="row.status" />
          </template>
        </el-table-column>
        <el-table-column
          v-if="hasPermission(['system:menu:edit', 'system:menu:remove'])"
          label="操作"
          width="150"
          fixed="right"
        >
          <template #default="{ row }">
            <div class="table-action">
              <el-button v-permission="'system:menu:edit'" type="primary" link @click="handleEdit(row as MenuNode)">
                编辑
              </el-button>
              <ConfirmButton
                v-permission="'system:menu:remove'"
                text="删除"
                type="danger"
                link
                :name="(row as MenuNode).menuName"
                :on-confirm="() => handleDelete(row as MenuNode)"
              />
            </div>
          </template>
        </el-table-column>
      </el-table>
    </TablePage>

    <MenuForm v-model="formVisible" :menu-id="editId" @success="loadTree" />
  </div>
</template>
