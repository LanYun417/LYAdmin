<script setup lang="ts">
import TablePage from '@/components/TablePage/index.vue';
import { useTable } from '@/composables/useTable';
import DateRangePicker from '@/components/DateRangePicker/index.vue';

const days = [0, 1, 2].map((offset) => {
  const date = new Date();
  date.setDate(date.getDate() - offset);
  return date;
});
const fail = ref(false);
const { query, list, total, loading, error, reset, search, refresh } = useTable(
  async ({ dates }) => {
    if (fail.value) {
      fail.value = false;
      throw new Error('示例请求失败');
    }
    return days
      .filter((day) => !dates.length || (day >= new Date(dates[0]) && day <= new Date(dates[1])))
      .map((date, i) => ({ id: i + 1, day: date.toLocaleDateString(), count: 80 + date.getDate() }));
  },
  { dates: [] as string[] },
);
function simulate() {
  fail.value = true;
  refresh();
}
</script>
<template>
  <TablePage
    title="每日入库"
    :data="error ? [] : list"
    :total="total"
    embedded
    :min-height="360"
    :table-min-height="195"
    :loading="loading"
    :show-pagination="false"
    @search="search"
    @reset="reset"
  >
    <template #filter>
      <el-form-item label="入库时间"><DateRangePicker v-model="query.dates" /></el-form-item>
    </template>
    <template #toolbar><el-button @click="simulate">模拟请求失败</el-button></template>
    <el-table-column label="日期" prop="day" min-width="150" />
    <el-table-column label="入库数量" prop="count" min-width="110" />
    <template #empty>
      <el-button v-if="error" link type="primary" @click="refresh">请求失败，点击重试</el-button>
      <span v-else>当前时段没有记录</span>
    </template>
  </TablePage>
</template>
