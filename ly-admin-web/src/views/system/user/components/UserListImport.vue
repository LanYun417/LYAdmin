<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';
import { importUserListApi } from '@/api/user';
import type { DeptNode, RoleBrief, UserImportResult } from '@/types/api';
import { hasRole } from '@/utils/permission';
import { passwordRule } from '@/utils/validate';

const props = defineProps<{ deptTree: DeptNode[]; roleOptions: RoleBrief[] }>();
const emit = defineEmits<{ imported: []; close: [] }>();
const submitting = defineModel<boolean>('submitting', { required: true });

const MAX_USERS = 500;
const formRef = ref<FormInstance>();
const form = reactive({
  userRoster: '',
  deptId: null as number | null,
  roleIds: [] as number[],
  password: '',
});
const report = ref<UserImportResult | null>(null);
const lines = computed(() => form.userRoster.split(/\r\n?|\n/));
const count = computed(() => lines.value.filter((text) => text.trim()).length);
const roles = computed(() =>
  props.roleOptions.filter(
    (role) =>
      role.status !== 0 &&
      role.roleCode !== 'tenant_admin' &&
      (role.roleCode !== 'super_admin' || hasRole('super_admin')),
  ),
);
const rules: FormRules = {
  userRoster: [
    { required: true, whitespace: true, message: '请粘贴姓名，每行一人', trigger: 'blur' },
    { max: 50_000, message: '名单过长，请分批导入', trigger: 'blur' },
  ],
  roleIds: [{ required: true, type: 'array', min: 1, message: '请至少选择一个角色', trigger: 'change' }],
  password: [{ required: true, message: '请输入初始密码', trigger: 'blur' }, passwordRule],
};

async function submit(): Promise<void> {
  if (submitting.value || report.value || count.value > MAX_USERS || !formRef.value) return;
  if (!(await formRef.value.validate().catch(() => false)) || submitting.value) return;
  submitting.value = true;
  try {
    const result = await importUserListApi({ ...form, deptId: form.deptId ?? 0, roleIds: [...form.roleIds] });
    form.password = '';
    report.value = result;
    if (result.created > 0) emit('imported');
  } catch {
    // 请求层已提示错误，保留名单和设置供修正。
  } finally {
    submitting.value = false;
  }
}

/** 从原文取回被跳过的姓名，避免再次提交已创建的账号。 */
function editSkipped(): void {
  if (!report.value) return;
  form.userRoster = report.value.failed.map(({ line }) => lines.value[line - 1]).join('\n');
  report.value = null;
}
</script>

<template>
  <el-form
    v-if="!report"
    ref="formRef"
    :model="form"
    :rules="rules"
    :disabled="submitting"
    label-position="top"
    @submit.prevent="submit"
  >
    <el-form-item prop="userRoster">
      <template #label>
        姓名
        <span class="ml-2 text-xs font-normal" :class="count > MAX_USERS ? 'text-danger' : 'text-muted'">
          {{ count }} / {{ MAX_USERS }} 人
        </span>
      </template>
      <el-input
        v-model="form.userRoster"
        type="textarea"
        :rows="6"
        :placeholder="'请粘贴姓名，每行一人\n张三\n李四\n王小明'"
      />
      <div v-if="count > MAX_USERS" class="mt-1 text-xs text-danger">每次最多导入 {{ MAX_USERS }} 人，请分批导入。</div>
      <div v-else class="mt-1 text-xs leading-5 text-muted">
        每行一个姓名，登录账号和昵称都使用该姓名。例如填入“张三”，用户就用“张三”登录。
      </div>
    </el-form-item>
    <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
      <el-form-item label="部门 / 岗位">
        <el-tree-select
          v-model="form.deptId"
          :data="deptTree"
          :props="{ label: 'deptName', children: 'children', disabled: (node) => node.status === 0 }"
          node-key="id"
          check-strictly
          filterable
          clearable
          placeholder="未分配"
          class="w-full"
        />
      </el-form-item>
      <el-form-item label="角色" prop="roleIds">
        <el-select
          v-model="form.roleIds"
          multiple
          filterable
          collapse-tags
          collapse-tags-tooltip
          :multiple-limit="100"
          placeholder="可多选，权限随角色生效"
          class="w-full"
        >
          <el-option v-for="role in roles" :key="role.id" :label="role.roleName" :value="role.id" />
        </el-select>
      </el-form-item>
    </div>
    <el-form-item label="统一初始密码" prop="password">
      <el-input
        v-model="form.password"
        type="password"
        autocomplete="new-password"
        show-password
        placeholder="8～20 位，须包含字母和数字，不能包含登录账号"
      />
    </el-form-item>
    <p class="mb-4 text-xs leading-5 text-muted">
      权限由所选角色决定。首次登录需改密（只读访客除外）。重名、账号已存在或格式有误的行会跳过，导入后可查看原因。
    </p>
    <div class="flex justify-end gap-2">
      <el-button @click="emit('close')">取消</el-button>
      <el-button type="primary" native-type="submit" :disabled="!count || count > MAX_USERS" :loading="submitting">
        {{ submitting ? '正在导入' : '开始导入' }}
      </el-button>
    </div>
  </el-form>
  <template v-else>
    <el-alert :type="report.failed.length ? 'warning' : 'success'" :closable="false" show-icon>
      <template #title>
        共 {{ report.total }} 人，成功导入 {{ report.created }} 人，跳过 {{ report.failed.length }} 人
      </template>
    </el-alert>
    <el-table v-if="report.failed.length" class="mt-3" :data="report.failed" max-height="300" border size="small">
      <el-table-column prop="line" label="原行号" width="76" align="center" />
      <el-table-column prop="username" label="姓名" min-width="120" show-overflow-tooltip />
      <el-table-column prop="message" label="跳过原因" min-width="190" />
    </el-table>
    <div class="mt-4 flex justify-end gap-2">
      <el-button v-if="report.failed.length" @click="editSkipped">仅修改跳过的行</el-button>
      <el-button type="primary" @click="emit('close')">完成</el-button>
    </div>
  </template>
</template>
