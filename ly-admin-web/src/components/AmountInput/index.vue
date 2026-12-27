<script setup lang="ts">
import { decimalPlaces, formatAmount } from './decimal';

defineOptions({ name: 'AmountInput', inheritAttrs: false });
const props = withDefaults(defineProps<{ precision?: number; negative?: boolean; currency?: string }>(), {
  precision: 2,
});
const amount = defineModel<string>({ default: '' });
const emit = defineEmits<{ invalid: [input: string]; change: [value: string] }>();
const places = computed(() => decimalPlaces(props.precision));
const draft = ref(amount.value);
const hint = ref('');
watch(amount, (value) => {
  if (formatAmount(draft.value, places.value, props.negative) !== value) draft.value = value;
  hint.value = '';
});
function input(value: string) {
  const text = value.trim();
  const parsed = formatAmount(text, places.value, props.negative);
  if (
    parsed === undefined &&
    !(['.', '-', '-.'].includes(text) && (props.negative || text === '.') && (places.value > 0 || text === '-'))
  ) {
    hint.value = (props.negative ? '请输入金额' : '请输入非负金额') + '，最多 ' + places.value + ' 位小数';
    emit('invalid', text);
    return;
  }
  draft.value = text;
  hint.value = '';
  amount.value = parsed ?? '';
}
function finish() {
  draft.value = formatAmount(draft.value, places.value, props.negative) ?? amount.value;
  hint.value = '';
}
</script>
<template>
  <div class="amount-input min-w-0">
    <el-input
      v-bind="$attrs"
      :model-value="draft"
      inputmode="decimal"
      :aria-invalid="!!hint"
      @update:model-value="input"
      @blur="finish"
      @change="emit('change', amount)"
    >
      <template v-if="currency" #prepend>{{ currency }}</template>
      <template v-if="$slots.append" #append><slot name="append" /></template>
    </el-input>
    <div v-if="hint" role="alert" class="text-xs text-danger">{{ hint }}</div>
  </div>
</template>
