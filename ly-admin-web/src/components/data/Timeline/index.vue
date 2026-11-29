<script setup lang="ts">
/**
 * Timeline 时间线（el-timeline 的语义化封装）。
 * 模块职责：流程 / 操作记录的纵向时间轴。封装点：状态着色（完成/进行中/
 * 失败/未开始）、相对时间 desc、自定义图标——每个详情页手写时都要重复这些。
 *
 * 典型场景：操作日志的「变更留痕」、订单流程、审批流。
 */
import { relativeTime } from '@/utils/relative-time';

defineOptions({ name: 'Timeline' });

/** 单个节点。 */
export interface TimelineNode {
  /** 节点唯一键 */
  key: string | number;
  /** 标题 */
  title: string;
  /** 描述 */
  description?: string;
  /** 时间（已格式化文本或 Date/时间串） */
  time?: string;
  /** 时间展示：raw 原文 / relative 相对（刚刚 / N 分钟前 / ...） */
  timeFormat?: 'raw' | 'relative';
  /** 节点状态：done 完成 / active 进行中 / error 失败 / pending 未开始 */
  status?: 'done' | 'active' | 'error' | 'pending';
  /** 自定义图标（覆盖状态默认） */
  icon?: string;
  /** 节点颜色（覆盖状态默认色） */
  color?: string;
}

interface Props {
  /** 节点列表（自上而下顺序即展示顺序，组件不重排） */
  nodes: TimelineNode[];
}

withDefaults(defineProps<Props>(), {});
</script>

<template>
  <el-timeline>
    <el-timeline-item
      v-for="node in nodes"
      :key="node.key"
      :type="
        node.status === 'error'
          ? 'danger'
          : node.status === 'active'
            ? 'primary'
            : node.status === 'pending'
              ? 'info'
              : 'success'
      "
      :icon="node.icon"
      :color="node.color"
      :hollow="node.status === 'pending'"
      size="normal"
    >
      <div class="timeline-item">
        <div class="timeline-item__head">
          <span class="timeline-item__title">{{ node.title }}</span>
          <span v-if="node.time" class="timeline-item__time">
            {{ node.timeFormat === 'relative' ? relativeTime(node.time) : node.time }}
          </span>
        </div>
        <div v-if="node.description" class="timeline-item__desc">{{ node.description }}</div>
      </div>
    </el-timeline-item>
  </el-timeline>
</template>

<style scoped>
.timeline-item__head {
  display: flex;
  gap: 12px;
  align-items: baseline;
  justify-content: space-between;
}

.timeline-item__title {
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.timeline-item__time {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.timeline-item__desc {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
</style>
