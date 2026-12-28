import { test, expect, type Page } from '@playwright/test';

// Hold the real POST until the pending state has been observed.
async function observeGeneration(page: Page, trigger: () => Promise<void>) {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/seed', async route => {
    if (route.request().method() === 'POST') await pending;
    await route.continue();
  });
  try {
    await trigger();
    await expect(page.getByText('テストデータを生成中...', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '生成中...' })).toBeDisabled();
  } finally {
    release();
  }
  await expect(page.getByTestId('notification-banner')).toHaveAttribute('data-notification-type', 'success');
  await expect(page.getByText('テストデータを生成中...', { exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: '初期データを生成' })).toBeEnabled();
}

test.describe('イキイキレコード デモ - E2Eテスト', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('ランディングページからダッシュボードへの遷移', async ({ page }) => {
    // ランディングページの確認
    await expect(page.getByText('イキイキレコード デモ')).toBeVisible();
    await expect(page.getByRole('link', { name: '教師ダッシュボードを見る' })).toBeVisible();
    
    // ダッシュボードへの遷移
    await page.getByRole('link', { name: '教師ダッシュボードを見る' }).click();
    await expect(page).toHaveURL('/dashboard');
  });

  test('データ生成フローの完全テスト', async ({ page }) => {
    // ダッシュボードに直接アクセス
    await page.goto('/dashboard');
    
    // ページタイトルの確認
    await expect(page.getByRole('heading', { level: 1, name: /ダッシュボード/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'データ生成', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '初期データを生成' })).toBeVisible();
    
    await observeGeneration(page, () => page.getByRole('button', { name: '初期データを生成' }).click());
    await expect(page.getByRole('heading', { name: 'データ概要' })).toBeVisible();
  });

  test('使い方セクションの表示確認', async ({ page }) => {
    await page.goto('/dashboard');
    
    // 使い方セクションの確認
    await expect(page.getByText('使い方')).toBeVisible();
    await expect(page.getByText('「初期データを生成」ボタンをクリックしてテストデータを作成します')).toBeVisible();
    await expect(page.getByText('グラフやチャートで生徒の感情データを確認できます')).toBeVisible();
    await expect(page.getByText('生成が完了すると統計データが表示されます')).toBeVisible();
  });

  test('ボタンの状態変化', async ({ page }) => {
    await page.goto('/dashboard');
    
    const generateButton = page.getByRole('button', { name: '初期データを生成' });
    
    // 初期状態では有効
    await expect(generateButton).toBeEnabled();
    
    await observeGeneration(page, () => generateButton.click());
    await expect(generateButton).toHaveText('初期データを生成');
  });

  test('レスポンシブデザインの確認', async ({ page }) => {
    await page.goto('/dashboard');
    
    // デスクトップサイズ
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.getByRole('heading', { level: 1, name: /ダッシュボード/ })).toBeVisible();
    
    // タブレットサイズ
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByRole('heading', { level: 1, name: /ダッシュボード/ })).toBeVisible();
    
    // モバイルサイズ
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByRole('heading', { level: 1, name: /ダッシュボード/ })).toBeVisible();
  });

  test('キーボードナビゲーション', async ({ page }) => {
    await page.goto('/dashboard');
    
    // Tabキーでボタンにフォーカス
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '初期データを生成' })).toBeFocused();
    
    // Enterキーで実行
    await observeGeneration(page, () => page.keyboard.press('Enter'));
  });

  test('ページリロード時の状態保持', async ({ page }) => {
    await page.goto('/dashboard');
    
    // データを生成
    await page.getByRole('button', { name: '初期データを生成' }).click();
    const notification = page.getByTestId('notification-banner');
    await expect(notification).toBeVisible({ timeout: 60000 });
    await expect(notification).toHaveAttribute('data-notification-type', 'success');
    
    // ページをリロード
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: /ダッシュボード/ })).toBeVisible();
    await expect(page.getByRole('button', { name: '初期データを生成' })).toBeVisible();
  });

  test('エラーハンドリングのシミュレーション', async ({ page }) => {
    await page.goto('/dashboard');
    
    // ネットワークエラーをシミュレート
    await page.route('**/api/seed', route => route.abort());
    
    // データ生成を試行
    await page.getByRole('button', { name: '初期データを生成' }).click();
    
    // エラー通知が表示されることを確認
    await expect(page.getByText(/エラーが発生しました|ネットワーク接続を確認してください/)).toBeVisible({ timeout: 5000 });
  });
});