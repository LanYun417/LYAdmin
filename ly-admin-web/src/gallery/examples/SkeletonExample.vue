<script setup lang="ts">
import Skeleton from '@/components/feedback/Skeleton/index.vue';
const skeletonPresets = ['text', 'title', 'table', 'image'] as const;
const activePreset = ref<(typeof skeletonPresets)[number]>('table');
const skeletonAnimated = ref(true);
</script>
<template>
  <div class="min-w-0">
    <div class="mb-3 flex flex-wrap gap-2">
      <el-button
        v-for="p in skeletonPresets"
        :key="p"
        size="small"
        :type="activePreset === p ? 'primary' : ''"
        @click="activePreset = p"
      >
        {{ p }}
      </el-button>
      <el-switch v-model="skeletonAnimated" active-text="动画" />
    </div>
    <el-card shadow="never">
      <Skeleton :preset="activePreset" :rows="4" :animated="skeletonAnimated" />
    </el-card>
  </div>
</template>
