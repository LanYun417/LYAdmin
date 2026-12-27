<script setup lang="ts">
import DetailPanel from '@/components/data/DetailPanel/index.vue';
import type { DetailSection } from '@/components/data/DetailPanel/index.vue';
import { formatDateTime } from '@/utils/format';
const detailSections: DetailSection[] = [
  {
    title: '基础信息',
    fields: [
      { key: 'username', label: '账号', value: 'admin', type: 'copy' },
      { key: 'nickname', label: '昵称', value: '超级管理员' },
      { key: 'email', label: '邮箱', value: 'admin@example.com', type: 'copy' },
      { key: 'phone', label: '手机号', value: null },
      { key: 'gender', label: '性别', value: '男', type: 'tag', tagType: 'primary' },
      { key: 'status', label: '状态', value: '启用', type: 'tag', tagType: 'success' },
      { key: 'dept', label: '部门', value: '研发中心 / 平台组', span: 2 },
    ],
  },
  {
    title: '审计信息',
    fields: [
      {
        key: 'createdAt',
        label: '创建时间',
        value: '2026-11-20T09:30:00',
        type: 'date',
        format: (v) => formatDateTime(String(v)),
      },
      {
        key: 'lastLoginAt',
        label: '最后登录',
        value: '2026-11-29T10:47:18',
        type: 'date',
        format: (v) => formatDateTime(String(v)),
      },
      { key: 'scopes', label: '权限范围', value: { '*': ['all'] }, type: 'json' },
      {
        key: 'remark',
        label: '备注',
        value: '这是一段很长的备注文本，用于演示 DetailPanel 对长内容的换行处理，不会撑破布局。',
      },
    ],
  },
];
</script>
<template>
  <div class="min-w-0">
    <DetailPanel :sections="detailSections" :column="3" />
  </div>
</template>
