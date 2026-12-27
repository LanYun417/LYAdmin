/**
 * 表格列显隐配置（按页面持久化到 localStorage）。
 *
 * 为什么需要：宽表（用户、HTTP 日志）列太多，不同角色关心的列不一样——
 * 运维只想看 IP 与耗时，管理员想看部门与角色。让用户自己关掉不关心的列，
 * 比继续横向滚动更好用。
 *
 * 约定：
 * - `fixed: true` 的列不可隐藏（如操作列、账号列），避免用户把关键列关掉后无从恢复；
 * - 配置按 `storageKey` 分页面存储，经 `utils/storage` 统一读写（JSON 透明 /
 *   隐私模式降级 / 统一 `ly_admin_` 前缀，登出时随 clearByPrefix 一并清理）；
 * - 读取时做「与当前列定义求交集」：列定义删除/改名后陈旧配置不会残留、也不会因缺键而隐藏新列。
 */

import { toValue, type MaybeRefOrGetter } from 'vue';
import { storage } from '@/utils/storage';

export interface TableColumnOption {
  /** 列标识（与页面里的 isVisible('xxx') 对应） */
  key: string;
  /** 列名（设置面板里的文案） */
  label: string;
  /** 固定显示，不可隐藏 */
  fixed?: boolean;
  /** 默认是否显示（不传为 true） */
  defaultVisible?: boolean;
}

/** storage 键前缀片段（最终键为 ly_admin_ + columns:<storageKey>） */
const STORAGE_PREFIX = 'columns:';

/** 不提供 storageKey 时只在当前组件实例内保存。 */
export function useTableColumns(
  storageKey: MaybeRefOrGetter<string | undefined>,
  options: MaybeRefOrGetter<TableColumnOption[]>,
) {
  const key = computed(() => toValue(storageKey));
  const columns = computed(() => toValue(options));
  function normalize(saved: Record<string, unknown> | null = {}) {
    return Object.fromEntries(
      columns.value.map((column) => {
        const value = saved?.[column.key];
        return [column.key, column.fixed || (typeof value === 'boolean' ? value : column.defaultVisible !== false)];
      }),
    );
  }
  function load() {
    return normalize(key.value ? storage.get<Record<string, unknown>>(STORAGE_PREFIX + key.value, {}) : {});
  }
  const visible = ref<Record<string, boolean>>(load());
  watch(key, () => {
    visible.value = load();
  });
  watch(
    columns,
    () => {
      visible.value = normalize(visible.value);
    },
    { deep: true },
  );
  function isVisible(name: string) {
    return visible.value[name] !== false;
  }
  function applyVisible(value: Record<string, boolean>) {
    visible.value = normalize(value);
    if (key.value) storage.set(STORAGE_PREFIX + key.value, visible.value);
  }
  function setVisible(name: string, value: boolean) {
    applyVisible({ ...visible.value, [name]: value });
  }
  function reset() {
    visible.value = normalize();
    if (key.value) storage.remove(STORAGE_PREFIX + key.value);
  }
  return {
    get columns() {
      return columns.value;
    },
    visible,
    isVisible,
    setVisible,
    applyVisible,
    reset,
  };
}
