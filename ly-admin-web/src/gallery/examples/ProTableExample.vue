<script setup lang="ts">
import ProTable from '@/components/ProTable/index.vue';
import type { TableColumn, TableRequest } from '@/components/ProTable/types';
import type { FormField } from '@/components/ProForm/types';
import ProForm from '@/components/ProForm/index.vue';
import FormDialog from '@/components/FormDialog/index.vue';

type Device = { id: number; name: string; owner: string; status: number };
type Query = { keyword: string; status?: number };
const devices = ref<Device[]>([
  { id: 101, name: '会议室投影仪', owner: '陈曦', status: 1 },
  { id: 102, name: '设计工作站', owner: '林悦', status: 1 },
  { id: 103, name: '网络交换机', owner: '王凯', status: 0 },
  { id: 104, name: '无线麦克风', owner: '周宁', status: 1 },
  { id: 105, name: '标签打印机', owner: '林悦', status: 0 },
  { id: 106, name: '摄像机', owner: '陈曦', status: 1 },
]);
const container = ref<HTMLElement>();
const { width } = useElementSize(container);
const compact = computed(() => width.value > 0 && width.value < 515);
const initialQuery: Query = { keyword: '' };
const columns = computed<TableColumn<Device>[]>(() => [
  { prop: 'name', label: '设备名称', minWidth: compact.value ? 108 : 150, required: true },
  ...(compact.value ? [] : [{ prop: 'owner' as const, label: '负责人', minWidth: 104 }]),
  { prop: 'status', label: '状态', minWidth: compact.value ? 82 : 110 },
]);
const options = [
  { label: '使用中', value: 1 },
  { label: '维护中', value: 0 },
];
const filters: FormField<Query>[] = [
  { prop: 'keyword', label: '设备', placeholder: '输入设备名称' },
  { prop: 'status', label: '状态', kind: 'select', options, placeholder: '全部' },
];
const fields: FormField<Device>[] = [
  { prop: 'name', label: '设备名称', maxlength: 40 },
  { prop: 'owner', label: '负责人', maxlength: 20 },
  { prop: 'status', label: '状态', kind: 'select', options },
];
// 接入业务时可直接替换为同签名的分页 API。
const request: TableRequest<Device, Query> = async ({ keyword, status, page, pageSize }) => {
  const data = devices.value.filter(
    (row) => row.name.includes(keyword.trim()) && (status == null || row.status === status),
  );
  return { list: data.slice((page - 1) * pageSize, page * pageSize), total: data.length, page, pageSize };
};
const table = ref<{ refresh: () => void; reset: () => void }>();
const open = ref(false);
const draft = ref<Device>({ id: 0, name: '', owner: '', status: 1 });
function edit(row?: Device) {
  draft.value = row ? { ...row } : { id: 0, name: '', owner: '', status: 1 };
  open.value = true;
}
function save() {
  if (draft.value.id) {
    devices.value = devices.value.map((item) => (item.id === draft.value.id ? { ...draft.value } : item));
    table.value?.refresh();
  } else {
    devices.value.unshift({ ...draft.value, id: Math.max(...devices.value.map((item) => item.id)) + 1 });
    table.value?.reset();
  }
}
</script>
<template>
  <div ref="container">
    <ProTable
      ref="table"
      title="设备台账"
      embedded
      :min-height="380"
      :table-min-height="compact ? 304 : 242"
      row-key="id"
      :request="request"
      :initial-query="initialQuery"
      :columns="columns"
      :search-fields="filters"
      :page-size="4"
      :page-sizes="[4, 8]"
      pagination-layout="total, prev, pager, next"
    >
      <template #toolbar>
        <el-button type="primary" @click="edit()"
          ><i class="bi bi-plus-lg mr-1" aria-hidden="true" />新增设备</el-button
        >
      </template>
      <template #cell-name="{ row }">
        {{ row.name }}
        <div v-if="compact" class="text-xs text-muted">{{ row.owner }}</div>
      </template>
      <template #cell-status="{ row }">
        <el-tag :type="row.status ? 'success' : 'warning'" effect="light" round>{{
          row.status ? '使用中' : '维护中'
        }}</el-tag>
      </template>
      <el-table-column label="操作" :width="compact ? 60 : 88">
        <template #default="{ row }"
          ><el-button link type="primary" @click="edit(row as Device)">编辑</el-button></template
        >
      </el-table-column>
    </ProTable>
    <FormDialog
      v-model="open"
      :title="draft.id ? '编辑设备' : '新增设备'"
      :form="draft"
      :on-confirm="save"
      :rules="{
        name: [{ required: true, whitespace: true, message: '请填写设备名称' }],
        owner: [{ required: true, whitespace: true, message: '请填写负责人' }],
        status: [{ required: true, message: '请选择状态' }],
      }"
    >
      <ProForm v-model="draft" :fields="fields" fields-only />
    </FormDialog>
  </div>
</template>
