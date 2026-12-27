<script setup lang="ts">
import { useResponsiveSize } from '@/composables/useResponsiveSize';
import IconGrid from './IconGrid.vue';

defineOptions({ name: 'IconPicker' });
const model = defineModel<string>();
const visible = ref(false);
const { size: popoverWidth } = useResponsiveSize(360, '92%');
function select(value: string) {
  model.value = value;
  visible.value = false;
}
</script>

<template>
  <el-popover v-model:visible="visible" placement="bottom-start" :width="popoverWidth" trigger="click">
    <template #reference>
      <el-input :model-value="model" placeholder="点击选择图标" readonly>
        <template #prefix><i v-if="model" :class="'bi bi-' + model" /></template>
        <template v-if="model" #suffix>
          <button class="cursor-pointer bg-transparent" aria-label="清空图标" type="button" @click.stop="select('')">
            <i class="bi bi-x-circle" />
          </button>
        </template>
      </el-input>
    </template>
    <IconGrid v-if="visible" :model-value="model" @update:model-value="select" />
  </el-popover>
</template>
