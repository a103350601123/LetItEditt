const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

/* Group 4 media toolkit e2e: MP4 to MP3, Video to GIF.
 * NOTE: not yet executed in the build environment (no Chrome available
 * there); run `npm run test:e2e` on a Chrome-capable machine before
 * deployment. Fixtures: trim-4s.mp4 has an audio track,
 * trim-2s-mute.mp4 has none (see tests/support/make-fixtures.html). */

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
  ['mp4-to-mp3', /MP4 to MP3 Converter/],
  ['video-to-gif', /Video to GIF Maker/]
];

test.describe('Media toolkit pages', () => {
  for (const [slug, title] of TOOLS) {
    test(`${slug} loads with one H1 and a workspace`, async ({ page }) => {
      const problems = watchErrors(page);
      await page.goto(`/media-and-motion/${slug}/`);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('#media-tool-app .med-drop')).toBeVisible();
      expect(problems).toEqual([]);
    });
  }

  test('mp4-to-mp3 extracts a real MP3 from a video with audio', async ({ page }) => {
    test.setTimeout(120000);
    await page.goto('/media-and-motion/mp4-to-mp3/');
    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'trim-4s.mp4'));
    await expect(page.locator('[data-file-info]')).toContainText('trim-4s.mp4');
    await expect(page.locator('[data-extract]')).toBeEnabled();
    await expect(page.locator('[data-estimate]')).toContainText('Estimated MP3 size');
    await page.locator('[data-bitrate]').selectOption('128');
    await page.locator('[data-extract]').click();
    await expect(page.locator('[data-download]')).toBeVisible({ timeout: 60000 });
    await expect(page.locator('[data-result]')).toContainText('trim-4s.mp3');
    await expect(page.locator('[data-result]')).toContainText('nothing was uploaded');
    const pending = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('trim-4s.mp3');
    const filePath = await download.path();
    const bytes = fs.readFileSync(filePath);
    expect(bytes.length).toBeGreaterThan(1000);
    /* MP3 frame sync (lamejs writes no ID3 tag). */
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1] & 0xe0).toBe(0xe0);
  });

  test('mp4-to-mp3 reports a video with no audio track honestly', async ({ page }) => {
    await page.goto('/media-and-motion/mp4-to-mp3/');
    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'trim-2s-mute.mp4'));
    await expect(page.locator('[data-status]')).toContainText('no audio track');
    await expect(page.locator('[data-extract]')).toBeDisabled();
  });

  test('mp4-to-mp3 rejects non-video files and bad trim ranges', async ({ page }) => {
    await page.goto('/media-and-motion/mp4-to-mp3/');
    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'sample.jpg'));
    await expect(page.locator('[data-status]')).toContainText('not an MP4');

    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'trim-4s.mp4'));
    await expect(page.locator('[data-extract]')).toBeEnabled();
    await page.locator('[data-trim-start]').fill('3');
    await page.locator('[data-trim-end]').fill('1');
    await expect(page.locator('[data-estimate]')).toContainText('Trim end must be after trim start');
    await page.locator('[data-extract]').click();
    await expect(page.locator('[data-status]')).toContainText('Trim end must be after trim start');
    await expect(page.locator('[data-download]')).toBeHidden();
  });

  test('video-to-gif creates a real looping GIF with preview', async ({ page }) => {
    test.setTimeout(120000);
    await page.goto('/media-and-motion/video-to-gif/');
    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'trim-4s.mp4'));
    await expect(page.locator('[data-create]')).toBeEnabled({ timeout: 30000 });
    await expect(page.locator('[data-video]')).toBeVisible();
    await page.locator('[data-start]').fill('0');
    await page.locator('[data-duration]').fill('1');
    await page.locator('[data-fps]').selectOption('5');
    await page.locator('[data-width]').selectOption('240');
    await expect(page.locator('[data-estimate]')).toContainText('5 frames');
    await expect(page.locator('[data-estimate]')).toContainText('Rough size estimate');
    await page.locator('[data-create]').click();
    await expect(page.locator('[data-download]')).toBeVisible({ timeout: 60000 });
    await expect(page.locator('[data-result]')).toContainText('trim-4s.gif');
    await expect(page.locator('[data-result-img]')).toBeVisible();
    const pending = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('trim-4s.gif');
    const filePath = await download.path();
    const bytes = fs.readFileSync(filePath);
    expect(bytes.subarray(0, 6).toString('ascii')).toBe('GIF89a');
    expect(bytes.length).toBeGreaterThan(1000);
  });

  test('video-to-gif rejects non-video files honestly', async ({ page }) => {
    await page.goto('/media-and-motion/video-to-gif/');
    await page.locator('#media-tool-app input[type="file"]')
      .setInputFiles(path.join(FIXTURES, 'sample.jpg'));
    await expect(page.locator('[data-status]')).toContainText('not an MP4');
    await expect(page.locator('[data-create]')).toBeDisabled();
  });

  test('new tools fit a 320px viewport without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    for (const [slug] of TOOLS) {
      await page.goto(`/media-and-motion/${slug}/`);
      await expect(page.locator('#media-tool-app .med-drop')).toBeVisible();
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, slug).toBeLessThanOrEqual(1);
    }
  });
});
