<script setup lang="ts" generic="T extends string | number">
import { debounce } from 'lodash-es';
import { getSessionKey } from '@/utils/auth';
import type { LoadOptions, RemoteOption } from './types';

defineOptions({ name: 'RemoteSelect' });
const props = withDefaults(
  defineProps<{
    request: LoadOptions<T>;
    initialOptions?: RemoteOption<T>[];
    pageSize?: number;
    minChars?: number;
    multiple?: boolean;
  }>(),
  { pageSize: 20, minChars: 0 },
);

const model = defineModel<T | T[]>();
const items = shallowRef<RemoteOption<T>[]>([]);
const selected = shallowRef<RemoteOption<T>[]>([]);
const keyword = ref('');
const page = ref(0);
const loading = ref(false);
const failed = ref(false);
const hasMore = ref(false);
const canSearch = computed(() => keyword.value.length >= props.minChars);
let seq = 0;

function unique(rows: RemoteOption<T>[]) {
  return Array.from(new Map(rows.map((row) => [row.value, row])).values());
}

// 只保留当前结果和已选项，避免每次搜索都累积整页用户数据。
watch(
  [model, items, () => props.initialOptions],
  () => {
    const value = model.value;
    const ids = new Set(Array.isArray(value) ? value : [value]);
    selected.value = unique([...selected.value, ...(props.initialOptions ?? []), ...items.value]).filter((row) =>
      ids.has(row.value),
    );
  },
  { immediate: true, deep: true, flush: 'sync' },
);
const choices = computed(() => unique([...items.value, ...selected.value]));

async function loadNext() {
  if (!canSearch.value || loading.value) return;
  const current = ++seq;
  loading.value = true;
  failed.value = false;
  const next = page.value + 1;
  try {
    const result = await props.request({ keyword: keyword.value, page: next, pageSize: props.pageSize });
    if (current !== seq) return;
    const rows = Array.isArray(result) ? result : result.list;
    items.value = unique([...items.value, ...rows]);
    page.value = next;
    hasMore.value = !Array.isArray(result) && rows.length > 0 && next * props.pageSize < result.total;
  } catch {
    if (current === seq) failed.value = true;
  } finally {
    if (current === seq) loading.value = false;
  }
}

const delayed = debounce(loadNext, 250);
function reset() {
  seq++;
  delayed.cancel();
  loading.value = false;
  failed.value = false;
  hasMore.value = false;
  items.value = [];
  page.value = 0;
}
function search(text: string) {
  reset();
  keyword.value = text.trim();
  if (canSearch.value) delayed();
}
function reload() {
  reset();
  return loadNext();
}
function onVisible(visible: boolean) {
  if (visible) {
    keyword.value = '';
    void reload();
  } else {
    reset();
  }
}
watch(
  getSessionKey,
  () => {
    reset();
    keyword.value = '';
    selected.value = [];
  },
  { flush: 'sync' },
);
onBeforeUnmount(reset);
defineExpose({ reload });
</script>

<template>
  <el-select
    v-model="model"
    class="w-full"
    filterable
    remote
    clearable
    :multiple="multiple"
    :debounce="0"
    :loading="loading && !items.length"
    :remote-method="search"
    @visible-change="onVisible"
  >
    <el-option
      v-for="item in choices"
      :key="item.value"
      :label="item.label"
      :value="item.value"
      :disabled="item.disabled"
    />
    <template v-if="!canSearch" #empty
      ><p class="p-3 text-center text-sm text-muted">请输入至少 {{ minChars }} 个字符</p></template
    >
    <template v-if="failed || hasMore" #footer>
      <el-button type="primary" link :loading="loading" @mousedown.prevent @click.stop="loadNext">
        {{ failed ? '加载失败，点击重试' : '加载更多' }}
      </el-button>
    </template>
  </el-select>
</template>
