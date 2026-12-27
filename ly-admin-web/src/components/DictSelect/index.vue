<script setup lang="ts">
import { useDictOptions, type DictOptionsProps, type DictValue } from '@/composables/useDictOptions';

defineOptions({ name: 'DictSelect' });
const props = defineProps<DictOptionsProps>();
const model = defineModel<DictValue | DictValue[]>();
const { items, loading, reload } = useDictOptions(props);
defineExpose({ reload });
</script>

<template>
  <el-select v-model="model" :loading="loading" class="w-full">
    <el-option v-for="item in items" :key="String(item.value)" :label="item.label" :value="item.value" />
  </el-select>
</template>
