<script setup lang="ts">
import FormDialog from '@/components/FormDialog/index.vue';
import FormDrawer from '@/components/FormDrawer/index.vue';
import BasicDrawer from '@/components/BasicDrawer/index.vue';
import { ElMessage } from '@/utils/element';

const name = ref('运营组');
const visible = ref(false);
const detail = ref(false);
const drawer = ref(false);
const form = reactive({ name: '' });
const fail = ref(false);
function open(asDrawer: boolean) {
  form.name = name.value;
  drawer.value = asDrawer;
  visible.value = true;
}
async function save() {
  const value = form.name.trim();
  await new Promise((resolve) => setTimeout(resolve, 450));
  if (fail.value) {
    ElMessage.error('模拟保存失败，输入已保留');
    throw new Error('保存失败');
  }
  name.value = value;
}
</script>
<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <strong class="break-all">{{ name }}</strong>
      <el-switch v-model="fail" active-text="模拟保存失败" />
    </div>
    <div class="flex flex-wrap gap-y-2">
      <el-button type="primary" @click="open(false)">弹窗编辑</el-button>
      <el-button @click="open(true)">抽屉编辑</el-button>
      <el-button @click="detail = true">查看详情</el-button>
    </div>
    <component
      :is="drawer ? FormDrawer : FormDialog"
      v-model="visible"
      title="编辑分组"
      :form="form"
      :on-confirm="save"
      :rules="{ name: [{ required: true, whitespace: true, message: '请输入分组名称' }] }"
    >
      <el-form-item prop="name" label="分组名称"
        ><el-input v-model="form.name" :maxlength="30" clearable
      /></el-form-item>
    </component>
    <BasicDrawer v-model="detail" title="分组详情"
      ><p class="break-all">分组名称为 {{ name }}</p></BasicDrawer
    >
  </div>
</template>
