const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

/* Group 3 image toolkit e2e. NOTE: not yet executed in the build
 * environment (no Chrome available there); run `npm run test:e2e` on a
 * Chrome-capable machine before deployment. */

const FIXTURES = path.join(__dirname, '..', 'fixtures');

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (error) => problems.push('pageerror: ' + error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  return problems;
}

const TOOLS = [
  ['signature-resizer', /Signature Resizer/],
  ['image-resizer', /Resize Image/],
  ['image-converter', /Convert Images/],
  ['heic-to-jpg', /HEIC to JPG/]
];

test.describe('Image toolkit pages', () => {
  for (const [slug, title] of TOOLS) {
    test(`${slug} loads with one H1 and a workspace`, async ({ page }) => {
      const problems = watchErrors(page);
      await page.goto(`/media-and-motion/${slug}/`);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('#image-tool-app .img-drop')).toBeVisible();
      expect(problems).toEqual([]);
    });
  }

  test('signature resizer exports exact 140x60 PNG from an upload', async ({ page }) => {
    await page.goto('/media-and-motion/signature-resizer/');
    await page.locator('#image-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'sample.png'));
    await expect(page.locator('[data-download]')).toBeEnabled();
    await expect(page.locator('[data-preview-meta]')).toContainText('140 × 60');
    const pending = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await pending;
    expect(download.suggestedFilename()).toMatch(/-140x60\.png$/);
    await expect(page.locator('[data-result]')).toContainText('140 × 60 px');
  });

  test('signature drawing mode enables download after a stroke', async ({ page }) => {
    await page.goto('/media-and-motion/signature-resizer/');
    await page.locator('[data-mode="draw"]').click();
    const canvas = page.locator('[data-draw]');
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + 40, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 40, box.y + box.height / 3, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator('[data-download]')).toBeEnabled();
  });

  test('image resizer batch-resizes and offers ZIP', async ({ page }) => {
    await page.goto('/media-and-motion/image-resizer/');
    await page.locator('#image-tool-app input[type="file"]')
      .setInputFiles([path.join(FIXTURES, 'sample.jpg'), path.join(FIXTURES, 'sample.png')]);
    await page.locator('[data-preset]').selectOption('ig-post');
    await page.locator('[data-process]').click();
    await expect(page.locator('[data-result]')).toContainText('2 files ready');
    await expect(page.locator('[data-zip]')).toBeEnabled();
    await expect(page.locator('.img-file-ok').first()).toContainText('1080 × 1080');
  });

  test('image converter converts PNG to JPG with size report', async ({ page }) => {
    await page.goto('/media-and-motion/image-converter/');
    await page.locator('#image-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'sample.png'));
    await page.locator('[data-format]').selectOption('jpeg');
    await page.locator('[data-process]').click();
    await expect(page.locator('.img-file-ok')).toContainText('JPG');
  });

  test('heic page rejects non-HEIC files honestly', async ({ page }) => {
    await page.goto('/media-and-motion/heic-to-jpg/');
    await page.locator('#image-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'sample.jpg'));
    await expect(page.locator('.img-file-error')).toContainText('not a HEIC');
  });

  test('background remover exposes compare slider and feather controls', async ({ page }) => {
    await page.goto('/media-and-motion/background-remover/');
    await expect(page.locator('[data-compare]')).toContainText('before / after');
    await expect(page.locator('[data-compare-split]')).toBeHidden();
    await expect(page.locator('[data-feather]')).toHaveCount(1);
  });

  test('new tools fit a 320px viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    for (const [slug] of TOOLS) {
      await page.goto(`/media-and-motion/${slug}/`);
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, slug).toBeLessThanOrEqual(1);
    }
  });
});
