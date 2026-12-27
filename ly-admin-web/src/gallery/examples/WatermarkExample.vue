<script setup lang="ts">
import Watermark from '@/components/feedback/Watermark/index.vue';
const clicks = ref(0);
</script>
<template>
  <div class="min-w-0">
    <Watermark
      text="内部资料, 严禁外传"
      :gap="130"
      style="border: 1px dashed var(--el-border-color); border-radius: 8px"
    >
      <div class="relative z-1 px-5 py-8 text-center">
        <p class="font-semibold">内部资料预览</p>
        <p class="text-sm text-muted mt-2">水印不会阻止点击和输入。</p>
        <el-button class="mt-3" size="small" @click="clicks++">已点击 {{ clicks }} 次</el-button>
      </div>
    </Watermark>
  </div>
</template>
