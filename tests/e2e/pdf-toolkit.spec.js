const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

/* Group 2 PDF toolkit e2e. NOTE: not yet executed in the build environment
 * (no Chrome available there); run `npm run test:e2e` on a Chrome-capable
 * machine before deployment. */

function watchErrors(page) {
  const problems = [];
  page.on('pageerror', (error) => problems.push('pageerror: ' + error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('response', (response) => {
    if (response.url().startsWith('http://127.0.0.1:4173/') && response.status() === 404) {
      problems.push('404: ' + response.url());
    }
  });
  return problems;
}

async function makePdf(pages, label) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i += 1) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawText(`${label} page ${i}`, { x: 60, y: 760, size: 18, font, color: rgb(0, 0, 0) });
  }
  return Buffer.from(await doc.save());
}

async function pageCount(buffer) {
  const { PDFDocument } = require('pdf-lib');
  return (await PDFDocument.load(buffer)).getPageCount();
}

async function downloadFromResult(page) {
  const pending = page.waitForEvent('download', { timeout: 60000 });
  await page.locator('#pdf-result a[download]').click();
  const download = await pending;
  const file = path.join(test.info().outputDir, download.suggestedFilename());
  await download.saveAs(file);
  return { name: download.suggestedFilename(), buffer: fs.readFileSync(file) };
}

const TOOLS = [
  ['pdf-merger', /Merge PDF/],
  ['pdf-splitter', /Split PDF/],
  ['pdf-compressor', /Compress PDF/],
  ['jpg-to-pdf', /JPG to PDF/],
  ['pdf-to-jpg', /PDF to JPG/],
  ['pdf-organizer', /Organize PDF/]
];

test.describe('PDF toolkit pages', () => {
  for (const [slug, title] of TOOLS) {
    test(`${slug} loads with one H1 and a workspace`, async ({ page }) => {
      const problems = watchErrors(page);
      await page.goto(`/media-and-motion/${slug}/`);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('#pdf-tool-app .doc-dropzone')).toBeVisible();
      expect(problems).toEqual([]);
    });
  }
});

test('merger combines two PDFs in order', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-merger/');
  await page.locator('#pdf-file').setInputFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'A') },
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'B') }
  ]);
  await expect(page.locator('#pdf-summary')).toContainText('5 pages');
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  const result = await downloadFromResult(page);
  expect(result.name).toBe('merged.pdf');
  expect(await pageCount(result.buffer)).toBe(5);
});

test('splitter extracts a range and rejects a bad range', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-splitter/');
  await page.locator('#pdf-file').setInputFiles({
    name: 'doc.pdf', mimeType: 'application/pdf', buffer: await makePdf(6, 'Doc')
  });
  await page.locator('#split-range').fill('2-4, 99');
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-status')).toContainText('outside this PDF');
  await page.locator('#split-range').fill('2-4, 6');
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  const result = await downloadFromResult(page);
  expect(await pageCount(result.buffer)).toBe(4);
});

test('compressor reports before/after and method', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-compressor/');
  await page.locator('#pdf-file').setInputFiles({
    name: 'doc.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'Doc')
  });
  await page.locator('[data-target-kb="100"]').click();
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  await expect(page.locator('#pdf-result')).toContainText(/Before:/);
  const result = await downloadFromResult(page);
  expect(await pageCount(result.buffer)).toBe(3);
});

test('jpg-to-pdf builds one page per image', async ({ page }) => {
  /* 1x1 transparent PNG */
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    'base64'
  );
  await page.goto('/media-and-motion/jpg-to-pdf/');
  await page.locator('#pdf-file').setInputFiles([
    { name: 'one.png', mimeType: 'image/png', buffer: png },
    { name: 'two.png', mimeType: 'image/png', buffer: png }
  ]);
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  const result = await downloadFromResult(page);
  expect(await pageCount(result.buffer)).toBe(2);
});

test('pdf-to-jpg renders selected pages to a ZIP', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-to-jpg/');
  await page.locator('#pdf-file').setInputFiles({
    name: 'doc.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'Doc')
  });
  await page.locator('#pages-range').fill('1-2');
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  const result = await downloadFromResult(page);
  expect(result.name).toMatch(/\.zip$/);
  expect(result.buffer.length).toBeGreaterThan(1000);
});

test('organizer deletes and rotates pages', async ({ page }) => {
  await page.goto('/media-and-motion/pdf-organizer/');
  await page.locator('#pdf-file').setInputFiles({
    name: 'doc.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'Doc')
  });
  await expect(page.locator('.pdf-org-card')).toHaveCount(3);
  await page.locator('[data-org-delete="1"]').click();
  await page.locator('[data-org-rotate="0"]').click();
  await page.locator('#pdf-run').click();
  await expect(page.locator('#pdf-result')).toBeVisible();
  const result = await downloadFromResult(page);
  expect(await pageCount(result.buffer)).toBe(2);
});
