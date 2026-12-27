<script setup lang="ts">
import ChartCard from '@/components/chart/ChartCard/index.vue';
import BarChart from '@/components/chart/BarChart/index.vue';
const chartLoading = ref(false);
const chartEmpty = ref(false);

const barX = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const barSeries = [
  { name: '请求量', data: [820, 932, 901, 1290, 1330, 820, 620] },
  { name: '错误数', data: [12, 20, 15, 38, 42, 12, 8] },
];
const horizontal = ref(false);
</script>
<template>
  <div class="min-w-0">
    <div class="mb-3 flex flex-wrap gap-2">
      <el-button size="small" :type="chartLoading ? 'primary' : 'default'" @click="chartLoading = !chartLoading"
        >切换加载状态</el-button
      >
      <el-button size="small" @click="chartEmpty = !chartEmpty">切换空态</el-button>
    </div>
    <ChartCard
      title="近 7 日请求趋势"
      description="一周请求量与错误数"
      :loading="chartLoading"
      :empty="chartEmpty"
      height="280px"
    >
      <template #extra>
        <el-switch v-model="horizontal" active-text="横向" />
      </template>
      <BarChart :horizontal="horizontal" :x-data="barX" :series="barSeries" unit="次" />
    </ChartCard>
  </div>
</template>
