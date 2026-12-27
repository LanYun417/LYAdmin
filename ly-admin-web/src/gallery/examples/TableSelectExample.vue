<script setup lang="ts">
import TableSelect from '@/components/TableSelect/index.vue';
import type { TableRequest, TableColumn } from '@/components/ProTable/types';

type Member = { id: number; name: string; team: string };
const members = ['陈曦', '林悦', '王凯', '周宁', '丁一', '李璐', '叶安', '曾宁', '孟洋'].map((name, index) => ({
  id: index + 1,
  name,
  team: ['产品部', '研发部', '设计部'][index % 3],
}));
const columns: TableColumn<Member>[] = [
  { prop: 'name', label: '姓名' },
  { prop: 'team', label: '部门' },
];
const selected = ref<Member[]>([members[0]]);
const request: TableRequest<Member, { keyword: string }> = async ({ page, pageSize, keyword }) => {
  const all = members.filter((row) => row.name.includes(keyword.trim()) || row.team.includes(keyword.trim()));
  return { list: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize };
};
</script>
<template>
  <div>
    <TableSelect
      v-model="selected"
      multiple
      title="选择项目成员"
      :limit="4"
      label-key="name"
      row-key="id"
      :columns="columns"
      :request="request"
      :page-size="3"
      :initial-query="{ keyword: '' }"
      :search-fields="[{ prop: 'keyword', label: '查找', placeholder: '姓名或部门' }]"
    />
    <p class="mt-4 text-sm text-muted">
      最多 4 人，已确认成员 ID 为 {{ selected.map((item) => item.id).join('、') || '空' }}。
    </p>
  </div>
</template>
