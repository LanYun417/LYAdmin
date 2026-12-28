<script setup lang="ts">
/**
 * 全局命令面板（Ctrl / ⌘ + K）。
 * 职责：按关键字快速跳转后台菜单，并执行少量全局快捷操作。
 *
 * 菜单来源是 userStore.menus（与侧栏同一份权限菜单），因此面板里能搜到的
 * 就是当前账号有权限访问的页面，不会越权暴露入口。
 */
import { useRouter } from 'vue-router';
import { useUserStore } from '@/store/modules/user';
import { useAppStore } from '@/store/modules/app';
import type { MenuNode } from '@/types/api';

defineOptions({ name: 'CommandPalette' });

const OPEN_EVENT = 'ly:open-command-palette';

const router = useRouter();
const userStore = useUserStore();
const appStore = useAppStore();

const visible = ref(false);
const keyword = ref('');
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);

interface PaletteItem {
  key: string;
  group: string;
  title: string;
  subtitle?: string;
  icon?: string;
  run: () => void;
}

interface MenuEntry {
  path: string;
  title: string;
  titleEn?: string;
  icon?: string;
}

/** 递归收集可跳转的菜单叶子，路径规则与 SidebarItem 保持一致。 */
function collectMenuEntries(nodes: MenuNode[], basePath: string, bucket: MenuEntry[]): void {
  for (const node of nodes) {
    if (node.menuType === 'F' || node.status === 0 || node.visible === 0) {
      continue;
    }
    const raw = node.path ?? '';
    const full = raw
      ? /^https?:\/\//.test(raw) || raw.startsWith('/')
        ? raw
        : `${basePath}/${raw}`.replace(/\/{2,}/g, '/')
      : basePath;
    const children = (node.children ?? []).filter(
      (child) => child.menuType !== 'F' && child.status !== 0 && child.visible !== 0,
    );
    if (children.length > 0) {
      collectMenuEntries(children, full, bucket);
    } else if (node.menuType !== 'M' && full) {
      bucket.push({
        path: full,
        title: node.menuName,
        titleEn: node.menuNameEn ?? undefined,
        icon: node.icon ?? undefined,
      });
    }
  }
}

const menuEntries = computed<MenuEntry[]>(() => {
  const bucket: MenuEntry[] = [];
  collectMenuEntries(userStore.menus ?? [], '', bucket);
  return bucket;
});

const items = computed<PaletteItem[]>(() => {
  const list: PaletteItem[] = menuEntries.value
    .filter((entry) => !/^https?:\/\//.test(entry.path))
    .map((entry) => ({
      key: `menu:${entry.path}`,
      group: '菜单',
      title: entry.title,
      subtitle: entry.path,
      icon: entry.icon,
      run: () => {
        close();
        void router.push(entry.path);
      },
    }));
  list.push(
    {
      key: 'action:theme',
      group: '快捷操作',
      title: '切换暗黑 / 亮色主题',
      icon: 'moon-stars',
      run: () => {
        appStore.toggleDark();
        close();
      },
    },
    {
      key: 'action:profile',
      group: '快捷操作',
      title: '打开个人中心',
      icon: 'person-circle',
      run: () => {
        close();
        void router.push('/profile');
      },
    },
    {
      key: 'action:gallery',
      group: '快捷操作',
      title: '打开组件库',
      icon: 'grid',
      run: () => {
        close();
        void router.push('/gallery');
      },
    },
  );
  const kw = keyword.value.trim().toLowerCase();
  if (!kw) {
    return list;
  }
  return list.filter((item) => `${item.title} ${item.subtitle ?? ''} ${item.key}`.toLowerCase().includes(kw));
});

const groupedItems = computed(() => {
  const groups: Array<{ name: string; items: Array<{ item: PaletteItem; index: number }> }> = [];
  items.value.forEach((item, index) => {
    let group = groups.find((entry) => entry.name === item.group);
    if (!group) {
      group = { name: item.group, items: [] };
      groups.push(group);
    }
    group.items.push({ item, index });
  });
  return groups;
});

watch(keyword, () => {
  activeIndex.value = 0;
});

watch(visible, (value) => {
  if (value) {
    keyword.value = '';
    activeIndex.value = 0;
    void nextTick(() => inputRef.value?.focus());
  }
});

function open(): void {
  visible.value = true;
}

function close(): void {
  visible.value = false;
}

function toggle(): void {
  visible.value = !visible.value;
}

function execute(index: number): void {
  const item = items.value[index];
  if (item) {
    item.run();
  }
}

function move(step: number): void {
  const total = items.value.length;
  if (total === 0) {
    return;
  }
  activeIndex.value = (activeIndex.value + step + total) % total;
}

function onInputKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    move(1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    move(-1);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    execute(activeIndex.value);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    close();
  }
}

