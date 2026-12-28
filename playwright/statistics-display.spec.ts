import { test, expect } from '@playwright/test';

test.describe('統計データ表示 - E2Eテスト', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
  });

  test('データ生成後に統計概要が表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByText('データ概要')).toBeVisible();
    await expect(page.getByText('総記録数')).toBeVisible();
    await expect(page.getByRole('heading', { name: '平均感情スコア', exact: true })).toBeVisible();
  });

  test('統計数値が正しく表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    const countElement = page.locator('.bg-blue-50').filter({ hasText: '総記録数' });
    await expect(countElement).toBeVisible();

    const countValue = await countElement.locator('.text-2xl').textContent();
    expect(countValue).not.toBeNull();
    const numericCount = parseInt(countValue?.replace(/,/g, '') || '0');
    expect(numericCount).toBeGreaterThan(0);

    const avgElement = page.locator('.bg-green-50').filter({ hasText: '平均感情スコア' });
    await expect(avgElement).toBeVisible();
    const avgValue = await avgElement.locator('.text-2xl').textContent();
    expect(avgValue).not.toBeNull();
    expect(parseFloat(avgValue || '0')).toBeGreaterThanOrEqual(0);
    expect(parseFloat(avgValue || '0')).toBeLessThanOrEqual(100);
  });

  test('月別感情チャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '月別感情スコア推移' })).toBeVisible({ timeout: 5000 });
  });

  test('曜日別チャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '曜日別平均感情スコア' })).toBeVisible({ timeout: 5000 });
  });

  test('感情分布チャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '感情スコア分布' })).toBeVisible({ timeout: 5000 });
  });

  test('時間帯別チャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '時間帯別平均感情スコア' })).toBeVisible({ timeout: 5000 });
  });

  test('生徒別感情チャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '生徒別感情スコア' })).toBeVisible({ timeout: 5000 });
  });

  test('トレンドチャートが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByRole('img').filter({ hasText: '感情スコア推移（上位5名）' })).toBeVisible({ timeout: 5000 });
  });

  test('詳細統計テーブルが表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByText('詳細統計')).toBeVisible();

    await expect(page.locator('th').filter({ hasText: '生徒' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '記録数' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '平均スコア' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: 'トレンド' })).toBeVisible();
  });

  test('詳細統計テーブルのデータが正しく表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    const tableRows = page.locator('tbody tr');
    await expect(tableRows.first()).toBeVisible();

    const rowCount = await tableRows.count();
    expect(rowCount).toBeGreaterThan(0);
    expect(rowCount).toBeLessThanOrEqual(10);
  });

  test('データ生成前は空状態が表示される', async ({ page }) => {
    // Previous tests may have populated the shared in-memory data store.
    await page.route('**/api/seed', route => route.fulfill({
      status: 404, json: {success: false, error: 'データがありません'},
    }));
    await page.reload();
    await expect(page.getByText('データがありません')).toBeVisible();
    await expect(page.getByText('上のボタンをクリックしてテストデータを生成してください')).toBeVisible();
  });

  test('全チャートがグリッドレイアウトで表示される', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    const chartSections = page.locator('section.bg-white.rounded-lg').filter({ has: page.getByRole('img') });
    await expect(chartSections).toHaveCount(6);
    await expect(page.locator('.grid > section').filter({ has: page.getByRole('img') })).toHaveCount(4);
  });

  test('レスポンシブ: モバイルで統計が縦積み表示される', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');

    await expect(page.getByText('データ概要')).toBeVisible();

    const statsGrid = page.locator('.grid.grid-cols-1.md\\:grid-cols-2');
    await expect(statsGrid).toBeVisible();
  });

  test('統計データの更新後に再読み込みが機能する', async ({ page }) => {
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    await generateButton.click();

    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');
    await expect(page.getByText('データ概要')).toBeVisible();

    await page.reload();

    await expect(page.getByText('データ概要')).toBeVisible({ timeout: 5000 });
  });
});
