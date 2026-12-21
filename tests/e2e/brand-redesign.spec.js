const { test, expect } = require('@playwright/test');

test.describe('brand redesign shell', () => {
  test('homepage shows flagship strip, new/popular rows and directory', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.brand-strip')).toBeVisible();
    await expect(page.locator('#brand-new-row .brand-tool-link')).toHaveCount(8);
    await expect(page.locator('#brand-popular-row .brand-tool-link')).toHaveCount(8);
    await expect(page.locator('#brand-directory .brand-dir-group')).toHaveCount(8);
    await page.locator('[data-dir-cat="pdf"]').click();
    await expect(page.locator('[data-dir-group="pdf"]')).toBeVisible();
    await expect(page.locator('[data-dir-group="image"]')).toBeHidden();
  });

  test('dark toggle persists and slash focuses search', async ({ page }) => {
    await page.goto('/');
    await page.locator('.brand-theme-btn').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', /dark|light/);
    const theme = await page.locator('html').getAttribute('data-theme');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await page.keyboard.press('/');
    await expect(page.locator('#tool-search')).toBeFocused();
  });

  test('favorite star pins a tool and tool shell shows privacy badge', async ({ page }) => {
    await page.goto('/');
    await page.locator('.hp-tool-card[href="/media-and-motion/pdf-editor/"] .brand-fav').click({ force: true });
    await expect(page.locator('#brand-favorites')).toBeVisible();
    await page.goto('/media-and-motion/pdf-editor/');
    await expect(page.locator('.brand-privacy')).toContainText('Files stay on your device');
    await expect(page.locator('.breadcrumbs')).toContainText('PDF');
    await page.goto('/');
    await expect(page.locator('#brand-recent')).toBeVisible();
  });

  test('category filter narrows tool cards', async ({ page }) => {
    await page.goto('/categories/pdf-document-editing/');
    const input = page.locator('.brand-cat-filter input');
    await expect(input).toBeVisible();
    await input.fill('merge');
    await expect(page.locator('.brand-cat-count')).toContainText('of 8 tools');
  });
});
