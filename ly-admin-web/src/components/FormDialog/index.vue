<script setup lang="ts">
/**
 * 表单弹窗组件（BasicDialog + el-form + 提交态 三合一）。
 *
 * 解决的问题：项目里 22 处弹窗大半是「表单弹窗」，每个都在重复同一套样板：
 * ```ts
 * const formRef = ref<FormInstance>();
 * async function handleSubmit() {
 *   if (!formRef.value) return;
 *   const valid = await formRef.value.validate().catch(() => false);
 *   if (!valid) return;
 *   submitting.value = true;  // 忘了这句就会连点重复提交
 *   try { await api(...) } finally { submitting.value = false; }
 * }
 * ```
 *
 * 本组件收敛为「传一个 onConfirm 回调」：校验、loading、防连点、关闭时机全内建。
 *
 * ```vue
 * <FormDialog v-model="visible" title="编辑用户" :on-confirm="handleSubmit">
 *   <el-form-item label="昵称" prop="nickname">...</el-form-item>
 * </FormDialog>
 * ```
 *
 * ⚠️ onConfirm 用 **prop 回调**而非 `@confirm` emit：emit() 返回 void，
 * 组件拿不到调用方 Promise 的 reject，失败时无法保持弹窗打开（用户填的表会丢）。
 */
import type { FormRules } from 'element-plus';
import BasicDialog from '@/components/BasicDialog/index.vue';

defineOptions({ name: 'FormDialog' });

interface Props {
  /** 弹窗标题 */
  title?: string;
  /** 桌面端宽度；≤768px 自动压缩为 98%（BasicDialog 行为） */
  width?: string | number;
  /** 显隐双向绑定 */
  modelValue: boolean;
  /**
   * 表单数据对象（el-form 的 `:model`）。
   * 必传：不传则表单校验规则无法关联字段，`validate()` 会全部通过。
   */
  form?: Record<string, unknown>;
  /** 校验规则（el-form 的 `:rules`），直接复用调用方现有的 rules 对象 */
  rules?: FormRules;
  /** 表单 label 宽度 */
  labelWidth?: string;
  /**
   * 确定按钮回调：调用方做实际校验与提交。
   * - 返回 Promise：reject 时弹窗**保持打开**（便于用户修正后重试）；
   *   resolve 时组件自动关闭弹窗（除非传 auto-close=false）。
   * - 同步 throw 同理。
   */
  onConfirm?: () => Promise<void> | void;
  /** 提交成功后是否自动关闭（默认 true）；异步任务类场景可设 false */
  autoClose?: boolean;
  /** 确定按钮文案 */
  confirmText?: string;
  /** 是否显示取消/确定 footer */
  showFooter?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  width: '560px',
  form: undefined,
  rules: undefined,
  labelWidth: '90px',
  onConfirm: undefined,
  autoClose: true,
  confirmText: '确定',
  showFooter: true,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  /** 每次打开/关闭时触发（调用方可在此重置表单） */
  (e: 'open'): void;
  (e: 'close'): void;
}>();

/** 表单实例：经 ref 透传给调用方的 <el-form>。 */
const formRef = ref<{ validate: () => Promise<boolean>; clearValidate: () => void } | null>(null);

/** 提交中：按钮 loading + 防连点。 */
const submitting = ref(false);

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      emit('open');
      // 打开时清掉上次的校验残留（红框在用户没动过的字段上会引起困惑）
      nextTick(() => formRef.value?.clearValidate());
    } else {
      emit('close');
    }
  },
);

/**
 * 确定：统一处理「校验 → loading → 提交 → 关/不关」。
 * 校验失败或提交 reject 都不关弹窗；仅 resolve 且 autoClose 时关闭。
 */
async function handleConfirm(): Promise<void> {
  if (submitting.value) {
    return;
  }
  if (!formRef.value) {
    return;
  }
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }
  if (!props.onConfirm) {
    return;
  }
  submitting.value = true;
  try {
    await props.onConfirm();
    if (props.autoClose) {
      emit('update:modelValue', false);
    }
  } catch {
    // 提交失败：保持弹窗打开，错误提示由调用方处理（统一异常拦截已提示）
  } finally {
    submitting.value = false;
  }
}

/**
 * 暴露表单方法给调用方：调用方的 `ref` 拿到的是 FormDialog 实例而非 el-form，
 * 需要自己调 clearValidate() 的场景（如打开时清掉上次校验残留）会静默失效，故显式透传。
 */
defineExpose({ validate: () => formRef.value?.validate(), clearValidate: () => formRef.value?.clearValidate() });
</script>

<template>
  <BasicDialog
    :model-value="modelValue"
    :title="title"
    :width="width"
    :confirm-loading="submitting"
    :confirm-text="confirmText"
    :show-footer="showFooter"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="handleConfirm"
  >
    <!--
      :model 与 :rules 由 props 传入（不能放在 $attrs：调用方若再传一份 model/rules 会冲突）。
      slot 内只放 el-form-item——不要再套一层 el-form，双层表单会让校验规则失效。
    -->
    <el-form ref="formRef" v-bind="$attrs" :model="form" :rules="rules" :label-width="labelWidth">
      <slot />
    </el-form>
  </BasicDialog>
</template>
