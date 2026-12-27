import { getSessionKey } from '@/utils/auth';

/** 页面可传入已加载的选项，未传时由组件加载。选项只属于当前组件和会话。 */
export function useOptionList<T>(source: () => T[] | undefined, request: () => Promise<T[]>) {
  const rows = shallowRef<T[]>([]);
  const loading = ref(false);
  const failed = ref(false);
  let seq = 0;

  function clear() {
    seq++;
    rows.value = [];
    loading.value = false;
    failed.value = false;
  }

  async function reload() {
    clear();
    const current = seq;
    if (source() !== undefined) return;
    loading.value = true;
    try {
      const items = await request();
      if (current === seq) rows.value = items;
    } catch {
      if (current === seq) failed.value = true;
    } finally {
      if (current === seq) loading.value = false;
    }
  }

  watch(source, reload, { immediate: true });
  watch(getSessionKey, clear, { flush: 'sync' });
  onBeforeUnmount(clear);
  return { options: computed(() => source() ?? rows.value), reload, loading, failed };
}
