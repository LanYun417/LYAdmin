<script setup lang="ts">
import ChartCard from '@/components/chart/ChartCard/index.vue';
import GaugeChart from '@/components/chart/GaugeChart/index.vue';
const gaugeValue = ref(68);
</script>
<template>
  <div class="min-w-0">
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-4">
      <ChartCard title="磁盘使用率" height="220px">
        <GaugeChart name="磁盘" :value="gaugeValue" unit="%" />
      </ChartCard>
      <ChartCard title="请求速率" height="220px">
        <GaugeChart name="QPS" :value="gaugeValue * 18" :min="0" :max="2000" unit=" qps" />
      </ChartCard>
      <ChartCard title="健康分" height="220px">
        <GaugeChart name="健康分" :value="92" :min="0" :max="100" unit=" 分" />
      </ChartCard>
    </div>
    <div class="mt-2">
      <el-slider v-model="gaugeValue" :min="0" :max="100" style="max-width: 320px" />
    </div>
  </div>
</template>
