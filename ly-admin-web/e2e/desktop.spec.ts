import { expect, test } from '@playwright/test';

/**
 * 桌面端冒烟（1440×900）：登录态可用、核心页能加载、操作列平铺。
 * 这些是「改坏了立刻知道」的底线，不做穷举。
 */
test.describe('桌面端冒烟', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), '仅桌面项目执行（1440×900）');

  test('登录态有效：直达首页不出登录页', async ({ page }) => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/home/);
    // 有内容渲染（ECharts 容器存在）
    await expect(page.locator('.el-card').first()).toBeVisible({ timeout: 15_000 });
  });

  test('节省流量时按需切换图表与主题色，首页统计不重复加载', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    const requests: string[] = [];
    page.on('request', (req) => requests.push(new URL(req.url()).pathname));
    await page.goto('/home');
    const chart = page.locator('.home-page svg[data-chart]');
    await expect(chart.first()).toBeVisible();
    const mode = page.getByRole('button', { name: '轻量图表' });
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    expect(requests.some((path) => /\/assets\/echarts[-.]/.test(path))).toBe(false);
    const slider = page.locator('.home-page input[type=range]').first();
    const day = Number(await slider.inputValue());
    await slider.press('ArrowLeft');
    await expect(slider).toHaveValue(String(day - 1));
    await mode.click();
    await expect(page.locator('.home-page canvas').first()).toBeVisible();
    await mode.click();
    await expect(chart.first()).toBeVisible();
    expect(requests.filter((path) => path === '/api/dashboard/overview')).toHaveLength(1);
    await page.getByRole('button', { name: '主题色' }).click();
    await expect(page.locator('.el-color-picker__panel:visible').first()).toBeVisible();
  });

  test('初始化短时过载只重试一次，手动恢复时回到原地址且保留登录态', async ({ page }) => {
    let attempts = 0;
    await page.route('**/api/auth/profile', async (route) => {
      if (++attempts <= 2) {
        await route.fulfill({
          status: 503,
          headers: { 'Retry-After': '0' },
          json: { code: 503, message: 'busy', data: null },
        });
      } else await route.continue();
    });
    await page.goto('/system/user?probe=1');
    const retry = page.getByRole('button', { name: '重新加载' });
    await expect(retry).toBeVisible();
    expect(attempts).toBe(2);
    expect(await page.evaluate(() => !!localStorage.getItem('ly_admin_session_key'))).toBe(true);
    await retry.click();
    await expect(page).toHaveURL(/\/system\/user\?probe=1/);
    await expect(page.locator('.el-table').first()).toBeVisible();
    expect(attempts).toBe(3);
  });

  test('服务监控按当前连接暂停和恢复实时推送', async ({ page }) => {
    const topics: { streamId: string; enabled: boolean }[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/sse/topics') topics.push(req.postDataJSON());
    });
    await page.goto('/monitor/server');
    const panel = page.locator('.monitor-server-page');
    const live = panel.getByText('实时推送', { exact: true });
    await expect(live).toBeVisible({ timeout: 15000 });
    const refresh = panel.getByText(/自动刷新/);
    await refresh.click();
    await expect(panel.getByText('已暂停', { exact: true })).toBeVisible();
    await expect.poll(() => topics.at(-1)?.enabled).toBe(false);
    await refresh.click();
    await expect(live).toBeVisible();
    expect(topics.map((t) => t.enabled)).toEqual([true, false, true]);
    expect(topics[0].streamId).toBeTruthy();
    expect(new Set(topics.map((t) => t.streamId)).size).toBe(1);
  });

  test('用户列表：操作列平铺（编辑等按钮直接在行内，不收起）', async ({ page }) => {
    await page.goto('/system/user');
    await expect(page.locator('.el-table')).toBeVisible({ timeout: 15_000 });

    // 桌面宽度下「编辑」可见，且「更多」不应出现（收纳是移动端专属）
    await expect(page.getByRole('button', { name: '编辑' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: '更多' })).toHaveCount(0);
  });

  test('导航可达：日志管理 → 下载中心（新增页面已挂菜单）', async ({ page }) => {
    await page.goto('/log/download-center');
    // 页面标题（下载中心）与表格骨架存在
    await expect(page.getByText('下载中心').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.el-table')).toBeVisible();
  });

  test('深路径刷新：动态路由注入前不闪现 404 标题', async ({ page }) => {
    // beforeEach 里若过早读取 catch-all 的 meta，首屏会先写一次「页面不存在」。
    // 记录整段首屏的标题写入，而不只断言最终标题，防止漏掉这类瞬时回归。
    await page.addInitScript(() => {
      const titles: string[] = [];
      Object.defineProperty(window, '__documentTitles', { value: titles });
      const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
      if (!descriptor?.get || !descriptor.set) {
        return;
      }
      Object.defineProperty(document, 'title', {
        configurable: true,
        get() {
          return descriptor.get!.call(this);
        },
        set(value: string) {
          titles.push(value);
          descriptor.set!.call(this, value);
        },
      });
    });

    await page.goto('/log/http');
    await expect(page.locator('.el-table')).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveTitle(/HTTP日志/);
    const titles = await page.evaluate(() => {
      return (window as unknown as { __documentTitles: string[] }).__documentTitles;
    });
    expect(titles).not.toContain('页面不存在 - 蓝云后台管理系统');

    // 真正未知的路径在动态路由就绪后仍应正常进入 404，不能把兜底页一并屏蔽。
    await page.goto('/this-route-does-not-exist');
    await expect(page).toHaveTitle(/页面不存在/);
    await expect(page.locator('h1')).toHaveText('404');
  });
});
