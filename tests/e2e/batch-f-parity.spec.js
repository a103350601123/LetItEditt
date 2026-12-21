import { test, expect } from '@playwright/test';
// Batch F parity specs. Not executed in this environment (no Chrome).
const devtextSlugs = ['html-beautifier', 'css-minifier', 'sha-224-hash-generator',
  'md5-hash-generator', 'camel-case-converter', 'ap-case-converter', 'jwt-decoder'];
for (const slug of devtextSlugs) {
  test(slug + ' workspace loads', async ({ page }) => {
    await page.goto('/media-and-motion/' + slug + '/');
    await expect(page.locator('#devtext-tool-app')).toBeVisible();
    await expect(page.locator('h1')).toHaveCount(1);
  });
}
test('handwriting to font canvas loads', async ({ page }) => {
  await page.goto('/media-and-motion/handwriting-to-font-converter/');
  await expect(page.locator('#hw-canvas')).toBeVisible();
});
test('pdf editor has signature and redact tools', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-editor/');
  await expect(page.locator('[data-pdf-tool="signature"]')).toBeVisible();
  await expect(page.locator('[data-pdf-tool="redact"]')).toBeVisible();
});
test('favicon generator has emoji and draw methods', async ({ page }) => {
  await page.goto('/media-and-motion/favicon-generator/');
  await expect(page.locator('#cr-use-emoji')).toBeVisible();
  await expect(page.locator('#cr-draw')).toBeVisible();
});
test('subtitle generator has auto-caption and burn-in', async ({ page }) => {
  await page.goto('/media-and-motion/subtitle-generator/');
  await expect(page.locator('#cr-auto')).toBeVisible();
  await expect(page.locator('#cr-burn')).toBeVisible();
});
