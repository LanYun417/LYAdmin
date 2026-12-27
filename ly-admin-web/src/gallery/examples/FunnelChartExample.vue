<script setup lang="ts">
import ChartCard from '@/components/chart/ChartCard/index.vue';
import FunnelChart from '@/components/chart/FunnelChart/index.vue';
const funnelData = ref([
  { name: '访问', value: 1000 },
  { name: '注册', value: 620 },
  { name: '激活', value: 410 },
  { name: '付费', value: 96 },
]);
</script>
<template>
  <div class="min-w-0">
    <ChartCard title="注册转化漏斗" height="300px">
      <FunnelChart :data="funnelData" />
    </ChartCard>
  </div>
</template>
