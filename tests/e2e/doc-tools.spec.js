const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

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

async function downloadSize(page, selector, timeout = 90000) {
  const pending = page.waitForEvent('download', { timeout });
  await page.locator(selector).click();
  const download = await pending;
  const file = path.join(test.info().outputDir, download.suggestedFilename());
  await download.saveAs(file);
  return { name: download.suggestedFilename(), size: fs.statSync(file).size, file };
}

async function makeDocx(text) {
  const JSZip = require('jszip');
  const zip = new JSZip();
  const escaped = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  zip.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      `<w:body><w:p><w:r><w:t>${escaped}</w:t></w:r></w:p></w:body></w:document>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function makePdf(text) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const pdfPage = document.addPage([595.28, 841.89]);
  pdfPage.drawText(String(text), { x: 60, y: 760, size: 16, font, color: rgb(0, 0, 0) });
  return Buffer.from(await document.save());
}

test.describe('Word Counter & Text Analyzer', () => {
  test('counts live text, analyses it, filters frequency and exports a report', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/word-counter/');
    await expect(page).toHaveTitle(/Word Counter/);
    await expect(page.locator('h1')).toHaveCount(1);

    const sample = [
      'The quick brown fox jumps over the lazy dog.',
      'The dog sleeps while the fox runs across the field.',
      'A good writer counts words, checks repeated words and reads the result aloud.',
      'Practice makes progress, and progress makes confidence today.'
    ].join(' ');

    await page.locator('#wc-input').fill(sample);
    await expect(page.locator('#wc-live-stats')).toContainText(/Words/i);
    await expect(page.locator('#wc-live-stats')).toContainText('40');

    await page.locator('#wc-analyze').click();
    await expect(page.locator('#wc-results .doc-panel').first()).toBeVisible();
    const panels = page.locator('#wc-results .doc-panel');
    expect(await panels.count()).toBeGreaterThanOrEqual(5);

    const search = page.locator('#wc-frequency-search');
    await search.fill('fox');
    await expect(page.locator('#wc-results')).toContainText('fox');

    const report = await downloadSize(page, '#wc-download-txt');
    expect(report.name).toMatch(/\.txt$/i);
    expect(report.size).toBeGreaterThan(100);

    const pdfReport = await downloadSize(page, '#wc-download-pdf', 120000);
    expect(pdfReport.name).toMatch(/\.pdf$/i);
    expect(pdfReport.size).toBeGreaterThan(1000);
    expect(fs.readFileSync(pdfReport.file).subarray(0, 5).toString()).toBe('%PDF-');

    await page.locator('#wc-input').evaluate((el) => {
      el.focus();
      el.setSelectionRange(0, 43);
      el.dispatchEvent(new Event('select', { bubbles: true }));
    });
    await page.locator('#wc-use-selection').click();
    await page.locator('#wc-analyze').click();
    await expect(page.locator('#wc-results')).toContainText('Selected text');
    expect(problems).toEqual([]);
  });

  test('imports TXT, DOCX and text-based PDF files locally', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/word-counter/');

    await page.setInputFiles('#wc-file', {
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Alpha beta gamma. A short imported text file.')
    });
    await expect(page.locator('#wc-input')).toHaveValue(/Alpha beta gamma/);
    await expect(page.locator('#wc-import-status')).toContainText('Imported notes.txt');

    await page.setInputFiles('#wc-file', {
      name: 'notes.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: await makeDocx('Imported DOCX sentence with several words.')
    });
    await expect(page.locator('#wc-input')).toHaveValue(/Imported DOCX sentence/);

    await page.setInputFiles('#wc-file', {
      name: 'notes.pdf',
      mimeType: 'application/pdf',
      buffer: await makePdf('Imported PDF sentence with selectable text.')
    });
    await expect(page.locator('#wc-input')).toHaveValue(/Imported PDF sentence/);
    await expect(page.locator('#wc-import-status')).toContainText('selectable text');
    expect(problems).toEqual([]);
  });
});

test.describe('Text to Handwriting Converter', () => {
  test('renders a page, exposes 55+ fonts and 15+ papers, and exports a PDF', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');
    await expect(page.locator('h1')).toHaveCount(1);

    expect(await page.locator('#hw-font-grid [data-font]').count()).toBeGreaterThanOrEqual(55);
    expect(await page.locator('#hw-paper-grid [data-paper]').count()).toBeGreaterThanOrEqual(15);

    const text = 'Handwriting preview. This sentence is long enough to wrap onto several lines so the paper, margins and line height can be checked before export.';
    await page.locator('#hw-text').fill(text);
    await expect(page.locator('#hw-char-count')).toContainText(String(text.length));

    const canvas = page.locator('#hw-canvas');
    await expect(canvas).toBeVisible();
    const size = await canvas.evaluate((el) => ({ width: el.width, height: el.height }));
    expect(size.width).toBeGreaterThan(1000);
    expect(size.height).toBeGreaterThan(1000);

    await page.locator('[data-paper]').nth(3).click();
    await page.locator('[data-font]').nth(4).click();
    await expect(page.locator('#hw-page-count')).not.toHaveText('');

    const pdf = await downloadSize(page, '#hw-export-pdf', 120000);
    expect(pdf.name).toMatch(/\.pdf$/i);
    expect(pdf.size).toBeGreaterThan(10000);
    expect(problems).toEqual([]);
  });

  test('imports DOCX and text-based PDF files into the editor', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');

    await page.setInputFiles('#hw-file', {
      name: 'essay.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: await makeDocx('Imported handwriting DOCX sentence.')
    });
    await expect(page.locator('#hw-text')).toHaveValue(/Imported handwriting DOCX sentence/);

    await page.setInputFiles('#hw-file', {
      name: 'essay.pdf',
      mimeType: 'application/pdf',
      buffer: await makePdf('Imported handwriting PDF sentence.')
    });
    await expect(page.locator('#hw-text')).toHaveValue(/Imported handwriting PDF sentence/);
    await expect(page.locator('#hw-import-status')).toContainText('Imported essay.pdf');
    expect(problems).toEqual([]);
  });

  test('keeps handwriting to the right of every printed margin rule', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');
    await page.locator('#hw-sample').click();
    await expect(page.locator('#hw-page-label')).toHaveText('Page 1 of 1');

    const papers = {
      college: 'College ruled',
      margin: 'Margin lined',
      spiral: 'Spiral notebook',
      legal: 'Legal pad',
      cornell: 'Cornell notes'
    };
    for (const [paper, name] of Object.entries(papers)) {
      await page.locator(`[data-paper="${paper}"]`).click();
      await expect(page.locator('#hw-preview-meta')).toContainText(name);
      await page.waitForTimeout(350);

      const result = await page.evaluate(async (paperId) => {
        const { PAPER_DESIGNS } = await import('/js/doc-tools/paper.js');
        const canvas = document.querySelector('#hw-canvas');
        const ctx = canvas.getContext('2d');
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let minX = canvas.width;
        for (let y = 0; y < canvas.height; y += 2) {
          for (let x = 0; x < canvas.width; x += 1) {
            const i = (y * canvas.width + x) * 4;
            if (pixels[i] < 70 && pixels[i + 1] < 70 && pixels[i + 2] < 70 && x < minX) minX = x;
          }
        }
        const design = PAPER_DESIGNS.find((item) => item.id === paperId);
        const margin = Number(document.querySelector('#hw-margin').value);
        const fontSize = Number(document.querySelector('#hw-font-size').value);
        const lineHeight = Number(document.querySelector('#hw-line-height').value);
        const layout = design.layout(canvas.width, canvas.height, {
          lineHeight: fontSize * lineHeight, margin, pageIndex: 0, totalPages: 1
        });
        return { minX, left: layout.left, ruleX: layout.ruleX };
      }, paper);

      expect(result.ruleX).toBeGreaterThan(0);
      expect(result.minX).toBeGreaterThanOrEqual(result.ruleX + 12);
      expect(result.minX).toBeGreaterThanOrEqual(result.left - 2);
    }
    expect(problems).toEqual([]);
  });

  test('fits the phone preview at every target width without overflow', async ({ page }) => {
    const problems = watchErrors(page);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/media-and-motion/text-to-handwriting/');
    await page.locator('#hw-text').fill('Mobile handwriting preview that survives a view switch.');

    for (const width of [320, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await page.locator('#hw-tab-preview').click();
      await expect(page.locator('#hw-preview-panel')).toBeVisible();
      await page.evaluate(() => {
        const workspace = document.querySelector('#workspace');
        window.scrollTo({ top: workspace.getBoundingClientRect().top + window.scrollY - 70, behavior: 'instant' });
      });
      await expect(page.locator('.hw-export-bar')).toHaveCSS('opacity', '1');

      const info = await page.evaluate(() => {
        const canvas = document.querySelector('#hw-canvas');
        const scroll = document.querySelector('#hw-preview-scroll');
        const bar = document.querySelector('.hw-export-bar');
        const c = canvas.getBoundingClientRect();
        const b = bar.getBoundingClientRect();
        return {
          innerWidth: window.innerWidth,
          innerHeight: window.innerHeight,
          docWidth: document.documentElement.scrollWidth,
          canvasWidth: Math.round(c.width),
          canvasHeight: Math.round(c.height),
          scrollClient: scroll.clientWidth,
          touchAction: getComputedStyle(canvas).touchAction,
          barPosition: getComputedStyle(bar).position,
          barBottom: Math.round(b.bottom)
        };
      });

      expect(info.docWidth).toBeLessThanOrEqual(info.innerWidth);
      expect(info.canvasWidth).toBeGreaterThan(200);
      expect(info.canvasWidth).toBeLessThanOrEqual(info.scrollClient - 6);
      expect(info.canvasHeight).toBeGreaterThan(info.canvasWidth);
      expect(info.touchAction).not.toBe('none');
      expect(info.barPosition).toBe('fixed');
      expect(info.barBottom).toBeLessThanOrEqual(info.innerHeight - 8);
    }

    await page.locator('#hw-tab-write').click();
    await expect(page.locator('#hw-text')).toHaveValue(/Mobile handwriting preview/);
    expect(problems).toEqual([]);
  });
});

test.describe('CV & Resume Builder', () => {
  test('starts from a language, lists 55+ templates and exports PDF and DOCX', async ({ page }) => {
    test.setTimeout(150000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await expect(page.locator('h1')).toHaveCount(1);

    const languages = page.locator('#cv-language-grid [data-start-language]');
    expect(await languages.count()).toBeGreaterThanOrEqual(12);

    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    expect(await page.locator('#cv-template-grid [data-template]').count()).toBeGreaterThanOrEqual(55);

    await page.locator('#cv-full-name').fill('Alex Morgan');
    await page.locator('#cv-job-title').fill('Product Designer');
    await page.locator('#cv-email').fill('alex.morgan@example.com');
    await page.locator('[data-cv-tab="design"]').click();
    await expect(page.locator('#cv-panel-design')).toBeVisible();
    await page.locator('#cv-template-grid [data-template]').nth(7).click();
    await expect(page.locator('#cv-template-grid [data-template]').nth(7)).toHaveAttribute('aria-pressed', 'true');

    const pdf = await downloadSize(page, '#cv-export-pdf', 120000);
    expect(pdf.name).toMatch(/\.pdf$/i);
    expect(pdf.size).toBeGreaterThan(20000);

    const docx = await downloadSize(page, '#cv-export-docx', 120000);
    expect(docx.name).toMatch(/\.docx$/i);
    expect(docx.size).toBeGreaterThan(3000);

    const JSZip = require('jszip');
    const docxZip = await JSZip.loadAsync(fs.readFileSync(docx.file));
    expect(docxZip.file('word/document.xml')).toBeTruthy();
    const documentXml = await docxZip.file('word/document.xml').async('string');
    expect(documentXml).toContain('Alex Morgan');
    expect(documentXml).toContain('Product Designer');
    expect(problems).toEqual([]);
  });
});

test.describe('PDF Editor', () => {
  test('opens a PDF, adds a cover, undoes and redoes, then exports a verified file', async ({ page }) => {
    test.setTimeout(150000);
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    const problems = watchErrors(page);

    const document = await PDFDocument.create();
    const font = await document.embedFont(StandardFonts.Helvetica);
    const pdfPage = document.addPage([595.28, 841.89]);
    pdfPage.drawText('Invoice 42', { x: 60, y: 760, size: 24, font, color: rgb(0.1, 0.1, 0.1) });
    pdfPage.drawText('Total: $1,250.00', { x: 60, y: 670, size: 14, font, color: rgb(0.8, 0.1, 0.1) });
    const buffer = Buffer.from(await document.save());

    await page.goto('/media-and-motion/pdf-editor/');
    await expect(page.locator('h1')).toHaveCount(1);

    await page.setInputFiles('#pdf-file', {
      name: 'sample.pdf',
      mimeType: 'application/pdf',
      buffer
    });
    await expect(page.locator('#pdf-workspace')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('#pdf-page-count')).toHaveText('1 page');
    await expect(page.locator('#pdf-page-fonts')).toContainText('Sans-serif text');

    await page.locator('[data-pdf-tool="cover"]').click();
    await page.locator('#pdf-stage-wrap').evaluate((el) => { el.scrollTop = 0; el.scrollLeft = 0; });
    await page.locator('#pdf-stage-wrap').scrollIntoViewIfNeeded();
    const wrap = await page.locator('#pdf-stage-wrap').boundingBox();
    const overlay = await page.locator('#pdf-overlay').boundingBox();
    const left = Math.max(wrap.x, overlay.x) + 12;
    const top = Math.max(wrap.y, overlay.y) + 12;
    const right = Math.min(wrap.x + wrap.width, overlay.x + overlay.width) - 12;
    const bottom = Math.min(wrap.y + wrap.height, overlay.y + overlay.height) - 12;
    expect(right).toBeGreaterThan(left + 60);
    expect(bottom).toBeGreaterThan(top + 20);

    await page.mouse.move(left + (right - left) * 0.1, top + (bottom - top) * 0.15);
    await page.mouse.down();
    await page.mouse.move(left + (right - left) * 0.55, top + (bottom - top) * 0.25, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator('#pdf-ann-count')).toContainText('1 edit');

    await page.locator('#pdf-undo').click();
    await expect(page.locator('#pdf-ann-count')).toContainText('No edits');
    await page.locator('#pdf-redo').click();
    await expect(page.locator('#pdf-ann-count')).toContainText('1 edit');

    const exported = await downloadSize(page, '#pdf-export', 120000);
    expect(exported.name).toMatch(/\.pdf$/i);
    expect(exported.size).toBeGreaterThan(800);
    await expect(page.locator('#pdf-export-status')).toContainText('reopened');
    expect(problems).toEqual([]);
  });
});
