<script setup lang="ts">
/**
 * DetailPanel 详情页骨架（el-descriptions 的语义化封装）。
 * 模块职责：把后台系统里最高频的「详情页」收敛成结构化配置——
 * 分区标题、字段复制、标签着色、JSON 折叠、长文本换行，逐项可配。
 *
 * 与裸 el-descriptions 的差别：字段描述从「堆一排 Item」变成「声明数据」，
 * 分区 / 复制 / 折叠这些每个详情页都要写一遍的样板由组件承担。
 */
import DetailField from './DetailField.vue';

defineOptions({ name: 'DetailPanel' });

/** 单个字段配置。 */
export interface DetailFieldConfig {
  /** 字段键 */
  key: string;
  /** 字段标签 */
  label: string;
  /** 字段值 */
  value?: unknown;
  /** 占列数（1-3，默认 1） */
  span?: 1 | 2 | 3;
  /** 渲染类型：text 普通 / tag 标签 / copy 可复制 / date 时间 / json 折叠 / empty 占位 */
  type?: 'text' | 'tag' | 'copy' | 'date' | 'json';
  /** tag 类型（type=tag 时生效） */
  tagType?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  /** date 格式化函数（type=date 时传入，避免组件依赖具体日期库） */
  format?: (value: unknown) => string;
  /** 空值占位文案，默认 '-' */
  placeholder?: string;
}

/** 分区配置。 */
export interface DetailSection {
  /** 分区标题 */
  title?: string;
  /** 分区描述 */
  description?: string;
  /** 分区字段 */
  fields: DetailFieldConfig[];
}

interface Props {
  /** 分区列表 */
  sections: DetailSection[];
  /** 每行列数 */
  column?: 1 | 2 | 3;
  /** 边框 */
  border?: boolean;
  /** 是否显示分区标题行（单分区时可关掉） */
  showSectionTitle?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  column: 3,
  border: true,
  showSectionTitle: true,
});
const panel = ref<HTMLElement>();
const { width } = useElementSize(panel);
const columns = computed(() =>
  Math.min(props.column, !width.value || width.value >= 780 ? 3 : width.value >= 520 ? 2 : 1),
);
</script>

<template>
  <div ref="panel" class="detail-panel">
    <section v-for="(section, index) in sections" :key="index" class="detail-panel__section">
      <!-- 分区标题（仅多分区或显式要求时展示） -->
      <div v-if="showSectionTitle && section.title" class="detail-panel__header">
        <span class="detail-panel__title">{{ section.title }}</span>
        <span v-if="section.description" class="detail-panel__description">{{ section.description }}</span>
      </div>

      <el-descriptions :column="columns" :border="border" size="default">
        <el-descriptions-item
          v-for="field in section.fields"
          :key="field.key"
          :label="field.label"
          :span="Math.min(field.span ?? 1, columns)"
        >
          <DetailField :field="field" />
        </el-descriptions-item>
      </el-descriptions>
    </section>
  </div>
</template>

<style scoped>
.detail-panel :deep(.el-descriptions__cell) {
  overflow-wrap: anywhere;
}

.detail-panel__section + .detail-panel__section {
  margin-top: 20px;
}

.detail-panel__header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
  margin-bottom: 12px;
}

.detail-panel__title {
  position: relative;
  padding-left: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

/* 标题左侧竖线（比纯加粗更有分区感） */
.detail-panel__title::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 14px;
  content: '';
  background: var(--el-color-primary);
  border-radius: 2px;
  transform: translateY(-50%);
}

.detail-panel__description {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
