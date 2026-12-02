const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

const toolPath = '/media-and-motion/image-upscaler/';

async function openTool(page) {
  await page.goto(toolPath);
  await expect(page.locator('h1')).toHaveText('AI Image Upscaler');
}

async function makePng(page, width, height, transparentCorner = false) {
  const dataUrl = await page.evaluate(
    ({ width, height, transparentCorner }) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!transparentCorner) {
        context.fillStyle = '#f4f7fb';
        context.fillRect(0, 0, width, height);
      }
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#2563eb');
      gradient.addColorStop(1, '#f97316');
      context.fillStyle = gradient;
      context.fillRect(
        Math.round(width * 0.12),
        Math.round(height * 0.12),
        Math.round(width * 0.76),
        Math.round(height * 0.76)
      );
      context.fillStyle = '#ffffff';
      context.fillRect(
        Math.round(width * 0.38),
        Math.round(height * 0.38),
        Math.round(width * 0.24),
        Math.round(height * 0.24)
      );
      return canvas.toDataURL('image/png');
    },
    { width, height, transparentCorner }
  );
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

async function addPng(page, name, width, height, transparentCorner = false) {
  const buffer = await makePng(page, width, height, transparentCorner);
  await page.locator('[data-file-input]').setInputFiles({
    name,
    mimeType: 'image/png',
    buffer
  });
  await expect(page.locator('[data-source]')).toBeVisible();
  return buffer;
}

