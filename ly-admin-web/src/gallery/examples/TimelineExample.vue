<script setup lang="ts">
import Timeline from '@/components/data/Timeline/index.vue';
import type { TimelineNode } from '@/components/data/Timeline/index.vue';
const timelineNodes = ref<TimelineNode[]>([
  {
    key: 1,
    title: '创建任务',
    status: 'done',
    time: '2026-11-20T09:00:00',
    description: '由 admin 创建，类型：data.import',
  },
  {
    key: 2,
    title: '开始处理',
    status: 'done',
    time: new Date(Date.now() - 3_600_000).toISOString(),
    timeFormat: 'relative' as const,
    description: '实例 node-1 领取',
  },
  {
    key: 3,
    title: '执行失败，进入退避重试',
    status: 'error',
    time: new Date(Date.now() - 1_800_000).toISOString(),
    timeFormat: 'relative' as const,
    description: '连接超时，60s 后第 2 次尝试',
  },
  {
    key: 4,
    title: '重试成功',
    status: 'active',
    time: new Date(Date.now() - 120_000).toISOString(),
    timeFormat: 'relative' as const,
  },
  { key: 5, title: '等待归档', status: 'pending' },
]);
</script>
<template>
  <div class="min-w-0">
    <Timeline :nodes="timelineNodes" />
  </div>
</template>
