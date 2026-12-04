'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, expect } = require('@playwright/test');

const PAGE = '/media-and-motion/audio-video-transcription/';
const CATEGORY = '/categories/audio-music-editing/';
const TITLE = 'AI Audio & Video Transcription Online – Free & Private | LetitEdit';
const SPEECH = path.join(__dirname, '..', 'fixtures', 'speech-source.wav');
const VIDEO = path.join(__dirname, '..', 'fixtures', 'trim-4s.mp4');

const ALLOWED_HOSTS = (hostname) =>
  hostname === '127.0.0.1' ||
  hostname === 'localhost' ||
  hostname === 'huggingface.co' ||
  hostname.endsWith('.huggingface.co') ||
  hostname === 'hf.co' ||
  hostname.endsWith('.hf.co');

async function blockThirdParty(page) {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (ALLOWED_HOSTS(url.hostname)) return route.continue();
    return route.abort();
  });
}

function collectRequests(page) {
  const requests = [];
  page.on('request', (request) => {
    requests.push({
      url: request.url(),
      method: request.method(),
      postData: request.postData()
    });
  });
  return requests;
}

test.describe('AI audio and video transcription', () => {
  test('publishes unique metadata, one H1 and valid structured data', async ({ page }) => {
    await page.goto(PAGE);

    await expect(page).toHaveTitle(TITLE);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('Whisper');
    expect(description.length).toBeGreaterThan(120);
    expect(description.length).toBeLessThanOrEqual(170);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://letitedit.com/media-and-motion/audio-video-transcription/'
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', TITLE);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'https://letitedit.com/media-and-motion/audio-video-transcription/'
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image'
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      'https://letitedit.com/assets/og-letitedit.jpg'
    );

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('AI Audio & Video Transcription Online');

    const graph = await page
      .locator('script[type="application/ld+json"]')
      .evaluate((script) => JSON.parse(script.textContent)['@graph']);
    const types = graph.map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'SoftwareApplication', 'FAQPage']));

    const app = graph.find((item) => item['@type'] === 'SoftwareApplication');
    expect(app.name).toBe('AI Audio & Video Transcription');
    expect(app.offers.price).toBe('0');
    expect(app.featureList.join(' ')).toMatch(/No upload/i);

    const faq = graph.find((item) => item['@type'] === 'FAQPage');
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(8);
    expect(faq.mainEntity.some((entry) => /speaker/i.test(entry.name))).toBe(true);
    expect(faq.mainEntity.some((entry) => /mixed-language/i.test(entry.name))).toBe(true);

    await expect(page.locator('.avt-faq details')).toHaveCount(faq.mainEntity.length);
  });

  test('asks for language and quality without exposing model IDs', async ({ page }) => {
    await page.goto(PAGE);

    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/Xenova|\.onnx|ONNX Runtime|Whisper Tiny|Whisper Base|Whisper Small/);

    await expect(page.locator('[data-family]')).toHaveCount(2);
    await expect(page.locator('[data-family][value="en"]')).toBeChecked();
    await expect(page.locator('[data-language-step]')).toBeHidden();

    await expect(page.locator('[data-quality]')).toHaveCount(3);
    await expect(page.locator('[data-quality-size="fast"]')).toHaveText('41 MB');
    await expect(page.locator('[data-quality-size="balanced"]')).toHaveText('75 MB');
    await expect(page.locator('[data-quality-size="accurate"]')).toHaveText('240 MB');
    await expect(page.locator('[data-model-meta]')).toContainText('English only');
    await expect(page.locator('[data-model-meta]')).toContainText('Balanced');
    await expect(page.locator('[data-cache-status]')).toContainText('Not prepared yet');

    await expect(page.locator('.avt-privacy-text')).toContainText('stays on your device');
    await expect(page.locator('[data-consent-row]')).toBeVisible();
    await expect(page.locator('[data-load-model]')).toBeDisabled();
    await page.check('[data-consent]');
    await expect(page.locator('[data-load-model]')).toBeEnabled();

    await page.check('[data-family][value="multi"]');
    await expect(page.locator('[data-language-step]')).toBeVisible();
    await expect(page.locator('[data-language]')).toHaveValue('auto');
    await expect(page.locator('[data-quality-size="fast"]')).toHaveText('42 MB');
    await expect(page.locator('[data-quality-size="balanced"]')).toHaveText('76 MB');
    await expect(page.locator('[data-quality-size="accurate"]')).toHaveText('240 MB');
    await expect(page.locator('[data-model-meta]')).toContainText('99 languages');
    await expect(page.locator('[data-family-badge]')).toHaveText('Multilingual');

    await page.selectOption('[data-language]', 'fr');
    await expect(page.locator('[data-language-note]')).toContainText('Manual language');

    await page.check('[data-quality][value="accurate"]');
    await expect(page.locator('[data-consent]')).not.toBeChecked();
    await expect(page.locator('[data-load-model]')).toBeDisabled();
    await expect(page.locator('[data-model-meta]')).toContainText('240 MB');
  });

  test('accepts audio and video files, rejects text files and reports queue state', async ({ page }) => {
    await page.goto(PAGE);

    await page.setInputFiles('[data-file-input]', {
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('not media')
    });
    await expect(page.locator('[data-error]')).toBeVisible();
    await expect(page.locator('[data-error]')).toContainText('does not look like an audio or video file');

    await page.setInputFiles('[data-file-input]', SPEECH);
    await expect(page.locator('[data-queue-list] li')).toHaveCount(1);
    await expect(page.locator('[data-queue-list] li')).toContainText('speech-source.wav');
    await expect(page.locator('[data-queue]')).toBeVisible();

    await page.setInputFiles('[data-file-input]', SPEECH);
    await expect(page.locator('[data-queue-list] li')).toHaveCount(1);

    await page.locator('[data-queue-remove]').click();
    await expect(page.locator('[data-queue-list] li')).toHaveCount(0);
  });

  test('does not request a model or send media before the person consents', async ({ page }) => {
    await blockThirdParty(page);
    const requests = collectRequests(page);

    await page.goto(PAGE);
    await page.setInputFiles('[data-file-input]', SPEECH);
    await expect(page.locator('[data-queue-list] li')).toHaveCount(1);
    await page.waitForTimeout(1500);

    const modelRequests = requests.filter((request) => {
      const hostname = new URL(request.url).hostname;
      return hostname === 'huggingface.co' || hostname.endsWith('.huggingface.co') || hostname.endsWith('.hf.co');
    });
    expect(modelRequests).toHaveLength(0);
    expect(requests.filter((request) => !['GET', 'HEAD'].includes(request.method))).toHaveLength(0);
    expect(requests.some((request) => /speech-source\.wav/i.test(request.url))).toBe(false);
    await expect(page.locator('[data-cache-status]')).toContainText('Not prepared yet');
    await expect(page.locator('[data-load-model]')).toBeDisabled();
  });

  test('transcribes a real WAV locally, exports TXT/SRT/VTT and cancels safely', async ({ page }) => {
    test.setTimeout(360000);
    await blockThirdParty(page);
    const requests = collectRequests(page);

    await page.goto(PAGE);
    await page.check('[data-quality][value="fast"]');
    await page.check('[data-consent]');
    await page.click('[data-load-model]');

    await expect(page.locator('[data-overlay]')).toBeVisible();
    await expect(page.locator('[data-overlay-language]')).toHaveText('English only');
    await expect(page.locator('[data-overlay-quality]')).toHaveText('Fast');
    await expect(page.locator('[data-overlay-size]')).toContainText('41 MB');
    await expect(page.locator('[data-overlay-status]')).toContainText(
      /Downloading|Starting|Download complete|Preparing/
    );

    await expect(page.locator('[data-status-title]')).toHaveText('Model ready', { timeout: 300000 });
    await expect(page.locator('[data-overlay]')).toBeHidden();
    await expect(page.locator('[data-cache-status]')).toContainText('Ready in this tab');
    await expect(page.locator('[data-load-model]')).toBeDisabled();

    await page.setInputFiles('[data-file-input]', SPEECH);
    await expect(page.locator('[data-queue-list] li')).toHaveCount(1);
    await page.click('[data-transcribe]');

    await expect(page.locator('[data-result]')).toBeVisible({ timeout: 300000 });
    await expect(page.locator('[data-status-title]')).toHaveText(/Transcript ready|Queue finished/);
    await expect(page.locator('[data-result-meta]')).toContainText('word timestamps');
    await expect(page.locator('[data-result-language]')).toHaveText('English');
    await expect(page.locator('[data-result-meta]')).toContainText('selected');

    const transcript = (await page.locator('[data-segments] textarea').all())
      .map(async (field) => field.inputValue());
    const text = (await Promise.all(transcript)).join(' ');
    expect(text).toMatch(/quick brown fox/i);
    expect(text).toMatch(/lazy dog/i);
    expect(await page.locator('[data-segments] textarea').count()).toBeGreaterThan(0);
    expect(await page.locator('.avt-word').count()).toBeGreaterThan(10);
    await expect(page.locator('[data-export="srt"]')).toBeEnabled();
    await expect(page.locator('[data-export="vtt"]')).toBeEnabled();

    const [srtDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-export="srt"]')
    ]);
    const srt = fs.readFileSync(await srtDownload.path(), 'utf8');
    expect(srt).toMatch(/^1\r?\n00:00:0\d,\d{3} --> /);
    expect(srt).toMatch(/quick brown fox/i);
    expect(srtDownload.suggestedFilename()).toBe('speech-source.srt');

    const [vttDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-export="vtt"]')
    ]);
    const vtt = fs.readFileSync(await vttDownload.path(), 'utf8');
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toMatch(/^00:00:0\d\.\d{3} --> /m);
    expect(vtt).toMatch(/quick brown fox/i);
    expect(vttDownload.suggestedFilename()).toBe('speech-source.vtt');

    const [txtDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-export="txt"]')
    ]);
    const txt = fs.readFileSync(await txtDownload.path(), 'utf8');
    expect(txt).toMatch(/quick brown fox/i);
    expect(txtDownload.suggestedFilename()).toBe('speech-source.txt');

    /* Edit a segment and confirm the export follows the edit. */
    const first = page.locator('[data-segments] textarea').first();
    await first.fill('Edited first segment.');
    const [editedDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.click('[data-export="txt"]')
    ]);
    expect(fs.readFileSync(await editedDownload.path(), 'utf8')).toContain('Edited first segment.');

    /* Switch to the multilingual path and verify real language detection. */
    await page.check('[data-family][value="multi"]');
    await expect(page.locator('[data-language]')).toHaveValue('auto');
    await expect(page.locator('[data-consent]')).not.toBeChecked();
    await page.check('[data-consent]');
    await page.click('[data-load-model]');
    await expect(page.locator('[data-overlay]')).toBeVisible();
    await expect(page.locator('[data-overlay-language]')).toHaveText('Detect automatically');
    await expect(page.locator('[data-overlay-size]')).toContainText('42 MB');
    await expect(page.locator('[data-status-title]')).toHaveText('Model ready', { timeout: 300000 });

    /* Extract and transcribe the audio track of a real MP4 without re-encoding it. */
    await page.setInputFiles('[data-file-input]', VIDEO);
    await expect(page.locator('[data-queue-list] li')).toHaveCount(2);
    await page.click('[data-transcribe]');
    await expect(page.locator('[data-result-name]')).toHaveText('trim-4s.mp4', {
      timeout: 300000
    });
    await expect(page.locator('[data-result-meta]')).toContainText('0:04');
    await expect(page.locator('[data-result-meta]')).toContainText('detected');
    await expect(page.locator('[data-result-meta]')).toContainText(
      /word timestamps|segment timestamps|no timestamps/
    );
    await expect(page.locator('[data-queue-list] .avt-chip[data-status="done"]')).toHaveCount(2);

    /* Cancel a third file and verify the worker stops without losing the model cache. */
    await page.setInputFiles('[data-file-input]', {
      name: 'second.wav',
      mimeType: 'audio/wav',
      buffer: fs.readFileSync(SPEECH)
    });
    await expect(page.locator('[data-queue-list] li')).toHaveCount(3);
    await page.click('[data-transcribe]');
    await expect(page.locator('[data-cancel]')).toBeVisible();
    await page.click('[data-cancel]');
    await expect(page.locator('[data-status-title]')).toHaveText('Canceled');
    await expect(page.locator('[data-queue-list] .avt-chip[data-status="canceled"]')).toHaveCount(1);

    /* The cache probe should still report the model as cached, not redownload it. */
    await expect(page.locator('[data-cache-status]')).toContainText('Prepared in this browser', {
      timeout: 30000
    });

    const sent = requests.filter((request) => !['GET', 'HEAD'].includes(request.method));
    expect(sent).toHaveLength(0);
    expect(requests.some((request) => /speech-source\.wav|second\.wav/i.test(request.url))).toBe(false);
    const analytics = /(^|\.)(googletagmanager\.com|google-analytics\.com|cloudflareinsights\.com)$/;
    const external = requests
      .map((request) => new URL(request.url).hostname)
      .filter((hostname) => !ALLOWED_HOSTS(hostname) && !analytics.test(hostname));
    expect(external).toEqual([]);
  });

  test('keeps the workspace usable on a narrow phone screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PAGE);

    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('[data-dropzone]')).toBeVisible();
    await expect(page.locator('[data-family][value="en"]')).toBeVisible();
    await expect(page.locator('[data-quality][value="balanced"]')).toBeVisible();
    await expect(page.locator('[data-load-model]')).toBeVisible();
    await expect(page.locator('.avt-layout')).toHaveCSS('grid-template-columns', /.+/);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('shows a clear error when a model download fails', async ({ page }) => {
    test.setTimeout(120000);
    await page.route('**/*', (route) => {
      const hostname = new URL(route.request().url()).hostname;
      if (hostname === 'huggingface.co' || hostname.endsWith('.huggingface.co') || hostname.endsWith('.hf.co')) {
        return route.abort();
      }
      return route.continue();
    });

    await page.goto(PAGE);
    await page.check('[data-consent]');
    await page.click('[data-load-model]');

    await expect(page.locator('[data-overlay]')).toBeVisible();
    await expect(page.locator('[data-overlay-error]')).toBeVisible({ timeout: 90000 });
    await expect(page.locator('[data-overlay-error]')).toContainText(
      /could not be downloaded|Failed to fetch|connection/i
    );
    await expect(page.locator('[data-overlay-retry]')).toBeVisible();
    await expect(page.locator('[data-overlay-close]')).toBeVisible();

    await page.click('[data-overlay-close]');
    await expect(page.locator('[data-overlay]')).toBeHidden();
    await expect(page.locator('[data-status-title]')).toHaveText('Model failed to load');
  });

  test('keeps the language and quality choice after a phone reloads the tab', async ({ page }) => {
    await page.goto(PAGE);

    await page.check('[data-family][value="multi"]');
    await page.selectOption('[data-language]', 'fr');
    await page.check('[data-quality][value="accurate"]');
    await expect(page.locator('[data-quality-size="accurate"]')).toHaveText('240 MB');

    await page.reload();

    await expect(page.locator('[data-family][value="multi"]')).toBeChecked();
    await expect(page.locator('[data-language]')).toHaveValue('fr');
    await expect(page.locator('[data-quality][value="accurate"]')).toBeChecked();
    await expect(page.locator('[data-model-meta]')).toContainText('240 MB');
    await expect(page.locator('[data-cache-status]')).toContainText('Not prepared yet', {
      timeout: 30000
    });
  });

  test('reuses a model the browser already cached instead of downloading it again', async ({
    page
  }) => {
    const files = [
      'onnx/encoder_model_quantized.onnx',
      'onnx/decoder_model_merged_quantized.onnx',
      'tokenizer.json',
      'tokenizer_config.json',
      'config.json',
      'generation_config.json',
      'preprocessor_config.json'
    ];

    await page.goto(PAGE);
    await page.evaluate(async ({ files }) => {
      const cache = await caches.open('transformers-cache');
      for (const id of ['Xenova/whisper-tiny.en', 'Xenova/whisper-tiny']) {
        for (const file of files) {
          await cache.put(
            'https://huggingface.co/' + id + '/resolve/main/' + file,
            new Response('cached')
          );
        }
      }
    }, { files });

    const requests = collectRequests(page);
    await page.reload();

    await page.check('[data-quality][value="fast"]');
    await expect(page.locator('[data-cache-status]')).toHaveText('Prepared in this browser', {
      timeout: 30000
    });
    await expect(page.locator('[data-load-model]')).toHaveText('Load prepared model');

    await page.check('[data-family][value="multi"]');
    await expect(page.locator('[data-cache-status]')).toHaveText('Prepared in this browser', {
      timeout: 30000
    });
    await expect(page.locator('[data-load-model]')).toHaveText('Load prepared model');

    expect(
      requests.filter(
        (request) => /huggingface|hf\.co/.test(request.url) && /whisper/.test(request.url)
      )
    ).toEqual([]);
  });

  test('stops a stalled mobile download with a retryable explanation', async ({ page }) => {
    test.setTimeout(150000);
    await page.route('**/*', (route) => {
      const hostname = new URL(route.request().url()).hostname;
      if (
        hostname === 'huggingface.co' ||
        hostname.endsWith('.huggingface.co') ||
        hostname.endsWith('.hf.co')
      ) {
        /* Leave the request pending forever to model a connection that stops
         * delivering bytes while the phone keeps the page open. */
        return new Promise(() => {});
      }
      return route.continue();
    });

    await page.goto(PAGE);
    await page.check('[data-quality][value="fast"]');
    await page.check('[data-consent]');
    await page.click('[data-load-model]');
    await expect(page.locator('[data-overlay]')).toBeVisible();

    await expect(page.locator('[data-overlay-error]')).toBeVisible({ timeout: 75000 });
    await expect(page.locator('[data-overlay-error]')).toContainText('stopped responding');
    await expect(page.locator('[data-overlay-retry]')).toBeVisible();
    await page.click('[data-overlay-close]');
    await expect(page.locator('[data-overlay]')).toBeHidden();
    await expect(page.locator('[data-status-title]')).toHaveText('Model failed to load');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test('keeps working without the Cache API on an insecure mobile preview', async ({ page }) => {
    const address = Object.values(os.networkInterfaces())
      .flat()
      .find((entry) => entry && entry.family === 'IPv4' && !entry.internal);
    test.skip(!address, 'No LAN address is available for the insecure-context check');

    const url = 'http://' + address.address + ':4173' + PAGE;
    let reachable = false;
    try {
      const response = await fetch(url);
      reachable = response.ok;
    } catch (error) {
      reachable = false;
    }
    test.skip(!reachable, 'The LAN address is not reachable from this machine');

    test.setTimeout(300000);
    await page.goto(url);
    expect(await page.evaluate(() => window.isSecureContext)).toBe(false);
    expect(await page.evaluate(() => typeof caches)).toBe('undefined');

    await expect(page.locator('[data-cache-status]')).not.toContainText('Checking browser storage', {
      timeout: 30000
    });
    await expect(page.locator('[data-consent-detail]')).toContainText(
      'cannot keep it between visits'
    );

    await page.check('[data-quality][value="fast"]');
    await page.check('[data-consent]');
    await page.click('[data-load-model]');

    await expect(page.locator('[data-overlay]')).toBeVisible();
    await expect(page.locator('[data-status-title]')).toHaveText('Model ready', {
      timeout: 300000
    });
    await expect(page.locator('[data-overlay]')).toBeHidden();
    await expect(page.locator('[data-cache-status]')).toContainText('not stored');
  });

  test('appears in the category and search results', async ({ page, request }) => {
    await page.goto(CATEGORY);
    await expect(page.locator('a.tool-card[href="/media-and-motion/audio-video-transcription/"]')).toHaveCount(1);

    await page.goto('/');
    await page.fill('#tool-search', 'transcribe video');
    await expect(
      page.locator('#search-results a.hp-result[href="/media-and-motion/audio-video-transcription/"]')
    ).toBeVisible();

    const data = await request.get('/js/search-index.js');
    expect(data.ok()).toBe(true);
    const body = await data.text();
    expect(body.match(/"path":"\/media-and-motion\/audio-video-transcription\/"/g)).toHaveLength(1);
  });
});
