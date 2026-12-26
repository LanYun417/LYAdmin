<script setup lang="ts">
import Pagination from '@/components/Pagination/index.vue';
import { ElMessage, ElMessageBox } from '@/utils/element';
import BasicDialog from '@/components/BasicDialog/index.vue';
import {
  createTenantApi,
  featureNames,
  listTenantsApi,
  setTenantModeApi,
  setAdminMfaApi,
  updateTenantApi,
  type Feature,
  type Tenant,
} from '@/api/tenants';
import type { FormInstance } from 'element-plus';
import { useWideActionColumn } from '@/composables/useWideActionColumn';

defineOptions({ name: 'Tenants' });

const fixedActions = useWideActionColumn();
const router = useRouter();
const companies = ref<Tenant[]>([]);
const enabled = ref(false);
const requireAdminMfa = ref(false);
const mfaAvailable = ref(false);
const mfaVerified = ref(false);
const ready = ref(false);
const busy = ref(false);
const search = ref('');
const page = ref(1);
const pageSize = 15;
const filtered = computed(() => {
  const text = search.value.trim().toLowerCase();
  return companies.value.filter((row) =>
    [row.code, row.name, row.adminName].some((field) => field.toLowerCase().includes(text)),
  );
});
watch(search, () => {
  page.value = 1;
});

async function reload() {
  busy.value = true;
  try {
    const result = await listTenantsApi();
    companies.value = result.items;
    enabled.value = result.enabled;
    requireAdminMfa.value = result.requireAdminMfa;
    mfaAvailable.value = result.mfaAvailable;
    mfaVerified.value = result.mfaVerified;
    ready.value = true;
  } finally {
    busy.value = false;
  }
}
onMounted(reload);

async function toggleAdminMfa() {
  if (busy.value || !ready.value || !mfaAvailable.value || !mfaVerified.value) return;
  const next = !requireAdminMfa.value;
  const confirmed = await ElMessageBox.confirm(
    next
      ? '平台超级管理员和企业管理员都需要二次验证，未绑定者将先进入绑定流程。管理员名下的 API Key 暂停使用，自动任务请使用独立服务账号。请确认已保存恢复码。'
      : '管理员可自行解绑二次验证，已绑定的账号仍需要动态码登录。',
    next ? '强制管理员二次验证？' : '取消强制二次验证？',
    { type: 'warning', confirmButtonText: next ? '确认开启' : '确认取消强制', cancelButtonText: '返回' },
  ).catch(() => false);
  if (!confirmed) return;
  busy.value = true;
  try {
    const result = await setAdminMfaApi(next);
    requireAdminMfa.value = result.enabled;
    ElMessage.success('管理员二次验证策略已更新');
  } finally {
    busy.value = false;
  }
}

async function toggleMode() {
  if (busy.value || !ready.value) return;
  const next = !enabled.value;
  const confirmed = await ElMessageBox.confirm(
    next
      ? '登录页将显示企业编码。平台账号留空即可登录，处于启用状态且未过期的企业可登录。'
      : '所有企业将停止访问，企业登录凭证失效。企业数据会保留，平台账号可继续使用。',
    next ? '启用多租户？' : '关闭多租户？',
    { type: 'warning', confirmButtonText: next ? '确认启用' : '确认关闭', cancelButtonText: '取消' },
  ).catch(() => false);
  if (!confirmed) return;
  busy.value = true;
  try {
    const result = await setTenantModeApi(next);
    enabled.value = result.enabled;
    ElMessage.success(next ? '已启用多租户' : '已关闭多租户');
  } finally {
    busy.value = false;
  }
}

