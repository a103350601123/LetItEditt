const { test, expect } = require('@playwright/test');

const guides = [
  '/how-to/compress-jpg-to-100kb/',
  '/how-to/compress-image-to-200kb/',
  '/how-to/trim-mp3-online/',
  '/how-to/merge-audio-files-online/',
  '/how-to/convert-wav-to-mp3/',
  '/how-to/enhance-voice-recording/',
  '/how-to/trim-video-online/',
  '/how-to/resize-video-for-tiktok/',
  '/how-to/remove-background-from-logo/',
  '/how-to/compress-video-for-whatsapp/'
];

test.describe('how-to pages', () => {
  test('hub lists every guide and links to a live tool page', async ({ page }) => {
    await page.goto('/how-to/');
    await expect(page.locator('h1')).toHaveText('How-to guides for real file tasks');
    await expect(page.locator('.howto-card')).toHaveCount(guides.length);

    for (const route of guides) {
      await expect(page.locator(`.howto-card[href="${route}"]`)).toHaveCount(1);
    }
  });

  test('every guide returns 200 with a unique title and canonical URL', async ({ page }) => {
    const titles = new Set();

    for (const route of guides) {
      const response = await page.request.get(route);
      expect(response.status(), route).toBe(200);

      await page.goto(route);
      const title = await page.title();
      expect(title.length, route).toBeGreaterThan(20);
      expect(titles.has(title), route).toBe(false);
      titles.add(title);

      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://letitedit.com${route}`
      );
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.howto-faq')).toHaveCount(4);
      await expect(page.locator('.howto-cta-card a.btn-primary')).toHaveAttribute(
        'href',
        /^\/media-and-motion\//
      );
    }
  });

  test('a guide opens its FAQ and fits a phone viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/how-to/compress-jpg-to-100kb/');

    const first = page.locator('.howto-faq').first();
    await expect(first).not.toHaveAttribute('open', '');
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('p')).toBeVisible();

    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      viewport: window.innerWidth
    }));
    expect(overflow.doc).toBeLessThanOrEqual(overflow.viewport + 1);
    expect(overflow.body).toBeLessThanOrEqual(overflow.viewport + 1);
  });

  test('a guide loads without console errors or failed requests', async ({ page }) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push('console: ' + message.text());
    });
    page.on('requestfailed', (request) => problems.push('requestfailed: ' + request.url()));

    await page.goto('/how-to/trim-video-online/');
    await page.waitForLoadState('networkidle');
    expect(problems).toEqual([]);
  });
});
