<script setup lang="ts">
import PermissionButton from '@/components/PermissionButton/index.vue';
import ExportButton from '@/components/ExportButton/index.vue';
import ConfirmButton from '@/components/ConfirmButton/index.vue';
import StatusSwitch from '@/components/StatusSwitch/index.vue';
import { hasPermission } from '@/utils/permission';

const active = ref(true);
const fail = ref(false);
const result = ref('尚未操作');
async function change(value: boolean) {
  if (fail.value) throw new Error('模拟保存失败');
  result.value = value ? '已启用' : '已停用';
}
async function save() {
  await new Promise((resolve) => setTimeout(resolve, 450));
  result.value = '模拟保存成功';
}
async function download() {
  return new Blob(['\uFEFF设备,状态\r\n会议室投影仪,' + (active.value ? '启用' : '停用')], {
    type: 'text/csv;charset=utf-8',
  });
}
</script>
<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center gap-5">
      <StatusSwitch v-model="active" active-text="设备状态" :on-change="change" fail-message="状态保存失败，已恢复" />
      <el-checkbox v-model="fail">模拟更新失败</el-checkbox>
    </div>
    <div class="flex flex-wrap gap-y-2">
      <PermissionButton permission="system:user:add" :action="save" plain>模拟保存</PermissionButton>
      <ExportButton
        permission="log:login:export"
        file-name="示例设备"
        :request="download"
        :background="
          async () => {
            result = '已模拟创建后台任务';
          }
        "
      />
      <ConfirmButton
        text="重置状态"
        message="确认重置演示设备状态吗？"
        :on-confirm="
          () => {
            active = true;
            result = '已重置';
          }
        "
      />
    </div>
    <p v-if="!hasPermission('system:user:add') || !hasPermission('log:login:export')" class="mt-3 text-sm text-muted">
      当前账号缺少部分示例权限，保存或导出按钮会被隐藏。
    </p>
    <p role="status" class="mt-4 text-sm">{{ result }}</p>
  </div>
</template>
