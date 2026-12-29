<script setup lang="ts">
import { ElMessage, ElMessageBox } from '@/utils/element';
// 注意：bi-layout-sidebar / bi-layout-sidebar-reverse 是「侧边栏折叠」的方向图标，
// 已被 Navbar 的侧边栏开关使用。全屏切换使用 bi-fullscreen（进入全屏）与
// bi-fullscreen-exit（退出全屏），避免与侧边栏开关图标混淆。
import { useI18n } from 'vue-i18n';
import { useUserStore } from '@/store/modules/user';
import { usePermissionStore } from '@/store/modules/permission';
import { useAppStore } from '@/store/modules/app';
import { useTheme } from '@/composables/useTheme';
import { applyPrimaryColor, DEFAULT_PRIMARY_COLOR } from '@/utils/theme';
import { withUploadToken } from '@/utils/uploadToken';

defineOptions({ name: 'Avatar' });

const router = useRouter();
const userStore = useUserStore();
const permissionStore = usePermissionStore();
const appStore = useAppStore();
const { isDark, toggleTheme } = useTheme();

const avatar = computed(() => {
  const raw = userStore.avatar;
  if (!raw) {
    return '';
  }
  // 头像固定 32px 展示：请求 64px 缩放副本（后端按需缩放 + 缓存），比拉原图小一个量级
  const separator = raw.includes('?') ? '&' : '?';
  return `${withUploadToken(raw)}${separator}scale=64`;
});
const nickname = computed(() => userStore.nickname);

/** 主题色（双向绑定 app store） */
const primaryColor = computed({
  get: () => appStore.primaryColor,
  set: (value: string) => appStore.setPrimaryColor(value),
});

// 用户点选色块之后再加载调色面板与颜色转换工具。
type Picker = typeof import('./colorPicker').default;
const picker = shallowRef<Picker>();
const pickerRef = ref<InstanceType<Picker>>();
const picking = ref(false);
const { t } = useI18n();

async function openColorPicker() {
  if (picking.value) return;
  picking.value = true;
  try {
    const module = await import('./colorPicker');
    picker.value = module.default;
    await nextTick();
    pickerRef.value?.focus();
    pickerRef.value?.show();
  } catch {
    ElMessage.error(t('nav.colorLoadFailed'));
  } finally {
    picking.value = false;
  }
}

/** 跳转个人中心 */
function goProfile(): void {
  void router.push('/profile');
}

/** 退出登录 */
async function handleLogout(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    });
  } catch {
    return;
  }
  const code = userStore.tenant?.code;
  await userStore.logout();
  permissionStore.resetRoutes();
  void router.push({ path: '/login', query: code ? { tenant: code } : {} });
}

/** 切换全屏 */
function handleToggleFullscreen(): void {
  if (document.fullscreenElement) {
    void document.exitFullscreen();
    appStore.setFullscreen(false);
  } else {
    void document.documentElement.requestFullscreen();
    appStore.setFullscreen(true);
  }
}

/** 切换主题色：立即应用到 CSS 变量并持久化 */
function handlePrimaryColorChange(color: string | null): void {
  const value = color || DEFAULT_PRIMARY_COLOR;
  appStore.setPrimaryColor(value);
  applyPrimaryColor(value);
}
</script>

<template>
  <div class="navbar-avatar flex items-center gap-4">
    <el-tag v-if="userStore.tenant && !appStore.isMobile" :title="userStore.tenant.code" class="max-w-48 truncate">{{
      userStore.tenant.name
    }}</el-tag>
    <el-tooltip :content="isDark ? '切换亮色' : '切换暗黑'" placement="bottom">
      <el-icon
        class="text-lg text-ink cursor-pointer"
        role="button"
        tabindex="0"
        :aria-label="isDark ? '切换亮色' : '切换暗黑'"
        @click="toggleTheme"
      >
        <i v-if="!isDark" class="bi bi-moon" />
        <i v-else class="bi bi-sun" />
      </el-icon>
    </el-tooltip>

    <el-tooltip :content="appStore.isFullscreen ? '退出全屏' : '全屏'" placement="bottom">
      <el-icon
        class="text-lg text-ink cursor-pointer"
        role="button"
        tabindex="0"
        :aria-label="appStore.isFullscreen ? '退出全屏' : '全屏'"
        @click="handleToggleFullscreen"
      >
        <i v-if="!appStore.isFullscreen" class="bi bi-fullscreen" />
        <i v-else class="bi bi-fullscreen-exit" />
      </el-icon>
    </el-tooltip>

    <el-tooltip :content="t('nav.themeColor')" placement="bottom">
      <!-- el-color-picker 根节点是组件（内部 ElTooltip），直接作为
           el-tooltip 的触发子节点会触发 Vue 的“运行时指令挂到
           非元素根”警告；包一层普通元素承载 forwardRef 指令。 -->
      <span class="inline-flex items-center">
        <component
          :is="picker"
          v-if="picker"
          ref="pickerRef"
          v-model="primaryColor"
          size="small"
          class="align-middle"
          @change="handlePrimaryColorChange"
        />
        <button
          v-else
          type="button"
          class="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-line p-0.5"
          :aria-label="t('nav.themeColor')"
          :aria-busy="picking"
          @click="openColorPicker"
        >
          <span
            class="flex h-full w-full items-center justify-center rounded-xs text-[11px] text-white"
            :style="{ backgroundColor: primaryColor }"
            ><i class="bi" :class="picking ? 'bi-arrow-repeat animate-spin' : 'bi-chevron-down'"
          /></span>
        </button>
      </span>
    </el-tooltip>

    <el-dropdown trigger="click">
      <div class="cursor-pointer outline-none flex items-center gap-2">
        <!-- shrink-0：头像是指定尺寸的 flex 子项，窄屏时必须禁止收缩，否则会被挤成椭圆 -->
        <el-avatar :size="32" class="shrink-0" :src="withUploadToken(avatar)">
          <el-icon aria-hidden="true"><i class="bi bi-person" /></el-icon>
        </el-avatar>
        <!-- 移动端隐藏昵称，把宽度让给图标与头像（isMobile = 视口 < 1024px） -->
        <span v-if="!appStore.isMobile" class="max-w-32 truncate text-sm text-ink">{{ nickname }}</span>
      </div>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item @click="goProfile"><i class="bi bi-person" /> 个人中心</el-dropdown-item>
          <el-dropdown-item divided @click="handleLogout"
            ><i class="bi bi-box-arrow-right" /> 退出登录
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>
</template>
