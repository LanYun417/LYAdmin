<script setup lang="ts">
import { useDictOptions, type DictOptionsProps } from '@/composables/useDictOptions';

defineOptions({ name: 'DictCheckbox' });
const props = defineProps<DictOptionsProps & { valueType?: 'string' | 'number' }>();
const model = defineModel<Array<number | string>>({ required: true });
const { items, loading, reload } = useDictOptions(props);
defineExpose({ reload });
</script>

<template>
  <el-checkbox-group v-model="model" :aria-busy="loading">
    <el-checkbox v-for="item in items" :key="String(item.value)" :value="item.value">{{ item.label }}</el-checkbox>
  </el-checkbox-group>
</template>
