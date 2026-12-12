const { test, expect } = require('@playwright/test');

const posts = require('../../scripts/blog-content');

test.describe('blog', () => {
  test('hub lists every article and links to the feed', async ({ page }) => {
    await page.goto('/blog/');
    await expect(page.locator('h1')).toHaveText('Practical guides for real file tasks');
    const hrefs = await page
      .locator('.article-card-list')
      .evaluateAll((cards) => [...new Set(cards.map((card) => card.getAttribute('href')))]);
    expect(hrefs).toHaveLength(posts.length);
    await expect(page.locator('link[type="application/rss+xml"]')).toHaveCount(1);
    await expect(page.locator('a[href="/feed.xml"]').first()).toBeVisible();
  });

  test('every article renders its metadata, body and tool link', async ({ page }) => {
    const problems = [];
    page.on('pageerror', (error) => problems.push('pageerror: ' + error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push('console: ' + message.text());
    });
    page.on('response', (response) => {
      if (response.url().startsWith('http://127.0.0.1:4173/') && response.status() === 404) {
        problems.push('404: ' + response.url());
      }
    });

    for (const post of posts) {
      problems.length = 0;
      await page.goto(`/blog/${post.slug}/`);
      await expect(page.locator('h1')).toHaveText(post.h1);
      await expect(page.locator('.article-meta')).toContainText('By LetitEdit');
      await expect(page.locator('.blog-article h2').first()).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://letitedit.com/blog/${post.slug}/`
      );
      await expect(page.locator(`a[href="${post.tool.path}"]`).first()).toBeVisible();
      await page.waitForLoadState('load');
      expect(problems, post.slug).toEqual([]);
    }
  });

  test('article layouts fit mobile and desktop widths', async ({ page }) => {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/blog/blur-faces-before-sharing/');

      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        viewport: window.innerWidth
      }));
      expect(overflow.doc, `document overflow at ${width}px`).toBeLessThanOrEqual(overflow.viewport + 1);
      expect(overflow.body, `body overflow at ${width}px`).toBeLessThanOrEqual(overflow.viewport + 1);
    }
  });

  test('site search returns blog articles as well as tools and categories', async ({ page }) => {
    await page.goto('/blog/');
    await page.locator('.topbar [data-search-open]').first().click();
    await page.locator('#site-search').fill('handwriting');
    await expect(
      page
        .locator('#search-results .search-result-title')
        .filter({ hasText: 'Text to Handwriting: What It Can and Cannot Do' })
    ).toBeVisible();
    await expect(page.locator('#search-results')).toContainText('Article');
  });

  test('RSS feed and sitemap expose the blog articles', async ({ request }) => {
    const feed = await request.get('/feed.xml');
    expect(feed.ok()).toBe(true);
    const feedBody = await feed.text();
    expect(feedBody).toContain('<rss version="2.0"');
    for (const post of posts) {
      expect(feedBody).toContain(`/blog/${post.slug}/`);
    }

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const sitemapBody = await sitemap.text();
    for (const post of posts) {
      expect(sitemapBody).toContain(`/blog/${post.slug}/`);
    }
  });
});
