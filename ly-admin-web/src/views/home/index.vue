<script setup lang="ts">
/**
 * 首页仪表盘。
 * 模块职责：聚合统计卡片、三类趋势（登录 / 请求与错误 / 活跃用户）、操作类型分布与各角色用户数，
 * 并交给对应图表子组件渲染；顶部时间范围切换统一作用于三类趋势。
 */

import { getDashboardOverviewApi, getDashboardTrendsApi } from '@/api/dashboard';
import type { DashboardStats, LoginTrend, NameValue, RequestTrend, RoleUserCount } from '@/types/api';
import { useUserStore } from '@/store/modules/user';
import { useI18n } from 'vue-i18n';
import { preferLiteCharts } from './connection';
import LiteTrend from './components/LiteTrend.vue';
import LiteRanking from './components/LiteRanking.vue';
import StatCard from './components/StatCard.vue';
import TrendChart from './components/TrendChart.vue';
import RequestTrendChart from './components/RequestTrendChart.vue';
import PieChart from '@/components/chart/PieChart/index.vue';
import BarChart from '@/components/chart/BarChart/index.vue';

defineOptions({ name: 'HomePage' });

const userStore = useUserStore();
const { t } = useI18n();
const lite = ref(preferLiteCharts());

const loadingOverview = ref(true);
const loadingTrends = ref(true);
const overviewIncomplete = ref(false);
const trendsIncomplete = ref(false);
/** 趋势时间范围（天），三类趋势共用 */
const range = ref<7 | 30>(7);
const stats = ref<DashboardStats | null>(null);
const loginTrend = ref<LoginTrend>({ dates: [], counts: [] });
const requestTrend = ref<RequestTrend>({ dates: [], requests: [], errors: [] });
const activeUserTrend = ref<LoginTrend>({ dates: [], counts: [] });
const distribution = ref<NameValue[]>([]);
const roleUserCount = ref<RoleUserCount>({ names: [], counts: [] });

/** 统计卡片和分布与趋势范围无关，进入页面时加载一次。 */
async function loadOverview(): Promise<void> {
  loadingOverview.value = true;
  const data = await getDashboardOverviewApi().catch(() => null);
  stats.value = data?.stats ?? null;
  distribution.value = data?.distribution ?? [];
  roleUserCount.value = data?.roles ?? { names: [], counts: [] };
  overviewIncomplete.value = !(data?.stats && data.distribution && data.roles);
  loadingOverview.value = false;
}

let requestId = 0;
async function loadTrends(): Promise<void> {
  const current = ++requestId;
  loadingTrends.value = true;
  const data = await getDashboardTrendsApi(range.value).catch(() => null);
  // 快速切换范围时，迟到的旧响应不能覆盖新图表。
  if (current !== requestId) return;
  loginTrend.value = data?.logins ?? { dates: [], counts: [] };
  requestTrend.value = data?.requests ?? { dates: [], requests: [], errors: [] };
  activeUserTrend.value = data?.active ?? { dates: [], counts: [] };
  trendsIncomplete.value = !(data?.logins && data.requests && data.active);
  loadingTrends.value = false;
}

function retry(): void {
  if (overviewIncomplete.value && !loadingOverview.value) void loadOverview();
  if (trendsIncomplete.value && !loadingTrends.value) void loadTrends();
}

onMounted(() => {
  void loadOverview();
  void loadTrends();
});

/** 按时段问候 */
const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) {
    return '夜深了';
  }
  if (hour < 9) {
    return '早上好';
  }
  if (hour < 12) {
    return '上午好';
  }
  if (hour < 14) {
    return '中午好';
  }
  if (hour < 18) {
    return '下午好';
  }
  return '晚上好';
});

/** 今日日期（2026年9月23日 星期三） */
const todayText = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long',
}).format(new Date());
</script>