function onGlobalKeydown(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    toggle();
  } else if (event.key === 'Escape' && visible.value) {
    close();
  }
}

function onOpenRequest(): void {
  open();
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown);
  window.addEventListener(OPEN_EVENT, onOpenRequest);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown);
  window.removeEventListener(OPEN_EVENT, onOpenRequest);
});
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="command-mask" role="dialog" aria-modal="true" aria-label="命令面板" @click.self="close">
      <div class="command-panel">
        <div class="command-input-row">
          <i class="bi bi-search command-search-icon" />
          <input
            ref="inputRef"
            v-model="keyword"
            class="command-input"
            type="text"
            placeholder="搜索菜单或输入快捷操作…"
            aria-label="搜索菜单或快捷操作"
            @keydown="onInputKeydown"
          />
          <kbd class="command-kbd">ESC</kbd>
        </div>

        <div class="command-list" role="listbox">
          <template v-if="items.length > 0">
            <template v-for="group in groupedItems" :key="group.name">
              <div class="command-group-title">{{ group.name }}</div>
              <button
                v-for="row in group.items"
                :key="row.item.key"
                type="button"
                class="command-item"
                :class="{ 'is-active': row.index === activeIndex }"
                role="option"
                :aria-selected="row.index === activeIndex"
                @mouseenter="activeIndex = row.index"
                @click="execute(row.index)"
              >
                <i v-if="row.item.icon" :class="`bi bi-${row.item.icon} command-item-icon`" />
                <i v-else class="bi bi-arrow-right-short command-item-icon" />
                <span class="command-item-title">{{ row.item.title }}</span>
                <span v-if="row.item.subtitle" class="command-item-subtitle">{{ row.item.subtitle }}</span>
              </button>
            </template>
          </template>
          <div v-else class="command-empty">没有匹配的菜单或操作</div>
        </div>

        <div class="command-footer">
          <span><kbd class="command-kbd">↑</kbd><kbd class="command-kbd">↓</kbd> 选择</span>
          <span><kbd class="command-kbd">Enter</kbd> 打开</span>
          <span><kbd class="command-kbd">Ctrl / ⌘ + K</kbd> 唤出</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.command-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 16px;
  background: rgb(15 23 42 / 45%);
}

.command-panel {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: 70vh;
  overflow: hidden;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: 12px;
  box-shadow: 0 18px 48px rgb(0 0 0 / 28%);
}

.command-input-row {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.command-search-icon {
  font-size: 16px;
  color: var(--el-text-color-secondary);
}

.command-input {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  color: var(--el-text-color-primary);
  outline: none;
  background: transparent;
  border: none;
}

.command-list {
  flex: 1;
  padding: 6px;
  overflow-y: auto;
}

.command-group-title {
  padding: 6px 10px 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.command-item {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 100%;
  padding: 8px 10px;
  font-size: 14px;
  color: var(--el-text-color-primary);
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 8px;
}

.command-item.is-active {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.command-item-icon {
  font-size: 16px;
  color: var(--el-text-color-secondary);
}

.command-item.is-active .command-item-icon {
  color: var(--el-color-primary);
}

.command-item-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.command-item-subtitle {
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

.command-empty {
  padding: 24px 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  text-align: center;
}

.command-footer {
  display: flex;
  gap: 16px;
  padding: 8px 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  border-top: 1px solid var(--el-border-color-lighter);
}

.command-kbd {
  display: inline-block;
  padding: 1px 5px;
  margin-right: 4px;
  font-family: inherit;
  font-size: 11px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
</style>
