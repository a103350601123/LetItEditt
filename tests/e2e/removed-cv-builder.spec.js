'use strict';

const { test, expect } = require('@playwright/test');

const OLD = '/media-and-motion/cv-resume-builder/';
const CATEGORY = '/categories/text-writing-editing/';

test.describe('removed CV and resume builder', () => {
  test('permanently redirects the old URL to the text category', async ({ request }) => {
    for (const path of [OLD, OLD.slice(0, -1)]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(301);
      expect(response.headers()['location'], path).toBe(CATEGORY);
    }
  });

  test('does not serve the removed application or its exclusive assets', async ({ request }) => {
    for (const path of [
      OLD + 'index.html',
      '/js/doc-tools/cv-builder.js',
      '/js/doc-tools/cv-render.js',
      '/js/doc-tools/cv-templates.js',
      '/css/cv-resume-builder.css'
    ]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(404);
    }
  });

  test('is absent from the homepage, category, sitemap, search index and search dialog', async ({
    page,
    request
  }) => {
    await page.goto('/');
    await expect(page.locator(`a[href="${OLD}"]`)).toHaveCount(0);
    await expect(page.locator('.hp-tool-grid a.hp-tool-card')).toHaveCount(20);
    await expect(page.locator('.hp-tool-grid')).not.toContainText('CV');

    await page.goto(CATEGORY);
    await expect(page.locator(`a[href="${OLD}"]`)).toHaveCount(0);
    await expect(page.locator('.tool-card-list a.tool-card')).toHaveCount(2);

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain(OLD);

    const index = await (await request.get('/js/search-index.js')).text();
    expect(index).not.toContain('cv-resume-builder');
    expect(index).not.toContain('CV & Resume Builder');

    await page.locator('.topbar [data-search-open]').first().click();
    const input = page.locator('#site-search');
    await expect(input).toBeVisible();
    await input.fill('resume');
    await expect(page.locator('#search-results a[href*="cv-resume-builder"]')).toHaveCount(0);
  });
});
