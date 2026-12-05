'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = '/media-and-motion/animated-text-generator/';

async function canvasHash(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('[data-canvas]');
    const context = canvas.getContext('2d');
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let hash = 2166136261;
    for (let index = 0; index < data.length; index += 97) {
      hash ^= data[index];
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  });
}

async function downloadExport(page, format, options = {}) {
  await page.click('[data-action="export"]');
  await expect(page.locator('[data-export-modal]')).toBeVisible();
  await page.click(`[data-format="${format}"]`);
  if (['gif', 'webm', 'mp4', 'zip'].includes(format)) {
    await page.selectOption('[data-export-width]', options.width || '360');
    await page.selectOption('[data-export-fps]', options.fps || '10');
    await page.fill('[data-export-duration]', options.duration || '1');
  } else {
    await page.selectOption('[data-export-width]', 'original');
  }
  const waiting = page.waitForEvent('download', { timeout: 45000 });
  await page.click('[data-export-start]');
  const download = await waiting;
  const file = await download.path();
  const buffer = fs.readFileSync(file);
  await expect(page.locator('[data-export-error]')).toBeHidden();
  await expect(page.locator('[data-export-download]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-export-modal]')).toBeHidden();
  return { download, buffer };
}

async function decodeImage(page, buffer, mime) {
  return page.evaluate(
    async ({ data, type }) => {
      const image = new Image();
      image.src = `data:${type};base64,${data}`;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    },
    { data: buffer.toString('base64'), type: mime }
  );
}

async function decodeVideo(page, buffer, mime) {
  return page.evaluate(
    async ({ data, type }) => {
      const binary = atob(data);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const url = URL.createObjectURL(new Blob([bytes], { type }));
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.src = url;
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Video metadata timed out.')), 15000);
          video.onloadedmetadata = () => {
            clearTimeout(timer);
            resolve();
          };
          video.onerror = () => {
            clearTimeout(timer);
            reject(new Error('The downloaded video could not be decoded.'));
          };
        });
        return {
          width: video.videoWidth,
          height: video.videoHeight,
          readyState: video.readyState,
          error: video.error ? video.error.code : null
        };
      } finally {
        URL.revokeObjectURL(url);
      }
    },
    { data: buffer.toString('base64'), type: mime }
  );
}

