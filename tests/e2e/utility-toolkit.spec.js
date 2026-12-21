const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

/* Group 5 utility toolkit e2e: QR generator, resume builder, JSON
 * formatter, age calculator, CGPA calculator.
 * NOTE: not yet executed in the build environment (no Chrome available
 * there); run `npm run test:e2e` on a Chrome-capable machine before
 * deployment. */

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (error) => problems.push('pageerror: ' + error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  return problems;
}

const TOOLS = [
  ['qr-code-generator', /QR Code Generator/],
  ['resume-builder', /Resume Builder/],
  ['json-formatter', /JSON Formatter/],
  ['age-calculator', /Age Calculator/],
  ['cgpa-calculator', /CGPA Calculator/]
];

test.describe('Utility toolkit pages', () => {
  for (const [slug, title] of TOOLS) {
    test(`${slug} loads with one H1 and a workspace`, async ({ page }) => {
      const problems = watchErrors(page);
      await page.goto(`/media-and-motion/${slug}/`);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('#utility-tool-app')).toBeVisible();
      expect(problems).toEqual([]);
    });
  }

  test('qr generator makes a Wi-Fi code and downloads PNG', async ({ page }) => {
    await page.goto('/media-and-motion/qr-code-generator/');
    await page.getByRole('tab', { name: 'Wi-Fi' }).click();
    await page.locator('#qr-ssid').fill('HomeNet');
    await page.locator('#qr-password').fill('correct horse battery staple');
    await expect(page.locator('.util-status')).toContainText('Code ready');
    await expect(page.locator('.util-warn')).toContainText('readable form');
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('letitedit-qr-wifi.png');
    const bytes = fs.readFileSync(await download.path());
    expect(bytes.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });

  test('resume builder loads sample, previews and downloads PDF + DOCX', async ({ page }) => {
    await page.goto('/media-and-motion/resume-builder/');
    await page.getByRole('button', { name: 'Load sample' }).click();
    await expect(page.locator('.util-resume-preview')).toContainText('Ayesha Khan');
    await expect(page.locator('.util-resume-preview')).toContainText('EXPERIENCE'.toLowerCase(), { ignoreCase: true });

    let pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    let download = await pending;
    expect(download.suggestedFilename()).toBe('ayesha-khan-resume.pdf');
    let bytes = fs.readFileSync(await download.path());
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');

    pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download DOCX' }).click();
    download = await pending;
    expect(download.suggestedFilename()).toBe('ayesha-khan-resume.docx');
    bytes = fs.readFileSync(await download.path());
    expect(bytes.subarray(0, 2).toString()).toBe('PK');
  });

  test('json formatter formats and pinpoints errors', async ({ page }) => {
    await page.goto('/media-and-motion/json-formatter/');
    await page.locator('#json-input').fill('{"b":1,"a":2}');
    await page.getByRole('button', { name: 'Format / Beautify' }).click();
    await expect(page.locator('.util-json-output')).toContainText('"b": 1');
    await page.locator('#json-input').fill("{'a': 1}");
    await expect(page.locator('.util-status')).toContainText('Single quotes');
  });

  test('age calculator computes exact age', async ({ page }) => {
    await page.goto('/media-and-motion/age-calculator/');
    await page.locator('#age-dob').fill('1990-06-15');
    await page.locator('#age-on').fill('2026-12-21');
    await expect(page.locator('.util-result')).toContainText('36 years, 6 months, 6 days');
  });

  test('cgpa calculator weights credits', async ({ page }) => {
    await page.goto('/media-and-motion/cgpa-calculator/');
    await expect(page.locator('.util-result')).toContainText('CGPA 3.66 / 4.0');
    await page.locator('#marks-obtained').fill('425');
    await page.locator('#marks-total').fill('550');
    await expect(page.locator('.util-status.is-ok').last()).toContainText('77.27%');
  });

  test('utility pages do not overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    for (const [slug] of TOOLS) {
      await page.goto(`/media-and-motion/${slug}/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `${slug} horizontal overflow`).toBeLessThanOrEqual(0);
    }
  });
});
