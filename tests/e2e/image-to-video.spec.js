'use strict';

const { test, expect } = require('@playwright/test');

const PAGE = '/media-and-motion/image-to-video/';

function makeWav(seconds = 1, sampleRate = 48000, frequency = 440) {
  const frames = Math.round(seconds * sampleRate);
  const buffer = Buffer.alloc(44 + frames * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + frames * 4, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(frames * 4, 40);
  for (let index = 0; index < frames; index += 1) {
    const value = Math.round(Math.sin((2 * Math.PI * frequency * index) / sampleRate) * 0.3 * 32767);
    buffer.writeInt16LE(value, 44 + index * 4);
    buffer.writeInt16LE(value, 46 + index * 4);
  }
  return buffer;
}

async function addPhoto(page, color, name) {
  const base64 = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const context = canvas.getContext('2d');
    context.fillStyle = fill;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#ffffff';
    context.font = 'bold 48px sans-serif';
    context.fillText('A', 24, 72);
    return canvas.toDataURL('image/png').split(',')[1];
  }, color);

  await page.setInputFiles('#itv-photo-input', {
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(base64, 'base64')
  });
}

async function addPhotos(page, colors) {
  const files = await page.evaluate((fills) => fills.map((fill, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const context = canvas.getContext('2d');
    context.fillStyle = fill;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#ffffff';
    context.font = 'bold 48px sans-serif';
    context.fillText(String(index + 1), 24, 72);
    return {
      name: `photo-${index}.png`,
      mimeType: 'image/png',
      data: canvas.toDataURL('image/png').split(',')[1]
    };
  }), colors);

  await page.setInputFiles(
    '#itv-photo-input',
    files.map((file) => ({
      name: file.name,
      mimeType: file.mimeType,
      buffer: Buffer.from(file.data, 'base64')
    }))
  );
  await expect(page.locator('#itv-clips .itv-clip')).toHaveCount(colors.length);
}

async function setAllDurations(page, seconds) {
  await page.locator('.itv-side-tabs [data-tab="motion"]').click();
  await page.locator('#itv-clips .itv-clip').first().click();
  await setNumberField(page, '#itv-duration-number', seconds);
  await page.click('#itv-apply-duration');
}

async function setTransition(page, type, seconds) {
  await page.locator('.itv-side-tabs [data-tab="transition"]').click();
  await page.locator(`#itv-transition-grid [data-transition="${type}"]`).click();
  await setNumberField(page, '#itv-transition-duration', seconds);
}

async function exportAndInspect(page) {
  await page.click('#itv-export-open');
  await expect(page.locator('#itv-export-start')).toBeEnabled({ timeout: 30000 });
  await page.click('#itv-export-start');
  await expect(page.locator('#itv-export-result')).toBeVisible({ timeout: 120000 });
  return inspectDownload(page);
}

async function sampleFrame(page, time) {
  return page.evaluate(async (at) => {
    const href = document.querySelector('#itv-download').getAttribute('href');
    const blob = await (await fetch(href)).blob();
    const MB = await import('/vendor/mediabunny/mediabunny.min.mjs');
    const input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    const video = await input.getPrimaryVideoTrack();
    const width = await video.getDisplayWidth();
    const height = await video.getDisplayHeight();
    const sink = new MB.VideoSampleSink(video);
    const sample = await sink.getSample(at);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(await sample.toCanvasImageSource(), 0, 0, width, height);
    const pixel = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3));
    const result = {
      left: pixel(Math.floor(width * 0.2), Math.floor(height * 0.5)),
      center: pixel(Math.floor(width * 0.5), Math.floor(height * 0.5)),
      right: pixel(Math.floor(width * 0.8), Math.floor(height * 0.5))
    };
    sample.close();
    input.dispose();
    return result;
  }, time);
}

async function getState(page) {
  return page.evaluate(() => window.__imageToVideo.getState());
}

