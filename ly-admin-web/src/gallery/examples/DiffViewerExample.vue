<script setup lang="ts">
import DiffViewer from '@/components/DiffViewer/index.vue';
import JsonViewer from '@/components/JsonViewer/index.vue';
import CopyText from '@/components/CopyText/index.vue';
const before = { owner: '陈曦', amount: '12.50', status: '待审核' };
const after = { owner: '林悦', amount: '12.50', status: '已通过' };
const diff = { owner: { from: '陈曦', to: '林悦' }, status: { from: '待审核', to: '已通过' } };
const onlyChanges = ref(true);
</script>
<template>
  <div>
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <CopyText text="REQ-202612-008" />
      <el-switch v-model="onlyChanges" active-text="仅看变更字段" />
    </div>
    <DiffViewer :before="before" :after="after" :diff="onlyChanges ? diff : null" />
    <JsonViewer class="mt-3" copyable title="查看完整记录" :value="{ before, after }" />
  </div>
</template>
