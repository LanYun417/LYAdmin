<script setup lang="ts">
import EditableTable from '@/components/EditableTable/index.vue';
import type { EditableColumn } from '@/components/EditableTable/types';

type Line = { id: number; name: string; amount: string };
let id = 2;
const rows = ref<Line[]>([
  { id: 1, name: '设计服务', amount: '1280.00' },
  { id: 2, name: '材料费', amount: '156.80' },
]);
const columns: EditableColumn<Line>[] = [
  { prop: 'name', label: '项目', minWidth: 148, maxlength: 32, placeholder: '请输入费用名称' },
  { prop: 'amount', label: '金额', kind: 'amount', currency: '¥', minWidth: 190, precision: 2 },
];
function createRow() {
  return { id: ++id, name: '', amount: '' };
}
// 按分求和，输入金额在组件内规范为固定两位小数。
const total = computed(() => {
  const cents = rows.value.reduce((sum, row) => sum + BigInt(row.amount.replace('.', '') || '0'), 0n);
  return String(cents / 100n) + '.' + String(cents % 100n).padStart(2, '0');
});
</script>
<template>
  <div>
    <EditableTable v-model="rows" :columns="columns" :create-row="createRow" :limit="10" row-key="id" />
    <p class="mt-4 text-right">
      合计 <strong class="text-xl tabular-nums text-ink">¥ {{ total }}</strong>
    </p>
  </div>
</template>
