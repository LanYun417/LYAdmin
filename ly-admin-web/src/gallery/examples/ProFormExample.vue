<script setup lang="ts">
import type { FormRules } from 'element-plus';
import ProForm from '@/components/ProForm/index.vue';
import type { FormField } from '@/components/ProForm/types';

type Product = { name: string; cost: string; count: number; date: string; online: boolean; remark: string };
const draft = ref<Product>({ name: '', cost: '28.00', count: 1, date: '', online: true, remark: '' });
const fields: FormField<Product>[] = [
  { prop: 'name', label: '商品名称', maxlength: 36, placeholder: '例如，便携支架' },
  { prop: 'cost', label: '单价', kind: 'amount', currency: '¥' },
  { prop: 'count', label: '库存', kind: 'number', min: 0, precision: 0 },
  { prop: 'date', label: '到货日期', kind: 'date' },
  { prop: 'online', label: '立即上架', kind: 'switch' },
  { prop: 'remark', label: '备注', kind: 'textarea', full: true, maxlength: 200 },
];
const rules: FormRules = {
  name: [{ required: true, whitespace: true, message: '请填写商品名称' }],
  cost: [{ required: true, message: '请填写单价' }],
};
const saved = ref('');
function submit(item: Product) {
  saved.value = '已保存「' + item.name + '」，单价 ¥' + item.cost;
}
</script>
<template>
  <ProForm v-model="draft" :fields="fields" :rules="rules" @submit="submit">
    <template #footer="{ reset }">
      <el-button type="primary" native-type="submit">保存</el-button>
      <el-button
        @click="
          reset();
          saved = '';
        "
        >重置</el-button
      >
      <p v-if="saved" role="status" class="mt-3 break-all text-sm text-success">{{ saved }}</p>
    </template>
  </ProForm>
</template>
