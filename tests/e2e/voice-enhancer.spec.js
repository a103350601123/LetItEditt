'use strict';

const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const PAGE = '/media-and-motion/voice-enhancer/';
const CATEGORY = '/categories/audio-music-editing/';
const TITLE = 'AI Voice Enhancer Online – Clean Speech Free | LetitEdit';
const SPEECH = path.join(__dirname, '..', 'fixtures', 'speech-source.wav');

function parseWav(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (offset, length) => String.fromCharCode(...bytes.slice(offset, offset + length));
  const channels = view.getUint16(22, true);
  const sampleRate = view.getUint32(24, true);
  const bits = view.getUint16(34, true);
  const dataBytes = view.getUint32(40, true);
  return {
    riff: text(0, 4),
    wave: text(8, 4),
    channels,
    sampleRate,
    bits,
    dataBytes,
    duration: dataBytes / (channels * (bits / 8)) / sampleRate
  };
}

test.describe('AI voice enhancer', () => {
  test('publishes unique metadata, one H1 and valid structured data', async ({ page }) => {
    await page.goto(PAGE);

    await expect(page).toHaveTitle(TITLE);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('AI voice enhancer online');
    expect(description.length).toBeGreaterThan(120);
    expect(description.length).toBeLessThanOrEqual(170);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/voice-enhancer/'
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', TITLE);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'https://letitedit.com/media-and-motion/voice-enhancer/'
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://letitedit.com/assets/og-letitedit.jpg'
    );

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('AI Voice Enhancer Online');

    const graph = await page
      .locator('script[type="application/ld+json"]')
      .evaluate((script) => JSON.parse(script.textContent)['@graph']);
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage']));

    const app = graph.find((item) => item['@type'] === 'SoftwareApplication');
    expect(app.name).toBe('AI Voice Enhancer');
    expect(app.offers.price).toBe('0');

    const faq = graph.find((item) => item['@type'] === 'FAQPage');
    expect(faq.mainEntity).toHaveLength(10);
    await expect(page.locator('.ave-faq details')).toHaveCount(10);
  });

  test('is listed once in the category, homepage, search index, sitemap and search dialog', async ({
    page,
    request
  }) => {
    await page.goto(CATEGORY);

    const card = page.locator(`.tool-card[href="${PAGE}"]`);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('AI Voice Enhancer');
    await expect(card).toContainText('RNNoise');

    const entry = await page.evaluate(() => {
      const data = window.LETITEDIT_SEARCH;
      return {
        matches: data.tools.filter((tool) => tool.path === '/media-and-motion/voice-enhancer/'),
        total: data.tools.length
      };
    });
    expect(entry.matches).toHaveLength(1);
    expect(entry.matches[0].name).toBe('AI Voice Enhancer');
    expect(entry.matches[0].category).toBe('Audio & Music Editing');
    expect(entry.matches[0].keywords).toEqual(
      expect.arrayContaining(['ai voice enhancer', 'voice enhancer free', 'voice cleaner'])
    );
    expect(entry.total).toBe(16);

    const home = await request.get('/');
    expect(home.ok()).toBe(true);
    expect(await home.text()).toContain(`href="${PAGE}"`);

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain(`<loc>https://letitedit.com${PAGE}</loc>`);

    await page.locator('.topbar [data-search-open]').first().click();
    await page.locator('#site-search').fill('voice enhancer');
    await expect(
      page.locator('#search-results .search-result-title').filter({ hasText: 'AI Voice Enhancer' })
    ).toBeVisible();
  });

  test('explains a missing AudioWorklet instead of offering a broken upload', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'AudioWorkletNode', { value: undefined, configurable: true });
    });
    await page.goto(PAGE);

    await expect(page.locator('[data-support]')).toHaveAttribute('data-tone', 'error');
    await expect(page.locator('[data-support-text]')).toContainText('AudioWorklet');
    await expect(page.locator('[data-browse]')).toBeDisabled();
    await expect(page.locator('[data-file-input]')).toBeDisabled();
  });

  test('rejects a non-audio file with a readable error', async ({ page }) => {
    await page.goto(PAGE);
    await page.setInputFiles('[data-file-input]', {
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('this is not audio')
    });

    await expect(page.locator('[data-error]')).toBeVisible();
    await expect(page.locator('[data-error]')).toContainText('Choose an audio file');
    await expect(page.locator('[data-editor]')).toBeHidden();
  });

  test('enhances a real spoken WAV, compares it and downloads a valid file', async ({ page }) => {
    const speech = fs.readFileSync(SPEECH);
    const apiRequests = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/')) apiRequests.push(request.url());
    });

    await page.goto(PAGE);
    await page.setInputFiles('[data-file-input]', {
      name: 'speech-source.wav',
      mimeType: 'audio/wav',
      buffer: speech
    });

    await expect(page.locator('[data-editor]')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('[data-file-name]')).toHaveText('speech-source.wav');
    await expect(page.locator('[data-enhance]')).toBeEnabled();

    await page.click('[data-enhance]');
    await expect(page.locator('[data-result]')).toBeVisible({ timeout: 60000 });
    await expect(page.locator('[data-progress]')).toBeHidden();
    await expect(page.locator('[data-error]')).toBeHidden();
    await expect(page.locator('[data-result-format]')).toHaveText('WAV · 16-bit PCM');
    await expect(page.locator('[data-result-rate]')).toHaveText('48,000 Hz');
    await expect(page.locator('[data-ab-enhanced]')).toBeEnabled();

    const href = await page.locator('[data-download]').getAttribute('href');
    expect(href).toMatch(/^blob:/);

    const inspected = await page.evaluate(async () => {
      const href = document.querySelector('[data-download]').getAttribute('href');
      const bytes = new Uint8Array(await (await fetch(href)).arrayBuffer());
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const text = (offset, length) => String.fromCharCode(...bytes.slice(offset, offset + length));
      const channels = view.getUint16(22, true);
      const sampleRate = view.getUint32(24, true);
      const bits = view.getUint16(34, true);
      const dataBytes = view.getUint32(40, true);
      return {
        riff: text(0, 4),
        wave: text(8, 4),
        channels,
        sampleRate,
        bits,
        dataBytes,
        duration: dataBytes / (channels * (bits / 8)) / sampleRate
      };
    });
    expect(inspected.riff).toBe('RIFF');
    expect(inspected.wave).toBe('WAVE');
    expect(inspected.channels).toBe(1);
    expect(inspected.sampleRate).toBe(48000);
    expect(inspected.bits).toBe(16);
    expect(inspected.duration).toBeGreaterThan(11);
    expect(inspected.duration).toBeLessThan(12);

    await page.click('[data-ab-enhanced]');
    await expect(page.locator('[data-ab-enhanced]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-ab-status]')).toContainText('enhanced');
    await page.click('[data-ab-original]');
    await expect(page.locator('[data-ab-original]')).toHaveAttribute('aria-pressed', 'true');

    await page.click('[data-another]');
    await expect(page.locator('[data-result]')).toBeVisible();
    await expect(page.locator('[data-ab-original]')).toHaveAttribute('aria-pressed', 'true');

    const downloadPromise = page.waitForEvent('download');
    await page.click('[data-download]');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('speech-source-enhanced.wav');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const bytes = fs.readFileSync(filePath);
    const parsed = parseWav(bytes);
    expect(parsed.riff).toBe('RIFF');
    expect(parsed.wave).toBe('WAVE');
    expect(parsed.dataBytes).toBe(inspected.dataBytes);
    expect(bytes.length).toBe(44 + parsed.dataBytes);
    expect(bytes.length).toBeGreaterThan(1000000);
    expect(apiRequests).toEqual([]);

    await page.click('[data-upload-another]');
    await expect(page.locator('[data-dropzone]')).toBeVisible();
    await expect(page.locator('[data-editor]')).toBeHidden();
  });

  test('keeps the tool usable without horizontal overflow on a phone viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PAGE);

    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-browse]')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
