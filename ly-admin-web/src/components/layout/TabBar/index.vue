<script setup lang="ts">
/**
 * TabBar 页签增强（自绘实现，非 el-tabs 封装）。
 * 模块职责：多页签后台的三个高频需求一次性内建：
 * 1. 溢出滚动：页签超过容器宽度时可横向滚动（el-tabs 默认挤压换行）；
 * 2. 右键菜单：关闭其他 / 关闭左侧 / 关闭右侧 / 刷新当前；
 * 3. 固定页签：affix 的页签不可关闭（如 /home）。
 *
 * 为什么自绘而不封装 el-tabs：Element Plus 的 el-tabs 不暴露
 * `tab-context-menu` 事件（右键菜单只能靠 DOM 委托猜 index，版本升级
 * 就会坏），且溢出滚动的 nav 行为也改不动。自绘约 60 行模板，
 * 换来不依赖 EP 内部 DOM 结构。
 */

/** 页签数据（由调用方从路由维护）。 */
export interface TabItem {
  /** 路由路径（唯一键） */
  path: string;
  /** 页签标题 */
  title: string;
  /** 是否固定（不可关闭） */
  affix?: boolean;
}

defineOptions({ name: 'TabBar' });

const props = withDefaults(
  defineProps<{
    /** 页签列表（可省略：空页签时组件渲染空白条） */
    tabs?: TabItem[];
    /** 当前激活路径 */
    modelValue: string;
  }>(),
  { tabs: () => [] },
);

const emit = defineEmits<{
  (e: 'update:modelValue', path: string): void;
  /** 关闭一个页签 */
  (e: 'close', path: string): void;
  /** 关闭除指定路径外的全部页签 */
  (e: 'close-others', path: string): void;
  /** 关闭指定路径左侧的页签 */
  (e: 'close-left', path: string): void;
  /** 关闭指定路径右侧的页签 */
  (e: 'close-right', path: string): void;
  /** 刷新当前页签（调用方用 key 变化强制重渲染组件） */
  (e: 'refresh', path: string): void;
}>();

/** 右键菜单状态（位置用 fixed + clientX/Y，teleport 到 body 避免被裁剪）。 */
const menuVisible = ref(false);
const menuX = ref(0);
const menuY = ref(0);
const menuTarget = ref('');

/** 打开右键菜单。 */
function handleContextMenu(event: MouseEvent, tab: TabItem): void {
  event.preventDefault();
  menuTarget.value = tab.path;
  menuX.value = event.clientX;
  menuY.value = event.clientY;
  menuVisible.value = true;
}

/** 菜单动作分发（统一关闭菜单）。
 * 显式分支而非 emit(action, ...) 变量名：TS 对对象语法的 defineEmits
 * 无法按联合类型收窄到具体事件重载。 */
function handleMenuAction(action: 'close-others' | 'close-left' | 'close-right' | 'refresh'): void {
  if (action === 'close-others') {
    emit('close-others', menuTarget.value);
  } else if (action === 'close-left') {
    emit('close-left', menuTarget.value);
  } else if (action === 'close-right') {
    emit('close-right', menuTarget.value);
  } else {
    emit('refresh', menuTarget.value);
  }
  menuVisible.value = false;
}

/** 激活页签。 */
function handleActivate(tab: TabItem): void {
  if (tab.path !== props.modelValue) {
    emit('update:modelValue', tab.path);
  }
}

/** 关闭页签（固定页签的关闭按钮不渲染，这里是双保险）。 */
function handleClose(tab: TabItem): void {
  if (!tab.affix) {
    emit('close', tab.path);
  }
}

/** 目标是否固定（固定页签禁用「关闭」类菜单项）。 */
const targetAffixed = computed(() => props.tabs.find((tab) => tab.path === menuTarget.value)?.affix === true);

/** 点击页面任意处关闭菜单。 */
function handleGlobalClick(): void {
  menuVisible.value = false;
}

onMounted(() => document.addEventListener('click', handleGlobalClick));
onBeforeUnmount(() => document.removeEventListener('click', handleGlobalClick));
</script>

<template>
  <div class="tab-bar">
    <!-- 页签滚动区：flex + nowrap，超出容器横向滚动 -->
    <div class="tab-bar__scroll">
      <div
        v-for="tab in tabs"
        :key="tab.path"
        class="tab-bar__item"
        :class="{ 'is-active': tab.path === modelValue, 'is-affix': tab.affix }"
        role="tab"
        :title="tab.title"
        @click="handleActivate(tab)"
        @contextmenu="handleContextMenu($event, tab)"
      >
        <span class="tab-bar__label">{{ tab.title }}</span>
        <i v-if="!tab.affix" class="tab-bar__close bi bi-x" @click.stop="handleClose(tab)" />
      </div>
    </div>

    <!-- 右键菜单 -->
    <teleport to="body">
      <ul v-if="menuVisible" class="tab-bar__menu" :style="{ left: `${menuX}px`, top: `${menuY}px` }">
        <li :class="{ 'is-disabled': targetAffixed }" @click="!targetAffixed && handleMenuAction('close-others')">
          关闭其他
        </li>
        <li :class="{ 'is-disabled': targetAffixed }" @click="!targetAffixed && handleMenuAction('close-left')">
          关闭左侧
        </li>
        <li :class="{ 'is-disabled': targetAffixed }" @click="!targetAffixed && handleMenuAction('close-right')">
          关闭右侧
        </li>
        <li @click="handleMenuAction('refresh')">刷新当前</li>
      </ul>
    </teleport>
  </div>
</template>

<style scoped>
.tab-bar {
  position: relative;
}

/* 溢出滚动区 */
.tab-bar__scroll {
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  padding-bottom: 1px; /* 给 focus 环留空间，避免被滚动裁掉 */
  overflow: auto hidden;
  scrollbar-width: thin;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.tab-bar__item {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 6px;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  border: 1px solid transparent;
  border-radius: 6px 6px 0 0;
  transition:
    color 0.2s,
    background-color 0.2s,
    border-color 0.2s;
}

.tab-bar__item:hover {
  color: var(--el-color-primary);
  background: var(--el-fill-color-light);
}

.tab-bar__item.is-active {
  font-weight: 500;
  color: var(--el-color-primary);
  background: var(--el-bg-color);
  border-color: var(--el-border-color-lighter);
  border-bottom-color: var(--el-bg-color);
}

/* 固定页签：不可关闭 → 视觉上做个轻微标记，hover 无关闭反馈 */
.tab-bar__item.is-affix {
  cursor: default;
}

.tab-bar__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  border-radius: 50%;
}

.tab-bar__close:hover {
  color: var(--el-bg-color);
  background: var(--el-color-danger);
}

/* 右键菜单 */
.tab-bar__menu {
  position: fixed;
  z-index: 3000;
  min-width: 120px;
  padding: 4px 0;
  margin: 0;
  font-size: 13px;
  list-style: none;
  background: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  box-shadow: var(--el-box-shadow-light);
}

.tab-bar__menu li {
  padding: 6px 16px;
  color: var(--el-text-color-primary);
  cursor: pointer;
}

.tab-bar__menu li:hover {
  background: var(--el-fill-color-light);
}

.tab-bar__menu li.is-disabled {
  color: var(--el-text-color-disabled);
  cursor: not-allowed;
}

.tab-bar__menu li.is-disabled:hover {
  background: transparent;
}
</style>
