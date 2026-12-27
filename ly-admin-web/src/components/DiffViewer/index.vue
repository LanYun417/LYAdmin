<script setup lang="ts">
import { snapshotRows, type Snapshot } from './diff';

defineOptions({ name: 'DiffViewer' });
const props = defineProps<{ diff?: Snapshot; before?: Snapshot; after?: Snapshot }>();
const rows = computed(() => snapshotRows(props.diff, props.before, props.after));
</script>
<template>
  <el-table :data="rows" empty-text="暂无变更" max-height="360" border size="small">
    <el-table-column prop="field" label="字段" width="128" />
    <el-table-column label="变更前" min-width="150">
      <template #default="{ row }">
        <span :class="row.changed ? 'text-danger' : ''">{{ row.before }}</span>
      </template>
    </el-table-column>
    <el-table-column label="变更后" min-width="150">
      <template #default="{ row }">
        <span :class="row.changed ? 'text-success font-medium' : ''">{{ row.after }}</span>
      </template>
    </el-table-column>
  </el-table>
</template>
