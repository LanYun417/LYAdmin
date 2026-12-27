<script setup lang="ts">
import type { Component } from 'vue';
import CopyText from '@/components/CopyText/index.vue';
import GalleryDirectory from '@/gallery/GalleryDirectory.vue';
import { resolveExample } from '@/gallery/catalog';
import { examples, sources, fileFor } from '@/gallery/modules';

defineOptions({ name: 'Gallery' });
const route = useRoute();
const router = useRouter();
const current = shallowRef(resolveExample(route.query.demo, route.hash));
const root = ref<HTMLElement>();
const demo = shallowRef<Component>();
const failed = ref(false);
const code = ref('');
const sourceFailed = ref(false);
const version = ref(0);
const tabs = [
  { id: 'preview', name: '在线演示' },
  { id: 'code', name: '示例源码' },
  { id: 'api', name: '接口说明' },
] as const;
const panel = ref<(typeof tabs)[number]['id']>('preview');
function choose(id: string) {
  panel.value = 'preview';
  void router.replace({ name: 'Gallery', query: { ...route.query, demo: id } });
  const scroll = root.value?.closest('.el-scrollbar__wrap');
  if (scroll) scroll.scrollTop = 0;
}
watch(
  () => route.fullPath,
  () => {
    if (route.name === 'Gallery') current.value = resolveExample(route.query.demo, route.hash);
  },
);
watch(
  [current, version],
  ([entry], _, onCleanup) => {
    const file = fileFor(entry.id);
    let cancelled = false;
    onCleanup(() => {
      cancelled = true;
    });
    demo.value = undefined;
    failed.value = false;
    sourceFailed.value = false;
    code.value = '';
    void examples[file]()
      .then((view) => {
        if (!cancelled) demo.value = view;
      })
      .catch(() => {
        if (!cancelled) failed.value = true;
      });
    void sources[file]()
      .then((source) => {
        if (!cancelled) code.value = source.trimEnd();
      })
      .catch(() => {
        if (!cancelled) sourceFailed.value = true;
      });
  },
  { immediate: true },
);
</script>
<template>
  <div ref="root" class="gallery">
    <div class="gallery__layout">
      <GalleryDirectory :current="current.id" @select="choose" />
      <article class="example">
        <header class="example__head">
          <div class="example__title">
            <h2>{{ current.title }}</h2>
            <code>{{ current.id }}</code>
          </div>
          <p>{{ current.description }}</p>
        </header>
        <section class="example__card">
          <div class="example__tools">
            <nav aria-label="示例视图" class="example__tabs">
              <button
                v-for="tab in tabs"
                :key="tab.id"
                type="button"
                :aria-pressed="panel === tab.id"
                @click="panel = tab.id"
              >
                {{ tab.name }}
              </button>
            </nav>
            <div class="example__actions">
              <button
                v-if="panel === 'preview'"
                type="button"
                aria-label="还原示例"
                title="还原示例"
                @click="version++"
              >
                <i class="bi bi-arrow-counterclockwise" aria-hidden="true" />
              </button>
              <CopyText hide-text :text="code" label="复制代码" @error="panel = 'code'" />
            </div>
          </div>
          <div
            v-show="panel === 'preview'"
            class="example__preview"
            :class="{ 'has-table': ['ProTable', 'TablePage'].includes(current.id) }"
          >
            <div v-if="failed" role="alert" class="example__notice">
              示例加载失败 <el-button link type="primary" @click="version++">重试</el-button>
            </div>
            <component :is="demo" v-else-if="demo" :key="current.id + version" />
            <el-skeleton v-else :rows="4" animated />
          </div>
          <div v-if="panel === 'code'" class="example__source">
            <div v-if="sourceFailed" role="alert" class="example__notice">
              源码加载失败 <el-button link type="primary" @click="version++">重试</el-button>
            </div>
            <template v-else>
              <div class="example__file">
                <i class="bi bi-file-earmark-code" aria-hidden="true" />src/gallery/examples/{{ current.id }}Example.vue
              </div>
              <pre tabindex="0" aria-label="示例源代码"><code>{{ code }}</code></pre>
            </template>
          </div>
          <dl v-if="panel === 'api'" class="example__api">
            <div v-for="[name, type, desc] in current.api" :key="name">
              <dt>
                <code>{{ name }}</code>
                <span>{{ type }}</span>
              </dt>
              <dd>{{ desc }}</dd>
            </div>
          </dl>
        </section>
        <footer class="example__notes">
          <h3><i class="bi bi-lightbulb" aria-hidden="true" />接入说明</h3>
          <p>{{ current.tip }}</p>
          <div class="example__related">
            <span>相关组件与工具</span><code>{{ current.related }}</code>
          </div>
        </footer>
      </article>
    </div>
  </div>