<template>
  <div class="home-page">
    <header class="flex flex-wrap items-start justify-between gap-3 mb-4">
      <div>
        <h2 class="text-xl font-bold text-ink wrap-anywhere">{{ greeting }}，{{ userStore.nickname }}</h2>
        <p class="mt-1.5 text-[13px] text-muted">今天是 {{ todayText }}，欢迎回来</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <el-button
          size="small"
          :type="lite ? 'primary' : 'default'"
          plain
          :aria-pressed="lite"
          :title="t('dashboard.modeTip')"
          @click="lite = !lite"
          >{{ t('dashboard.lite') }}</el-button
        >
        <span class="text-[13px] text-muted">趋势范围</span>
        <el-radio-group v-model="range" size="small" @change="loadTrends">
          <el-radio-button :value="7">近 7 日</el-radio-button>
          <el-radio-button :value="30">近 30 日</el-radio-button>
        </el-radio-group>
      </div>
    </header>

    <div
      v-if="overviewIncomplete || trendsIncomplete"
      role="status"
      class="mb-3 flex flex-wrap items-center gap-2 text-muted"
    >
      部分统计暂时不可用
      <el-button link type="primary" :loading="loadingOverview || loadingTrends" @click="retry">重新加载</el-button>
    </div>

    <!-- 核心指标：用户 / 角色 / 菜单 / 今日登录 / 今日请求 / 今日错误 -->
    <el-row v-loading="loadingOverview" :gutter="16">
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="用户总数" :value="stats?.userTotal ?? '—'" icon="person" color="#409eff" />
      </el-col>
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="角色总数" :value="stats?.roleTotal ?? '—'" icon="folder" color="#67c23a" />
      </el-col>
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="菜单总数" :value="stats?.menuTotal ?? '—'" icon="list" color="#e6a23c" />
      </el-col>
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="今日登录" :value="stats?.todayLoginCount ?? '—'" icon="graph-up" color="#f56c6c" />
      </el-col>
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="今日请求" :value="stats?.todayRequestCount ?? '—'" icon="arrow-repeat" color="#7262fd" />
      </el-col>
      <el-col :xs="12" :sm="8" :lg="4" class="my-1">
        <StatCard title="今日错误" :value="stats?.todayErrorCount ?? '—'" icon="exclamation-triangle" color="#e6a23c" />
      </el-col>
    </el-row>

    <!-- 登录趋势 / 请求与错误趋势 -->
    <el-row v-loading="loadingTrends" :gutter="16" class="mt-4 gap-y-4">
      <el-col :xs="24" :md="12">
        <el-card shadow="never">
          <template #header>近 {{ range }} 日登录趋势</template>
          <LiteTrend
            v-if="lite"
            :dates="loginTrend.dates"
            :series="[{ name: t('dashboard.logins'), values: loginTrend.counts }]"
          />
          <TrendChart v-else :data="loginTrend" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never">
          <template #header>近 {{ range }} 日请求与错误趋势</template>
          <LiteTrend
            v-if="lite"
            :dates="requestTrend.dates"
            :series="[
              { name: t('dashboard.requests'), values: requestTrend.requests },
              { name: t('dashboard.errors'), values: requestTrend.errors },
            ]"
          />
          <RequestTrendChart v-else :data="requestTrend" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 活跃用户趋势 / 操作类型分布 -->
    <el-row :gutter="16" class="mt-4 gap-y-4">
      <el-col :xs="24" :md="12">
        <el-card v-loading="loadingTrends" shadow="never">
          <template #header>近 {{ range }} 日活跃用户趋势</template>
          <LiteTrend
            v-if="lite"
            :dates="activeUserTrend.dates"
            :series="[{ name: t('dashboard.active'), values: activeUserTrend.counts }]"
          />
          <TrendChart v-else :data="activeUserTrend" name="活跃用户" />
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never">
          <!-- 括注的是「全部操作类型」的数量（图表只画 Top5），未加载完不显示，避免闪一下「共 0 种」 -->
          <template #header>
            <span>操作类型分布{{ distribution.length > 0 ? `（共 ${distribution.length} 种）` : '' }}</span>
          </template>
          <LiteRanking v-if="lite" :data="distribution" :top="5" />
          <div v-else class="h-75">
            <PieChart :data="distribution" :top-n="5" center-label="操作总数" unit="次" rose />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt-4 gap-y-4">
      <el-col :span="24">
        <el-card shadow="never">
          <template #header>各角色用户数</template>
          <LiteRanking
            v-if="lite"
            :data="roleUserCount.names.map((name, i) => ({ name, value: roleUserCount.counts[i] ?? 0 }))"
          />
          <div v-else class="h-75">
            <BarChart
              :x-data="roleUserCount.names"
              :series="[{ name: '用户数', data: roleUserCount.counts }]"
              highlight-max
              show-value
              :min-interval="1"
            />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
