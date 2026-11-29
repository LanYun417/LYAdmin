<script setup lang="ts">
/**
 * 组件库展示页（Showroom）。
 * 模块职责：把 `src/components` 下的公共封装组件以「可交互 demo + 使用要点」
 * 的形式陈列出来——开源项目的用户按需取用，不必读源码猜用法。
 *
 * 路由：`/gallery`（meta.hidden，不进侧边菜单，输入网址 / 顶栏入口访问）。
 * 新增组件的流程：在 src/components/{chart,layout,data,feedback}/ 下新增，
 * 然后在本页加一个 `<DemoBlock>` 区块。
 */
import ChartCard from '@/components/chart/ChartCard/index.vue';
import BarChart from '@/components/chart/BarChart/index.vue';
import DetailPanel from '@/components/data/DetailPanel/index.vue';
import type { DetailSection } from '@/components/data/DetailPanel/index.vue';
import TabBar, { type TabItem } from '@/components/layout/TabBar/index.vue';
import { formatDateTime } from '@/utils/format';

defineOptions({ name: 'Gallery' });

/** 页面锚点分类（与下方 DemoBlock 的 id 对齐）。 */
const CATEGORIES = [
  { id: 'chart', title: '图表容器', icon: 'bi-bar-chart-line' },
  { id: 'data', title: '数据展示', icon: 'bi-table' },
  { id: 'layout', title: '布局交互', icon: 'bi-layout-sidebar' },
];

/* ------------------------------- ChartCard demo ------------------------------- */

const chartLoading = ref(false);
const chartEmpty = ref(false);

const barX = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const barSeries = [
  { name: '请求量', data: [820, 932, 901, 1290, 1330, 820, 620] },
  { name: '错误数', data: [12, 20, 15, 38, 42, 12, 8] },
];

/* ------------------------------- DetailPanel demo ------------------------------ */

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

