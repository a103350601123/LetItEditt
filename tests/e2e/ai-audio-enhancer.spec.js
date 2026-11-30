'use strict';

const { test, expect } = require('@playwright/test');

const PAGE = '/media-and-motion/ai-audio-enhancer/';
const CATEGORY = '/categories/audio-music-editing/';

/* Build a small but real PCM WAV. The tone stack and deterministic noise give
 * the enhancer genuine samples to process without shipping a binary fixture. */
function makeWav({ seconds = 2, rate = 48000, channels = 1 } = {}) {
  const frames = Math.round(seconds * rate);
  const blockAlign = channels * 2;
  const dataBytes = frames * blockAlign;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * blockAlign, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);

  let seed = 1234567;
  let offset = 44;
  for (let frame = 0; frame < frames; frame += 1) {
    const t = frame / rate;
    const envelope = 0.65 + 0.35 * Math.sin(2 * Math.PI * 2.7 * t);
    const voice =
      Math.sin(2 * Math.PI * 178 * t) * 0.26 +
      Math.sin(2 * Math.PI * 356 * t) * 0.12 +
      Math.sin(2 * Math.PI * 534 * t) * 0.06;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = ((seed / 0xffffffff) * 2 - 1) * 0.03;
    const value = Math.max(-0.95, Math.min(0.95, (voice * envelope + noise)));
    const pcm = Math.round(value * 32767);
    for (let channel = 0; channel < channels; channel += 1) {
      buffer.writeInt16LE(pcm, offset);
      offset += 2;
    }
  }
  return buffer;
}

function makeFlacBuffer() {
  return Buffer.from('fLaC' + '\u0000'.repeat(64), 'binary');
}

function parseWav(buffer) {
  expect(buffer.toString('ascii', 0, 4)).toBe('RIFF');
  expect(buffer.toString('ascii', 8, 12)).toBe('WAVE');
  let offset = 12;
  let fmt = null;
  let data = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      fmt = {
        audioFormat: buffer.readUInt16LE(offset + 8),
        channels: buffer.readUInt16LE(offset + 10),
        sampleRate: buffer.readUInt32LE(offset + 12),
        bits: buffer.readUInt16LE(offset + 22)
      };
    } else if (id === 'data') {
      data = { offset: offset + 8, size };
    }
    offset += 8 + size + (size % 2);
  }
  expect(fmt).not.toBeNull();
  expect(data).not.toBeNull();
  let peak = 0;
  for (let i = data.offset; i + 1 < data.offset + data.size; i += 2) {
    peak = Math.max(peak, Math.abs(buffer.readInt16LE(i)) / 32768);
  }
  return { ...fmt, dataBytes: data.size, peak };
}

async function waitForState(page, state, timeout = 120000) {
  await page.waitForFunction(
    (expected) => document.querySelector('[data-app]')?.dataset.state === expected,
    state,
    { timeout }
  );
}

