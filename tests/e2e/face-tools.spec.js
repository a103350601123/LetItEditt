const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const fixture = path.join(__dirname, '..', 'fixtures', 'face', 'portrait.jpg');

const TOOLS = [
  {
    slug: 'passport-photo-maker',
    h1: 'Passport Photo Maker Online',
    title: 'Passport Photo Maker Online – Auto Crop & Size | LetitEdit',
    download: 'letitedit-us-passport-600x600.jpg',
    mime: 'image/jpeg',
    size: [600, 600]
  },
  {
    slug: 'face-blur',
    h1: 'Blur or Pixelate Faces in a Photo',
    title: 'Blur or Pixelate Faces in a Photo Online – Free | LetitEdit',
    download: 'letitedit-face-blur-820x1024.png',
    mime: 'image/png',
    size: [820, 1024]
  },
  {
    slug: 'portrait-background-blur',
    h1: 'Portrait Background Blur Online',
    title: 'Portrait Background Blur Online – Real Bokeh | LetitEdit',
    download: 'letitedit-portrait-blur-820x1024.jpg',
    mime: 'image/jpeg',
    size: [820, 1024]
  },
  {
    slug: 'background-replacer',
    h1: 'Change a Photo Background Online',
    title: 'Change Photo Background Online – Free & Local | LetitEdit',
    download: 'letitedit-background-820x1024.jpg',
    mime: 'image/jpeg',
    size: [820, 1024]
  },
  {
    slug: 'profile-picture-auto-crop',
    h1: 'Profile Picture Auto-Crop',
    title: 'Profile Picture Auto-Crop Online – Face Centred | LetitEdit',
    download: 'letitedit-facebook-profile-320x320.jpg',
    mime: 'image/jpeg',
    size: [320, 320]
  },
  {
    slug: 'photo-to-avatar',
    h1: 'Photo to Avatar',
    title: 'Photo to Avatar Maker – Local Cartoon Style | LetitEdit',
    download: 'letitedit-avatar-paper-1024.png',
    mime: 'image/png',
    size: [1024, 1024]
  },
  {
    slug: 'photo-to-profile-picture',
    h1: 'Photo to Profile Picture Converter',
    title: 'Photo to Profile Picture Converter – Free | LetitEdit',
    download: 'letitedit-profile-linkedin-400x400.jpg',
    mime: 'image/jpeg',
    size: [400, 400]
  }
];

const toolPath = (tool) => `/media-and-motion/${tool.slug}/`;

const isNoise = (text) =>
  /googletagmanager|google-analytics|gtag|GTM-|XNNPACK|Feedback manager|GL version|Failed to load resource/i.test(
    String(text)
  );

async function openTool(page, tool) {
  await page.goto(toolPath(tool));
  await expect(page.locator('h1')).toHaveText(tool.h1);
}

async function uploadPortrait(page) {
  await page.setInputFiles('[data-file]', fixture);
  await expect(page.locator('[data-editor]')).toBeVisible({ timeout: 120000 });
  await expect(page.locator('[data-preview]')).toBeVisible();
  await expect
    .poll(async () => (await page.textContent('[data-status]')) || '', {
      timeout: 120000
    })
    .toMatch(/(ready|detected|separated|centred)/i);
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('[data-preview]');
      const download = document.querySelector('[data-download]');
      return Boolean(canvas && canvas.width > 10 && download && !download.disabled);
    },
    null,
    { timeout: 120000 }
  );
}

async function decodeDownload(page, download, mime) {
  const buffer = fs.readFileSync(await download.path());
  const dimensions = await page.evaluate(
    async ({ base64, type }) => {
      const image = new Image();
      image.src = 'data:' + type + ';base64,' + base64;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    },
    { base64: buffer.toString('base64'), type: mime }
  );
  return { buffer, dimensions };
}

