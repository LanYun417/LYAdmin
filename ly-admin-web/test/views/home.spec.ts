import { flushPromises, mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import Home from '@/views/home/index.vue';
import * as dashboard from '@/api/dashboard';

vi.mock('@/api/dashboard', () => ({
  getDashboardStatsApi: vi.fn(async () => ({ userTotal: 20 })),
  getOperationDistributionApi: vi.fn(async () => []),
  getRoleUserCountApi: vi.fn(async () => ({ names: [], counts: [] })),
  getRequestTrendApi: vi.fn(async () => ({ dates: [], requests: [], errors: [] })),
  getActiveUserTrendApi: vi.fn(async () => ({ dates: [], counts: [] })),
  getLoginTrendApi: vi.fn(async (days: number) => ({ dates: ['day'], counts: [days] })),
}));
vi.mock('@/store/modules/user', () => ({ useUserStore: () => ({ nickname: 'Test' }) }));
vi.mock('@/views/home/components/TrendChart.vue', () => ({
  default: { props: ['data'], template: '<span class="trend">{{ data.counts[0] }}</span>' },
}));
vi.mock('@/views/home/components/BarChart.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/views/home/components/PieChart.vue', () => ({ default: { template: '<div />' } }));
vi.mock('@/views/home/components/RequestTrendChart.vue', () => ({ default: { template: '<div />' } }));

it('切换范围只请求三个趋势，迟到的 7 日数据不会覆盖 30 日结果', async () => {
  let finish!: (data: { dates: string[]; counts: number[] }) => void;
  vi.mocked(dashboard.getLoginTrendApi).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const box = { template: '<div><slot /></div>' };
  const page = mount(Home, {
    global: {
      directives: { loading: () => {} },
      stubs: {
        ElCard: box,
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
  finish({ dates: ['day'], counts: [7] });
  await flushPromises();
  expect(page.get('.trend').text()).toBe('30');
  for (const fn of [dashboard.getLoginTrendApi, dashboard.getRequestTrendApi, dashboard.getActiveUserTrendApi]) {
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith(30);
  }
  for (const fn of [
    dashboard.getDashboardStatsApi,
    dashboard.getOperationDistributionApi,
    dashboard.getRoleUserCountApi,
  ]) {
    expect(fn).toHaveBeenCalledTimes(1);
  }
  page.unmount();
});
