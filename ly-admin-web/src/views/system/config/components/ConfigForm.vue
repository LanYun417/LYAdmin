<script setup lang="ts">
/** 参数新增 / 编辑弹窗。模块职责：维护参数名称、键名（编辑时不可改）、参数值与备注。 */

import { ElMessage, ElMessageBox } from '@/utils/element';
import type { FormRules } from 'element-plus';
import { createConfigApi, getConfigDetailApi, updateConfigApi } from '@/api/config';
import FormDialog from '@/components/FormDialog/index.vue';
import type { ConfigUpsert } from '@/types/api';
import { fileLimitKind, logLimitUnit } from '../logLimits';

defineOptions({ name: 'ConfigForm' });

const props = defineProps<{
  /** 弹窗可见性 */
  modelValue: boolean;
  /** 编辑的参数 id（为空表示新增） */
  configId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'success'): void;
}>();

const isEdit = ref(false);

const defaultForm = (): ConfigUpsert => ({
  configName: '',
  configKey: '',
  configValue: '',
  remark: '',
});

const form = reactive<ConfigUpsert>(defaultForm());
const fileLimit = computed(() => fileLimitKind(form.configKey));
const unit = computed(() => logLimitUnit(form.configKey));
const previousValue = ref('');

const rules: FormRules = {
  configName: [{ required: true, message: '请输入参数名称', trigger: 'blur' }],
  configKey: [
    { required: true, message: '请输入参数键名', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9._]{1,99}$/,
      message: '字母开头，2~100 位字母/数字/点/下划线',
      trigger: 'blur',
    },
  ],
  configValue: [
    {
      validator: (_rule, value: string, callback) => {
        if (unit.value && (!/^\d+$/.test(value.trim()) || Number(value) < 1 || Number(value) > 2_147_483_647)) {
          return callback(new Error('请输入 1 到 2147483647 之间的整数'));
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
};

/** 重置表单（校验残留由 FormDialog 在打开时统一清理） */
function resetForm(): void {
  previousValue.value = '';
  Object.assign(form, defaultForm());
}

/** 加载参数详情 */
async function loadDetail(id: number): Promise<void> {
  const detail = await getConfigDetailApi(id);
  previousValue.value = detail.configValue;
  Object.assign(form, {
    configName: detail.configName,
    configKey: detail.configKey,
    configValue: detail.configValue,
    remark: detail.remark ?? '',
  });
}

watch(
  () => props.modelValue,
  async (visible) => {
    if (!visible) {
      return;
    }
    resetForm();
    isEdit.value = Boolean(props.configId);
    if (props.configId) {
      await loadDetail(props.configId);
    }
  },
);

/**
 * 提交：只做业务校验与请求。
 * 校验 / loading / 防连点 / 成功后关闭由 FormDialog 统一负责
 * （请求失败时它会保持弹窗打开，用户填的内容不丢）。
 */
async function handleSubmit(): Promise<void> {
  if (isEdit.value && props.configId) {
    const { configKey: _configKey, ...rest } = form;
    if (unit.value && Number(rest.configValue) < Number(previousValue.value)) {
      const impact =
        fileLimit.value === 'total'
          ? '所有企业共用此容量。超限时将自动删除最旧的日志文件和压缩归档，删除后无法恢复。'
          : fileLimit.value === 'file'
            ? '所有企业的后续写入将使用新上限，已有文件不会重新切分。'
            : '超出上限的旧日志会自动删除，删除后无法恢复。';
      await ElMessageBox.confirm(
        `${form.configName}将从 ${previousValue.value} ${unit.value} 下调至 ${Number(rest.configValue)} ${unit.value}。${impact}`,
        '确认下调日志保留上限？',
        { type: 'warning', confirmButtonText: '确认下调', cancelButtonText: '取消' },
      );
    }
    await updateConfigApi(props.configId, fileLimit.value ? { ...rest, previousValue: previousValue.value } : rest);
    ElMessage.success('更新成功');
  } else {
    await createConfigApi({ ...form });
    ElMessage.success('新增成功');
  }
  emit('success');
}
</script>

<template>
  <!--
    FormDialog 已内置 <el-form>（负责校验/loading/关闭），故此处只放 form-item，
    不要再套一层 el-form——双层表单会让校验规则与 clearValidate 全部失效。
  -->
  <FormDialog
    :model-value="modelValue"
    :title="isEdit ? '编辑参数' : '新增参数'"
    width="560px"
    label-width="90px"
    :form="form"
    :rules="rules"
    :on-confirm="handleSubmit"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-form-item label="参数名称" prop="configName">
      <el-input v-model="form.configName" placeholder="请输入参数名称" />
    </el-form-item>
    <el-form-item label="参数键名" prop="configKey">
      <el-input v-model="form.configKey" :disabled="isEdit" placeholder="如 sys.page.watermark" />
    </el-form-item>
    <el-form-item :label="unit ? '保留上限' : '参数值'" prop="configValue">
      <el-input v-if="unit" v-model="form.configValue" inputmode="numeric" placeholder="请输入正整数">
        <template #append>{{ unit }}</template>
      </el-input>
      <el-input v-else v-model="form.configValue" type="textarea" :rows="2" placeholder="请输入参数值" />
    </el-form-item>
    <el-alert
      v-if="fileLimit"
      type="info"
      :closable="false"
      class="mb-4"
      title="平台统一设置，所有企业共用。总容量不能小于单个文件上限，1024 MiB 等于 1 GiB。"
    />
    <el-form-item label="备注">
      <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
    </el-form-item>
  </FormDialog>
</template>