async function saveDownload(page, expectedName, mime) {
  const pending = page.waitForEvent('download');
  await page.click('[data-download]');
  const download = await pending;
  expect(download.suggestedFilename()).toBe(expectedName);
  const decoded = await decodeDownload(page, download, mime);
  expect(decoded.buffer.length).toBeGreaterThan(1000);
  return decoded;
}

test.describe('face and portrait tools', () => {
  test('every tool has a unique, indexable page and appears in search and sitemap', async ({
    page,
    request
  }) => {
    const titles = new Set();
    const index = await (await request.get('/js/search-index.js')).text();
    const sitemap = await (await request.get('/sitemap.xml')).text();

    for (const tool of TOOLS) {
      const response = await page.goto(toolPath(tool));
      expect(response.status()).toBe(200);
      await expect(page).toHaveTitle(tool.title);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
        'href',
        `https://letitedit.com${toolPath(tool)}`
      );
      await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('meta[name=description]')).toHaveAttribute(
        'content',
        /.{100,}/
      );
      await expect(page.locator('script[type="application/ld+json"]')).not.toHaveCount(0);
      await expect(page.locator('link[rel=stylesheet][href$="face-tools.css"]')).toHaveCount(1);

      expect(titles.has(tool.title)).toBe(false);
      titles.add(tool.title);

      expect(index).toContain(toolPath(tool));
      expect(sitemap).toContain(`https://letitedit.com${toolPath(tool)}`);
    }

    expect(index).toContain('"Face & Portrait Editing"');
    expect(index).toContain('Seven free on-device');
  });

  for (const tool of TOOLS) {
    test(`${tool.slug} uploads locally and exports the expected file`, async ({ page }) => {
      test.setTimeout(180000);
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error' && !isNoise(message.text())) {
          errors.push(message.text());
        }
      });

      await openTool(page, tool);
      await expect(page.locator('[data-drop]')).toBeVisible();
      await expect(page.locator('[data-file]')).toHaveAttribute('accept', 'image/*');

      await uploadPortrait(page);
      await expect(page.locator('[data-status]')).not.toBeEmpty();
      await expect(page.locator('[data-download]')).toBeEnabled();

      const imported = await page.evaluate(() => {
        const canvas = document.querySelector('[data-preview]');
        return { width: canvas.width, height: canvas.height };
      });
      expect(imported.width).toBeGreaterThan(10);

      const { dimensions } = await saveDownload(page, tool.download, tool.mime);
      expect(dimensions).toEqual({ width: tool.size[0], height: tool.size[1] });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    });
  }

  test('platform presets change the exported profile size', async ({ page }) => {
    test.setTimeout(180000);
    await openTool(page, TOOLS[4]);
    await uploadPortrait(page);

    await page.selectOption('[data-preset]', 'instagram');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('[data-preview]');
      return canvas && canvas.width === 1080;
    });
    const { dimensions } = await saveDownload(
      page,
      'letitedit-instagram-profile-1080x1080.jpg',
      'image/jpeg'
    );
    expect(dimensions).toEqual({ width: 1080, height: 1080 });
  });

  test('avatar styles re-render and export transparent PNGs', async ({ page }) => {
    test.setTimeout(180000);
    await openTool(page, TOOLS[5]);
    await uploadPortrait(page);

    await page.click('[data-style] [data-value="pop"]');
    await expect(page.locator('[data-style] [data-value="pop"]')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.locator('[data-palette] .fx-palette-chip')).not.toHaveCount(0);

    await page.locator('[data-transparent]').check();
    const { dimensions } = await saveDownload(
      page,
      'letitedit-avatar-pop-1024.png',
      'image/png'
    );
    expect(dimensions).toEqual({ width: 1024, height: 1024 });
  });

  test('profile converter exports a circular transparent PNG', async ({ page }) => {
    test.setTimeout(180000);
    await openTool(page, TOOLS[6]);
    await uploadPortrait(page);

    await page.click('[data-background] [data-value="transparent"]');
    await page.click('[data-shape] [data-value="circle"]');
    const { buffer, dimensions } = await saveDownload(
      page,
      'letitedit-profile-linkedin-400x400.png',
      'image/png'
    );
    expect(dimensions).toEqual({ width: 400, height: 400 });

    const alpha = await page.evaluate(
      async (base64) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + base64;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return Array.from(context.getImageData(2, 2, 1, 1).data);
      },
      buffer.toString('base64')
    );
    expect(alpha[3]).toBe(0);
  });

  test('all tools fit 360, 390 and 430 px without overflowing', async ({ page }) => {
    for (const width of [360, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      for (const tool of TOOLS) {
        await page.goto(toolPath(tool));
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, `${tool.slug} at ${width}px`).toBeLessThanOrEqual(0);

        const smallTargets = await page.evaluate(() => {
          const nodes = Array.from(
            document.querySelectorAll('button, select, input[type=range], a.fx-btn')
          );
          return nodes.filter(
            (node) =>
              node.offsetParent !== null &&
              node.getBoundingClientRect().height < 34
          ).length;
        });
        expect(smallTargets, `${tool.slug} at ${width}px`).toBe(0);
      }
    }
  });

  test('every mobile editor keeps touch-sized controls after an upload', async ({ page }) => {
    test.setTimeout(240000);
    await page.setViewportSize({ width: 390, height: 844 });

    for (const tool of TOOLS) {
      await openTool(page, tool);
      await uploadPortrait(page);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, tool.slug).toBeLessThanOrEqual(0);

      const tapTargets = await page.evaluate(() => {
        const nodes = Array.from(
          document.querySelectorAll(
            '.fx-controls button, .fx-controls select, .fx-controls input[type=range], .fx-bottom-actions button'
          )
        );
        return nodes
          .filter((node) => node.offsetParent !== null)
          .map((node) => node.getBoundingClientRect().height);
      });
      expect(Math.min(...tapTargets), tool.slug).toBeGreaterThanOrEqual(34);
    }
  });

  test('the mobile editor stays usable after an upload', async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 360, height: 780 });
    await openTool(page, TOOLS[6]);
    await uploadPortrait(page);

    await page.locator('[data-preview]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-preview]')).toBeInViewport();
    await page.locator('[data-download]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-download]')).toBeInViewport();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const tapTargets = await page.evaluate(() => {
      const nodes = Array.from(
        document.querySelectorAll('.fx-controls button, .fx-controls select, .fx-controls input[type=range]')
      );
      return nodes
        .filter((node) => node.offsetParent !== null)
        .map((node) => node.getBoundingClientRect().height);
    });
    expect(Math.min(...tapTargets)).toBeGreaterThanOrEqual(34);
  });

  test('Pakistan preset exports 413x531 under 50 KB plus a 4x6 sheet', async ({ page }) => {
    test.setTimeout(180000);
    await openTool(page, TOOLS[0]);
    await expect(page.locator('option[value="pk"]')).toHaveCount(1);
    await uploadPortrait(page);
    await page.selectOption('[data-preset]', 'pk');
    await page.selectOption('[data-max-kb]', '50');
    await expect(page.locator('[data-meta]')).toContainText('413 × 531 px');
    const single = await saveDownload(page, 'letitedit-pk-passport-413x531.jpg', 'image/jpeg');
    expect(single.dimensions).toEqual({ width: 413, height: 531 });
    expect(single.buffer.length).toBeLessThanOrEqual(50000);
    // JFIF density units=1 (dpi), x/y density 300
    expect(single.buffer[13]).toBe(1);
    expect(single.buffer.readUInt16BE(14)).toBe(300);
    expect(single.buffer.readUInt16BE(16)).toBe(300);
    const pending = page.waitForEvent('download');
    await page.click('[data-download-sheet]');
    const sheetDownload = await pending;
    expect(sheetDownload.suggestedFilename()).toBe('letitedit-pk-passport-4x6-sheet.jpg');
    const sheet = await decodeDownload(page, sheetDownload, 'image/jpeg');
    expect(sheet.dimensions).toEqual({ width: 1200, height: 1800 });
  });
});
