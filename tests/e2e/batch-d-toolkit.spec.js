import { test, expect } from '@playwright/test';

test.describe('Batch D tools', () => {
  test('invoice generator totals update live', async ({ page }) => {
    await page.goto('/media-and-motion/invoice-generator/');
    await expect(page.locator('.bd-doc-grand')).toContainText('270');
  });
  test('tally counter counts taps', async ({ page }) => {
    await page.goto('/media-and-motion/tally-counter/');
    await page.getByRole('button', { name: '+ Count' }).click();
    await page.getByRole('button', { name: '+ Count' }).click();
    await expect(page.locator('.bd-counter-display')).toHaveText('2');
  });
  test('spin the wheel produces a winner', async ({ page }) => {
    await page.goto('/media-and-motion/spin-the-wheel/');
    await page.getByRole('button', { name: 'Spin the wheel' }).click();
    await expect(page.locator('.bd-big')).toBeVisible({ timeout: 8000 });
  });
  test('tetris starts and accepts movement', async ({ page }) => {
    await page.goto('/media-and-motion/tetris-game/');
    await page.getByRole('button', { name: 'Start game' }).click();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.bd-tetris')).toBeVisible();
  });
  test('utm generator builds a tagged link', async ({ page }) => {
    await page.goto('/media-and-motion/utm-link-generator/');
    await expect(page.locator('textarea[readonly]')).toHaveValue(/utm_source=newsletter/);
  });
  test('new category pages list their tools', async ({ page }) => {
    await page.goto('/categories/games-fun/');
    await expect(page.locator('.tool-card')).toHaveCount(13);
  });
});
