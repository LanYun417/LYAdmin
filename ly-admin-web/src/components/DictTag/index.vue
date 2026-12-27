<script setup lang="ts">
/**
 * 字典标签组件（表格/详情里把字典「值」渲染成「标签」）。
 *
 * 解决的问题：项目里 92 处 el-tag，其中把字典值渲染成标签的写法在每个页面重复：
 * ```vue
 * <el-tag size="small">{{ labelOf(row.sex) }}</el-tag>
 * ```
 * 有了本组件后一行即可，且统一了「未命中字典时原样显示值」的口径
 * （便于排查「字典没维护却已经在用」的数据问题）。
 *
 * 用法：
 * ```vue
 * <DictTag dict-type="sys_user_sex" :value="row.sex" />
 * <DictTag dict-type="sys_common_status" :value="row.status" />
 * <DictTag :value="row.level" type="warning" />   <!-- 不用字典，直接着色 -->
 * ```
 */
import { useDictOptions, type DictOptionsProps } from '@/composables/useDictOptions';

defineOptions({ name: 'DictTag' });

interface Props extends DictOptionsProps {
  /** 字典值（数字/字符串均可，内部统一转字符串比对） */
  value?: unknown;
  /**
   * 标签色调。传了就以传入为准；不传则：
   * - 有字典 → 用组件内置的稳定配色（同值同色，刷新不变）；
   * - 无字典 → primary。
   */
  type?: 'success' | 'warning' | 'danger' | 'info' | 'primary';
  /** 标签尺寸 */
  size?: 'large' | 'default' | 'small';
  /** 是否禁用描边样式 */
  plain?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  dictType: '',
  value: undefined,
  type: undefined,
  size: 'small',
  plain: false,
});

/** 仅当传了 dictType 才拉字典（避免给纯着色场景多发一次请求）。 */
const { items } = useDictOptions(props);

/** 展示文本：字典命中用标签，否则原样显示值（排查未维护字典的依据）。 */
const text = computed(() => {
  const raw = props.value === null || props.value === undefined ? '' : String(props.value);
  if (!raw) {
    return '-';
  }
  return items.value.find((option) => String(option.value) === raw)?.label ?? raw;
});

/** 稳定配色：按字符串哈希取色，保证同一值在任何页面/刷新后颜色一致。 */
const AUTO_TYPES = ['primary', 'success', 'info', 'warning', 'danger'] as const;

const autoType = computed(() => {
  const raw = String(props.value ?? '');
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return AUTO_TYPES[Math.abs(hash) % AUTO_TYPES.length];
});

const tagType = computed(() => {
  if (props.type) return props.type;
  if (props.dictType === 'sys_common_status') {
    if (String(props.value) === '1') return 'success';
    if (String(props.value) === '0') return 'info';
  }
  return props.dictType || props.options ? autoType.value : 'primary';
});

/** 字典尚未加载完成时不闪烁：有值但字典为空时先按原文展示。 */
const isEmptyDict = computed(() => (props.dictType || props.options) && items.value.length === 0);
</script>

<template>
  <el-tag
    :type="tagType"
    :size="size"
    :plain="plain"
    :title="isEmptyDict ? '该字典暂无数据（或未维护），显示原始值' : ''"
  >
    {{ text }}
  </el-tag>
</template>