const editing = ref<Tenant>();
const visible = ref(false);
const saving = ref(false);
const formRef = ref<FormInstance>();
const form = reactive({
  name: '',
  code: '',
  adminName: 'admin',
  password: '',
  enabled: true,
  userLimit: 100,
  features: [] as Feature[],
  expiresAt: null as Date | null,
});
function openForm(row?: Tenant) {
  editing.value = row;
  Object.assign(form, {
    name: row?.name ?? '',
    code: row?.code ?? '',
    adminName: row?.adminName ?? 'admin',
    password: '',
    enabled: row?.enabled ?? true,
    userLimit: row?.userLimit ?? 100,
    features: row ? [...row.features] : ['notice', 'files', 'logs'],
    expiresAt: row?.expiresAt ? new Date(row.expiresAt) : null,
  });
  visible.value = true;
  void nextTick(() => formRef.value?.clearValidate());
}
async function save() {
  if (saving.value || !(await formRef.value?.validate().catch(() => false))) return;
  const row = editing.value;
  const settings = {
    name: form.name,
    enabled: form.enabled,
    features: form.features,
    userLimit: form.userLimit,
    expiresAt: form.expiresAt?.toISOString() ?? null,
  };
  saving.value = true;
  try {
    const result = row
      ? await updateTenantApi(row.id, settings)
      : await createTenantApi({ ...settings, code: form.code, adminName: form.adminName, password: form.password });
    if (row) companies.value = companies.value.map((item) => (item.id === row.id ? result : item));
    else {
      companies.value.unshift(result);
      search.value = '';
      page.value = 1;
    }
    visible.value = false;
    ElMessage.success(row ? '企业设置已更新' : '企业已开通，可复制登录链接交给管理员');
  } finally {
    saving.value = false;
  }
}
async function copyLink(row: Tenant) {
  const url = new URL(router.resolve({ path: '/login', query: { tenant: row.code } }).href, document.baseURI).href;
  try {
    await navigator.clipboard.writeText(url);
    ElMessage.success('企业登录链接已复制');
  } catch {
    await ElMessageBox.alert(url, '请复制企业登录链接');
  }
}
const expired = (row: Tenant) => row.expiresAt && Date.parse(row.expiresAt) <= Date.now();
</script>