/* -------------------------------- TabBar demo -------------------------------- */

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
  <div class="gallery-page">
    <!-- 页头 -->
    <header class="gallery-header">
      <h1 class="gallery-title">组件库</h1>
      <p class="gallery-subtitle">
        项目自有的公共封装组件（零运行时依赖，仅基于 Element Plus + ECharts）。 用到哪个直接复制示例代码；目录结构见
        <code>src/components/{chart,layout,data,feedback}</code>。
      </p>
      <div class="gallery-nav">
        <a v-for="item in CATEGORIES" :key="item.id" :href="`#${item.id}`" class="gallery-nav__item">
          <i class="bi" :class="item.icon" />
          {{ item.title }}
        </a>
      </div>
    </header>

    <main class="gallery-body">
      <!-- ============================ 图表容器 ============================ -->
      <section id="chart" class="gallery-section">
        <h2 class="gallery-section__title"><i class="bi bi-bar-chart-line" /> 图表容器</h2>

        <div class="demo-block">
          <div class="demo-block__head">
            <h3>ChartCard 图表卡片 + BarChart 柱状图</h3>
            <p class="demo-block__desc">
              统一外壳：标题 / 操作插槽 / 骨架屏 / 空态；内嵌基于 useChart 的柱状图，主题与暗黑模式自动适配。
            </p>
          </div>
          <div class="demo-block__stage">
            <div class="mb-3 flex gap-2">
              <el-button size="small" :loading="chartLoading" @click="chartLoading = !chartLoading"
                >切换 Loading</el-button
              >
              <el-button size="small" @click="chartEmpty = !chartEmpty">切换空态</el-button>
            </div>
            <ChartCard
              title="近 7 日请求趋势"
              description="数据来源：/dashboard/request-trend"
              :loading="chartLoading"
              :empty="chartEmpty"
              height="280px"
            >
              <template #extra>
                <el-radio-group size="small">
                  <el-radio-button value="7d">7 天</el-radio-button>
                  <el-radio-button value="30d">30 天</el-radio-button>
                </el-radio-group>
              </template>
              <BarChart :x-data="barX" :series="barSeries" unit="次" />
            </ChartCard>
          </div>
          <div class="demo-block__notes">
            <h4>使用要点</h4>
            <ul>
              <li><code>ChartCard</code> 只做外壳（loading 用骨架条而非遮罩，避免遮住标题）；图表内容放默认插槽</li>
              <li>
                <code>BarChart</code> 基于 <code>useChart</code>（init/resize/ dispose 生命周期收敛在 composable）
              </li>
              <li>横向柱状图传 <code>:horizontal="true"</code>；多系列自动出图例</li>
              <li>图表暗黑模式适配由 <code>utils/chartTheme</code> 统一取色，不必每个图表各写一份</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- ============================ 数据展示 ============================ -->
      <section id="data" class="gallery-section">
        <h2 class="gallery-section__title"><i class="bi bi-table" /> 数据展示</h2>

        <div class="demo-block">
          <div class="demo-block__head">
            <h3>DetailPanel 详情页骨架</h3>
            <p class="demo-block__desc">
              后台系统最高频的「详情页」：分区标题 + 字段复制 + 标签着色 + JSON 折叠 + 长文本换行，全部声明式配置。
            </p>
          </div>
          <div class="demo-block__stage">
            <DetailPanel :sections="detailSections" :column="3" />
          </div>
          <div class="demo-block__notes">
            <h4>使用要点</h4>
            <ul>
              <li>
                字段 <code>type</code>：<code>text</code> / <code>tag</code> / <code>copy</code> / <code>date</code> /
                <code>json</code>
              </li>
              <li>
                <code>copy</code> 类型适合 Key / ID 类字段（带复制按钮）；<code>date</code> 由调用方传
                format，组件不耦合日期库
              </li>
              <li><code>span</code> 控制占列数（1-3），<code>column</code> 控制整行列数</li>
              <li>空值统一占位 <code>-</code>，可用 <code>placeholder</code> 覆盖</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- ============================ 布局交互 ============================ -->
      <section id="layout" class="gallery-section">
        <h2 class="gallery-section__title"><i class="bi bi-layout-sidebar" /> 布局交互</h2>

        <div class="demo-block">
          <div class="demo-block__head">
            <h3>TabBar 页签增强</h3>
            <p class="demo-block__desc">
              溢出滚动 + 右键菜单（关闭其他/左侧/右侧/刷新）+ 固定页签。试试在页签上点右键。
            </p>
          </div>
          <div class="demo-block__stage">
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
          <div class="demo-block__notes">
            <h4>使用要点</h4>
            <ul>
              <li>自绘而非封装 el-tabs：Element Plus 的 el-tabs 不暴露右键事件，溢出滚动行为也改不动</li>
              <li><code>affix: true</code> 的页签不显示关闭按钮，右键菜单的「关闭」类项对其禁用</li>
              <li>「刷新当前」只 emit 事件，实际重渲染由调用方切换 key 实现</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.gallery-page {
  max-width: 1080px;
  padding: 24px 20px 48px;
  margin: 0 auto;
}

.gallery-header {
  margin-bottom: 24px;
}

.gallery-title {
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 600;
}

.gallery-subtitle {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-secondary);
}

.gallery-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.gallery-nav__item {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 6px 12px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  text-decoration: none;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}

.gallery-nav__item:hover {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary);
}

.gallery-section + .gallery-section {
  margin-top: 36px;
}

.gallery-section__title {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 0 0 16px;
  font-size: 17px;
  font-weight: 600;
}

/* demo 区块：舞台（实际渲染）+ 要点（文字说明） */
.demo-block {
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
}

.demo-block + .demo-block {
  margin-top: 16px;
}

.demo-block__head {
  padding: 14px 18px;
  background: var(--el-fill-color-lighter);
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.demo-block__head h3 {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
}

.demo-block__desc {
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.demo-block__stage {
  padding: 18px;
}

.demo-block__notes {
  padding: 14px 18px;
  background: var(--el-fill-color-lighter);
  border-top: 1px dashed var(--el-border-color-lighter);
}

.demo-block__notes h4 {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}

.demo-block__notes ul {
  padding-left: 18px;
  margin: 0;
  font-size: 12px;
  line-height: 1.9;
  color: var(--el-text-color-regular);
}

.demo-block__notes code {
  padding: 1px 5px;
  font-size: 11px;
  background: var(--el-fill-color-dark);
  border-radius: 4px;
}
</style>
