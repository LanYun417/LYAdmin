<script setup lang="ts">
import DictSelect from '@/components/DictSelect/index.vue';
import DictRadio from '@/components/DictRadio/index.vue';
import DictCheckbox from '@/components/DictCheckbox/index.vue';
import DictTag from '@/components/DictTag/index.vue';

const options = [
  { value: '1', label: '普通' },
  { value: '2', label: '优先' },
  { value: '3', label: '紧急' },
];
const level = ref<number>(2);
const filters = ref<number[]>([1, 2]);
</script>
<template>
  <el-form label-position="top">
    <el-form-item label="工单优先级">
      <DictSelect v-model="level" :options="options" value-type="number" style="max-width: 360px" />
    </el-form-item>
    <el-form-item label="单选与下拉框联动">
      <DictRadio v-model="level" :options="options" value-type="number" />
    </el-form-item>
    <el-form-item label="允许筛选的优先级">
      <DictCheckbox v-model="filters" :options="options" value-type="number" />
    </el-form-item>
    <div class="flex flex-wrap items-center gap-2">
      <DictTag :options="options" :value="level" value-type="number" />
      <code>level = {{ level }} · filters = {{ filters }}</code>
    </div>
  </el-form>
</template>
