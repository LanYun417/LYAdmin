<script setup lang="ts">
import ImportDialog from '@/components/ImportDialog/index.vue';
import type { ImportReport } from '@/components/ImportDialog/types';
import { downloadBlob } from '@/utils/download';
const visible = ref(false);
const tags = ref(['交付']);
async function template() {
  downloadBlob(
    new Blob(['\uFEFF标签\r\n设计\r\n交付\r\n测试\r\n'], { type: 'text/csv;charset=utf-8' }),
    '标签示例.csv',
  );
}
// 演示单列文本，正式 CSV 解析、权限校验及入库应由服务端完成。
async function parse(file: File): Promise<ImportReport> {
  const lines = (await file.text()).trimEnd().split(/\r?\n/);
  if (lines[0]?.trim() !== '标签')
    return { total: lines.length, created: 0, failed: [{ line: 1, message: '请使用示例模板，首行应为「标签」' }] };
  if (lines.length > 101 || lines.length < 2)
    return { total: lines.length - 1, created: 0, failed: [{ line: 1, message: '请填写 1 到 100 行标签' }] };
  const report: ImportReport = { total: lines.length - 1, created: 0, failed: [] };
  lines.slice(1).forEach((line, index) => {
    const label = line.trim();
    const message =
      !label || label.length > 16 || label.includes(',')
        ? '请填一个 1 到 16 字的标签'
        : tags.value.includes(label)
          ? '已存在'
          : '';
    if (message) report.failed.push({ label: label.slice(0, 16), line: index + 2, message });
    else {
      tags.value.push(label);
      report.created++;
    }
  });
  return report;
}
</script>
<template>
  <div class="flex flex-wrap items-center gap-2">
    <el-button type="primary" @click="visible = true">批量导入标签</el-button>
    <el-tag v-for="tag in tags" :key="tag">{{ tag }}</el-tag>
    <ImportDialog
      v-model="visible"
      :request="parse"
      :download-template="template"
      :max-size="1024 ** 2"
      column-label="标签"
      title="导入标签"
    >
      <p class="mb-4">下载模板后直接导入即可体验跳过重复项。示例仅在浏览器中读取一列标签。</p>
    </ImportDialog>
  </div>
</template>
