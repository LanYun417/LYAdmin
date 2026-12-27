<script setup lang="ts">
/** 名单按行处理，CSV 保留整批校验规则。 */
import ImportPanel from '@/components/ImportDialog/ImportPanel.vue';
import { getUserImportTemplateApi, importUsersApi } from '@/api/user';
import { downloadBlob } from '@/utils/download';
import type { DeptNode, RoleBrief } from '@/types/api';
import { hasPermission } from '@/utils/permission';
import BasicDialog from '@/components/BasicDialog/index.vue';
import UserListImport from './UserListImport.vue';

const props = defineProps<{ modelValue: boolean; deptTree: DeptNode[]; roleOptions: RoleBrief[] }>();
const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void;
  /** 写入成功后通知父页刷新列表 */
  (event: 'imported'): void;
}>();

const submitting = ref(false);
const canImportList = computed(() => hasPermission('system:user:assignRole') && hasPermission('system:role:all'));
const mode = ref<'list' | 'csv'>('list');
const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

/** 重置弹窗状态（每次打开都是干净的一张表） */
function resetState(): void {
  mode.value = canImportList.value ? 'list' : 'csv';
  submitting.value = false;
}

watch(
  visible,
  (value) => {
    if (value) {
      resetState();
    }
  },
  { immediate: true },
);

/** 下载模板 */
async function handleDownloadTemplate(): Promise<void> {
  const blob = await getUserImportTemplateApi();
  downloadBlob(blob, 'users-import-template.csv');
}

async function importCsv(file: File) {
  const report = await importUsersApi(file);
  return {
    ...report,
    failed: report.failed.map(({ line, message, username }) => ({ line, message, label: username })),
  };
}
</script>

<template>
  <BasicDialog
    v-model="visible"
    title="批量导入用户"
    width="720px"
    :show-footer="false"
    :show-close="!submitting"
    :close-on-press-escape="!submitting"
    destroy-on-close
  >
    <el-tabs v-model="mode">
      <el-tab-pane label="粘贴名单" name="list" :disabled="submitting && mode !== 'list'">
        <UserListImport
          v-if="canImportList && visible"
          v-model:submitting="submitting"
          :dept-tree="deptTree"
          :role-options="roleOptions"
          @imported="emit('imported')"
          @close="visible = false"
        />
        <el-alert
          v-else-if="!canImportList"
          type="info"
          :closable="false"
          title="粘贴名单需要分配角色和查看角色选项的权限。"
        />
      </el-tab-pane>
      <el-tab-pane label="CSV 文件" name="csv" :disabled="submitting && mode !== 'csv'">
        <ImportPanel
          v-if="visible"
          v-model:submitting="submitting"
          :request="importCsv"
          column-label="账号"
          :download-template="handleDownloadTemplate"
          @imported="emit('imported')"
        >
          <el-alert
            type="info"
            :closable="false"
            class="mb-4"
            title="CSV 整批校验通过后才会写入，任意一行出错都不会导入。请下载模板，保留表头并替换示例数据。"
          />
        </ImportPanel>
      </el-tab-pane>
    </el-tabs>
  </BasicDialog>
</template>