test.describe('animated text generator page', () => {
  test('serves a complete, unique and honest tool page', async ({ page, request }) => {
    const response = await page.goto(PAGE);
    expect(response.status()).toBe(200);

    await expect(page).toHaveTitle(/Animated Text Generator/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Animated Text Generator');

    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description.length).toBeGreaterThan(80);
    expect(description.length).toBeLessThanOrEqual(170);
    expect(description).toMatch(/GIF|WebM/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/animated-text-generator/'
    );
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /Animated Text Generator/
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image'
    );

    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(jsonLd);
    const types = data['@graph'].map((node) => node['@type']);
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('SoftwareApplication');
    expect(types).toContain('FAQPage');
    const faq = data['@graph'].find((node) => node['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(8);
    for (const question of faq.mainEntity) {
      expect(question.name.length).toBeGreaterThan(10);
      expect(question.acceptedAnswer.text.length).toBeGreaterThan(40);
    }
    const app = data['@graph'].find((node) => node['@type'] === 'SoftwareApplication');
    expect(app.offers.price).toBe('0');
    expect(app).not.toHaveProperty('aggregateRating');

    await expect(page.locator('main h2').first()).toBeVisible();
    expect(await page.locator('main h2').count()).toBeGreaterThanOrEqual(9);
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText(
      'Animation & Motion Graphics'
    );
    await expect(page.locator('a[href="/categories/animation-motion-graphics/"]').first()).toBeVisible();
    await expect(page.locator('a[href="/media-and-motion/video-trimmer/"]').first()).toBeVisible();

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain(
      'https://letitedit.com/media-and-motion/animated-text-generator/'
    );
  });

  test('boots a real editor with every catalogue rendered', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await expect(page.locator('[data-status]')).toContainText('Editor ready');
    await expect(page.locator('[data-canvas]')).toHaveAttribute('width', '1280');
    await expect(page.locator('[data-canvas]')).toHaveAttribute('height', '720');
    await expect(page.locator('.ts-layer-item')).toHaveCount(1);
    await expect(page.locator('[data-template-card]')).toHaveCount(34);
    await expect(page.locator('[data-font-card]')).toHaveCount(140);
    await expect(page.locator('[data-preset-card]')).toHaveCount(131);
    await expect(page.locator('[data-timeline-tracks] .ts-track')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('edits text, layers, fonts, presets and templates with undo and redo', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await page.waitForTimeout(400);

    const initialHash = await canvasHash(page);
    await page.fill('[data-layer-text]', 'Browser-made motion');
    await expect(page.locator('[data-layer-preview]').first()).toContainText('Browser-made motion');
    await page.waitForTimeout(350);
    const editedHash = await canvasHash(page);
    expect(editedHash).not.toBe(initialHash);

    await page.click('[data-action="add-layer"]');
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
    await page.click('[data-action="duplicate"]');
    await expect(page.locator('.ts-layer-item')).toHaveCount(3);
    await page.click('[data-action="delete-layer"]');
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
    await page.keyboard.press('Control+z');
    await expect(page.locator('.ts-layer-item')).toHaveCount(3);
    await page.keyboard.press('Control+Shift+z');
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);

    await page.click('[data-tab="fonts"]');
    await expect(page.locator('[data-font-card]')).toHaveCount(140);
    await page.fill('[data-font-search]', 'Anton');
    await expect(page.locator('[data-font-card="Anton"]')).toBeVisible();
    await page.locator('[data-font-card="Anton"]').click();
    await expect(page.locator('[data-font-card="Anton"]')).toHaveAttribute('aria-pressed', 'true');

    await page.click('[data-tab="presets"]');
    await expect(page.locator('[data-preset-card]')).toHaveCount(131);
    await page.locator('[data-preset-card="rgb-split"]').click();
    await expect(page.locator('[data-status]')).toContainText('RGB Split preset applied');

    await page.click('[data-tab="templates"]');
    await expect(page.locator('[data-template-card]')).toHaveCount(34);
    await page.locator('[data-template-card="youtube-intro"]').click();
    await expect(page.locator('[data-status]')).toContainText('template loaded');
    await expect(page.locator('[data-layer-text]')).toHaveValue('YOUR CHANNEL');
    await expect(page.locator('.ts-layer-item')).toHaveCount(1);

    await page.keyboard.press('Control+z');
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
  });

  test('reorders, hides and drags layers without losing history', async ({ page }) => {
    await page.goto(PAGE);
    await page.click('[data-action="add-layer"]');
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
    const ids = await page
      .locator('.ts-layer-item')
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.layerId));
    expect(ids[0]).not.toBe(ids[1]);

    await page
      .locator('.ts-layer-item')
      .nth(1)
      .locator('[data-move-layer][data-direction="-1"]')
      .click();
    const reordered = await page
      .locator('.ts-layer-item')
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.layerId));
    expect(reordered[0]).toBe(ids[1]);

    await page.evaluate(() => {
      const playhead = document.querySelector('[data-playhead]');
      playhead.value = '1.5';
      playhead.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(300);

    const firstLayer = page.locator('.ts-layer-item').first();
    const beforeHide = await canvasHash(page);
    await firstLayer.locator('[data-toggle-visible]').click();
    await expect(firstLayer).toHaveAttribute('data-visible', 'false');
    await page.waitForTimeout(300);
    expect(await canvasHash(page)).not.toBe(beforeHide);
    await firstLayer.locator('[data-toggle-visible]').click();
    await expect(firstLayer).toHaveAttribute('data-visible', 'true');
    await firstLayer.locator('[data-select-layer]').click();

    await page.locator('[data-canvas]').scrollIntoViewIfNeeded();
    const box = await page.locator('[data-canvas]').boundingBox();
    const beforeDrag = await canvasHash(page);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 24, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(350);
    expect(await canvasHash(page)).not.toBe(beforeDrag);
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(250);
    expect(await canvasHash(page)).toBe(beforeDrag);
  });

  test('exports genuine PNG, SVG, GIF, ZIP, WebM and MP4 files that reopen', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await page.waitForTimeout(500);

    const png = await downloadExport(page, 'png');
    expect(png.buffer.subarray(1, 4).toString()).toBe('PNG');
    const pngSize = await decodeImage(page, png.buffer, 'image/png');
    expect(pngSize).toEqual({ width: 1280, height: 720 });
    expect(png.buffer.length).toBeGreaterThan(5000);
    expect(png.download.suggestedFilename()).toMatch(/\.png$/);

    const svg = await downloadExport(page, 'svg');
    const svgText = svg.buffer.toString('utf8');
    expect(svgText).toContain('<svg');
    expect(svgText).toContain('viewBox="0 0 1280 720"');
    expect(svgText).toContain('<text');
    expect(svgText).toContain('</svg>');
    expect(svg.download.suggestedFilename()).toMatch(/\.svg$/);

    const gif = await downloadExport(page, 'gif', { width: '360', fps: '10', duration: '1' });
    expect(gif.buffer.subarray(0, 6).toString()).toBe('GIF89a');
    expect(gif.buffer.readUInt16LE(6)).toBe(360);
    expect(gif.buffer.readUInt16LE(8)).toBeGreaterThan(100);
    expect(gif.buffer[gif.buffer.length - 1]).toBe(0x3b);
    const netscape = gif.buffer.indexOf(Buffer.from('NETSCAPE2.0'));
    expect(netscape).toBeGreaterThan(-1);
    expect(gif.buffer[netscape + 11]).toBe(0x03);
    expect(gif.buffer[netscape + 12]).toBe(0x01);
    expect(gif.buffer.readUInt16LE(netscape + 13)).toBe(0);
    const gifSize = await decodeImage(page, gif.buffer, 'image/gif');
    expect(gifSize.width).toBe(360);
    expect(gifSize.height).toBeGreaterThan(100);
    expect(gif.download.suggestedFilename()).toMatch(/\.gif$/);

    const zip = await downloadExport(page, 'zip', { width: '360', fps: '10', duration: '1' });
    expect(zip.buffer[0]).toBe(0x50);
    expect(zip.buffer[1]).toBe(0x4b);
    const total = zip.buffer.readUInt16LE(zip.buffer.length - 12);
    expect(total).toBe(10);
    expect(zip.buffer.includes(Buffer.from('.png'))).toBe(true);
    let localHeaders = 0;
    for (let index = 0; index < zip.buffer.length - 3; index += 1) {
      if (
        zip.buffer[index] === 0x50 &&
        zip.buffer[index + 1] === 0x4b &&
        zip.buffer[index + 2] === 0x03 &&
        zip.buffer[index + 3] === 0x04
      ) {
        localHeaders += 1;
      }
    }
    expect(localHeaders).toBe(10);
    expect(zip.download.suggestedFilename()).toMatch(/\.zip$/);

    const support = await page.evaluate(async () => {
      if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
        return { webm: false, mp4: false };
      }
      const MB = await import('/vendor/mediabunny/mediabunny.min.mjs');
      return {
        webm: await MB.canEncodeVideo('vp9', { width: 360, height: 204 }).catch(() => false),
        mp4: await MB.canEncodeVideo('avc', { width: 360, height: 204 }).catch(() => false)
      };
    });
    if (support.webm) {
      const webm = await downloadExport(page, 'webm', {
        width: '360',
        fps: '10',
        duration: '1'
      });
      expect([...webm.buffer.subarray(0, 4)]).toEqual([0x1a, 0x45, 0xdf, 0xa3]);
      const webmVideo = await decodeVideo(page, webm.buffer, 'video/webm');
      expect(webmVideo).toMatchObject({ width: 360, height: 204, error: null });
      expect(webmVideo.readyState).toBeGreaterThanOrEqual(1);
      expect(webm.download.suggestedFilename()).toMatch(/\.webm$/);
    } else {
      await page.click('[data-action="export"]');
      await expect(page.locator('[data-format="webm"]')).toBeDisabled();
      await expect(page.locator('[data-format="webm"]')).toContainText('Unavailable');
      await page.keyboard.press('Escape');
    }

    if (support.mp4) {
      const mp4 = await downloadExport(page, 'mp4', {
        width: '360',
        fps: '10',
        duration: '1'
      });
      expect(mp4.buffer.subarray(4, 8).toString()).toBe('ftyp');
      const mp4Video = await decodeVideo(page, mp4.buffer, 'video/mp4');
      expect(mp4Video).toMatchObject({ width: 360, height: 204, error: null });
      expect(mp4Video.readyState).toBeGreaterThanOrEqual(1);
      expect(mp4.download.suggestedFilename()).toMatch(/\.mp4$/);
    } else {
      await page.click('[data-action="export"]');
      await expect(page.locator('[data-format="mp4"]')).toBeDisabled();
      await expect(page.locator('[data-format="mp4"]')).toContainText('Unavailable');
      await page.keyboard.press('Escape');
    }

    await page.click('[data-action="export"]');
    await expect(page.locator('[data-format="transparent-webm"]')).toBeDisabled();
    await expect(page.locator('[data-format="transparent-webm"]')).toContainText('Unavailable');
    await page.keyboard.press('Escape');
  });

  test('defaults each export to the full project duration', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await page.click('[data-tab="canvas"]');
    await page.locator('#canvas-duration').fill('8');
    await page.locator('#canvas-duration').press('Tab');
    await expect(page.locator('[data-playhead]')).toHaveAttribute('max', '8');

    await page.click('[data-action="export"]');
    await expect(page.locator('[data-export-modal]')).toBeVisible();
    await expect(page.locator('[data-export-duration]')).toHaveValue('8');
    await page.click('[data-format="webm"]');
    await expect(page.locator('[data-export-duration]')).toHaveValue('8');
    await page.click('[data-format="zip"]');
    await expect(page.locator('[data-export-duration]')).toHaveValue('8');
    await page.keyboard.press('Escape');
  });

  test('seeks the background video for every exported frame', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await page.waitForTimeout(500);

    /* Clear the type so the moving background fills the frame. */
    await page.fill('[data-layer-text]', ' ');
    await page.locator('[data-layer-text]').dispatchEvent('input');
    await page.click('[data-tab="canvas"]');
    await page.click('[data-bg-type="video"]');
    await page.setInputFiles(
      '[data-bg-video-input]',
      path.join(__dirname, '..', 'fixtures', 'trim-4s.mp4')
    );
    await expect(page.locator('[data-bg-video-name]')).toHaveText('trim-4s.mp4');

    const gif = await downloadExport(page, 'gif', { width: '360', fps: '10', duration: '1' });
    const result = await page.evaluate(async (base64) => {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const decoder = new ImageDecoder({ data: bytes, type: 'image/gif' });
      await decoder.tracks.ready;
      const count = decoder.tracks.selectedTrack.frameCount;
      const grab = async (frameIndex) => {
        const { image } = await decoder.decode({ frameIndex });
        const canvas = document.createElement('canvas');
        canvas.width = image.displayWidth;
        canvas.height = image.displayHeight;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        image.close();
        return context.getImageData(0, 0, canvas.width, canvas.height).data;
      };
      const first = await grab(0);
      const last = await grab(count - 1);
      let changed = 0;
      for (let pixel = 0; pixel < first.length; pixel += 4) {
        const delta =
          Math.abs(first[pixel] - last[pixel]) +
          Math.abs(first[pixel + 1] - last[pixel + 1]) +
          Math.abs(first[pixel + 2] - last[pixel + 2]);
        if (delta > 30) changed += 1;
      }
      return { count, changed };
    }, gif.buffer.toString('base64'));

    expect(result.count).toBe(10);
    /* Without per-frame seeking every exported frame reused the same video
       still, so this count was zero. */
    expect(result.changed).toBeGreaterThan(1000);
  });

  test('saves, downloads, imports and restores projects', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-layer-text]')).toBeVisible();
    await page.fill('[data-project-name]', 'E2E Project');
    await page.fill('[data-layer-text]', 'Saved headline');
    await page.click('[data-action="save"]');
    await expect(page.locator('[data-autosave]')).toContainText(/saved/i);

    await page.click('[data-action="open"]');
    await expect(page.locator('[data-project-modal]')).toBeVisible();
    await expect(page.locator('.ts-project-row')).toHaveCount(1);
    await expect(page.locator('.ts-project-row')).toContainText('E2E Project');

    const waiting = page.waitForEvent('download');
    await page.click('[data-action="export-json"]');
    const download = await waiting;
    const json = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(json.name).toBe('E2E Project');
    expect(json.layers[0].text).toBe('Saved headline');
    await page.keyboard.press('Escape');

    await page.fill('[data-layer-text]', 'Changed headline');
    await page.click('[data-action="open"]');
    await page.setInputFiles('[data-project-import]', {
      name: 'project.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(json))
    });
    await expect(page.locator('[data-project-modal]')).toBeHidden();
    await expect(page.locator('[data-layer-text]')).toHaveValue('Saved headline');

    await page.fill('[data-layer-text]', 'Autosave headline');
    await page.waitForTimeout(900);
    await expect(page.locator('[data-autosave]')).toContainText(/Autosaved|Saved/);
    await page.reload();
    await expect(page.locator('[data-layer-text]')).toHaveValue('Autosave headline');
    await expect(page.locator('[data-status]')).toContainText(/restored/i);
  });
});

