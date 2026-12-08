'use strict';

const { test, expect } = require('@playwright/test');

const OLD = '/media-and-motion/audio-video-transcription/';
const CATEGORY = '/categories/audio-music-editing/';

test.describe('removed transcription tool', () => {
  test('permanently redirects the old URL to the audio category', async ({ request }) => {
    for (const path of [OLD, OLD.slice(0, -1)]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(301);
      expect(response.headers()['location'], path).toBe(CATEGORY);
    }
  });

  test('does not serve the removed application or its exclusive assets', async ({ request }) => {
    for (const path of [
      '/media-and-motion/audio-video-transcription/index.html',
      '/js/audio-video-transcription.js',
      '/js/transcription-worker.js',
      '/js/transcription-utils.js',
      '/css/audio-video-transcription.css',
      '/vendor/transformers/transformers.bundle.mjs'
    ]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
    }
  });

  test('is absent from the homepage, category, sitemap and search index', async ({
    page,
    request
  }) => {
    await page.goto('/');
    await expect(page.locator(`a[href="${OLD}"]`)).toHaveCount(0);
    await expect(page.locator('.hp-tool-grid a.hp-tool-card')).toHaveCount(20);

    await page.goto(CATEGORY);
    await expect(page.locator(`a[href="${OLD}"]`)).toHaveCount(0);
    await expect(page.locator('.tool-card-list a.tool-card')).toHaveCount(4);

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain(OLD);

    const index = await (await request.get('/js/search-index.js')).text();
    expect(index).not.toContain('audio-video-transcription');
    expect(index).not.toContain('AI Audio & Video Transcription');
  });

  test('cannot be discovered through the search dialog', async ({ page }) => {
    await page.goto(CATEGORY);
    await page.locator('.topbar [data-search-open]').first().click();

    const input = page.locator('#site-search');
    await expect(input).toBeVisible();
    await input.fill('transcription');

    await expect(page.locator('.search-empty-title')).toContainText('No matches');
    await expect(page.locator(`#search-results a[href="${OLD}"]`)).toHaveCount(0);
  });
});
