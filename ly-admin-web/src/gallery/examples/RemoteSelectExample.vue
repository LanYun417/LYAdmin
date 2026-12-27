<script setup lang="ts">
import RemoteSelect from '@/components/RemoteSelect/index.vue';
import type { LoadOptions } from '@/components/RemoteSelect/types';

const options = ['杭州仓', '北京仓', '重庆仓', '上海仓', '广州仓', '深圳仓', '成都仓', '武汉仓'].map((label, i) => ({
  label,
  value: i + 1,
}));
const selected = ref([4]);
const failed = ref(false);
const request: LoadOptions<number> = async ({ keyword, page, pageSize }) => {
  await new Promise((resolve) => setTimeout(resolve, 220));
  if (failed.value) {
    failed.value = false;
    throw new Error('模拟网络错误');
  }
  const all = options.filter((o) => o.label.includes(keyword));
  return { list: all.slice((page - 1) * pageSize, page * pageSize), total: all.length };
};
</script>
<template>
  <div class="max-w-xl">
    <el-switch v-model="failed" active-text="让下一次请求失败" />
    <RemoteSelect
      v-model="selected"
      class="my-4"
      multiple
      :request="request"
      :initial-options="[options[3]]"
      :page-size="3"
      placeholder="输入城市名搜索仓库"
    />
    <p>选中仓库编号 {{ selected.join('、') || '无' }}</p>
  </div>
</template>
