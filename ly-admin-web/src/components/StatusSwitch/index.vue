<script setup lang="ts">
/**
 * 状态开关组件（el-switch 的语义化封装）。
 *
 * 解决的问题：项目里 11 处状态开关，每处都在重复同一套样板：
 * 点击 → 弹确认框 → 调接口 → 失败要回滚视觉状态（否则开关显示与库内不一致）。
 * 漏了任一步就是 bug（用户/page 等处此前都专门写了回滚逻辑）。
 *
 * 本组件把整套收敛为「传一个 alreadyChecked 的 onChange 回调」：
 * ```vue
 * <StatusSwitch :model-value="row.status === 1" :on-change="(v) => onToggle(row, v)" />
 * ```
 *
 * ⚠️ onChange 必须是 **prop 回调**而不是 `@change` emit：Vue 3 的 `emit()`
 * 返回 void，组件拿不到调用方 Promise 的 resolve/reject，回滚与防连点都会失效。
 *
 * 已内建的行为：
 * - 切换前弹二次确认（可关闭/可自定义文案），取消则开关自动回到原状态；
 * - 请求进行中禁用开关并显示 loading；
 * - 请求失败自动回滚到切换前的状态，错误提示由调用方的 catch 自理
 *   （或传 failMessage 让组件统一提示）。
 */
import { ElMessage, ElMessageBox } from '@/utils/element';

defineOptions({ name: 'StatusSwitch', inheritAttrs: false });

interface Props {
  /** 当前是否开启（受控）：调用方传 `row.status === 1` 这类派生值 */
  modelValue: boolean;
  /** 开关禁用（如「超级管理员不可禁用」的行） */
  disabled?: boolean;
  /** 确认框标题 */
  confirmTitle?: string;
  /** 目标名称。确认文案支持 {action} 与 {name}。 */
  name?: string;
  confirmMessage?: string;
  /** 是否跳过确认（用于低风险开关） */
  skipConfirm?: boolean;
  /** 失败时的统一提示文案；不传则不提示（调用方自行处理） */
  failMessage?: string;
  /** el-switch 原生透传的其它属性 */
  loading?: boolean;
  /**
   * 切换确认后的回调（此时开关已乐观置为新值）。
   * 返回 Promise：resolve 视为成功；reject 时组件自动回滚并按 failMessage 提示。
   * 同步函数同样支持（此时无回滚可言，等价直接成功）。
   */
  onChange?: (value: boolean) => Promise<void> | void;
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  confirmTitle: '提示',
  name: '',
  confirmMessage: '',
  skipConfirm: false,
  failMessage: '',
  loading: false,
  onChange: undefined,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
}>();

/** 内部请求态：接口未返回前禁用交互，防止连点。 */
const pending = ref(false);

/**
 * 切换入口：先确认，再乐观更新，失败回滚。
 *
 * 回滚值必须用「切换前」的 props 值而不是缓存值——受控组件下 props 才是真相，
 * 连续快速切换时缓存会读到中间态。
 */
/**
 * el-switch 的 change 签名是 `(val: string | number | boolean)`（Element Plus 类型如此），
 * 这里收窄为 boolean：非布尔值对「状态开关」无语义，直接按原值取反处理会引入歧义，
 * 故统一 toBoolean 化后进入后续流程。
 */
async function handleChange(raw: string | number | boolean): Promise<void> {
  const next = raw === true || raw === 'true' || raw === 1;
  return applyChange(next);
}
let disposed = false;
onBeforeUnmount(() => {
  disposed = true;
});

async function applyChange(next: boolean): Promise<void> {
  if (pending.value || props.disabled || props.loading) {
    return;
  }
  const { name, onChange } = props;
  const previous = props.modelValue;
  const action = next ? '启用' : '禁用';

  pending.value = true;
  if (!props.skipConfirm) {
    try {
      const template = props.confirmMessage || (name ? '确定要{action}「{name}」吗？' : '确定要{action}吗？');
      const message = template.replaceAll('{action}', action).replaceAll('{name}', () => name);
      await ElMessageBox.confirm(message, props.confirmTitle, { type: 'warning' });
    } catch {
      // 取消：恢复原状（受控组件下视觉随 props，但 el-switch 内部已翻，
      // 显式回发一次 update 保证它立刻回到原状态）
      pending.value = false;
      if (!disposed && name === props.name && previous === props.modelValue) emit('update:modelValue', previous);
      return;
    }
  }

  if (disposed || name !== props.name || props.disabled || props.loading || previous !== props.modelValue) {
    pending.value = false;
    return;
  }
  // 乐观更新：让用户立刻看到反馈
  emit('update:modelValue', next);
  try {
    await onChange?.(next);
  } catch (error) {
    if (disposed || name !== props.name) return;
    // 失败回滚到切换前
    emit('update:modelValue', previous);
    if (props.failMessage) {
      ElMessage.error(props.failMessage);
    } else if (error instanceof Error && error.message) {
      ElMessage.error(error.message);
    }
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <el-switch
    :model-value="modelValue"
    :disabled="disabled || pending || loading"
    :loading="loading || pending"
    v-bind="$attrs"
    @change="handleChange"
  />
</template>
