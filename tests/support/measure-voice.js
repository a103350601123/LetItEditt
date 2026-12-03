'use strict';
/* Development probe: measures the RNNoise worklet delay and the denoising
 * quality on the checked-in speech fixture. Run with the Playwright static
 * server on http://127.0.0.1:4173, for example:
 *
 *   npx playwright test tests/e2e/voice-enhancer.spec.js
 *   node tests/support/measure-voice.js
 *
 * This is not part of the automated suite; it records the numbers quoted in
 * vendor/rnnoise/README.md. */
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  page.on('pageerror', (err) => console.log('pageerror:', err.message));

  await page.goto('http://127.0.0.1:4173/tests/support/voice-delay.html');
  await page.waitForFunction(() => window.__delayResult !== null, null, { timeout: 120000 });
  const delay = await page.evaluate(() => window.__delayResult);
  console.log('DELAY', JSON.stringify(delay));

  await page.goto('http://127.0.0.1:4173/tests/support/voice-quality.html');
  await page.waitForFunction(() => window.__qualityResult !== null, null, { timeout: 120000 });
  const quality = await page.evaluate(() => window.__qualityResult);
  console.log('QUALITY', JSON.stringify(quality));

  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
