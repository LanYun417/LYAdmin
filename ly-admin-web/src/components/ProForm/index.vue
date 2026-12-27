<script setup lang="ts" generic="T extends object">
import type { FormInstance, FormRules } from 'element-plus';
import { ElForm } from 'element-plus/es/components/form/index';
import { cloneDeep } from 'lodash-es';
import FieldControl from './FieldControl.vue';
import type { FormField, FieldKey } from './types';

defineOptions({ name: 'ProForm', inheritAttrs: false });
withDefaults(
  defineProps<{ fields: FormField<T>[]; rules?: FormRules; labelWidth?: number | string; fieldsOnly?: boolean }>(),
  { labelWidth: 90 },
);
const model = defineModel<T>({ required: true });
const emit = defineEmits<{ submit: [value: T] }>();
const form = ref<FormInstance>();
const initial = cloneDeep(model.value);
function update(key: FieldKey<T>, value: unknown) {
  model.value = { ...model.value, [key]: value };
}
function reset() {
  model.value = cloneDeep(initial);
  void nextTick(() => form.value?.clearValidate?.());
}
async function validate() {
  if (!form.value?.validate) return false;
  try {
    return await form.value.validate();
  } catch {
    return false;
  }
}
async function submit() {
  if (await validate()) emit('submit', model.value);
}
defineExpose({ validate, reset, clearValidate: () => form.value?.clearValidate?.() });
</script>
<template>
  <component
    :is="fieldsOnly ? 'div' : ElForm"
    ref="form"
    v-bind="fieldsOnly ? {} : { ...$attrs, model, rules, labelWidth }"
    @submit.prevent="submit"
  >
    <div class="pro-form-fields">
      <el-form-item
        v-for="field in fields"
        :key="field.prop"
        :prop="field.prop"
        :label="field.label"
        :class="{ 'is-full': field.full }"
      >
        <slot
          :name="field.prop"
          :field="field"
          :model="model"
          :value="model[field.prop]"
          :update="(value: unknown) => update(field.prop, value)"
        >
          <FieldControl
            :field="field"
            :model-value="model[field.prop]"
            @update:model-value="update(field.prop, $event)"
          />
        </slot>
      </el-form-item>
      <slot />
    </div>
    <slot name="footer" :submit="submit" :reset="reset" />
  </component>
</template>
<style scoped>
.pro-form-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  column-gap: 18px;
}

.pro-form-fields > * {
  min-width: 0;
}

.pro-form-fields :deep(.el-form-item__content > :is(.el-input-number, .el-date-editor, .amount-input)) {
  width: 100%;
}

.is-full {
  grid-column: 1 / -1;
}
</style>