test.describe('animated text generator responsive editor', () => {
  for (const width of [320, 360, 375, 390, 430]) {
    test(`works as a tabbed editor at ${width}px without horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(PAGE);
      await expect(page.locator('[data-canvas]')).toBeVisible();
      await expect(page.locator('[data-mobile-switcher]')).toBeVisible();

      const layout = await page.evaluate(() => {
        const stage = document.querySelector('[data-stage-viewport]').getBoundingClientRect();
        const switcher = document
          .querySelector('[data-mobile-switcher]')
          .getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          stageHeight: stage.height,
          stageWidth: stage.width,
          switcherHeight: switcher.height
        };
      });
      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(layout.stageHeight).toBeGreaterThan(100);
      expect(layout.stageWidth).toBeLessThanOrEqual(width);
      expect(layout.switcherHeight).toBeGreaterThan(20);

      await page.click('[data-mobile-tab="fonts"]');
      await expect(page.locator('[data-font-card]').first()).toBeVisible();
      await page.click('[data-mobile-tab="presets"]');
      await expect(page.locator('[data-preset-card]').first()).toBeVisible();
      await page.click('[data-mobile-tab="templates"]');
      await expect(page.locator('[data-template-card]').first()).toBeVisible();
      await page.click('[data-mobile-tab="animation"]');
      await expect(page.locator('#anim-duration')).toBeVisible();
      await expect(page.locator('[data-right-pane="animation"]')).toBeVisible();
      await page.click('[data-mobile-tab="text"]');
      await page.fill('[data-layer-text]', `Mobile ${width}`);
      await page.waitForTimeout(300);
      await expect(page.locator('[data-layer-preview]').first()).toContainText(`Mobile ${width}`);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      ).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('animated text generator accessibility', () => {
  test('moves between tabs with arrow keys and leaves buttons alone', async ({ page }) => {
    await page.goto(PAGE);
    const textTab = page.locator('[data-tab="text"]');
    await textTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-tab="templates"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-left-pane="templates"]')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('[data-tab="text"]')).toHaveAttribute('aria-selected', 'true');

    const shortcuts = page.locator('[data-action="shortcuts"]');
    await shortcuts.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-shortcuts-modal]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-shortcuts-modal]')).toBeHidden();
  });

  test('opens paused and explains reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(PAGE);
    await expect(page.locator('[data-reduced-note]')).toBeVisible();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Play preview');
    await page.locator('[data-play]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');
    await context.close();
  });
});

test.describe('animated text generator continuous preview', () => {
  test('loops past the project duration and pause stops reliably', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();

    await page.click('[data-tab="canvas"]');
    await page.locator('#canvas-duration').fill('1.2');
    await page.locator('#canvas-duration').press('Tab');
    await expect(page.locator('[data-playhead]')).toHaveAttribute('max', '1.2');

    await page.locator('[data-play]').click();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');
    await page.waitForTimeout(1750);
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');

    const wrapped = Number(await page.locator('[data-playhead]').inputValue());
    expect(wrapped).toBeGreaterThanOrEqual(0);
    expect(wrapped).toBeLessThan(1.2);

    await page.locator('[data-play]').click();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Play preview');

    await page.locator('[data-loop]').click();
    await expect(page.locator('[data-loop]')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('[data-play]').click();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');
    await page.waitForTimeout(1800);
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Play preview');
    expect(Number(await page.locator('[data-playhead]').inputValue())).toBeCloseTo(1.2, 1);
  });

  test('a tap does not pause or add history, but a drag does', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await page.locator('[data-play]').click();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');

    const box = await page.locator('[data-canvas-shell]').boundingBox();
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;

    expect(await page.locator('[data-undo]').isDisabled()).toBe(true);
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Pause preview');
    expect(await page.locator('[data-undo]').isDisabled()).toBe(true);

    const beforeDrag = await canvasHash(page);
    await page.mouse.move(centerX, centerY);
    await page.mouse.down();
    await page.mouse.move(centerX + 48, centerY + 24, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('[data-play]')).toHaveAttribute('aria-label', 'Play preview');
    expect(await page.locator('[data-undo]').isDisabled()).toBe(false);
    await page.waitForTimeout(250);
    expect(await canvasHash(page)).not.toBe(beforeDrag);
  });

  test('routes touch-style pointer drags through the same drag handler', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    const before = await canvasHash(page);

    await page.evaluate(() => {
      const shell = document.querySelector('[data-canvas-shell]');
      const rect = shell.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const base = {
        bubbles: true,
        cancelable: true,
        pointerId: 21,
        pointerType: 'touch',
        isPrimary: true,
        button: 0
      };
      shell.dispatchEvent(new PointerEvent('pointerdown', { ...base, clientX: x, clientY: y }));
      window.dispatchEvent(
        new PointerEvent('pointermove', { ...base, clientX: x + 55, clientY: y + 18 })
      );
      window.dispatchEvent(
        new PointerEvent('pointerup', { ...base, clientX: x + 55, clientY: y + 18 })
      );
    });
    await page.waitForTimeout(250);
    expect(await canvasHash(page)).not.toBe(before);
    expect(await page.locator('[data-undo]').isDisabled()).toBe(false);
  });
});

test.describe('animated text generator mobile quick actions', () => {
  test('keeps play, loop, add, delete, undo, redo and export reachable at 375px', async ({
    page
  }) => {
    await page.setViewportSize({ width: 375, height: 780 });
    await page.goto(PAGE);
    const actions = page.locator('[data-mobile-actions]');
    await expect(actions).toBeVisible();

    const heights = await actions.locator('button').evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().height)
    );
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(40);

    await page.locator('[data-mobile-play]').click();
    await expect(page.locator('[data-mobile-play]')).toHaveAttribute(
      'aria-label',
      'Pause preview'
    );
    await expect(page.locator('[data-mobile-play-label]')).toHaveText('Pause');
    await page.waitForTimeout(220);
    expect(Number(await page.locator('[data-playhead]').inputValue())).toBeGreaterThan(0);

    await page.locator('[data-mobile-loop]').click();
    await expect(page.locator('[data-mobile-loop]')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('[data-mobile-loop]').click();
    await expect(page.locator('[data-mobile-loop]')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('[data-mobile-add-layer]').click();
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
    await page.locator('[data-mobile-delete-layer]').click();
    await expect(page.locator('.ts-layer-item')).toHaveCount(1);
    await page.locator('[data-mobile-undo]').click();
    await expect(page.locator('.ts-layer-item')).toHaveCount(2);
    await page.locator('[data-mobile-redo]').click();
    await expect(page.locator('.ts-layer-item')).toHaveCount(1);

    await page.locator('[data-mobile-export]').click();
    await expect(page.locator('[data-export-modal]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-export-modal]')).toBeHidden();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ).toBeLessThanOrEqual(0);
  });

  test('scrolls a focused text field into view on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 720 });
    await page.goto(PAGE);
    const field = page.locator('[data-layer-text]');
    await field.focus();
    await page.waitForTimeout(900);
    const position = await field.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: window.innerHeight };
    });
    expect(position.top).toBeGreaterThanOrEqual(0);
    expect(position.bottom).toBeLessThanOrEqual(position.height + 1);
  });
});

test.describe('animated text generator wider responsive layout', () => {
  for (const width of [600, 768, 1024, 1280, 1440]) {
    test(`lays out without horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PAGE);
      await expect(page.locator('[data-canvas]')).toBeVisible();

      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        stage: document.querySelector('[data-stage-viewport]').getBoundingClientRect(),
        actions: getComputedStyle(
          document.querySelector('[data-mobile-actions]')
        ).display,
        switcher: getComputedStyle(
          document.querySelector('[data-mobile-switcher]')
        ).display
      }));
      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(layout.stage.width).toBeLessThanOrEqual(width);
      expect(layout.stage.height).toBeGreaterThan(100);

      if (width <= 1099) {
        expect(layout.actions).not.toBe('none');
        expect(layout.switcher).not.toBe('none');
      } else {
        expect(layout.actions).toBe('none');
        expect(layout.switcher).toBe('none');
      }
    });
  }

  test('works in phone landscape without clipping the preview', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(PAGE);
    await expect(page.locator('[data-canvas]')).toBeVisible();
    await expect(page.locator('[data-mobile-actions]')).toBeVisible();

    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      stageHeight: document.querySelector('[data-stage-viewport]').getBoundingClientRect()
        .height
    }));
    expect(layout.overflow).toBeLessThanOrEqual(0);
    expect(layout.stageHeight).toBeGreaterThan(100);
    expect(layout.stageHeight).toBeLessThanOrEqual(330);
  });
});
