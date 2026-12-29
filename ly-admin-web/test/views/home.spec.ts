import { flushPromises, mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { i18n } from '@/locales';
import Home from '@/views/home/index.vue';
import * as dashboard from '@/api/dashboard';

vi.mock('@/api/dashboard', () => ({
  getDashboardOverviewApi: vi.fn(async () => ({
    stats: { userTotal: 20 },
    distribution: [],
    roles: { names: [], counts: [] },
  })),
  getDashboardTrendsApi: vi.fn(async (days: number) => ({
    logins: { dates: ['day'], counts: [days] },
    active: { dates: [], counts: [] },
    requests: { dates: [], requests: [], errors: [] },
  })),
}));
vi.mock('@/store/modules/user', () => ({ useUserStore: () => ({ nickname: 'Test' }) }));
vi.mock('@/views/home/components/TrendChart.vue', () => ({
  default: { props: ['data'], template: '<span class="trend">{{ data.counts[0] }}</span>' },
}));
vi.mock('@/components/chart/BarChart/index.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/components/chart/PieChart/index.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/views/home/components/RequestTrendChart.vue', () => ({ default: { template: '<div />' } }));

it('切换范围只请求一次趋势，迟到的 7 日数据不会覆盖 30 日结果', async () => {
  let finish!: (data: dashboard.DashboardTrends) => void;
  vi.mocked(dashboard.getDashboardTrendsApi).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const box = { template: '<div><slot /></div>' };
  const page = mount(Home, {
    global: {
      plugins: [i18n],
      directives: { loading: () => {} },
      stubs: {
        ElCard: box,
        ElButton: true,
        ElRow: box,
        ElCol: box,
        StatCard: true,
        ElRadioButton: true,
        ElRadioGroup: {
          template: `<button class="switch" @click="$emit('update:modelValue',30); $emit('change',30)" />`,
        },
      },
    },
  });
  await page.get('.switch').trigger('click');
  await flushPromises();
  expect(page.get('.trend').text()).toBe('30');
  finish({ logins: { dates: ['day'], counts: [7] }, active: null, requests: null });
  await flushPromises();
  expect(page.get('.trend').text()).toBe('30');
  expect(page.find('[role="status"]').exists()).toBe(false);
  expect(dashboard.getDashboardTrendsApi).toHaveBeenCalledTimes(2);
  expect(dashboard.getDashboardTrendsApi).toHaveBeenLastCalledWith(30);
  expect(dashboard.getDashboardOverviewApi).toHaveBeenCalledTimes(1);
  page.unmount();
});
