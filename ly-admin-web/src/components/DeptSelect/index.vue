<script setup lang="ts">
import { getDeptTreeApi } from '@/api/dept';
import type { DeptNode } from '@/types/api';
import { useOptionList } from '@/composables/useOptionList';

defineOptions({ name: 'DeptSelect' });
const props = defineProps<{
  data?: DeptNode[];
  /** 历史数据查询可允许选择已停用部门。 */
  allowDisabled?: boolean;
}>();
const model = defineModel<number | number[] | null>();
const { options, loading, reload, failed } = useOptionList(() => props.data, getDeptTreeApi);
const fields = {
  label: 'deptName',
  children: 'children',
  disabled: (node: Record<string, unknown>) => !props.allowDisabled && node.status === 0,
};
defineExpose({ reload });
</script>

<template>
  <el-tree-select
    v-model="model"
    :data="options"
    :props="fields"
    :loading="loading"
    node-key="id"
    filterable
    check-strictly
    :render-after-expand="false"
    clearable
    placeholder="请选择部门或岗位"
    class="w-full"
  >
    <template v-if="failed" #empty
      ><el-button link type="primary" @click="reload">加载失败，点击重试</el-button></template
    >
  </el-tree-select>
</template>
