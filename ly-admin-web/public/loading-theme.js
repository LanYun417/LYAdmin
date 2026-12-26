// 首屏动画的主题适配：样式主包加载前，按持久化配置决定亮/暗与主题色，避免暗黑主题下白屏闪烁。
// 持久化 key 见 store/modules/app.ts（ly_admin_app）与 composables/useTheme.ts（ly_admin_theme）。
(function () {
  try {
    var el = document.getElementById('app-loading');
    if (!el) {
      return;
    }
    var raw = (localStorage.getItem('ly_admin_theme') || '').replace(/"/g, '').trim();
    var dark = raw ? raw === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) {
      el.classList.add('is-dark');
    }
    var appState = JSON.parse(localStorage.getItem('ly_admin_app') || '{}');
    if (appState && appState.primaryColor) {
      el.style.setProperty('--app-loading-accent', appState.primaryColor);
    }
  } catch {
    // localStorage 不可用等异常时按默认样式渲染，不影响启动
  }
})();
