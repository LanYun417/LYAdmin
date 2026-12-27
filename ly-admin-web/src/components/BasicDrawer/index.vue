<script setup lang="ts">
/** 侧边抽屉。窄于指定宽度时铺满可用空间，默认不显示操作栏。 */
defineOptions({ name: 'BasicDrawer', inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    title?: string;
    size?: number;
    showFooter?: boolean;
    confirmLoading?: boolean;
    confirmDisabled?: boolean;
    confirmText?: string;
    cancelText?: string;
  }>(),
  { size: 560, confirmText: '确定', cancelText: '取消' },
);
const visible = defineModel<boolean>({ required: true });
const emit = defineEmits<{ confirm: [] }>();
const { width } = useWindowSize();
const drawerSize = computed(() => (width.value <= props.size ? '100%' : props.size + 'px'));
</script>

<template>
  <el-drawer v-model="visible" :title="title" :size="drawerSize" :close-on-click-modal="false" v-bind="$attrs">
    <template v-if="$slots.header" #header="scope"><slot name="header" v-bind="scope" /></template>
    <slot />
    <template v-if="$slots.footer || showFooter" #footer>
      <slot name="footer">
        <el-button @click="visible = false">{{ cancelText }}</el-button>
        <el-button type="primary" :loading="confirmLoading" :disabled="confirmDisabled" @click="emit('confirm')">{{
          confirmText
        }}</el-button>
      </slot>
    </template>
  </el-drawer>
</template>
