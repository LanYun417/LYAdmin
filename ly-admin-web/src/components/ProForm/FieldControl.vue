<script setup lang="ts">
import DictSelect from '@/components/DictSelect/index.vue';
import AmountInput from '@/components/AmountInput/index.vue';
import type { FormField } from './types';
import type { DictValue } from '@/composables/useDictOptions';

defineProps<{ field: FormField<Record<string, unknown>>; modelValue?: unknown }>();
const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();
function update(value: unknown) {
  emit('update:modelValue', value);
}
</script>
<template>
  <el-select
    v-if="field.kind === 'select'"
    :model-value="modelValue as DictValue"
    :disabled="field.disabled"
    :placeholder="field.placeholder"
    clearable
    @update:model-value="update"
  >
    <el-option v-for="choice in field.options" :key="String(choice.value)" v-bind="choice" />
  </el-select>
  <DictSelect
    v-else-if="field.kind === 'dict'"
    :model-value="modelValue as DictValue"
    :disabled="field.disabled"
    :placeholder="field.placeholder"
    clearable
    :dict-type="field.dictType"
    :options="field.options"
    :value-type="field.valueType"
    @update:model-value="update"
  />
  <el-input-number
    v-else-if="field.kind === 'number'"
    :model-value="modelValue as number"
    :disabled="field.disabled"
    :min="field.min"
    :max="field.max"
    :precision="field.precision"
    :placeholder="field.placeholder"
    controls-position="right"
    @update:model-value="update"
  />
  <AmountInput
    v-else-if="field.kind === 'amount'"
    :model-value="modelValue as string"
    :precision="field.precision"
    :currency="field.currency"
    :negative="field.negative"
    :disabled="field.disabled"
    :placeholder="field.placeholder"
    @update:model-value="update"
  />
  <el-date-picker
    v-else-if="field.kind === 'date'"
    :model-value="modelValue as string"
    type="date"
    value-format="YYYY-MM-DD"
    :disabled="field.disabled"
    :placeholder="field.placeholder"
    @update:model-value="update"
  />
  <el-switch
    v-else-if="field.kind === 'switch'"
    :model-value="modelValue as boolean"
    :disabled="field.disabled"
    @update:model-value="update"
  />
  <el-input
    v-else-if="!field.kind || field.kind === 'text' || field.kind === 'textarea'"
    :model-value="modelValue as string"
    :type="field.kind || 'text'"
    :disabled="field.disabled"
    :placeholder="field.placeholder"
    :maxlength="field.maxlength"
    clearable
    @update:model-value="update"
  />
</template>
