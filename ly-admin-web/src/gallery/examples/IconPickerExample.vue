<script setup lang="ts">
import IconPicker from '@/components/IconPicker/index.vue';
import CopyText from '@/components/CopyText/index.vue';
const name = ref('grid-1x2');
</script>
<template>
  <div class="max-w-sm">
    <IconPicker v-model="name" />
    <div v-if="name" class="mt-4 flex items-center gap-4">
      <i class="text-3xl text-primary" :class="'bi bi-' + name" aria-hidden="true" />
      <CopyText :text="'bi bi-' + name" />
    </div>
  </div>
</template>