async function setNumberField(page, selector, value) {
  await page.evaluate(
    ({ field, next }) => {
      const input = document.querySelector(field);
      input.value = String(next);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { field: selector, next: value }
  );
}

async function inspectDownload(page) {
  return page.evaluate(async () => {
    const href = document.querySelector('#itv-download').getAttribute('href');
    const blob = await (await fetch(href)).blob();
    const MB = await import('/vendor/mediabunny/mediabunny.min.mjs');
    const input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    const duration = await input.computeDuration();
    const video = await input.getPrimaryVideoTrack();
    let audio = null;
    try {
      audio = await input.getPrimaryAudioTrack();
    } catch (error) {
      audio = null;
    }
    const result = {
      size: blob.size,
      type: blob.type,
      duration,
      width: video ? await video.getDisplayWidth() : null,
      height: video ? await video.getDisplayHeight() : null,
      videoCodec: video ? await video.getCodec() : null,
      audioCodec: audio ? await audio.getCodec() : null,
      audioSampleRate: audio ? await audio.getSampleRate() : null,
      audioChannels: audio ? await audio.getNumberOfChannels() : null
    };
    input.dispose();
    return result;
  });
}

test.describe('image to video generator', () => {
  test('publishes unique metadata and asks for a video size first', async ({ page }) => {
    await page.goto(PAGE);

    await expect(page).toHaveTitle(/Image to Video Generator/);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('photos into a video');
    expect(description.length).toBeGreaterThan(120);
    expect(description.length).toBeLessThanOrEqual(170);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/image-to-video/'
    );
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText('Turn photos into a video');

    const graph = await page
      .locator('script[type="application/ld+json"]')
      .evaluate((script) => JSON.parse(script.textContent)['@graph']);
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage']));
    const faq = graph.find((item) => item['@type'] === 'FAQPage');
    expect(faq.mainEntity).toHaveLength(6);

    await expect(page.locator('#itv-start-title')).toHaveText('What size video would you like to create?');
    await expect(page.locator('#itv-start-grid [data-preset]')).toHaveCount(8);
    await expect(page.locator('#itv-start-grid .itv-preset')).toHaveCount(9);
    await expect(page.locator('#itv-start-grid')).toContainText('Instagram Reels');
    await expect(page.locator('#itv-start-grid')).toContainText('1080 × 1920');
    await expect(page.locator('#itv-start-grid')).toContainText('Custom Size');
    await expect(page.locator('#itv-shell')).toBeHidden();
  });

  test('a preset configures the canvas and photo edits survive a size change', async ({ page }) => {
    await page.goto(PAGE);
    await page.click('[data-preset="reels"]');

    await expect(page.locator('#itv-shell')).toBeVisible();
    await expect(page.locator('#itv-size-label')).toHaveText('1080 × 1920');
    await expect(page.locator('#itv-preview-empty')).toBeVisible();

    await addPhoto(page, '#ef4444', 'red.png');
    await addPhoto(page, '#2563eb', 'blue.png');
    await expect(page.locator('#itv-clips .itv-clip')).toHaveCount(2);
    await expect(page.locator('#itv-photo-grid .itv-photo-tile')).toHaveCount(2);
    await expect(page.locator('#itv-preview-empty')).toBeHidden();

    await page.locator('.itv-side-tabs [data-tab="motion"]').click();
    await page.locator('#itv-clips .itv-clip').first().click();
    await setNumberField(page, '#itv-duration-number', 2.5);
    let state = await getState(page);
    expect(state.photos[0].duration).toBeCloseTo(2.5, 1);
    expect(state.totalDuration).toBeCloseTo(4.9, 1);

    await page.locator('#itv-motion-grid [data-motion="zoom-in"]').click();
    state = await getState(page);
    expect(state.photos[0].motion).toBe('zoom-in');

    await page.click('#itv-apply-motion');
    state = await getState(page);
    expect(state.photos.every((photo) => photo.motion === 'zoom-in')).toBe(true);

    await page.click('#itv-move-right');
    state = await getState(page);
    expect(state.photos[0].name).toBe('blue.png');
    await page.click('#itv-move-left');
    state = await getState(page);
    expect(state.photos[0].name).toBe('red.png');

    await page.locator('.itv-side-tabs [data-tab="size"]').click();
    await page.locator('[data-size-preset="square"]').click();
    state = await getState(page);
    expect(state.width).toBe(1080);
    expect(state.height).toBe(1080);
    expect(state.photoCount).toBe(2);
    expect(state.photos[0].motion).toBe('zoom-in');

    await page.locator('.itv-side-tabs [data-tab="motion"]').click();
    await page.locator('#itv-clips .itv-clip').first().click();
    await page.click('#itv-remove-photo');
    state = await getState(page);
    expect(state.photoCount).toBe(1);
  });

  test('reorders photos by dragging the thumbnail centre and keeps the move buttons working', async ({ page }) => {
    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await addPhotos(page, ['#ef4444', '#2563eb']);
    await page.locator('#itv-clips .itv-clip').first().scrollIntoViewIfNeeded();

    const points = await page.locator('#itv-clips .itv-clip').evaluateAll((cards) =>
      cards.map((card) => {
        const image = card.querySelector('img');
        const rect = image.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      })
    );

    await page.mouse.move(points[0].x, points[0].y);
    await page.mouse.down();
    await page.mouse.move(points[0].x + 18, points[0].y, { steps: 4 });
    await page.mouse.move(points[1].x, points[1].y, { steps: 8 });
    await page.mouse.up();

    await expect
      .poll(async () => (await getState(page)).photos.map((photo) => photo.name))
      .toEqual(['photo-1.png', 'photo-0.png']);

    await page.locator('.itv-side-tabs [data-tab="motion"]').click();
    await page.locator('#itv-clips .itv-clip').first().click();
    await page.click('#itv-move-right');
    await expect
      .poll(async () => (await getState(page)).photos.map((photo) => photo.name))
      .toEqual(['photo-0.png', 'photo-1.png']);
  });

  test('exports a five-photo project', async ({ page }) => {
    test.setTimeout(180000);
    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await page.evaluate(() => window.__imageToVideo.setSize(160, 160));
    await addPhotos(page, ['#ef4444', '#16a34a', '#2563eb', '#f59e0b', '#a855f7']);
    await setAllDurations(page, 0.5);

    const state = await getState(page);
    expect(state.photoCount).toBe(5);
    expect(state.totalDuration).toBeCloseTo(1.5, 1);

    const output = await exportAndInspect(page);
    expect(output.width).toBe(160);
    expect(output.height).toBe(160);
    expect(output.duration).toBeCloseTo(state.totalDuration, 1);
    expect(output.videoCodec).toBe('avc');
  });

  test('exports a ten-photo project', async ({ page }) => {
    test.setTimeout(180000);
    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await page.evaluate(() => window.__imageToVideo.setSize(160, 160));
    await addPhotos(page, [
      '#ef4444', '#16a34a', '#2563eb', '#f59e0b', '#a855f7',
      '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'
    ]);
    await setAllDurations(page, 0.5);

    const state = await getState(page);
    expect(state.photoCount).toBe(10);
    expect(state.totalDuration).toBeCloseTo(2.75, 1);

    const output = await exportAndInspect(page);
    expect(output.width).toBe(160);
    expect(output.height).toBe(160);
    expect(output.duration).toBeCloseTo(state.totalDuration, 1);
  });

  test('exports every transition into a real video', async ({ page }) => {
    test.setTimeout(240000);
    for (const type of ['fade', 'crossfade', 'slide', 'zoom', 'wipe']) {
      await page.goto(PAGE);
      await page.click('[data-preset="square"]');
      await page.evaluate(() => window.__imageToVideo.setSize(160, 160));
      await addPhotos(page, ['#ef4444', '#2563eb', '#16a34a']);
      await setAllDurations(page, 0.5);
      await setTransition(page, type, 0.4);

      const state = await getState(page);
      expect(state.transition.type).toBe(type);
      expect(state.totalDuration).toBeCloseTo(1, 1);

      const output = await exportAndInspect(page);
      expect(output.width).toBe(160);
      expect(output.height).toBe(160);
      expect(output.duration).toBeCloseTo(1, 1);

      if (type === 'crossfade') {
        const frame = await sampleFrame(page, state.segments[1].start + state.segments[1].transition / 2);
        expect(frame.center[0]).toBeGreaterThan(20);
        expect(frame.center[2]).toBeGreaterThan(20);
      }

      await page.click('#itv-export-close');
    }
  });

  test('says music will be omitted when the browser cannot encode audio', async ({ page }) => {
    await page.addInitScript(() => {
      const RealWorker = window.Worker;
      window.Worker = class extends RealWorker {
        postMessage(message, transfer) {
          if (message && message.type === 'probe') {
            const reply = {
              type: 'support',
              id: message.id,
              width: message.width,
              height: message.height,
              mp4: true,
              webm: true,
              mp4Audio: false,
              webmAudio: false
            };
            setTimeout(() => {
              if (typeof this.onmessage === 'function') this.onmessage({ data: reply });
            }, 20);
            return;
          }
          return super.postMessage(message, transfer);
        }
      };
    });

    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await addPhoto(page, '#ef4444', 'red.png');
    await page.locator('.itv-side-tabs [data-tab="music"]').click();
    await page.setInputFiles('#itv-music-input', {
      name: 'tone.wav',
      mimeType: 'audio/wav',
      buffer: makeWav()
    });
    await page.waitForFunction(() => Boolean(window.__imageToVideo.getState().music), null, { timeout: 30000 });

    await page.click('#itv-export-open');
    await expect(page.locator('#itv-export-start')).toBeEnabled({ timeout: 30000 });
    await expect(page.locator('#itv-export-summary')).toContainText('music will be omitted');
    await expect(page.locator('#itv-export-summary')).not.toContainText('music included');
    await expect(page.locator('#itv-export-support')).toContainText('cannot encode AAC audio');
    await expect(page.locator('.itv-format-option').first().locator('.itv-format-status')).toContainText('AAC audio unavailable');
    await expect(page.locator('#itv-export-warning')).toBeVisible();
    await expect(page.locator('#itv-export-warning')).toContainText('no music track');

    await page.locator('input[name="itv-format"][value="webm"]').check();
    await expect(page.locator('#itv-export-summary')).toContainText('music will be omitted');
    await expect(page.locator('#itv-export-support')).toContainText('cannot encode Opus audio');
    await expect(page.locator('.itv-format-option').nth(1).locator('.itv-format-status')).toContainText('Opus audio unavailable');
  });

  test('rejects over-long music before decoding it', async ({ page }) => {
    await page.addInitScript(() => {
      const proto = window.AudioContext && window.AudioContext.prototype;
      if (!proto || !proto.decodeAudioData) return;
      const original = proto.decodeAudioData;
      window.__itvDecodeCalls = 0;
      proto.decodeAudioData = function patched(...args) {
        window.__itvDecodeCalls += 1;
        return original.apply(this, args);
      };
    });

    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await addPhoto(page, '#ef4444', 'red.png');
    await page.locator('.itv-side-tabs [data-tab="music"]').click();
    await page.setInputFiles('#itv-music-input', {
      name: 'long-tone.wav',
      mimeType: 'audio/wav',
      buffer: makeWav(301, 8000)
    });

    await expect(page.locator('.itv-toast-error').last()).toContainText(/long|trim|shorter track/i, {
      timeout: 30000
    });
    expect(await getState(page)).toMatchObject({ music: null });
    expect(await page.evaluate(() => window.__itvDecodeCalls || 0)).toBe(0);
  });

  test('exports a real video with the music track mixed in', async ({ page }) => {
    test.setTimeout(180000);
    await page.goto(PAGE);
    await page.click('[data-preset="square"]');
    await expect(page.locator('#itv-shell')).toBeVisible();

    const applied = await page.evaluate(() => window.__imageToVideo.setSize(160, 160));
    expect(applied).toBe(true);

    await addPhoto(page, '#ef4444', 'red.png');
    await addPhoto(page, '#2563eb', 'blue.png');
    await expect(page.locator('#itv-clips .itv-clip')).toHaveCount(2);

    await page.locator('.itv-side-tabs [data-tab="motion"]').click();
    await page.locator('#itv-clips .itv-clip').first().click();
    await setNumberField(page, '#itv-duration-number', 0.5);
    await page.click('#itv-apply-duration');

    await page.locator('.itv-side-tabs [data-tab="transition"]').click();
    await setNumberField(page, '#itv-transition-duration', 0.2);

    await page.locator('.itv-side-tabs [data-tab="music"]').click();
    await page.setInputFiles('#itv-music-input', {
      name: 'tone.wav',
      mimeType: 'audio/wav',
      buffer: makeWav()
    });
    await page.waitForFunction(() => Boolean(window.__imageToVideo.getState().music), null, { timeout: 30000 });

    let state = await getState(page);
    expect(state.music.duration).toBeGreaterThan(0.5);
    expect(state.totalDuration).toBeCloseTo(0.8, 1);

    await page.click('#itv-export-open');
    await expect(page.locator('#itv-export-start')).toBeEnabled({ timeout: 30000 });
    const support = await page.evaluate(() => window.__imageToVideo.getState().support);
    expect(support).toBeTruthy();

    await page.click('#itv-export-start');
    await expect(page.locator('#itv-export-result')).toBeVisible({ timeout: 120000 });

    const href = await page.locator('#itv-download').getAttribute('href');
    expect(href).toMatch(/^blob:/);
    const metaText = await page.locator('#itv-export-meta').textContent();
    expect(metaText).toContain('160 × 160');
    const format = await page.evaluate(() => document.querySelector('input[name="itv-format"]:checked').value);
    const audioForFormat = Boolean(support && (format === 'webm' ? support.webmAudio : support.mp4Audio));
    if (audioForFormat) {
      expect(metaText).toContain('music included');
    } else {
      expect(metaText).not.toContain('music included');
    }

    const output = await inspectDownload(page);
    expect(output.size).toBeGreaterThan(1000);
    expect(output.duration).toBeCloseTo(0.8, 1);
    expect(output.width).toBe(160);
    expect(output.height).toBe(160);
    expect(['avc', 'vp9']).toContain(output.videoCodec);

    const audioSupported = Boolean(support && (support.mp4Audio || support.webmAudio));
    if (audioSupported) {
      expect(output.audioCodec).toBeTruthy();
      expect(output.audioSampleRate).toBe(48000);
      expect(output.audioChannels).toBe(2);
    }
  });

  test('is listed once in the category, homepage, search index and sitemap', async ({ page, request }) => {
    await page.goto('/categories/video-editing/');

    const index = await page.evaluate(() => window.LETITEDIT_SEARCH);
    const matches = index.tools.filter((tool) => tool.path === '/media-and-motion/image-to-video/');
    expect(matches).toHaveLength(1);
    expect(matches[0].name).toBe('Image to Video Generator');
    expect(matches[0].category).toBe('Video Editing');
    expect(index.tools).toHaveLength(16);

    const category = await request.get('/categories/video-editing/');
    expect(category.ok()).toBe(true);
    const categoryHtml = await category.text();
    expect(categoryHtml).toContain('href="/media-and-motion/image-to-video/"');
    expect(categoryHtml).toContain('Image to Video Generator');

    const home = await request.get('/');
    expect(home.ok()).toBe(true);
    expect(await home.text()).toContain('href="/media-and-motion/image-to-video/"');

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain(
      '<loc>https://letitedit.com/media-and-motion/image-to-video/</loc>'
    );

    await page.goto('/categories/video-editing/');
    await expect(page.locator('.tool-card-list a.tool-card')).toHaveCount(9);
    await expect(page.locator('a.tool-card[href="/media-and-motion/image-to-video/"]')).toHaveCount(1);
  });

  test('mobile editing uses a bottom sheet without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PAGE);
    await page.click('[data-preset="tiktok"]');
    await expect(page.locator('#itv-shell')).toBeVisible();

    await addPhoto(page, '#f59e0b', 'orange.png');
    await expect(page.locator('#itv-clips .itv-clip')).toHaveCount(1);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

    await expect(page.locator('.itv-mobile-tools')).toBeVisible();
    const toolbarBox = await page.locator('.itv-mobile-tools button').first().boundingBox();
    expect(toolbarBox.height).toBeGreaterThanOrEqual(44);

    await page.locator('.itv-mobile-tools [data-tab="motion"]').click();
    await expect(page.locator('#itv-app')).toHaveAttribute('data-panel-open', 'true');
    await expect(page.locator('#itv-backdrop')).toBeVisible();
    await expect(page.locator('#itv-panel-motion')).toBeVisible();

    await page.click('#itv-side-close');
    await expect(page.locator('#itv-app')).toHaveAttribute('data-panel-open', 'false');
  });
});
