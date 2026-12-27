/**
 * 字典数据组合式封装 —— **业务页面接入字典的标准入口**。
 *
 * 用「类型编码」取启用中的字典项，并在模块级缓存 + 并发去重，避免同一类型被重复请求。
 *
 * 用法示例（下拉）：
 * ```ts
 * const { options } = useDict('sys_user_sex');
 * // <el-select v-model="form.sex"><el-option v-for="d in options" :key="d.value" :label="d.label" :value="d.value" /></el-select>
 * ```
 *
 * 用法示例（表格里把值渲染成标签）：
 * ```ts
 * const { labelOf } = useDict('sys_user_sex');
 * // <span>{{ labelOf(row.sex) }}</span>
 * ```
 *
 * 字典管理修改后调用 refreshDictCache，登出或切换会话时只调用 clearDictCache。
 */

import { shallowReactive, toValue, type MaybeRefOrGetter } from 'vue';
import { getDictDataApi } from '@/api/dict';
import type { DictDataItem } from '@/types/api';

/** 模块级缓存：dictType → 字典数据（同一会话内跨页面/组件复用） */
const cache = shallowReactive(new Map<string, DictDataItem[]>());

/** 进行中的请求：同一类型的并发请求合并为一次 */
const inflight = shallowReactive(new Map<string, Promise<DictDataItem[]>>());

/** 拉取字典（命中缓存直接返回；并发合并；异常时回退空数组，不阻断页面） */
async function loadDict(dictType: string): Promise<DictDataItem[]> {
  if (!dictType) return [];
  const cached = cache.get(dictType);
  if (cached) {
    return cached;
  }
  const pending = inflight.get(dictType);
  if (pending) {
    return pending;
  }
  const task = getDictDataApi(dictType)
    .then((data) => {
      const list = data ?? [];
      if (inflight.get(dictType) === task) cache.set(dictType, list);
      return list;
    })
    .catch(() => [] as DictDataItem[])
    .finally(() => {
      if (inflight.get(dictType) === task) inflight.delete(dictType);
    });
  inflight.set(dictType, task);
  return task;
}

/**
 * 清空字典缓存。
 * @param dictType 指定类型则只清该类型；不传则清空全部
 */
export function clearDictCache(dictType?: string): void {
  if (dictType) {
    inflight.delete(dictType);
    cache.delete(dictType);
  } else {
    inflight.clear();
    cache.clear();
  }
}

/** 修改字典后更新本会话已经使用的选项。清理会话时不要重新请求。 */
export function refreshDictCache(dictType?: string): void {
  const types = dictType ? [dictType] : new Set([...cache.keys(), ...inflight.keys()]);
  clearDictCache(dictType);
  for (const type of types) void loadDict(type);
}

/** useDict 返回值。 */
export interface UseDictResult {
  /** 字典项（标签 + 值），可直接用于 el-select */
  options: Ref<DictDataItem[]>;
  /** 加载态 */
  loading: Ref<boolean>;
  /** 值 → 标签；未命中时原样返回该值（便于排查未维护的字典） */
  labelOf: (value: unknown) => string;
  /** 强制重新拉取（绕过缓存） */
  reload: () => Promise<void>;
}

/**
 * 使用字典。
 * @param dictType 字典类型编码
 */
export function useDict(source: MaybeRefOrGetter<string>): UseDictResult {
  const key = computed(() => toValue(source).trim());
  // 直接读取当前字典，切换类型或登出时不保留组件内的旧数据副本。
  const options = computed(() => cache.get(key.value) ?? []);
  const loading = computed(() => inflight.has(key.value));
  watch(
    key,
    (type) => {
      void loadDict(type);
    },
    { immediate: true },
  );

  async function reload(): Promise<void> {
    if (!key.value) return;
    clearDictCache(key.value);
    await loadDict(key.value);
  }

  /** 值 → 标签 */
  function labelOf(value: unknown): string {
    const key = String(value ?? '');
    const hit = options.value.find((item) => item.value === key);
    return hit ? hit.label : key;
  }

  return { options, loading, labelOf, reload };
}

/** 通用状态字典（启用 / 禁用）的返回值。 */
export interface UseStatusDictResult {
  /** 状态下拉/单选选项，**值为 number**（1 启用 / 0 禁用），可直接绑 v-model */
  statusOptions: Ref<Array<{ label: string; value: number }>>;
  /** 状态值 → 文案（1 → 启用）；未命中时原样返回数值字符串 */
  statusLabel: (value: unknown) => string;
}

/** 通用状态字典编码（字典管理中的「通用状态」）。 */
const STATUS_DICT_TYPE = 'sys_common_status';

/**
 * 通用状态字典（启用 / 禁用）的快捷封装 —— 项目内「状态」筛选、表单单选、列表标签统一用它。
 *
 * 背景：状态字段在本项目里是 `number`（1/0），而 `sys_dict_item.dict_value` 是字符串，
 * 这里统一把选项的 value 转成 number，业务侧无需每次手写 `Number(item.value)`。
 */
export function useStatusDict(): UseStatusDictResult {
  const { options, labelOf } = useDict(STATUS_DICT_TYPE);
  const statusOptions = computed(() =>
    options.value
      .filter((item) => item.value.trim() !== '' && Number.isFinite(Number(item.value)))
      .map((item) => ({ label: item.label, value: Number(item.value) })),
  );
  return { statusOptions, statusLabel: labelOf };
}
