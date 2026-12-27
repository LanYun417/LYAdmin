<script setup lang="ts">
import BasicDialog from '@/components/BasicDialog/index.vue';
import ImportPanel from './ImportPanel.vue';
import type { ImportOptions, ImportReport } from './types';

defineOptions({ name: 'ImportDialog' });
defineProps<ImportOptions & { title?: string }>();
const visible = defineModel<boolean>({ required: true });
const busy = ref(false);
const emit = defineEmits<{ imported: [report: ImportReport] }>();
watch(visible, () => {
  busy.value = false;
});
</script>

<template>
  <BasicDialog
    v-model="visible"
    :title="title || '批量导入'"
    width="680px"
    :show-footer="false"
    :show-close="!busy"
    :close-on-press-escape="!busy"
    destroy-on-close
  >
    <ImportPanel
      v-if="visible"
      :request="request"
      :extensions="extensions"
      :max-size="maxSize"
      :download-template="downloadTemplate"
      :column-label="columnLabel"
      @update:submitting="busy = $event"
      @imported="emit('imported', $event)"
    >
      <slot />
    </ImportPanel>
  </BasicDialog>
</template>
