/**
 * useTable 组合式测试。
 *
 * 锁死四条规则：
 * 1. 挂载即拉取首屏（immediate 默认 true）；
 * 2. search 重置到第 1 页并重新拉取；
 * 3. **reset 把筛选条件完整恢复为 defaultQuery（含 dateRange 这类「看起来在
 *    query 外、实则也在 defaultQuery 里」的字段）**——这是回归测试：
 *    曾因页面把 dateRange 放在 query 外面（独立 ref），reset 够不着，点「重置」
 *    后时间选择器数值还在（issue：登录日志页）；
 * 4. 竞态保护：乱序响应只有最后一次落地。
 */
import { describe, expect, it, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, h, reactive } from 'vue';

const { useTable } = await import('@/composables/useTable');

/** 测试载体组件：把 useTable 的状态与动作暴露给断言。 */
/** mock 的 fetchApi：显式声明参数，否则 vi.fn 的 calls[0] 会被推断为空 tuple */
type MockFetch = (params: Record<string, unknown> & { page: number; pageSize: number }) => Promise<
  | {
      list: unknown[];
      total: number;
    }
  | unknown[]
>;

function makeHarness(
  defaultQuery: Record<string, unknown>,
  fetchApi: ReturnType<typeof vi.fn<MockFetch>> = vi.fn<MockFetch>(async () => ({ list: [], total: 0 })),
) {
  const state: Record<string, unknown> = {};
  const Comp = defineComponent({
    setup() {
      const table = useTable(fetchApi as never, defaultQuery as never);
      Object.assign(state, table);
      return () => h('div');
    },
  });
  return { Comp, state, fetchApi };
}

describe('useTable', () => {
  it('支持响应式默认条件，请求快照独立，重置清理临时字段', async () => {
    const filter = reactive({ days: ['一'] });
    const { Comp, state, fetchApi } = makeHarness(filter);
    const page = mount(Comp);
    await flushPromises();
    const query = state.query as { days: string[]; extra?: number };
    query.days.push('二');
    query.extra = 1;
    filter.days[0] = '三';
    expect(fetchApi.mock.calls[0][0].days).toEqual(['一']);
    (state.reset as () => void)();
    await flushPromises();
    expect(query.days).toEqual(['一']);
    expect(query).not.toHaveProperty('extra');
    page.unmount();
  });
  it('挂载即拉取首屏', async () => {
    const fetchApi = vi.fn<MockFetch>(async () => ({ list: [], total: 0 }));
    const { Comp } = makeHarness({ k: '' }, fetchApi);
    mount(Comp);
    await flushPromises();
    expect(fetchApi).toHaveBeenCalledTimes(1);
    // 首屏带 page=1
    expect(fetchApi.mock.calls[0]![0]).toMatchObject({ page: 1 });
  });

  it('search：重置到第 1 页并重新拉取', async () => {
    const { Comp, state, fetchApi } = makeHarness({ k: '' });
    mount(Comp);
    await flushPromises();
    (state.query as { k: string; page: number }).k = 'x';
    (state.query as { page: number }).page = 3;
    (state.search as () => void)();
    await flushPromises();
    expect(fetchApi).toHaveBeenCalledTimes(2);
    expect((state.query as { page: number }).page).toBe(1);
  });

  it('reset：完整恢复 defaultQuery（含 dateRange）', async () => {
    const { Comp, state, fetchApi } = makeHarness({
      username: '',
      dateRange: [] as string[],
    });
    mount(Comp);
    await flushPromises();

    // 用户把筛选条件改脏
    const q = state.query as { username: string; dateRange: string[]; page: number };
    q.username = 'visitor';
    q.dateRange = ['2026-11-03T00:00:00', '2026-12-13T00:00:00'];
    q.page = 5;

    (state.reset as () => void)();
    await flushPromises();

    // 关键断言：dateRange 被清空——防止「点重置后时间选择器数值还在」复现
    expect(q.username).toBe('');
    expect(q.dateRange).toEqual([]);
    expect(q.page).toBe(1);
    expect(fetchApi).toHaveBeenCalledTimes(2);
  });

  it('reset 后 defaultQuery 的引用不被污染（再次修改 query 不影响默认值）', async () => {
    const defaultQuery = { username: '', dateRange: [] as string[] };
    const { Comp, state } = makeHarness(defaultQuery);
    mount(Comp);
    await flushPromises();

    const q = state.query as { username: string; dateRange: string[] };
    q.username = 'dirty';
    q.dateRange.push('2026-01-01T00:00:00');

    (state.reset as () => void)();
    await flushPromises();

    expect(q.username).toBe('');
    expect(q.dateRange).toEqual([]);
    // defaultQuery 自身未被 push 污染
    expect(defaultQuery.dateRange).toEqual([]);
  });

  it('末页删除后，基于最新总数补查最后一个有效页', async () => {
    const fetchApi = vi
      .fn<MockFetch>()
      .mockResolvedValueOnce({ list: [{ id: 1 }], total: 41 })
      .mockResolvedValueOnce({ list: [], total: 40 })
      .mockResolvedValueOnce({ list: [{ id: 21 }], total: 40 });
    const { Comp, state } = makeHarness({ name: 'a' }, fetchApi);
    mount(Comp);
    await flushPromises();
    (state.changePage as (page: number) => void)(3);
    await flushPromises();
    expect(fetchApi).toHaveBeenCalledTimes(3);
    expect(fetchApi.mock.calls[2]?.[0]).toMatchObject({ page: 2, name: 'a' });
    expect(state.query).toMatchObject({ page: 2 });
    expect(state.list).toMatchObject({ value: [{ id: 21 }] });
  });

  it('非分页数组也能使用筛选和重置', async () => {
    const rows = [{ id: 2, children: [] }];
    const fetch = vi.fn<MockFetch>(async () => rows);
    const { Comp, state } = makeHarness({}, fetch);
    mount(Comp);
    await flushPromises();
    expect(state.total).toMatchObject({ value: 1 });
    expect(state.list).toMatchObject({ value: rows });
    (state.reset as () => void)();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('自动加载失败可重试并清除错误状态', async () => {
    const fail = new Error('offline');
    const fetchApi = vi.fn<MockFetch>().mockRejectedValueOnce(fail).mockResolvedValue({ list: [], total: 0 });
    const { Comp, state } = makeHarness({}, fetchApi);
    mount(Comp);
    await flushPromises();
    expect(state.error).toMatchObject({ value: fail });
    (state.refresh as () => void)();
    await flushPromises();
    expect(state.error).toMatchObject({ value: undefined });
  });

  it('竞态保护：乱序响应只有最后一次落地', async () => {
    let resolveFirst: (v: { list: unknown[]; total: number }) => void = () => {};
    const fetchApi = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(async () => ({ list: [{ id: 2 }], total: 2 }));
    const { Comp, state } = makeHarness({ k: '' }, fetchApi);
    mount(Comp);
    await flushPromises();

    // 第一次请求未返回时发第二次；先收到第二次响应，再让第一次迟到落地
    (state.search as () => void)();
    await flushPromises();
    resolveFirst({ list: [{ id: 1 }], total: 1 });
    await flushPromises();

    // 迟到的第一次响应必须被丢弃（state.list 是 Ref，取 .value）
    expect((state.list as { value: { id: number }[] }).value[0]!.id).toBe(2);
    expect((state.total as { value: number }).value).toBe(2);
  });
});
