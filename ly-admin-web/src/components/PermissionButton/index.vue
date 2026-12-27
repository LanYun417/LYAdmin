<script setup lang="ts">
/** 负责界面权限与异步防重入。接口仍须按相同权限码鉴权。 */
import { hasPermission } from '@/utils/permission';

defineOptions({ name: 'PermissionButton', inheritAttrs: false });
const props = defineProps<{
  permission: string | string[];
  disabled?: boolean;
  loading?: boolean;
  action?: () => void | Promise<void>;
}>();
const emit = defineEmits<{ click: [event: MouseEvent]; done: []; error: [reason: unknown] }>();
const allowed = computed(() => hasPermission([props.permission].flat().filter((code) => code?.trim())));
const pending = ref(false);

async function run(event: MouseEvent) {
  if (!allowed.value || props.disabled || props.loading || pending.value) return;
  pending.value = true;
  try {
    emit('click', event);
    if (!props.action) return;
    await props.action();
    emit('done');
  } catch (reason) {
    emit('error', reason);
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <el-button v-if="allowed" v-bind="$attrs" :loading="pending || loading" :disabled="disabled" @click="run">
    <template v-if="$slots.icon" #icon><slot name="icon" /></template>
    <slot />
  </el-button>
</template>
