<script setup lang="ts">
/** 同一组筛选条件同时支持本地下载和可选的后台任务。 */
import { ElMessage } from '@/utils/element';
import { downloadBlob } from '@/utils/download';
import { formatDate } from '@/utils/format';
import { getSessionKey } from '@/utils/auth';
import { hasPermission } from '@/utils/permission';
import PermissionButton from '@/components/PermissionButton/index.vue';

defineOptions({ name: 'ExportButton' });
const props = defineProps<{
  permission: string | string[];
  request: () => Promise<Blob>;
  /** 不带后缀时自动补上时间戳和 .csv */
  fileName: string;
  background?: () => Promise<void>;
  disabled?: boolean;
}>();
const emit = defineEmits<{ downloaded: []; error: [reason: unknown] }>();
let active = true;
onBeforeUnmount(() => {
  active = false;
});

async function download() {
  const key = getSessionKey();
  const name = props.fileName;
  const file = await props.request();
  if (!active || key !== getSessionKey() || !hasPermission(props.permission)) return;
  downloadBlob(file, /\.[a-z0-9]+$/i.test(name) ? name : `${name}_${formatDate(new Date(), 'YYYYMMDD_HHmmss')}.csv`);
  ElMessage.success('导出成功');
  emit('downloaded');
}
function fail(reason: unknown) {
  ElMessage.error('导出失败');
  emit('error', reason);
}
</script>

<template>
  <PermissionButton :permission="permission" :disabled="disabled" :action="download" type="primary" @error="fail">
    <template #icon><i class="bi bi-download" aria-hidden="true" /></template>
    <slot>导出</slot>
  </PermissionButton>
  <PermissionButton v-if="background" :permission="permission" :disabled="disabled" :action="background" @error="fail">
    <template #icon><i class="bi bi-hourglass-split" aria-hidden="true" /></template>
    后台导出
  </PermissionButton>
</template>
