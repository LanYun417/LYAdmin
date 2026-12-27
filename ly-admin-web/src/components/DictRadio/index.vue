<script setup lang="ts">
import { useDictOptions, type DictOptionsProps, type DictValue } from '@/composables/useDictOptions';

defineOptions({ name: 'DictRadio' });
const props = defineProps<DictOptionsProps>();
const model = defineModel<DictValue>();
const { items, loading, reload } = useDictOptions(props);
defineExpose({ reload });
</script>

<template>
  <el-radio-group v-model="model" :aria-busy="loading">
    <el-radio v-for="item in items" :key="String(item.value)" :value="item.value">{{ item.label }}</el-radio>
  </el-radio-group>
</template>