test.describe('AI Audio Enhancer', () => {
  test('publishes unique metadata and valid structured data', async ({ page }) => {
    await page.goto(PAGE);

    await expect(page).toHaveTitle('Free AI Audio Enhancer - Remove Noise Online | LetitEdit');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBe(
      'Remove background noise from voice recordings in your browser. Free AI speech enhancement for WAV and MP3 files. No upload, no account, no watermark.'
    );
    expect(description.length).toBeGreaterThanOrEqual(120);
    expect(description.length).toBeLessThanOrEqual(170);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/ai-audio-enhancer/'
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'https://letitedit.com/media-and-motion/ai-audio-enhancer/'
    );
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Free AI Audio Enhancer for Voice Recordings');
    await expect(page.locator('.breadcrumbs [aria-current="page"]')).toHaveText('AI Audio Enhancer');

    const graph = await page
      .locator('script[type="application/ld+json"]')
      .evaluate((script) => JSON.parse(script.textContent)['@graph']);
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage', 'HowTo']));

    const app = graph.find((item) => item['@type'] === 'SoftwareApplication');
    expect(app.offers.price).toBe('0');
    expect(app.featureList.join(' ')).toContain('WAV and MP3 input');
    expect(app.featureList.join(' ')).not.toMatch(/FLAC|OGG|M4A|music restoration/i);

    const faq = graph.find((item) => item['@type'] === 'FAQPage');
    const visibleFaqs = page.locator('details.faq-item');
    await expect(visibleFaqs).toHaveCount(faq.mainEntity.length);
    for (const question of faq.mainEntity) {
      await expect(
        page.locator('details.faq-item summary').filter({ hasText: question.name })
      ).toHaveCount(1);
    }

    const howTo = graph.find((item) => item['@type'] === 'HowTo');
    expect(howTo.step).toHaveLength(3);
    await expect(page.locator('.aeh-article ol > li')).toHaveCount(3);
    await expect(page.locator('h2').filter({ hasText: 'What it can clean up, and what it cannot' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('studio quality');
    await expect(page.locator('body')).not.toContainText('removes all noise');
  });

  test('is listed once in the category, homepage, search index and sitemap', async ({ page, request }) => {
    await page.goto(CATEGORY);
    const card = page.locator(`.tool-card[href="${PAGE}"]`);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('AI Audio Enhancer');
    await expect(page.locator('.cat-hero-stat').first()).toContainText('4');

    await page.goto('/');
    await expect(page.locator(`.hp-tool-grid a[href="${PAGE}"]`)).toHaveCount(1);
    await expect(page.locator('.hp-panel-pill')).toHaveText('15 tools');

    await page.goto(CATEGORY);
    const entry = await page.evaluate(() => {
      const data = window.LETITEDIT_SEARCH;
      return {
        matches: data.tools.filter((tool) => tool.path === '/media-and-motion/ai-audio-enhancer/'),
        total: data.tools.length
      };
    });
    expect(entry.matches).toHaveLength(1);
    expect(entry.matches[0].name).toBe('AI Audio Enhancer');
    expect(entry.matches[0].description).not.toContain('Consent before upload');
    expect(entry.total).toBe(15);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain(
      '<loc>https://letitedit.com/media-and-motion/ai-audio-enhancer/</loc>'
    );
  });

  test('starts empty and fetches no model or worker before a valid file', async ({ page }) => {
    const modelRequests = [];
    page.on('request', (request) => {
      if (/gtcrn|audio-enhancer-worker/i.test(request.url())) modelRequests.push(request.url());
    });

    await page.goto(PAGE, { waitUntil: 'networkidle' });
    await expect(page.locator('[data-app]')).toHaveAttribute('data-state', 'empty');
    await expect(page.locator('[data-empty]')).toBeVisible();
    await expect(page.locator('[data-editor]')).toBeHidden();
    await expect(page.locator('[data-result]')).toBeHidden();
    await expect(page.locator('[data-browse]')).toBeEnabled();
    await expect(page.locator('[data-file-input]')).toHaveAttribute('accept', /\.wav/);
    await expect(page.locator('[data-file-input]')).toHaveAttribute('accept', /\.mp3/);
    await expect(page.locator('[data-app]')).toHaveAttribute('aria-busy', 'false');
    expect(modelRequests).toEqual([]);

    const buttons = page.locator('[data-app] button, [data-app] a');
    for (const node of await buttons.all()) {
      const name = (await node.textContent())?.trim() || (await node.getAttribute('aria-label')) || '';
      expect(name.length, 'every control has an accessible name').toBeGreaterThan(0);
    }
  });

  test('rejects unsupported formats without reading or uploading the file', async ({ page }) => {
    const modelRequests = [];
    const posts = [];
    page.on('request', (request) => {
      if (/gtcrn|audio-enhancer-worker/i.test(request.url())) modelRequests.push(request.url());
      if (request.method() !== 'GET' && request.method() !== 'HEAD') posts.push(request.url());
    });

    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'private-song.flac',
      mimeType: 'audio/flac',
      buffer: makeFlacBuffer()
    });

    await expect(page.locator('[data-app]')).toHaveAttribute('data-state', 'unsupported');
    await expect(page.locator('[data-support]')).toBeVisible();
    await expect(page.locator('[data-support]')).toContainText('WAV and MP3 input only');
    await expect(page.locator('[data-support]')).toContainText('private-song.flac');
    await expect(page.locator('[data-editor]')).toBeHidden();
    expect(modelRequests).toEqual([]);
    expect(posts).toEqual([]);
  });

  test('enhances a WAV locally, plays A/B, downloads a valid file and never sends audio', async ({ page }) => {
    const requests = [];
    page.on('request', (request) => {
      requests.push({
        url: request.url(),
        method: request.method(),
        postData: request.postData() || ''
      });
    });

    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'private-interview.wav',
      mimeType: 'audio/wav',
      buffer: makeWav({ seconds: 3 })
    });

    await waitForState(page, 'selected');
    await expect(page.locator('[data-file-name]')).toHaveText('private-interview.wav');
    await expect(page.locator('[data-file-meta]')).toContainText('0:03');
    await expect(page.locator('[data-track-original]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-track-enhanced]')).toBeDisabled();
    await expect(page.locator('[data-enhance]')).toBeEnabled();
    expect(requests.filter((item) => /gtcrn|audio-enhancer-worker/i.test(item.url))).toEqual([]);

    await page.locator('[data-enhance]').click();
    await expect(page.locator('[data-app]')).toHaveAttribute('data-state', 'processing');
    await expect(page.locator('[data-cancel]')).toBeVisible();
    await expect(page.locator('[data-progress-track]')).toBeVisible();
    await waitForState(page, 'completed');

    await expect(page.locator('[data-result]')).toBeVisible();
    await expect(page.locator('[data-result-title]')).toBeFocused();
    await expect(page.locator('[data-result-meta]')).toContainText('private-interview-enhanced.wav');
    await expect(page.locator('[data-result-meta]')).toContainText('WAV · 16-bit PCM');
    await expect(page.locator('[data-track-enhanced]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-track-enhanced]')).toBeEnabled();
    const playerSource = await page.locator('[data-player]').getAttribute('src');
    expect(playerSource).toMatch(/^blob:/);

    await page.locator('[data-track-original]').click();
    await expect(page.locator('[data-track-original]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-track-enhanced]')).toHaveAttribute('aria-pressed', 'false');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('private-interview-enhanced.wav');
    const file = await download.path();
    const buffer = require('node:fs').readFileSync(file);
    const wav = parseWav(buffer);
    expect(wav.audioFormat).toBe(1);
    expect(wav.channels).toBe(1);
    expect(wav.sampleRate).toBe(48000);
    expect(wav.bits).toBe(16);
    expect(wav.dataBytes).toBe(3 * 48000 * 2);
    expect(wav.peak).toBeLessThanOrEqual(0.8415);
    expect(wav.peak).toBeGreaterThan(0);

    const pageOrigin = new URL(page.url()).origin;
    const nonGet = requests.filter(
      (item) =>
        item.method !== 'GET' &&
        item.method !== 'HEAD' &&
        new URL(item.url).origin === pageOrigin
    );
    expect(nonGet).toEqual([]);
    for (const item of requests) {
      expect(item.url).not.toContain('private-interview');
      expect(item.postData).not.toContain('private-interview');
    }
    const modelRequests = requests.filter((item) => /gtcrn|audio-enhancer-worker/i.test(item.url));
    expect(modelRequests.map((item) => new URL(item.url).pathname)).toEqual(
      expect.arrayContaining([
        '/js/audio-enhancer-worker.js',
        '/vendor/gtcrn/gtcrn.js',
        '/vendor/gtcrn/gtcrn.wasm'
      ])
    );
  });

  test('encodes MP3 at the selected bitrate and keeps the original available', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'memo.wav',
      mimeType: 'audio/wav',
      buffer: makeWav({ seconds: 2 })
    });
    await waitForState(page, 'selected');

    await page.locator('[data-format]').selectOption('mp3');
    await expect(page.locator('[data-bitrate-field]')).toBeVisible();
    await page.locator('[data-bitrate]').selectOption('128');
    await page.locator('[data-enhance]').click();
    await waitForState(page, 'completed');

    await expect(page.locator('[data-result-meta]')).toContainText('memo-enhanced.mp3');
    await expect(page.locator('[data-result-meta]')).toContainText('MP3 · 128 kbps');
    await expect(page.locator('[data-track-original]')).toBeEnabled();

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-download]').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('memo-enhanced.mp3');
    const file = await download.path();
    const buffer = require('node:fs').readFileSync(file);
    expect(buffer.length).toBeGreaterThan(20000);
    expect(buffer[0]).toBe(0xff);
    expect(buffer[1] & 0xe0).toBe(0xe0);
  });

  test('cancels during processing and leaves the original ready', async ({ page }) => {
    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'long-call.wav',
      mimeType: 'audio/wav',
      buffer: makeWav({ seconds: 30 })
    });
    await waitForState(page, 'selected');
    const originalSource = await page.locator('[data-player]').getAttribute('src');
    expect(originalSource).toMatch(/^blob:/);

    await page.locator('[data-enhance]').click();
    await waitForState(page, 'processing');
    await expect(page.locator('[data-cancel]')).toBeVisible();
    await page.waitForTimeout(500);
    await page.locator('[data-cancel]').click();

    await expect(page.locator('[data-app]')).toHaveAttribute('data-state', 'cancelled');
    await expect(page.locator('[data-cancelled]')).toBeVisible();
    await expect(page.locator('[data-cancelled]')).toContainText('original recording was not changed');
    await expect(page.locator('[data-result]')).toBeHidden();
    await expect(page.locator('[data-cancel]')).toBeHidden();
    await expect(page.locator('[data-enhance]')).toBeEnabled();
    await expect(page.locator('[data-file-name]')).toHaveText('long-call.wav');
    expect(await page.locator('[data-player]').getAttribute('src')).toBe(originalSource);
  });

  test('reports a model failure without falling back to a cloud service', async ({ page }) => {
    const external = [];
    const requests = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      requests.push({ url: request.url(), method: request.method(), postData: request.postData() || '' });
      const isAnalytics = /(^|\.)(google-analytics\.com|googletagmanager\.com)$/.test(url.hostname);
      if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost' && !isAnalytics) {
        external.push(request.url());
      }
    });
    await page.route('**/vendor/gtcrn/gtcrn.wasm', (route) => route.abort());

    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'keep-local.wav',
      mimeType: 'audio/wav',
      buffer: makeWav({ seconds: 2 })
    });
    await waitForState(page, 'selected');
    await page.locator('[data-enhance]').click();
    await waitForState(page, 'error');

    await expect(page.locator('[data-global-error]')).toBeVisible();
    await expect(page.locator('[data-global-error]')).toContainText('model file could not be loaded');
    await expect(page.locator('[data-result]')).toBeHidden();
    await expect(page.locator('[data-file-name]')).toHaveText('keep-local.wav');
    expect(await page.locator('[data-player]').getAttribute('src')).toMatch(/^blob:/);
    expect(external).toEqual([]);
    for (const item of requests) {
      expect(item.url).not.toContain('keep-local');
      expect(item.postData).not.toContain('keep-local');
    }
  });

  test('fits every viewport without horizontal overflow and keeps a skip link', async ({ page }) => {
    for (const width of [320, 360, 375, 390, 430, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PAGE);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `no horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);
      await expect(page.locator('a.skip-link')).toHaveCount(1);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('[data-browse]')).toBeVisible();
    }
  });

  test('releases object URLs and the worker when the file is removed', async ({ page }) => {
    await page.addInitScript(() => {
      window.__aeh = { workers: 0, terminated: 0, revoked: [] };
      const NativeWorker = window.Worker;
      window.Worker = function (...args) {
        const worker = new NativeWorker(...args);
        window.__aeh.workers += 1;
        const terminate = worker.terminate.bind(worker);
        worker.terminate = () => {
          window.__aeh.terminated += 1;
          return terminate();
        };
        return worker;
      };
      window.Worker.prototype = NativeWorker.prototype;
      const revoke = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = (url) => {
        window.__aeh.revoked.push(url);
        return revoke(url);
      };
    });

    await page.goto(PAGE);
    await page.locator('[data-file-input]').setInputFiles({
      name: 'cleanup.wav',
      mimeType: 'audio/wav',
      buffer: makeWav({ seconds: 2 })
    });
    await waitForState(page, 'selected');
    await page.locator('[data-enhance]').click();
    await waitForState(page, 'completed');

    const afterRun = await page.evaluate(() => ({ ...window.__aeh }));
    expect(afterRun.workers).toBe(1);
    expect(afterRun.terminated).toBeGreaterThanOrEqual(1);
    expect(afterRun.workers - afterRun.terminated).toBe(0);

    await page.locator('[data-enhance-again]').click();
    await page.locator('[data-enhance]').click();
    await waitForState(page, 'completed');

    const afterSecondRun = await page.evaluate(() => ({ ...window.__aeh }));
    expect(afterSecondRun.workers).toBe(2);
    expect(afterSecondRun.workers - afterSecondRun.terminated).toBe(0);
    expect(afterSecondRun.revoked.length).toBeGreaterThanOrEqual(2);

    await page.locator('[data-reset]').click();
    await expect(page.locator('[data-app]')).toHaveAttribute('data-state', 'empty');
    await expect(page.locator('[data-editor]')).toBeHidden();
    await expect(page.locator('[data-empty]')).toBeVisible();
    await expect(page.locator('[data-download]')).toBeDisabled();

    const afterReset = await page.evaluate(() => ({ ...window.__aeh }));
    expect(afterReset.revoked.length).toBeGreaterThanOrEqual(3);
    expect(afterReset.revoked.every((url) => url.startsWith('blob:'))).toBe(true);
  });
});
