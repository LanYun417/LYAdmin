<script setup lang="ts">
import { catalog, searchExamples } from './catalog';

defineProps<{ current: string }>();
const emit = defineEmits<{ select: [id: string] }>();
const keyword = ref('');
const opened = ref(false);
const directory = ref<HTMLElement>();
const results = computed(() => searchExamples(keyword.value));
const groups = [...new Set(catalog.map((entry) => entry.group))];
const sections = computed(() =>
  groups
    .map((title) => ({ title, items: results.value.filter((item) => item.group === title) }))
    .filter((section) => section.items.length),
);
function select(id?: string) {
  if (!id) return;
  opened.value = false;
  emit('select', id);
}
function showCurrent() {
  const list = directory.value;
  const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!active || !list) return;
  const rect = active.getBoundingClientRect();
  const bounds = list.getBoundingClientRect();
  if (rect.bottom > bounds.bottom || rect.top < bounds.top) list.scrollTop += rect.top - bounds.top - 36;
}
onMounted(showCurrent);
watch(opened, () => void nextTick(showCurrent));
</script>
<template>
  <aside class="directory" :class="{ 'is-open': opened }">
    <div class="directory__head">
      <h1>组件库</h1>
      <span>{{ catalog.length }} 个示例</span>
      <button
        class="directory__toggle"
        type="button"
        :aria-expanded="opened"
        aria-controls="gallery-catalog"
        @click="opened = !opened"
      >
        <i :class="opened ? 'bi bi-chevron-up' : 'bi bi-list-ul'" aria-hidden="true" />
        {{ opened ? '收起' : '选择示例' }}
      </button>
    </div>
    <div id="gallery-catalog" class="directory__body">
      <div class="directory__search">
        <el-input
          v-model="keyword"
          clearable
          placeholder="搜索组件或场景"
          aria-label="搜索组件或场景"
          @keydown.enter.prevent="select(results[0]?.id)"
          @keydown.esc="keyword = ''"
        >
          <template #prefix><i class="bi bi-search" aria-hidden="true" /></template>
        </el-input>
      </div>
      <nav ref="directory" aria-label="组件目录" class="directory__list">
        <section v-for="section in sections" :key="section.title">
          <h2>{{ section.title }}</h2>
          <button
            v-for="entry in section.items"
            :key="entry.id"
            type="button"
            :data-example="entry.id"
            :aria-current="entry.id === current ? 'page' : undefined"
            :title="entry.id"
            @click="select(entry.id)"
          >
            <i class="bi" :class="'bi-' + entry.icon" aria-hidden="true" />
            {{ entry.title }}
          </button>
        </section>
        <div v-if="!results.length" class="p-5 text-center text-sm text-muted">
          未找到匹配的组件
          <el-button link type="primary" @click="keyword = ''">清空搜索</el-button>
        </div>
      </nav>
    </div>
  </aside>
</template>
<style scoped>
.directory {
  position: sticky;
  top: 12px;
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-height: max(390px, calc(100dvh - 154px));
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
}

.directory__head {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 18px 18px 14px;
}

.directory__head h1 {
  font-size: 18px;
  font-weight: 650;
  color: var(--el-text-color-primary);
}

.directory__head span {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.directory button {
  background: transparent;
  border: 0;
}

.directory__toggle {
  display: none;
  gap: 6px;
  align-items: center;
  margin-left: auto;
  color: var(--el-color-primary);
  cursor: pointer;
}

.directory__body {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.directory__search {
  padding: 0 14px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.directory__list {
  padding: 0 10px 14px;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-color: var(--el-border-color) transparent;
  scrollbar-width: thin;
}

.directory__list h2 {
  margin: 16px 10px 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
}

.directory__list button {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 10px 12px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--el-text-color-regular);
  text-align: left;
  cursor: pointer;
  border-radius: 7px;
}

.directory__list i {
  font-size: 16px;
  line-height: 1;
}

.directory__list button:hover {
  background: var(--el-fill-color-light);
}

.directory__list button[aria-current] {
  font-weight: 600;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

@container (width <= 820px) {
  .directory {
    position: static;
    max-height: 65dvh;
  }

  .directory__toggle {
    display: inline-flex;
  }

  .directory__head {
    padding: 12px 14px;
  }

  .directory__head h1 {
    font-size: 16px;
  }

  .directory:not(.is-open) .directory__body {
    display: none;
  }
}
</style>
