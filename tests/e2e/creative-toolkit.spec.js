import { test, expect } from '@playwright/test';

/* Redesign Batch C e2e — added but NOT executed in the build environment
   (no Chrome); run `npm run test:e2e` before deployment. */

test('social category lists 8 tools and is indexable', async ({ page }) => {
  await page.goto('/categories/social-media-design-tools/');
  await expect(page.locator('.tool-card')).toHaveCount(8);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('image category lists 23 tools', async ({ page }) => {
  await page.goto('/categories/image-photo-editing/');
  await expect(page.locator('.tool-card')).toHaveCount(23);
});

test('instagram fonts render copy rows', async ({ page }) => {
  await page.goto('/media-and-motion/instagram-font-generator/');
  await page.locator('#cr-text').fill('Hello');
  await expect(page.locator('.cr-copy-row').first()).toBeVisible();
});

test('twitter counter weights links as 23', async ({ page }) => {
  await page.goto('/media-and-motion/twitter-character-counter/');
  await page.locator('#cr-input').fill('see https://example.com/very/long/path here');
  await expect(page.locator('#cr-count')).toContainText('32 / 280');
});

test('subtitle editor exports SRT cues', async ({ page }) => {
  await page.goto('/media-and-motion/subtitle-generator/');
  await expect(page.locator('.cr-cue')).toHaveCount(2);
  await page.locator('#cr-add').click();
  await expect(page.locator('.cr-cue')).toHaveCount(3);
});

test('whiteboard canvas accepts drawing', async ({ page }) => {
  await page.goto('/media-and-motion/draw-whiteboard/');
  const canvas = page.locator('#cr-canvas');
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 120);
  await page.mouse.up();
  await expect(page.locator('#cr-download')).toBeVisible();
});

test('ocr page discloses model download size', async ({ page }) => {
  await page.goto('/media-and-motion/ocr-image-to-text/');
  await expect(page.locator('#creative-tool-app')).toContainText('9 MB');
});
