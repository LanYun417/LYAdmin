<script setup lang="ts">
import TabBar, { type TabItem } from '@/components/layout/TabBar/index.vue';
const tabs = ref<TabItem[]>([
  { path: '/home', title: '首页', affix: true },
  { path: '/users', title: '用户管理' },
  { path: '/roles', title: '角色管理' },
  { path: '/logs', title: '操作日志' },
  { path: '/settings', title: '系统参数' },
]);
const activeTab = ref('/roles');

function handleTabClose(path: string): void {
  tabs.value = tabs.value.filter((tab) => tab.path !== path);
}

function handleTabCloseOthers(path: string): void {
  tabs.value = tabs.value.filter((tab) => tab.affix || tab.path === path);
}

function handleTabCloseLeft(path: string): void {
  const index = tabs.value.findIndex((tab) => tab.path === path);
  tabs.value = tabs.value.filter((tab, i) => tab.affix || i >= index);
}

function handleTabCloseRight(path: string): void {
  const index = tabs.value.findIndex((tab) => tab.path === path);
  tabs.value = tabs.value.filter((tab, i) => tab.affix || i <= index);
}
function handleTabRefresh(path: string): void {
  const target = tabs.value.find((tab) => tab.path === path);
  if (target) {
    target.title = `${target.title.replace(/（已刷新）$/, '')}（已刷新）`;
  }
}
</script>
<template>
  <div class="min-w-0">
    <TabBar
      v-model="activeTab"
      :tabs="tabs"
      @close="handleTabClose"
      @close-others="handleTabCloseOthers"
      @close-left="handleTabCloseLeft"
      @close-right="handleTabCloseRight"
      @refresh="handleTabRefresh"
    />
    <p class="mt-3 text-sm text-muted">当前激活：{{ activeTab }}</p>
  </div>
</template>
