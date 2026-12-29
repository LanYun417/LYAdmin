<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { NameValue } from '@/types/api';
const { t } = useI18n();
const props = defineProps<{ data: NameValue[]; top?: number }>();
const items = computed(() =>
  props.top ? [...props.data].sort((a, b) => b.value - a.value).slice(0, props.top) : props.data,
);
const total = computed(() => props.data.reduce((sum, v) => sum + v.value, 0));
const max = computed(() => items.value.reduce((n, v) => Math.max(n, v.value), 1));
</script>

<template>
  <div v-if="!items.length" class="flex-center h-75 text-muted">{{ t('common.empty') }}</div>
  <div v-else class="h-75 overflow-auto text-sm">
    <p v-if="top" class="mb-2 text-muted">{{ t('common.total', { count: total }) }}</p>
    <div v-for="(item, i) in items" :key="i" class="py-2">
      <div class="mb-1 flex justify-between gap-2">
        <span class="truncate text-ink-regular" :title="item.name">{{ item.name }}</span>
        <span class="shrink-0 tabular-nums"
          >{{ item.value
          }}<span v-if="top" class="ml-2 text-muted"
            >{{ total ? ((100 * item.value) / total).toFixed(1) : 0 }}%</span
          ></span
        >
      </div>
      <div class="h-1.5 overflow-hidden rounded-full bg-fill-light">
        <div class="h-full rounded-full bg-primary" :style="{ width: (100 * item.value) / max + '%' }" />
      </div>
    </div>
  </div>
</template>
