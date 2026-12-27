<script setup lang="ts">
/**
 * 危险操作确认按钮（删除/停用等）。
 *
 * 解决的问题：项目里 24 个「操作」列，大半是「按钮 + ElMessageBox.confirm + 调接口 + 刷新」
 * 这一套，其中确认弹窗与 loading 防连点到处重写，且易漏。
 *
 * ```vue
 * <ConfirmButton :on-confirm="(v) => deleteUser(row.id)" />
 * <ConfirmButton text="删除" type="danger" :disabled="row.isSuperAdmin" @done="getList()" />
 * ```
 *
 * - 点击先弹确认（文案含目标名，取消则什么都不发生）；
 * - 确认后进入 loading，防连点；
 * - onConfirm resolve 后 emit done（调用方在此刷新列表）；
 * - reject 时按钮恢复，提示由调用方/全局拦截处理。
 */
import { ElMessageBox } from '@/utils/element';

defineOptions({ name: 'ConfirmButton' });

interface Props {
  /** 按钮文案 */
  text?: string;
  /** 按钮类型 */
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** 是否禁用 */
  disabled?: boolean;
  /** 尺寸 */
  size?: 'large' | 'default' | 'small';
  /** link 样式（表格操作列里的按钮惯用） */
  link?: boolean;
  /** 确认框标题 */
  title?: string;
  /**
   * 确认框正文。支持 `{name}` 占位符（用 name prop 传入目标名称），
   * 让用户明确知道自己在删哪一条——避免「删错行」类客诉。
   */
  message?: string;
  /** 目标名称（用于 message 占位符与不传 message 时的默认文案） */
  name?: string;
  /** 是否跳过确认（低风险操作） */
  skipConfirm?: boolean;
  /** 确认回调：resolve 表示成功并 emit done；reject 表示失败 */
  onConfirm?: () => Promise<void> | void;
}

const props = withDefaults(defineProps<Props>(), {
  text: '删除',
  type: 'danger',
  disabled: false,
  size: undefined,
  link: false,
  title: '提示',
  message: '',
  name: '',
  skipConfirm: false,
  onConfirm: undefined,
});

const emit = defineEmits<{
  (e: 'done'): void;
}>();

const pending = ref(false);

/** 默认文案：带上目标名（若有），否则用按钮文案兜底。 */
const confirmText = computed(() => {
  const base = props.message || `确定${props.text}吗？此操作不可恢复。`;
  return props.name ? base.replace('{name}', props.name) : base;
});

let disposed = false;
onBeforeUnmount(() => {
  disposed = true;
});

async function handleClick(): Promise<void> {
  if (pending.value || props.disabled) {
    return;
  }
  pending.value = true;
  try {
    if (!props.skipConfirm) {
      await ElMessageBox.confirm(confirmText.value, props.title, { type: 'warning' });
    }
    if (props.disabled || disposed) return;
    await props.onConfirm?.();
    emit('done');
  } catch {
    // 失败：恢复按钮，提示由调用方或全局拦截处理
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <el-button
    v-bind="$attrs"
    :type="type"
    :size="size"
    :link="link"
    :disabled="disabled || pending"
    :loading="pending"
    @click="handleClick"
  >
    {{ text }}
  </el-button>
</template>
