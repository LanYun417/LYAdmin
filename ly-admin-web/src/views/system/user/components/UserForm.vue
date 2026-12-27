<script setup lang="ts">
/** 用户新增 / 编辑弹窗。模块职责：维护账号、基础信息、部门与角色，提交后通知父级刷新列表。 */

import { ElMessage } from '@/utils/element';
import type { FormRules } from 'element-plus';
import { createUserApi, getUserDetailApi, updateUserApi } from '@/api/user';
import DeptSelect from '@/components/DeptSelect/index.vue';
import RoleSelect from '@/components/RoleSelect/index.vue';
import DictSelect from '@/components/DictSelect/index.vue';
import DictRadio from '@/components/DictRadio/index.vue';
import FormDialog from '@/components/FormDialog/index.vue';
import { emailRule, passwordRule, phoneRule, usernameRule } from '@/utils/validate';
import type { DeptNode, RoleBrief, UserUpsert } from '@/types/api';

defineOptions({ name: 'UserForm' });

const props = defineProps<{
  /** 弹窗可见性 */
  modelValue: boolean;
  /** 编辑的用户 id（为空表示新增） */
  userId?: number;
  /** 可选角色 */
  roleOptions: RoleBrief[];
  deptTree: DeptNode[];
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'success'): void;
}>();

const loadingDetail = ref(false);
const loadFailed = ref(false);

/**
 * 表单内部数据模型。
 * `deptId` 为 `null` 表示未选择部门（提交时归一为 0，即「未分配」）。
 */
interface UserFormModel extends Omit<UserUpsert, 'deptId' | 'maxDevices'> {
  deptId: number | null;
  /** 单用户登录设备数上限；undefined = 清空（走全局），0 = 不限制 */
  maxDevices?: number;
}

const defaultForm = (): UserFormModel => ({
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  gender: '',
  status: 1,
  roleIds: [],
  deptId: null,
  remark: '',
  maxDevices: undefined,
});

const form = reactive<UserFormModel>(defaultForm());

const isEdit = ref(false);

/** 是否正在编辑超级管理员（编辑超管时禁止改状态，与后端双重校验） */
const editingSuperAdmin = ref(false);

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }, usernameRule],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }, passwordRule],
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  email: [emailRule],
  phone: [phoneRule],
};

/**
 * 是否展示「部门」字段：与部门表单保持一致的交互 —— 无部门可选时不展示该项，
 * 此时用户即为「未分配」状态。
 */
const showDeptField = computed<boolean>(() => props.deptTree.length > 0);

/** 重置表单（校验残留由 FormDialog 在打开时统一清理） */
function resetForm(): void {
  Object.assign(form, defaultForm());
  editingSuperAdmin.value = false;
}

/** 加载用户详情 */
async function loadDetail(id: number, active: () => boolean): Promise<void> {
  const detail = await getUserDetailApi(id);
  if (!active()) return;
  Object.assign(form, {
    username: detail.username,
    password: '',
    nickname: detail.nickname,
    email: detail.email ?? '',
    phone: detail.phone ?? '',
    gender: detail.gender ?? '',
    status: detail.status,
    roleIds: detail.roles?.map((role) => role.id) ?? [],
    // 0（未分配）转为 null，避免下拉把 0 当未知节点显示成 "0"
    deptId: detail.deptId ? detail.deptId : null,
    remark: detail.remark ?? '',
    maxDevices: detail.maxDevices ?? undefined,
  });
  editingSuperAdmin.value = Boolean(detail.isSuperAdmin);
}

watch(
  [() => props.modelValue, () => props.userId],
  async ([visible, id], _, onCleanup) => {
    if (!visible) return;
    resetForm();
    isEdit.value = id !== undefined;
    loadingDetail.value = isEdit.value;
    loadFailed.value = false;
    if (id === undefined) return;
    let active = true;
    onCleanup(() => {
      active = false;
    });
    try {
      await loadDetail(id, () => active);
    } catch {
      if (active) loadFailed.value = true;
    } finally {
      if (active) loadingDetail.value = false;
    }
  },
  { immediate: true },
);

/**
 * 提交：只做业务处理（deptId 归一、编辑时剔账号口令）。
 * 校验 / loading / 防连点 / 成功后关闭由 FormDialog 统一负责。
 */
async function handleSubmit(): Promise<void> {
  if (isEdit.value && props.userId) {
    const { username: _username, password: _password, ...rest } = form;
    // deptId 为 null（清空/未选择）时归一为 0，表示未分配
    await updateUserApi(props.userId, { ...rest, deptId: rest.deptId ?? 0 });
    ElMessage.success('更新成功');
  } else {
    await createUserApi({ ...form, deptId: form.deptId ?? 0 });
    ElMessage.success('新增成功');
  }
  emit('success');
}
</script>

<template>
  <!-- FormDialog 已内置 <el-form>，此处只放 form-item，不要再套一层 el-form -->
  <FormDialog
    :model-value="modelValue"
    :title="isEdit ? '编辑用户' : '新增用户'"
    width="560px"
    label-width="90px"
    :form="form"
    :rules="rules"
    :on-confirm="handleSubmit"
    :confirm-disabled="loadingDetail || loadFailed"
    :disabled="loadingDetail || loadFailed"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-alert v-if="loadFailed" type="error" title="用户详情加载失败，请关闭后重新打开" :closable="false" />
    <!-- 编辑时账号只读，姓名导入的账号无需套用手动新增的规则。 -->
    <el-form-item label="账号" :prop="isEdit ? undefined : 'username'">
      <el-input v-model="form.username" :disabled="isEdit" placeholder="请输入账号" />
    </el-form-item>
    <el-form-item v-if="!isEdit" label="密码" prop="password">
      <el-input v-model="form.password" type="password" show-password placeholder="请输入密码" />
    </el-form-item>
    <el-form-item label="昵称" prop="nickname">
      <el-input v-model="form.nickname" placeholder="请输入昵称" />
    </el-form-item>
    <el-form-item label="邮箱" prop="email">
      <el-input v-model="form.email" placeholder="请输入邮箱" />
    </el-form-item>
    <el-form-item label="手机号" prop="phone">
      <el-input v-model="form.phone" placeholder="请输入手机号" />
    </el-form-item>
    <el-form-item label="性别">
      <DictSelect v-model="form.gender" dict-type="sys_user_sex" placeholder="请选择性别" clearable />
    </el-form-item>
    <el-form-item v-if="showDeptField" label="部门 / 岗位">
      <DeptSelect v-model="form.deptId" :data="deptTree" placeholder="未分配" />
    </el-form-item>
    <el-form-item label="角色">
      <RoleSelect v-model="form.roleIds" :options="roleOptions" multiple />
    </el-form-item>
    <el-form-item label="状态">
      <DictRadio v-model="form.status" dict-type="sys_common_status" :disabled="editingSuperAdmin" />
      <span v-if="editingSuperAdmin" class="ml-2 text-[12px] text-muted">超级管理员不可禁用</span>
    </el-form-item>
    <el-form-item label="设备上限">
      <el-input-number
        v-model="form.maxDevices"
        :min="0"
        :max="99"
        clearable
        placeholder="留空走全局，0=不限制"
        style="width: 100%"
      />
    </el-form-item>
    <el-form-item label="备注">
      <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
    </el-form-item>
  </FormDialog>
</template>
