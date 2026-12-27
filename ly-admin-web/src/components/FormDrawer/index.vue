<script setup lang="ts">
import type { FormRules } from 'element-plus';
import BasicDrawer from '@/components/BasicDrawer/index.vue';
import { useFormSubmit } from '@/composables/useFormSubmit';

defineOptions({ name: 'FormDrawer', inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    title?: string;
    size?: number;
    form: Record<string, unknown>;
    rules?: FormRules;
    labelWidth?: string | number;
    onConfirm: () => Promise<void> | void;
    confirmDisabled?: boolean;
    confirmText?: string;
    autoClose?: boolean;
  }>(),
  { size: 560, labelWidth: '90px', autoClose: true },
);
const emit = defineEmits<{ 'update:modelValue': [visible: boolean] }>();
const { formRef, submitting, handleConfirm } = useFormSubmit(props, () => emit('update:modelValue', false));
defineExpose({ validate: () => formRef.value?.validate(), clearValidate: () => formRef.value?.clearValidate() });
</script>

<template>
  <BasicDrawer
    v-bind="$attrs"
    :model-value="modelValue"
    :title="title"
    :size="size"
    :confirm-text="confirmText"
    :confirm-loading="submitting"
    :confirm-disabled="confirmDisabled"
    show-footer
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="handleConfirm"
  >
    <el-form ref="formRef" :model="form" :rules="rules" :label-width="labelWidth" @submit.prevent>
      <slot />
    </el-form>
  </BasicDrawer>
</template>
