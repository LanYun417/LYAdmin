<script setup lang="ts">
import ChartCard from '@/components/chart/ChartCard/index.vue';
import PieChart from '@/components/chart/PieChart/index.vue';
const pieData = ref([
  { name: '登录', value: 402 },
  { name: '新增', value: 351 },
  { name: '批量删除', value: 297 },
  { name: '上传', value: 234 },
]);
const pieDoughnut = ref(true);
const pieEmpty = ref(false);
</script>
<template>
  <div class="min-w-0">
    <ChartCard title="操作类型分布" height="300px" :empty="pieEmpty">
      <template #extra>
        <el-radio-group v-model="pieDoughnut" size="small">
          <el-radio-button :value="true">环形</el-radio-button>
          <el-radio-button :value="false">饼图</el-radio-button>
        </el-radio-group>
      </template>
      <PieChart :data="pieData" :doughnut="pieDoughnut" />
    </ChartCard>
    <div class="mt-2 flex flex-wrap gap-2">
      <el-button size="small" @click="pieEmpty = !pieEmpty">切换空态</el-button>
    </div>
  </div>
</template>
