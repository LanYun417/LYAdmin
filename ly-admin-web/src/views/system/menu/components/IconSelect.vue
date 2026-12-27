<script setup lang="ts">
import IconGrid from '@/components/IconPicker/IconGrid.vue';
import BasicDialog from '@/components/BasicDialog/index.vue';

defineOptions({ name: 'IconSelect' });
const model = defineModel<string>();
const visible = ref(false);
function select(value: string) {
  model.value = value;
  visible.value = false;
}
</script>

<template>
  <div class="icon-select flex min-w-0 items-center gap-2">
    <el-input :model-value="model" placeholder="请选择图标" readonly class="min-w-0">
      <template #prefix><i v-if="model" :class="'bi bi-' + model" /></template>
    </el-input>
    <el-button @click="visible = true">选择图标</el-button>
    <BasicDialog v-model="visible" title="选择图标" width="620px" :show-footer="false" append-to-body>
      <IconGrid v-if="visible" :model-value="model" :height="360" @update:model-value="select" />
    </BasicDialog>
  </div>
</template>