</template>
<style scoped>
.gallery {
  width: 100%;
  container-type: inline-size;
  line-height: 1.6;
  color: var(--el-text-color-regular);
}

.gallery__layout {
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  max-width: 1570px;
  margin: 0 auto;
}

.example {
  min-width: 0;
}

.example__head {
  padding: 6px 2px 18px;
}

.example__title {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.example__title h2 {
  font-size: 24px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--el-text-color-primary);
}

.example__title code {
  padding: 2px 8px;
  font-size: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 5px;
}

.example__head p {
  margin-top: 6px;
  font-size: 14px;
}

.example__card,
.example__notes {
  min-width: 0;
  overflow: hidden;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
}

.example__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.example__tabs,
.example__actions {
  display: flex;
  gap: 24px;
  align-items: center;
}

.example__tabs button,
.example__actions button {
  background: transparent;
  border: 0;
}

.example__tabs button {
  padding: 14px 0 12px;
  font-size: 14px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  border-bottom: 2px solid transparent;
}

.example__tabs button:hover,
.example__actions button:hover {
  color: var(--el-color-primary);
}

.example__tabs button[aria-pressed='true'] {
  font-weight: 600;
  color: var(--el-color-primary);
  border-color: var(--el-color-primary);
}

.example__actions {
  gap: 12px;
  min-height: 40px;
}

.example__actions button {
  padding: 2px;
  font-size: 17px;
  color: var(--el-text-color-secondary);
  cursor: pointer;
}

.example__actions :deep(.bi-clipboard) {
  margin-right: 6px;
}

.example__preview {
  min-width: 0;
  padding: 24px;
}

.example__preview.has-table {
  padding: 18px;
}

.example__preview :deep(.table-page__filter .el-form-item) {
  max-width: 100%;
}

.example__notice {
  padding: 40px;
  text-align: center;
}

.example__source {
  color: #dce7f5;
  background: #172133;
}

.example__file {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 12px 20px;
  font: 13px/1.6 monospace;
  color: #adc2e2;
  overflow-wrap: anywhere;
  border-bottom: 1px solid #334056;
}

.example__source pre {
  max-height: 60dvh;
  padding: 18px 20px;
  margin: 0;
  overflow: auto;
  font:
    13px/1.8 ui-monospace,
    monospace;
  tab-size: 2;
}

.example__api > div {
  display: grid;
  grid-template-columns: minmax(215px, 36%) minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 15px 22px;
  font-size: 14px;
  overflow-wrap: anywhere;
}

.example__api > div + div {
  border-top: 1px solid var(--el-border-color-lighter);
}

.example__api code {
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.example__api span {
  display: block;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.example__notes {
  padding: 18px 22px;
  margin-top: 16px;
}

.example__notes h3 {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.example__notes i {
  color: var(--el-color-primary);
}

.example__notes p {
  margin: 6px 0 12px;
  font-size: 14px;
}

.example__related {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: baseline;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.example__related span {
  color: var(--el-text-color-secondary);
}

@container (width <= 1080px) {
  .gallery__layout {
    grid-template-columns: 202px minmax(0, 1fr);
    gap: 14px;
  }

  .example__preview {
    padding: 18px;
  }
}

@container (width <= 820px) {
  .gallery__layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .example__head {
    padding: 3px 0 14px;
  }

  .example__title h2 {
    font-size: 21px;
  }
}

@container (width <= 560px) {
  .example__tools {
    padding: 0 12px;
  }

  .example__tabs {
    gap: 14px;
  }

  .example__tabs button {
    font-size: 13px;
  }

  .example__actions {
    gap: 8px;
    margin-left: auto;
  }

  .example__preview,
  .example__preview.has-table,
  .example__notes {
    padding: 14px;
  }

  .example__preview.has-table :deep(.el-card__body) {
    padding: 12px;
  }

  .example__preview.has-table :deep(.search-fields .el-form-item) {
    width: 100%;
    margin-right: 0;
  }

  .example__preview.has-table :deep(.el-form-item__content) {
    min-width: 0;
  }

  .example__preview.has-table :deep(.pro-table-filter) {
    width: 100%;
  }

  .example__api > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    padding: 12px 14px;
  }

  .example__source pre {
    padding: 12px;
    font-size: 12px;
  }
}
</style>
