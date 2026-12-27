<script setup lang="ts">
import { getSessionKey } from '@/utils/auth';
import { sha256Hex } from '@/utils/hash';
import { checkFileApi, uploadFilesApi } from '@/api/file';
import type { FileItem } from '@/types/api';
import { FILE_EXTENSIONS, validateFiles, type UploadFiles } from './types';

defineOptions({ name: 'FileUpload' });
const props = withDefaults(
  defineProps<{
    accept?: string[];
    maxSize?: number;
    limit?: number;
    disabled?: boolean;
    bizType?: string;
    bizId?: number;
    /** 文件中心可复用已存在的物理文件。业务附件仍通过接口写入归属。 */
    checkDuplicate?: boolean;
    showList?: boolean;
    request?: UploadFiles;
  }>(),
  { accept: () => FILE_EXTENSIONS, limit: 10, maxSize: 10 * 1024 ** 2, showList: true },
);

const files = defineModel<FileItem[]>({ default: () => [] });
const emit = defineEmits<{ uploaded: [items: FileItem[]]; remove: [item: FileItem]; error: [reason: string] }>();
const input = ref<HTMLInputElement>();
const busy = ref(false);
const dragging = ref(false);
const errorText = ref('');
const available = computed(() => Math.max(0, props.limit - (props.showList ? files.value.length : 0)));
const disabled = computed(() => props.disabled || busy.value || !available.value);
let seq = 0;
function invalidate() {
  seq++;
  busy.value = false;
  errorText.value = '';
  dragging.value = false;
}
watch([getSessionKey, () => props.bizType, () => props.bizId], invalidate, { flush: 'sync' });
onBeforeUnmount(invalidate);

function fail(message: string) {
  errorText.value = message;
  emit('error', message);
}

async function send(picked: File[]) {
  if (disabled.value || !picked.length) return;
  const message = validateFiles(picked, props.accept, props.maxSize, Math.min(available.value, 10));
  if (message) return fail(message);
  const current = ++seq;
  const request = props.request ?? uploadFilesApi;
  const biz = { bizType: props.bizType, bizId: props.bizId };
  busy.value = true;
  errorText.value = '';
  try {
    const existing: FileItem[] = [];
    const queue: File[] = [];
    if (props.checkDuplicate && !props.request && !biz.bizType && biz.bizId === undefined) {
      // 顺序预检，避免同时把十个大文件载入内存。
      const seen = new Set<string>();
      for (const file of picked) {
        // 部分浏览器环境没有 Web Crypto。仅本地计算失败时交由上传接口校验和去重。
        const hash = await sha256Hex(file).catch(() => null);
        if (current !== seq) return;
        if (!hash) {
          queue.push(file);
          continue;
        }
        if (seen.has(hash)) continue;
        seen.add(hash);
        const check = await checkFileApi(hash);
        if (current !== seq) return;
        if (check.exists && check.file) existing.push(check.file);
        else queue.push(file);
      }
    } else queue.push(...picked);
    const uploaded = queue.length ? await request(queue, biz) : [];
    if (current !== seq) return;
    const result = [...existing, ...uploaded];
    if (props.showList) files.value = [...files.value, ...result];
    emit('uploaded', result);
  } catch {
    if (current === seq) fail('上传失败，请检查文件后重试');
  } finally {
    if (current === seq) busy.value = false;
  }
}
function pick(event: Event) {
  const node = event.target as HTMLInputElement;
  const picked = Array.from(node.files ?? []);
  node.value = '';
  void send(picked);
}
function drop(event: DragEvent) {
  dragging.value = false;
  void send(Array.from(event.dataTransfer?.files ?? []));
}
/** 只移除当前表单的引用，不删除服务器文件。 */
function remove(index: number) {
  if (busy.value || props.disabled) return;
  const item = files.value[index];
  if (!item) return;
  files.value = files.value.filter((_, i) => i !== index);
  errorText.value = '';
  emit('remove', item);
}
defineExpose({ busy });
</script>

<template>
  <div class="file-upload w-full min-w-0" :aria-busy="busy">
    <input
      ref="input"
      type="file"
      hidden
      :disabled="disabled"
      :multiple="available > 1"
      :accept="accept.join(',')"
      @change="pick"
    />
    <button
      class="file-upload__drop"
      type="button"
      :class="{ 'is-dragging': dragging }"
      :disabled="disabled"
      @click="input?.click()"
      @dragover.prevent="dragging = !disabled"
      @dragleave="dragging = false"
      @drop.prevent="drop"
    >
      <i
        :class="busy ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-cloud-arrow-up'"
        class="text-3xl"
        aria-hidden="true"
      />
      <span v-if="busy">正在上传，请稍候</span>
      <span v-else-if="!available">已达到数量上限</span>
      <slot v-else>将文件拖到此处，或<span class="text-primary">点击上传</span></slot>
    </button>
    <p v-if="errorText" role="alert" class="mt-2 break-all text-sm text-danger">{{ errorText }}</p>
    <div class="mt-2 text-xs leading-5 text-muted">
      <slot name="tip"
        >单个文件最多 {{ +(maxSize / 1024 ** 2).toFixed(2) }} MB，单次最多 {{ Math.min(10, limit) }} 个</slot
      >
    </div>
    <ul v-if="showList && files.length" class="mt-2">
      <li v-for="(file, index) in files" :key="file.id + '-' + index" class="flex min-w-0 items-center gap-2 py-1">
        <slot name="preview" :file="file" />
        <span class="min-w-0 flex-1 truncate" :title="file.originName">{{ file.originName }}</span>
        <el-button
          link
          type="danger"
          :disabled="busy || props.disabled"
          :aria-label="'移除 ' + file.originName"
          @click="remove(index)"
          >移除</el-button
        >
      </li>
    </ul>
  </div>
</template>

<style scoped>
.file-upload__drop {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 124px;
  padding: 16px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  background: var(--el-fill-color-blank);
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
}

.file-upload__drop:is(:hover, :focus-visible, .is-dragging) {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);
}

.file-upload__drop:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}
</style>