test.describe('AI image upscaler', () => {
  test('renders the page, SEO metadata and no AI download before a job starts', async ({ page }) => {
    const aiRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('/vendor/ai/')) aiRequests.push(request.url());
    });

    await openTool(page);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle('AI Image Upscaler – Upscale Images 2× or 4× | LetitEdit');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/image-upscaler/'
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /Upscale JPG, PNG and WebP images 2× or 4×/
    );

    const seo = await page.evaluate(() => ({
      title: document.title.length,
      description: document.querySelector('meta[name="description"]').content.length
    }));
    expect(seo.title).toBeLessThanOrEqual(65);
    expect(seo.description).toBeLessThanOrEqual(160);

    await expect(page.locator('.breadcrumbs')).toContainText('AI Image Upscaler');
    await expect(page.locator('[data-upscaler]')).toBeVisible();
    await expect(page.locator('[data-browse]')).toBeVisible();
    await expect(page.locator('[data-start]')).toBeDisabled();
    await expect(page.locator('[data-result]')).toBeHidden();
    await expect(page.locator('[data-dropzone]')).toBeVisible();

    const graph = await page.evaluate(() =>
      Array.from(document.querySelectorAll('script[type="application/ld+json"]')).flatMap((node) => {
        const parsed = JSON.parse(node.textContent);
        return parsed['@graph'] || [parsed];
      })
    );
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(
      expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage'])
    );

    await page.waitForLoadState('load');
    expect(aiRequests).toEqual([]);
  });

  test('is listed once in the AI category, search index, sitemap and search dialog', async ({ page, request }) => {
    await page.goto('/categories/ai-image-enhancement-restoration/');
    const card = page.locator(`.tool-card[href="${toolPath}"]`);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('AI Image Upscaler');
    await expect(card).toContainText('local 4xLSDIRCompactv2 model');
    await expect(
      page.locator('.cat-hero-stat').filter({ hasText: 'Live tools' })
    ).toContainText('1');

    const entry = await page.evaluate(() => {
      const data = window.LETITEDIT_SEARCH;
      return {
        matches: data.tools.filter((tool) => tool.path === '/media-and-motion/image-upscaler/'),
        total: data.tools.length
      };
    });
    expect(entry.matches).toHaveLength(1);
    expect(entry.matches[0].name).toBe('AI Image Upscaler');
    expect(entry.matches[0].keywords).toEqual(
      expect.arrayContaining(['ai image upscaler', 'upscale image', '2x', '4x'])
    );
    expect(entry.total).toBe(15);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain(
      '<loc>https://letitedit.com/media-and-motion/image-upscaler/</loc>'
    );

    await page.locator('.topbar [data-search-open]').first().click();
    await page.locator('#site-search').fill('upscale image');
    const result = page
      .locator('#search-results .search-result-title')
      .filter({ hasText: 'AI Image Upscaler' });
    await expect(result).toBeVisible();
    await page
      .locator('#search-results .search-result-link')
      .filter({ hasText: 'AI Image Upscaler' })
      .click();
    await expect(page).toHaveURL(/\/media-and-motion\/image-upscaler\/$/);
  });

  test('rejects unsupported, oversized and over-limit files with clear messages', async ({ page }) => {
    await openTool(page);

    await page.locator('[data-file-input]').setInputFiles({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not an image')
    });
    await expect(page.locator('[data-global-error]')).toContainText('accepts JPG, PNG, WebP and AVIF');

    await page.locator('[data-file-input]').setInputFiles({
      name: 'huge.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(25 * 1024 * 1024 + 1)
    });
    await expect(page.locator('[data-global-error]')).toContainText('The limit is 25 MB.');

    const wide = await makePng(page, 2401, 1);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'wide.png',
      mimeType: 'image/png',
      buffer: wide
    });
    await expect(page.locator('[data-global-error]')).toContainText(
      'The longest side must be 2400 px or less'
    );

    const dense = await makePng(page, 1500, 900);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'dense.png',
      mimeType: 'image/png',
      buffer: dense
    });
    await expect(page.locator('[data-global-error]')).toContainText(
      'The local AI model processes up to 1.2 MP per image.'
    );
  });

  test('shows dimensions, transparency and output settings for a valid image', async ({ page }) => {
    await openTool(page);
    await addPng(page, 'cut-out.png', 48, 32, true);

    await expect(page.locator('[data-source-name]')).toHaveText('cut-out.png');
    await expect(page.locator('[data-source-meta]')).toContainText('48 × 32');
    await expect(page.locator('[data-source-note]')).toContainText('Transparency detected');
    await expect(page.locator('[data-scale-two]')).toContainText('96 × 64');
    await expect(page.locator('[data-scale-four]')).toContainText('192 × 128');
    await expect(page.locator('[data-start]')).toBeEnabled();
    await expect(page.locator('[data-quality-field]')).toBeHidden();

    await page.locator('label.up-preset').nth(1).click();
    await expect(page.locator('[data-scale-hint]')).toContainText("4× keeps the model’s native output");

    await page.locator('[data-format]').selectOption('image/jpeg');
    await expect(page.locator('[data-quality-field]')).toBeVisible();
    await expect(page.locator('[data-bg-field]')).toBeVisible();
    await expect(page.locator('[data-format-hint]')).toContainText('JPEG cannot store transparency');

    await page.locator('[data-format]').selectOption('image/png');
    await expect(page.locator('[data-quality-field]')).toBeHidden();
    await expect(page.locator('[data-bg-field]')).toBeHidden();
  });

  test('keeps transparency in PNG and fills JPEG backgrounds', async ({ page }) => {
    test.setTimeout(120000);
    await openTool(page);

    const dataUrl = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      const context = canvas.getContext('2d');
      context.clearRect(0, 0, 24, 24);
      context.fillStyle = '#e11d48';
      context.fillRect(12, 0, 12, 24);
      return canvas.toDataURL('image/png');
    });

    await page.locator('[data-file-input]').setInputFiles({
      name: 'alpha.png',
      mimeType: 'image/png',
      buffer: Buffer.from(dataUrl.split(',')[1], 'base64')
    });
    await expect(page.locator('[data-source-note]')).toContainText('Transparency detected');

    await page.locator('[data-start]').click();
    await expect(page.locator('[data-result]')).toBeVisible({ timeout: 90000 });
    await expect(page.locator('[data-stat-size]')).toHaveText('48 × 48');

    const pending = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await pending;
    const png = fs.readFileSync(await download.path());

    const pixels = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const pixel = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data);
      return {
        width: image.naturalWidth,
        height: image.naturalHeight,
        transparent: pixel(2, 2),
        opaque: pixel(45, 2)
      };
    }, png.toString('base64'));

    expect(pixels.width).toBe(48);
    expect(pixels.height).toBe(48);
    expect(pixels.transparent[3]).toBe(0);
    expect(pixels.opaque[3]).toBe(255);
    expect(pixels.opaque[0]).toBeGreaterThan(120);

    await page.locator('[data-format]').selectOption('image/jpeg');
    await expect(page.locator('[data-bg-field]')).toBeVisible();
    await page.locator('[data-start]').click();
    await expect(page.locator('[data-result]')).toBeVisible({ timeout: 90000 });
    await expect(page.locator('[data-stat-format]')).toHaveText('JPEG');

    const pendingJpeg = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const jpegDownload = await pendingJpeg;
    const jpeg = fs.readFileSync(await jpegDownload.path());
    expect(jpeg.subarray(0, 2).toString('hex')).toBe('ffd8');

    const jpegPixels = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/jpeg;base64,' + base64;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const pixel = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data);
      return {
        transparentArea: pixel(4, 4),
        opaqueArea: pixel(44, 4)
      };
    }, jpeg.toString('base64'));

    expect(jpegPixels.transparentArea.slice(0, 3).every((value) => value >= 245)).toBe(true);
    expect(jpegPixels.opaqueArea[0]).toBeGreaterThan(120);
  });

  test('fits every target viewport without horizontal overflow', async ({ page }) => {
    for (const width of [360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(toolPath);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, 'viewport ' + width).toBeLessThanOrEqual(1);
    }
  });

  test('opens and closes the compact mobile menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openTool(page);

    const button = page.locator('.menu-button');
    const nav = page.locator('#primary-links');
    await expect(nav).toBeHidden();

    await button.click();
    await expect(nav).toBeVisible();
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
  });

  test('upscales a small image locally, compares it and downloads a real PNG', async ({ page }) => {
    test.setTimeout(180000);
    const aiRequests = [];
    const badResponses = [];
    const pageErrors = [];
    page.on('request', (request) => {
      if (request.url().includes('/vendor/ai/')) aiRequests.push(request.url());
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && response.url().startsWith('http://127.0.0.1:4173/')) {
        badResponses.push(response.status() + ' ' + response.url());
      }
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await openTool(page);
    await addPng(page, 'tiny.png', 32, 32);

    await page.locator('[data-start]').click();
    await expect(page.locator('[data-progress]')).toBeVisible();
    await expect(page.locator('[data-result]')).toBeVisible({ timeout: 170000 });

    await expect(page.locator('[data-result-title]')).toHaveText('Your 2× upscaled image');
    await expect(page.locator('[data-result-badge]')).toHaveText('2×');
    await expect(page.locator('[data-stat-size]')).toHaveText('64 × 64');
    await expect(page.locator('[data-stat-format]')).toHaveText('PNG');
    await expect(page.locator('[data-before]')).toHaveAttribute('src', /^blob:/);
    await expect(page.locator('[data-after]')).toHaveAttribute('src', /^blob:/);
    await expect(page.locator('[data-download]')).toHaveText('Download PNG');

    expect(aiRequests.some((url) => url.endsWith('4xLSDIRCompactv2.onnx'))).toBe(true);
    expect(aiRequests.some((url) => url.endsWith('.wasm'))).toBe(true);
    expect(badResponses).toEqual([]);
    expect(pageErrors).toEqual([]);

    const pending = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('tiny-upscaled-2x.png');
    const buffer = fs.readFileSync(await download.path());
    expect(buffer.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');

    const decoded = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    }, buffer.toString('base64'));
    expect(decoded).toEqual({ width: 64, height: 64 });
  });

  test('cancels a running job and returns to an editable state', async ({ page }) => {
    test.setTimeout(90000);
    await openTool(page);
    await addPng(page, 'cancel.png', 1200, 1000);

    await page.locator('[data-start]').click();
    await expect(page.locator('[data-cancel]')).toBeVisible();
    await page.locator('[data-cancel]').click();
    await expect(page.locator('[data-notice]')).toContainText('Upscaling cancelled.', {
      timeout: 60000
    });
    await expect(page.locator('[data-result]')).toBeHidden();
    await expect(page.locator('[data-start]')).toBeEnabled();
    await expect(page.locator('[data-cancel]')).toBeHidden();
    await expect(page.locator('[data-progress]')).toBeHidden();
  });
});
