<script setup lang="ts">
import { getAllRolesApi } from '@/api/role';
import { useOptionList } from '@/composables/useOptionList';
import type { RoleBrief } from '@/types/api';

defineOptions({ name: 'RoleSelect' });
const props = defineProps<{ options?: RoleBrief[] }>();
const model = defineModel<number | number[]>();
const { options, loading, reload, failed } = useOptionList(() => props.options, getAllRolesApi);
defineExpose({ reload });
</script>

<template>
  <el-select v-model="model" filterable :loading="loading" placeholder="请选择角色" class="w-full">
    <el-option
      v-for="role in options"
      :key="role.id"
      :value="role.id"
      :label="role.roleName"
      :disabled="role.status === 0 || role.roleCode === 'tenant_admin'"
    />
    <template v-if="failed" #empty
      ><el-button link type="primary" @click="reload">加载失败，点击重试</el-button></template
    >
  </el-select>
</template>
