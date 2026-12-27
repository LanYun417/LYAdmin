<script setup lang="ts">
import FileUpload from '@/components/FileUpload/index.vue';
import { IMAGE_EXTENSIONS, type UploadFiles } from '@/components/FileUpload/types';
import type { FileItem } from '@/types/api';
import { withUploadToken } from '@/utils/uploadToken';

defineOptions({ name: 'ImageUpload', inheritAttrs: false });
defineProps<{
  limit?: number;
  maxSize?: number;
  request?: UploadFiles;
  disabled?: boolean;
  bizType?: string;
  bizId?: number;
}>();
const images = defineModel<FileItem[]>({ default: () => [] });
</script>
<template>
  <FileUpload
    v-bind="$attrs"
    v-model="images"
    :accept="IMAGE_EXTENSIONS"
    :request="request"
    :max-size="maxSize"
    :limit="limit"
    :disabled="disabled"
    :biz-type="bizType"
    :biz-id="bizId"
  >
    <slot>点击或拖入图片，支持 JPG、PNG、GIF 和 WebP</slot>
    <template #preview="{ file }">
      <el-image
        :src="withUploadToken(file.fileUrl)"
        :alt="file.originName"
        fit="cover"
        preview-teleported
        :preview-src-list="[withUploadToken(file.fileUrl)]"
        class="h-12 w-12 shrink-0 rounded"
      />
    </template>
  </FileUpload>
</template>
