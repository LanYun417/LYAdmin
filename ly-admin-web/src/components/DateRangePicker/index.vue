<script setup lang="ts">
/**
 * 时间范围选择器（el-date-picker datetimerange 的语义化封装）。
 *
 * 解决的问题：项目里 7 处时间范围筛选，每处都要重写「快捷选项 + 清空 + 与查询参数绑定」。
 * 本组件统一这三件事，并与 useTable 的查询参数直接对接（v-model 绑定数组）。
 *
 * ```vue
 * <DateRangePicker v-model="query.timeRange" />
 * ```
 * query.timeRange 为 `[start, end]` 或 `[]`（未选），调用方提交时自行拆成 startTime/endTime。
 */
import type { DateRangeShortcut } from '@/types/api';

defineOptions({ name: 'DateRangePicker' });

interface Props {
  /** [开始, 结束]；未选时为空数组 */
  modelValue: string[];
  /** 占位文案 */
  placeholder?: string;
  /** 快捷选项（默认 今天/最近7天/最近30天） */
  shortcuts?: DateRangeShortcut[];
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: '时间范围',
  shortcuts: undefined,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
}>();

/** 默认快捷选项：今天、昨天、最近 7 天、最近 30 天。 */
const defaultShortcuts: DateRangeShortcut[] = [
  { text: '今天', value: () => [startOfDay(0), endOfDay(0)] },
  { text: '昨天', value: () => [startOfDay(-1), endOfDay(-1)] },
  { text: '最近 7 天', value: () => [startOfDay(-6), endOfDay(0)] },
  { text: '最近 30 天', value: () => [startOfDay(-29), endOfDay(0)] },
];

const rangeShortcuts = computed(() => props.shortcuts ?? defaultShortcuts);

const value = computed<string[]>({
  get: () => props.modelValue ?? [],
  set: (next) => emit('update:modelValue', next ?? []),
});

/** 当天 00:00:00。 */
function startOfDay(offsetDays: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** 当天 23:59:59。 */
function endOfDay(offsetDays: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(23, 59, 59, 999);
  return d;
}
</script>

<template>
  <el-date-picker
    v-model="value"
    type="datetimerange"
    range-separator="~"
    :start-placeholder="placeholder"
    :end-placeholder="placeholder"
    :shortcuts="rangeShortcuts"
    value-format="YYYY-MM-DDTHH:mm:ss"
    style="width: min(340px, 100%); max-width: 100%"
    v-bind="$attrs"
  />
</template>
