import { expect, test } from '@playwright/test';

test.describe('组件库', () => {
  test('搜索和切换示例，查看对应的源码与接口说明', async ({ page }) => {
    await page.goto('/gallery');
    const directory = page.getByRole('button', { name: '选择示例' });
    await expect(page.getByRole('heading', { name: '配置式表格' })).toBeVisible();
    if (await directory.isVisible()) await directory.click();
    const input = page.getByPlaceholder('搜索组件或场景');
    await input.fill('TableSelect');
    await input.press('Enter');
    await expect(page).toHaveURL(/demo=TableSelect/);
    await page.getByRole('button', { name: '示例源码' }).click();
    await expect(page.locator('.example__source code')).toContainText(
      "import TableSelect from '@/components/TableSelect/index.vue'",
    );
    await page.getByRole('button', { name: '接口说明' }).click();
    await expect(page.getByText('rowKey / labelKey', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: '跨页选取' })).toBeVisible();
  });

  test('配置式表格可查询、重置、校验和新增，示例还原不留数据', async ({ page }) => {
    await page.goto('/gallery?demo=ProTable');
    const view = page.locator('.example__preview');
    const search = view.getByPlaceholder('输入设备名称');
    const rows = view.locator('.el-table__body tr');
    await search.fill('工作站');
    await search.press('Enter');
    await expect(rows).toHaveCount(1);
    await view.getByRole('button', { name: '重置', exact: true }).click();
    await expect(rows).toHaveCount(4);
    await view.getByRole('button', { name: '新增设备' }).click();
    const dialog = page.getByRole('dialog', { name: '新增设备' });
    const submit = dialog.getByRole('button', { name: '确定' });
    await submit.click();
    await expect(dialog.getByText('请填写设备名称')).toBeVisible();
    await dialog.getByLabel('设备名称').fill('演示设备');
    await dialog.getByLabel('负责人').fill('周宁');
    await submit.click();
    await expect(dialog).toBeHidden();
    await expect(view.getByText('演示设备')).toBeVisible();
    await page.getByRole('button', { name: '还原示例' }).click();
    await expect(view.getByText('会议室投影仪')).toBeVisible();
    await expect(view.getByText('演示设备')).toHaveCount(0);
    const fits = await view.evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
    expect(fits).toBe(true);
  });

  test('跨页选择只在确认时写入', async ({ page }) => {
    await page.goto('/gallery?demo=TableSelect');
    const show = page.getByRole('button', { name: '选择项目成员' });
    const dialog = page.getByRole('dialog', { name: '选择项目成员' });
    await show.click();
    await dialog.getByLabel('选择 林悦', { exact: true }).check();
    await dialog.getByRole('button', { name: '下一页' }).click();
    await dialog.getByLabel('选择 周宁', { exact: true }).check();
    await expect(dialog.getByText('已选 3 项')).toBeVisible();
    await dialog.getByRole('button', { name: '取消' }).click();
    await expect(page.getByText(/成员 ID 为 1。/)).toBeVisible();
    await show.click();
    await dialog.getByRole('button', { name: '下一页' }).click();
    await dialog.getByLabel('选择 周宁', { exact: true }).check();
    await dialog.getByRole('button', { name: '确定' }).click();
    await expect(page.getByText(/成员 ID 为 1、4/)).toBeVisible();
  });
});