<template>
  <div class="flex flex-col gap-4">
    <el-card shadow="never">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h2 class="mb-2 text-base font-semibold">多租户</h2>
          <p class="text-sm text-[var(--el-text-color-secondary)]">
            {{
              !ready
                ? '正在读取平台设置…'
                : enabled
                  ? '企业使用独立编码登录。平台账号登录时请留空企业编码。'
                  : '当前仅允许平台账号登录。关闭期间保留所有企业和数据。'
            }}
          </p>
        </div>
        <el-switch
          :model-value="enabled"
          :disabled="busy || !ready"
          aria-label="启用多租户"
          inline-prompt
          active-text="开"
          inactive-text="关"
          size="large"
          @change="toggleMode"
        />
      </div>
      <div
        v-if="ready"
        class="mt-4 flex items-center justify-between gap-4 border-t border-[var(--el-border-color-light)] pt-4"
      >
        <div>
          <h2 class="mb-2 text-base font-semibold">强制管理员二次验证</h2>
          <p class="text-sm text-[var(--el-text-color-secondary)]">
            <template v-if="!mfaAvailable">请先在服务器配置二次验证密钥 SECRETS_ENCRYPTION_KEY。</template>
            <template v-else-if="!mfaVerified"
              >先绑定验证器并使用动态码重新登录，再开启强制验证。
              <el-button link type="primary" @click="router.push('/profile')">前往个人中心</el-button>
            </template>
            <template v-else>适用于平台超级管理员和所有企业管理员。此设置独立于多租户开关。</template>
          </p>
        </div>
        <el-switch
          :model-value="requireAdminMfa"
          :disabled="busy || !mfaAvailable || !mfaVerified"
          aria-label="强制管理员二次验证"
          inline-prompt
          active-text="开"
          inactive-text="关"
          size="large"
          @change="toggleAdminMfa"
        />
      </div>
    </el-card>
    <el-card shadow="never">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <h2 class="mr-auto text-base font-semibold">企业管理</h2>
        <el-input v-model="search" clearable placeholder="搜索企业名称、编码或管理员" style="width: 240px" />
        <el-button :loading="busy" @click="reload">刷新</el-button>
        <el-button type="primary" :disabled="!enabled || busy" @click="openForm()">开通企业</el-button>
      </div>
      <el-table
        v-loading="busy"
        :data="filtered.slice((page - 1) * pageSize, page * pageSize)"
        row-key="id"
        :empty-text="
          search ? '未找到匹配企业' : enabled ? '暂无企业，点击「开通企业」创建首个管理员' : '开启多租户后即可开通企业'
        "
      >
        <el-table-column label="企业名称" prop="name" min-width="170" show-overflow-tooltip />
        <el-table-column label="企业编码" prop="code" min-width="140" show-overflow-tooltip />
        <el-table-column label="管理员" prop="adminName" min-width="110" />
        <el-table-column label="人数 / 上限" min-width="110"
          ><template #default="{ row }">{{ row.userCount }} / {{ row.userLimit }}</template></el-table-column
        >
        <el-table-column label="状态" width="110"
          ><template #default="{ row }">
            <el-tag v-if="!row.enabled" type="info">已停用</el-tag>
            <el-tag v-else-if="expired(row as Tenant)" type="danger">已到期</el-tag>
            <el-tag v-else-if="!enabled" type="warning">全局关闭</el-tag>
            <el-tag v-else type="success">使用中</el-tag>
          </template></el-table-column
        >
        <el-table-column label="到期时间" min-width="175"
          ><template #default="{ row }">{{
            row.expiresAt ? new Date(row.expiresAt).toLocaleString() : '长期有效'
          }}</template></el-table-column
        >
        <el-table-column label="操作" :fixed="fixedActions" width="172"
          ><template #default="{ row }">
            <el-button link type="primary" @click="openForm(row as Tenant)">编辑</el-button>
            <el-button link type="primary" @click="copyLink(row as Tenant)">复制登录链接</el-button>
          </template></el-table-column
        >
      </el-table>
      <Pagination
        v-if="filtered.length > pageSize"
        v-model:current-page="page"
        class="mt-4 justify-end"
        layout="total, prev, pager, next"
        :page-size="pageSize"
        :total="filtered.length"
      />
    </el-card>
    <BasicDialog
      v-model="visible"
      :title="editing ? '编辑企业' : '开通企业'"
      width="560px"
      :confirm-loading="saving"
      :confirm-text="editing ? '保存' : '确认开通'"
      @closed="form.password = ''"
      @confirm="save"
    >
      <el-form ref="formRef" :model="form" label-width="100px" @submit.prevent>
        <el-form-item label="企业名称" prop="name" :rules="[{ required: true, message: '请输入企业名称' }]"
          ><el-input v-model.trim="form.name" maxlength="100"
        /></el-form-item>
        <el-form-item
          label="企业编码"
          prop="code"
          :rules="[
            {
              required: true,
              pattern: /^[a-zA-Z0-9][a-zA-Z0-9_-]{2,31}$/,
              message: '请输入 3～32 位编码，以字母或数字开头',
            },
          ]"
          ><el-input
            v-model.trim="form.code"
            :disabled="!!editing"
            maxlength="32"
            placeholder="字母、数字、短横线或下划线，开通后固定"
        /></el-form-item>
        <el-form-item label="管理员账号" prop="adminName" :rules="[{ required: true, message: '请输入管理员账号' }]"
          ><el-input v-model.trim="form.adminName" :disabled="!!editing" maxlength="20" autocomplete="off"
        /></el-form-item>
        <el-form-item
          v-if="!editing"
          label="初始密码"
          prop="password"
          :rules="[{ required: true, message: '请设置初始密码' }]"
        >
          <el-input
            v-model="form.password"
            type="password"
            autocomplete="new-password"
            show-password
            placeholder="请设置包含字母和数字的密码，首次登录需修改"
          />
        </el-form-item>
        <el-form-item label="人数上限" prop="userLimit" :rules="[{ required: true, message: '请设置人数上限' }]">
          <el-input-number v-model="form.userLimit" :min="editing?.userCount || 1" :max="1000000" :precision="0" /><span
            class="ml-2 text-sm"
            >含管理员</span
          >
        </el-form-item>
        <el-form-item label="到期时间"
          ><el-date-picker v-model="form.expiresAt" type="datetime" clearable placeholder="留空为长期有效"
        /></el-form-item>
        <el-form-item label="选配功能"
          ><p class="w-full text-sm">已包含用户、角色、部门和个人中心</p>
          <el-checkbox-group v-model="form.features"
            ><el-checkbox v-for="(label, key) in featureNames" :key="key" :value="key" :label="label"
          /></el-checkbox-group>
        </el-form-item>
        <el-form-item label="启用企业"><el-switch v-model="form.enabled" /></el-form-item>
        <el-alert v-if="editing" title="保存后，该企业已登录的用户需重新登录。" type="warning" :closable="false" />
      </el-form>
    </BasicDialog>
  </div>
</template>
