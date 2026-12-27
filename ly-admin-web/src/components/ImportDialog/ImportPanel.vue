<script setup lang="ts">
import { getSessionKey } from '@/utils/auth';
import { validateFiles } from '@/components/FileUpload/types';
import type { ImportOptions, ImportReport } from './types';

const props = withDefaults(defineProps<ImportOptions>(), {
  extensions: () => ['.csv'],
  maxSize: 2 * 1024 ** 2,
  columnLabel: '内容',
});
const emit = defineEmits<{ imported: [report: ImportReport]; 'update:submitting': [busy: boolean] }>();
const selected = shallowRef<File>();
const report = ref<ImportReport>();
const message = ref('');
const submitting = ref(false);
const downloading = ref(false);
const input = ref<HTMLInputElement>();
let seq = 0;

function clear() {
  seq++;
  if (submitting.value) emit('update:submitting', false);
  selected.value = undefined;
  report.value = undefined;
  submitting.value = false;
  message.value = '';
}
watch(getSessionKey, clear, { flush: 'sync' });
onBeforeUnmount(clear);
function pick(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = '';
  if (!file || submitting.value) return;
  report.value = undefined;
  message.value = validateFiles([file], props.extensions, props.maxSize, 1);
  selected.value = message.value ? undefined : file;
}
async function download() {
  if (downloading.value || !props.downloadTemplate) return;
  downloading.value = true;
  try {
    await props.downloadTemplate();
  } catch {
    message.value = '模板下载失败，请重试';
  } finally {
    downloading.value = false;
  }
}
async function submit() {
  if (!selected.value || submitting.value) return;
  const current = ++seq;
  submitting.value = true;
  emit('update:submitting', true);
  message.value = '';
  try {
    const res = await props.request(selected.value);
    if (current !== seq) return;
    report.value = res;
    selected.value = undefined;
    if (res.created > 0) emit('imported', res);
  } catch {
    if (current === seq) message.value = '导入请求未完成，请核对结果后再试';
  } finally {
    if (current === seq) {
      submitting.value = false;
      emit('update:submitting', false);
    }
  }
}
</script>

<template>
  <div class="min-w-0">
    <slot />
    <div class="flex flex-wrap items-center gap-2">
      <input ref="input" type="file" :accept="extensions.join(',')" hidden :disabled="submitting" @change="pick" />
      <el-button v-if="downloadTemplate" :loading="downloading" @click="download">下载模板</el-button>
      <el-button :disabled="submitting" @click="input?.click()">选择文件</el-button>
      <el-button type="primary" :loading="submitting" :disabled="!selected" @click="submit">开始导入</el-button>
    </div>
    <div class="my-2 break-all text-sm text-muted">
      {{ selected?.name || extensions.join('、') + '，最大 ' + +(maxSize / 1024 ** 2).toFixed(2) + ' MB' }}
    </div>
    <p v-if="message" class="text-danger" role="alert">{{ message }}</p>
    <template v-if="report">
      <el-alert
        :type="report.created ? (report.failed.length ? 'warning' : 'success') : 'error'"
        :closable="false"
        show-icon
      >
        <template #title
          >共 {{ report.total }} 行，{{ report.created ? '已写入 ' + report.created + ' 条' : '未写入任何数据' }}，失败
          {{ report.failed.length }} 行</template
        >
      </el-alert>
      <el-table v-if="report.failed.length" class="mt-3" :data="report.failed" max-height="280" border size="small">
        <el-table-column prop="line" label="行号" width="80" align="center" />
        <el-table-column prop="label" :label="columnLabel" width="150" show-overflow-tooltip />
        <el-table-column prop="message" label="失败原因" min-width="200" />
      </el-table>
    </template>
  </div>
</template>
