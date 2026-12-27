<script setup lang="ts">
import FileUpload from '@/components/FileUpload/index.vue';
import ImageUpload from '@/components/ImageUpload/index.vue';
import type { FileItem } from '@/types/api';
import type { UploadFiles } from '@/components/FileUpload/types';

const attachments = ref<FileItem[]>([]);
const images = ref<FileItem[]>([]);
const urls = new Set<string>();
let id = 0;
// 示例只创建本地预览。接正式接口时移除 request 或换为已授权的上传函数。
const preview: UploadFiles = async (files) =>
  files.map((file) => {
    const fileUrl = URL.createObjectURL(file);
    urls.add(fileUrl);
    return {
      id: ++id,
      fileName: file.name,
      originName: file.name,
      size: file.size,
      mimeType: file.type,
      fileUrl,
      filePath: '',
      uploaderId: null,
      bizType: null,
      bizId: null,
      createdAt: new Date().toISOString(),
    };
  });
function release(item: FileItem) {
  if (urls.delete(item.fileUrl)) URL.revokeObjectURL(item.fileUrl);
}
onBeforeUnmount(() => urls.forEach((url) => URL.revokeObjectURL(url)));
</script>
<template>
  <div class="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
    <div class="min-w-0">
      <h3 class="mb-2 font-semibold">合同附件</h3>
      <FileUpload v-model="attachments" :request="preview" :accept="['.pdf', '.txt']" :limit="3" @remove="release">
        选择 PDF 或 TXT 文件
      </FileUpload>
    </div>
    <div class="min-w-0">
      <h3 class="mb-2 font-semibold">现场照片</h3>
      <ImageUpload v-model="images" :request="preview" :limit="2" :max-size="5 * 1024 ** 2" @remove="release" />
    </div>
  </div>
</template>
