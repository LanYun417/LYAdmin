<script setup lang="ts">
import DeptSelect from '@/components/DeptSelect/index.vue';
import RoleSelect from '@/components/RoleSelect/index.vue';
import UserSelect from '@/components/UserSelect/index.vue';
import type { DeptNode } from '@/types/api';

const base = { sort: 1, status: 1, leader: null, email: null, phone: null };
const depts: DeptNode[] = [
  {
    ...base,
    id: 1,
    parentId: 0,
    deptType: 1,
    deptName: '设计部',
    children: [
      { ...base, id: 2, parentId: 1, deptType: 2, deptName: '视觉设计' },
      { ...base, id: 3, parentId: 1, deptType: 2, deptName: '交互设计' },
    ],
  },
];
const roles = [
  { id: 11, roleName: '编辑', roleCode: 'editor' },
  { id: 12, roleName: '审核', roleCode: 'reviewer' },
];
const members = [
  { id: 22, username: 'lin', nickname: '林悦' },
  { id: 23, username: 'chen', nickname: '陈曦' },
];
const dept = ref(2);
const roleIds = ref([11]);
const user = ref(22);
</script>
<template>
  <el-form label-position="top" class="max-w-xl">
    <el-form-item label="部门或岗位"><DeptSelect v-model="dept" :data="depts" /></el-form-item>
    <el-form-item label="角色"><RoleSelect v-model="roleIds" multiple :options="roles" /></el-form-item>
    <el-form-item label="负责人"><UserSelect v-model="user" :options="members" /></el-form-item>
    <code>deptId = {{ dept }}, roleIds = {{ roleIds }}, userId = {{ user }}</code>
  </el-form>
</template>
