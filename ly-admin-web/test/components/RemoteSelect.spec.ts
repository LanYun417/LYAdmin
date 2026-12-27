import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import RemoteSelect from '@/components/RemoteSelect/index.vue';
import { clearSession, setSessionKey } from '@/utils/auth';
import type { LoadOptions, RemoteOption } from '@/components/RemoteSelect/types';

const elSelect = {
  name: 'SelectStub',
  props: ['remoteMethod', 'modelValue', 'loading'],
  emits: ['visible-change', 'update:modelValue'],
  template: '<div><slot/><slot name="footer"/></div>',
};
function view(request: LoadOptions<number>) {
  const wrapper = mount(RemoteSelect<number>, {
    props: {
      request,
      minChars: 1,
      multiple: true,
      pageSize: 1,
      modelValue: [1],
      initialOptions: [{ value: 1, label: '已选' }],
    },
    global: {
      stubs: {
        ElSelect: elSelect,
        ElOption: { props: ['label'], template: '<span>{{ label }}</span>' },
        ElButton: { template: '<button><slot /></button>' },
      },
    },
  });
  const select = wrapper.getComponent({ name: 'SelectStub' });
  async function search(kw: string) {
    select.props('remoteMethod')(kw);
    await vi.advanceTimersByTimeAsync(260);
  }
  return { wrapper, select, search };
}

afterEach(() => {
  vi.useRealTimers();
  clearSession();
});

describe('RemoteSelect', () => {
  it('防抖、按页加载，切换关键词后只保留已选标签', async () => {
    vi.useFakeTimers();
    const request = vi
      .fn<LoadOptions<number>>()
      .mockResolvedValueOnce({ list: [{ label: '乙', value: 2 }], total: 2 })
      .mockResolvedValueOnce({ list: [{ label: '丙', value: 3 }], total: 2 })
      .mockResolvedValueOnce([{ label: '丁', value: 4 }]);
    const { select, wrapper, search } = view(request);
    select.props('remoteMethod')('a');
    await search('abc ');
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ keyword: 'abc', page: 1, pageSize: 1 });
    expect(wrapper.text()).toContain('加载更多');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(request).toHaveBeenLastCalledWith({ keyword: 'abc', page: 2, pageSize: 1 });
    expect(wrapper.text()).toContain('丙');
    expect(wrapper.text()).not.toContain('加载更多');
    await search('xyz');
    expect(wrapper.text()).toContain('已选');
    expect(wrapper.text()).not.toContain('丙');
    expect(wrapper.text()).toContain('丁');
    wrapper.unmount();
  });

  it('同一关键词可以重试，切换会话后忽略旧结果', async () => {
    vi.useFakeTimers();
    const request = vi.fn<LoadOptions<number>>().mockRejectedValueOnce(new Error('offline'));
    let done!: (rows: RemoteOption<number>[]) => void;
    request.mockReturnValueOnce(
      new Promise((resolve) => {
        done = resolve;
      }),
    );
    const { wrapper, search } = view(request);
    await search('example');
    expect(wrapper.text()).toContain('重试');
    await wrapper.get('button').trigger('click');
    expect(request).toHaveBeenCalledTimes(2);
    setSessionKey('next-demo-session');
    done([{ label: '旧账号', value: 7 }]);
    await flushPromises();
    expect(wrapper.text()).not.toContain('旧账号');
    expect(wrapper.text()).not.toContain('已选');
    wrapper.unmount();
  });

  it('旧搜索响应晚到时不会覆盖新结果', async () => {
    vi.useFakeTimers();
    let done!: (rows: RemoteOption<number>[]) => void;
    const request = vi
      .fn<LoadOptions<number>>()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          done = resolve;
        }),
      )
      .mockResolvedValueOnce([{ label: '新结果', value: 2 }]);
    const { wrapper, search } = view(request);
    await search('old');
    await search('new');
    done([{ label: '过期', value: 3 }]);
    await flushPromises();
    expect(wrapper.text()).toContain('新结果');
    expect(wrapper.text()).not.toContain('过期');
    wrapper.unmount();
  });
});
