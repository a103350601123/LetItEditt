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
  test('shows a design-first gallery with all 72 templates and 14 categories', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await expect(page.locator('h1')).toHaveCount(1);

    await expect(page.locator('#cv-language-gate')).toBeVisible();
    await expect(page.locator('#cv-builder')).toBeHidden();
    expect(await page.locator('#cv-gate-language option').count()).toBe(12);

    const cards = page.locator('#cv-gate-grid [data-design-card]');
    await expect(cards).toHaveCount(72);
    const categoryButtons = page.locator('#cv-gate-categories [data-gate-category]');
    expect(await categoryButtons.count()).toBe(15);
    expect(await categoryButtons.evaluateAll((buttons) => buttons.filter((button) => button.dataset.gateCategory !== 'All').length)).toBe(14);

    await expect.poll(async () => page.evaluate(() => Array.from(document.querySelectorAll('#cv-gate-grid canvas')).filter((canvas) => {
      const data = canvas.getContext('2d').getImageData(0, 0, 1, 1).data;
      return data[3] !== 0;
    }).length), { timeout: 30000 }).toBe(72);

    await expect(page.locator('#cv-gate-start')).toBeDisabled();
    await cards.nth(2).locator('[data-design-select]').click();
    await expect(cards.nth(2)).toHaveClass(/is-selected/);
    await expect(cards.nth(2).locator('[data-design-select]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#cv-gate-start')).toBeEnabled();
    await expect(page.locator('#cv-gate-selection')).toContainText(await cards.nth(2).locator('strong').textContent());

    const selectedName = (await cards.nth(2).locator('strong').textContent()).trim();
    await cards.nth(2).locator('[data-design-choose]').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    await expect(page.locator('#cv-language-gate')).toBeHidden();
    await expect(page.locator('#cv-template-name')).toHaveText(selectedName);
    await expect(page.locator('#cv-preview-meta')).toContainText(selectedName);
    expect(problems).toEqual([]);
  });

  test('builds a blank CV from the gallery and reveals fields only when needed', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.locator('#cv-gate-grid [data-design-card]').first().locator('[data-design-choose]').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    await expect(page.locator('#cv-section-list .cv-section-item')).toHaveCount(7);
    await expect(page.locator('#cv-section-list')).toContainText('Optional — add your first entry');
    await expect(page.locator('#cv-section-list')).toContainText('Additional Information');
    await expect(page.locator('#cv-section-list')).not.toContainText('Achievements');
    await expect(page.locator('[data-entry-field]')).toHaveCount(0);

    await page.locator('#cv-full-name').fill('Blank Start');
    await page.locator('#cv-job-title').fill('Research Assistant');
    await page.locator('#cv-email').fill('blank@example.com');
    await expect(page.locator('#cv-personal-hint')).toContainText('Blank Start');

    const experience = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Work Experience' }).first();
    await expect(experience).toContainText('Optional — add your first entry');
    if ((await experience.locator('[data-action="toggle-section"]').getAttribute('aria-expanded')) !== 'true') {
      await experience.locator('[data-action="toggle-section"]').click();
    }
    await expect(experience).toContainText('No roles yet.');
    await expect(experience.locator('[data-entry-field]')).toHaveCount(0);
    await experience.locator('[data-action="add-entry"]').first().click();
    const entry = experience.locator('.cv-entry.is-editing');
    await expect(entry.locator('[data-entry-field="role"]')).toBeVisible();
    await expect(entry.locator('[data-entry-field="role"]')).toHaveAttribute('placeholder', 'Senior Product Designer');
    await expect(entry.locator('[data-entry-field="bullets"]')).toBeVisible();
    await expect(entry.locator('[data-entry-field="degree"]')).toHaveCount(0);
    await entry.locator('[data-entry-field="role"]').fill('Research Assistant');
    await entry.locator('[data-entry-field="company"]').fill('Fieldnote Lab');
    await entry.locator('[data-entry-field="bullets"]').fill('Ran interviews and summarised findings.');
    await expect(experience.locator('.cv-section-summary')).toContainText('Research Assistant');
    await expect(entry.locator('.cv-entry-head > strong')).toHaveText('Research Assistant');
    await entry.locator('[data-action="edit-entry"]').click();
    await expect(experience.locator('.cv-entry-summary')).toContainText('Research Assistant');
    await expect(experience.locator('[data-entry-field]')).toHaveCount(0);

    const skills = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Skills' }).first();
    await skills.locator('[data-action="toggle-section"]').click();
    await skills.locator('[data-tag-input]').fill('Interviewing');
    await skills.locator('[data-tag-input]').press('Enter');
    await expect(skills.locator('.cv-tag').filter({ hasText: 'Interviewing' })).toHaveCount(1);
    await expect(skills.locator('.cv-section-summary')).toContainText('1 item');

    const additional = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Additional Information' }).first();
    await additional.locator('[data-action="toggle-section"]').click();
    await additional.locator('[data-section-text]').fill('Available immediately. Open to relocation.');
    await expect(additional.locator('.cv-section-summary')).toContainText('Available immediately');

    const storage = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      cookies: document.cookie
    }));
    expect(storage.local).toEqual([]);
    expect(storage.session).toEqual([]);
    expect(storage.cookies).not.toMatch(/Blank Start|blank@example\.com/i);
    expect(problems).toEqual([]);
  });

  test('keeps the CV in memory only and never restores it after a reload', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.evaluate(async () => {
      localStorage.clear();
      sessionStorage.clear();
      document.cookie.split(';').forEach((cookie) => {
        const name = cookie.split('=')[0].trim();
        if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      });
      if (indexedDB.databases) {
        const databases = await indexedDB.databases();
        await Promise.all(databases.map((db) => new Promise((resolve) => {
          const request = indexedDB.deleteDatabase(db.name);
          request.onsuccess = request.onerror = request.onblocked = resolve;
        })));
      }
    });

    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    await expect(page.locator('#cv-save-status')).toContainText('In memory only');
    await page.locator('#cv-full-name').fill('Ephemeral Person');
    await page.locator('#cv-job-title').fill('Data Analyst');
    await page.locator('#cv-email').fill('ephemeral@example.com');

    const experience = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Work Experience' }).first();
    await experience.locator('[data-action="add-entry"]').first().click();
    const entry = experience.locator('.cv-entry.is-editing');
    await entry.locator('[data-entry-field="role"]').fill('Data Analyst');
    await entry.locator('[data-entry-field="company"]').fill('Northwind Insights');
    await entry.locator('[data-entry-field="bullets"]').fill('Built reporting used by three departments.');

    const skills = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Skills' }).first();
    if ((await skills.locator('[data-action="toggle-section"]').getAttribute('aria-expanded')) !== 'true') {
      await skills.locator('[data-action="toggle-section"]').click();
    }
    await skills.locator('[data-tag-input]').fill('Forecasting');
    await skills.locator('[data-tag-input]').press('Enter');
    await expect(skills.locator('.cv-tag').filter({ hasText: 'Forecasting' })).toHaveCount(1);
    await expect(skills.locator('[data-tag-input]')).toHaveValue('');

    const additional = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Additional Information' }).first();
    if ((await additional.locator('[data-action="toggle-section"]').getAttribute('aria-expanded')) !== 'true') {
      await additional.locator('[data-action="toggle-section"]').click();
    }
    await additional.locator('[data-section-text]').fill('Available from March. Happy to relocate within the UK.');
    await expect(additional.locator('.cv-section-summary')).toContainText('Available from March');

    await page.selectOption('#cv-add-section', 'custom');
    await page.locator('#cv-add-section-button').click();
    const custom = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Custom Section' }).first();
    await expect(custom).toContainText('1 entry');
    await custom.locator('[data-entry-field="heading"]').fill('Conference talk');
    await custom.locator('[data-action="edit-entry"]').click();
    await expect(custom).toContainText('Conference talk');

    // Give any delayed save timer a chance to run before inspecting storage.
    await page.waitForTimeout(1500);
    const storage = await page.evaluate(async () => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      cookies: document.cookie,
      caches: 'caches' in window ? await caches.keys() : [],
      databases: indexedDB.databases ? (await indexedDB.databases()).map((db) => db.name) : []
    }));
    expect(storage.local).toEqual([]);
    expect(storage.session).toEqual([]);
    expect(storage.caches).toEqual([]);
    expect(storage.databases).toEqual([]);
    expect(storage.cookies).not.toMatch(/Ephemeral|ephemeral@example\.com/i);

    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('#cv-language-gate')).toBeVisible();
    await expect(page.locator('#cv-builder')).toBeHidden();
    await expect(page.locator('#cv-full-name')).toBeHidden();
    const afterReload = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      status: document.querySelector('#cv-save-status')?.textContent.trim()
    }));
    expect(afterReload.local).toEqual([]);
    expect(afterReload.session).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('clears the CV from memory while keeping the chosen design', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    const template = (await page.locator('#cv-template-name').textContent()).trim();
    await page.locator('#cv-full-name').fill('Temporary Person');
    await page.locator('#cv-summary-card summary').click();
    await page.locator('#cv-summary').fill('A summary that should be cleared.');

    await page.locator('#cv-clear').click();
    await expect(page.locator('.doc-modal')).toBeVisible();
    await page.locator('.doc-modal-actions .doc-btn-danger').click();
    await expect(page.locator('.doc-modal')).toHaveCount(0);
    await expect(page.locator('#cv-full-name')).toHaveValue('');
    await expect(page.locator('#cv-summary')).toHaveValue('');
    await expect(page.locator('#cv-template-name')).toHaveText(template);
    await expect(page.locator('#cv-app-name')).toHaveText('Untitled CV');
    await expect(page.locator('#cv-section-list')).toContainText('Optional — add your first entry');
    const firstSection = page.locator('#cv-section-list .cv-section-item').first();
    if ((await firstSection.locator('[data-action="toggle-section"]').getAttribute('aria-expanded')) !== 'true') {
      await firstSection.locator('[data-action="toggle-section"]').click();
    }
    await expect(firstSection).toContainText('No roles yet.');
    const storage = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      cookies: document.cookie
    }));
    expect(storage.local).toEqual([]);
    expect(storage.session).toEqual([]);
    expect(storage.cookies).not.toMatch(/Temporary|temporary|Temporary Person/i);
    expect(problems).toEqual([]);
  });

  test('applies the chosen CV language to the editor and preview', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.selectOption('#cv-gate-language', 'es');
    await page.locator('#cv-gate-grid [data-design-card]').first().locator('[data-design-choose]').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    await expect(page.locator('#cv-language-badge')).toContainText('Español');
    await expect(page.locator('#cv-preview-meta')).toContainText('Español');
    await expect(page.locator('#cv-section-list')).toContainText('Experiencia laboral');
    expect(problems).toEqual([]);
  });

  test('keeps content and photo when switching designs and exports PDF and DOCX', async ({ page }) => {
    test.setTimeout(180000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();

    await page.locator('#cv-full-name').fill('Alex Morgan');
    await page.locator('#cv-job-title').fill('Product Designer');
    await page.locator('#cv-email').fill('alex.morgan@example.com');

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('#cv-photo-file', { name: 'portrait.png', mimeType: 'image/png', buffer: png });
    await expect(page.locator('#cv-photo-status')).toContainText('Photo loaded locally');

    const firstTemplate = (await page.locator('#cv-template-name').textContent()).trim();
    await page.locator('#cv-change-design').click();
    await expect(page.locator('#cv-language-gate')).toBeVisible();
    await expect(page.locator('#cv-gate-back')).toBeVisible();
    const secondCard = page.locator('#cv-gate-grid [data-design-card]').nth(8);
    const secondTemplate = (await secondCard.locator('strong').textContent()).trim();
    expect(secondTemplate).not.toBe(firstTemplate);
    await secondCard.locator('[data-design-choose]').click();
    await expect(page.locator('#cv-builder')).toBeVisible();
    await expect(page.locator('#cv-template-name')).toHaveText(secondTemplate);
    await expect(page.locator('#cv-full-name')).toHaveValue('Alex Morgan');
    await expect(page.locator('#cv-job-title')).toHaveValue('Product Designer');
    await expect(page.locator('#cv-photo-status')).toContainText('Photo loaded locally');

    await page.locator('[data-cv-tab="design"]').click();
    await expect(page.locator('#cv-panel-design')).toBeVisible();
    expect(await page.locator('#cv-template-grid [data-template]').count()).toBeGreaterThanOrEqual(55);

    const pdf = await downloadSize(page, '#cv-export-pdf', 150000);
    expect(pdf.name).toMatch(/\.pdf$/i);
    expect(pdf.size).toBeGreaterThan(20000);

    const docx = await downloadSize(page, '#cv-export-docx', 150000);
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

  test('zooms, fits and navigates multiple preview pages', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();

    const experience = page.locator('#cv-section-list .cv-section-item').filter({ hasText: 'Work Experience' }).first();
    const toggle = experience.locator('[data-action="toggle-section"]');
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    for (let index = 0; index < 9; index += 1) {
      await experience.locator('[data-action="add-entry"]').first().click();
      const editing = experience.locator('.cv-entry.is-editing');
      await editing.locator('[data-entry-field="role"]').fill(`Operations Lead ${index + 1}`);
      await editing.locator('[data-entry-field="company"]').fill('Northwind Logistics');
      await editing.locator('[data-entry-field="bullets"]').fill('Led cross-functional delivery for a key product.\nImproved activation by 18% across two quarters.\nDocumented the design system for 40 engineers and designers.');
    }
    await expect(experience.locator('.cv-entry')).toHaveCount(11);
    await expect(page.locator('#cv-page-label')).not.toHaveText('Page 1 of 1');
    await expect(page.locator('#cv-page-strip')).toBeVisible();
    await expect.poll(async () => page.locator('#cv-page-strip [data-page]').count(), { timeout: 12000 }).toBeGreaterThan(1);

    const thumbnails = await page.evaluate(() => [...document.querySelectorAll('#cv-page-strip [data-page-canvas]')].map((canvas) => {
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let nonWhite = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index + 3] > 0 && (data[index] < 245 || data[index + 1] < 245 || data[index + 2] < 245)) nonWhite += 1;
      }
      return nonWhite;
    }));
    expect(thumbnails.length).toBeGreaterThan(1);
    for (const nonWhite of thumbnails) expect(nonWhite).toBeGreaterThan(200);

    const pageLabel = (await page.locator('#cv-page-label').textContent()).trim();
    const uiPageCount = Number((pageLabel.match(/of\s+(\d+)/) || [])[1] || 1);
    const multiPagePdf = await downloadSize(page, '#cv-export-pdf', 180000);
    const { PDFDocument } = require('pdf-lib');
    const exportedPdf = await PDFDocument.load(fs.readFileSync(multiPagePdf.file));
    expect(exportedPdf.getPageCount()).toBe(uiPageCount);

    const initialWidth = await page.locator('#cv-canvas').evaluate((canvas) => canvas.getBoundingClientRect().width);
    await page.locator('#cv-zoom-in').click();
    await page.locator('#cv-zoom-in').click();
    await expect(page.locator('#cv-zoom-label')).toHaveText('120%');
    const zoomedWidth = await page.locator('#cv-canvas').evaluate((canvas) => canvas.getBoundingClientRect().width);
    expect(zoomedWidth).toBeGreaterThan(initialWidth);
    await expect(page.locator('#cv-preview-stage')).toHaveClass(/is-zoomed/);

    await page.locator('#cv-fit-width').click();
    await expect(page.locator('#cv-zoom-label')).toHaveText('100%');
    await expect(page.locator('#cv-preview-stage')).not.toHaveClass(/is-zoomed/);
    await page.locator('#cv-fit-page').click();
    await expect(page.locator('#cv-fit-page')).toHaveAttribute('aria-pressed', 'true');

    await page.locator('#cv-page-strip [data-page="1"]').click();
    await expect(page.locator('#cv-page-label')).toContainText('Page 2 of');
    await expect(page.locator('#cv-page-strip [data-page="1"]')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#cv-prev-page')).toBeEnabled();
    expect(problems).toEqual([]);
  });

  test('fits every phone width and keeps vertical touch scrolling natural', async ({ browser }) => {
    test.setTimeout(150000);
    const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4173', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/cv-resume-builder/');
    await page.locator('#cv-gate-example').click();
    await expect(page.locator('#cv-builder')).toBeVisible();

    const controls = await page.evaluate(() => {
      const switcher = document.querySelector('.cv-mobile-switch');
      const tabs = [...switcher.querySelectorAll('[data-cv-view]')];
      const personal = document.querySelector('#cv-personal-card');
      const section = document.querySelector('#cv-section-list .cv-section-item');
      return {
        visible: switcher.offsetParent !== null,
        height: switcher.getBoundingClientRect().height,
        tabs: tabs.map((tab) => ({
          label: tab.textContent.trim(),
          width: tab.getBoundingClientRect().width,
          height: tab.getBoundingClientRect().height
        })),
        personalTop: personal.getBoundingClientRect().top,
        sectionTop: section.getBoundingClientRect().top,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    expect(controls.visible).toBe(true);
    expect(controls.height).toBeGreaterThanOrEqual(44);
    expect(controls.tabs).toHaveLength(2);
    for (const tab of controls.tabs) {
      expect(tab.width).toBeGreaterThanOrEqual(44);
      expect(tab.height).toBeGreaterThanOrEqual(44);
    }
    expect(controls.overflow).toBeLessThanOrEqual(1);
    expect(controls.personalTop).toBeLessThan(844);
    expect(controls.sectionTop).toBeLessThan(1700);

    for (const width of [320, 360, 375, 390, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await page.locator('[data-cv-view="preview"]').click();
      await expect(page.locator('#cv-preview-panel')).toBeVisible();
      const info = await page.evaluate(() => {
        const stage = document.querySelector('#cv-preview-stage');
        const canvas = document.querySelector('#cv-canvas');
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          canvasWidth: canvas.getBoundingClientRect().width,
          stageWidth: stage.getBoundingClientRect().width,
          overflow: getComputedStyle(stage).overflow,
          touchAction: getComputedStyle(stage).touchAction,
          canvasTouchAction: getComputedStyle(canvas).touchAction,
          canvasPointerEvents: getComputedStyle(canvas).pointerEvents,
          bodyOverflowX: getComputedStyle(document.body).overflowX
        };
      });
      expect(info.scrollWidth).toBeLessThanOrEqual(info.innerWidth + 1);
      expect(info.canvasWidth).toBeLessThanOrEqual(info.stageWidth + 1);
      expect(info.overflow).toBe('visible');
      expect(info.touchAction).toContain('pan-y');
      expect(info.canvasTouchAction).toContain('pan-y');
      expect(info.canvasPointerEvents).toBe('none');
      expect(info.bodyOverflowX).toBe('clip');
      await page.locator('[data-cv-view="edit"]').click();
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-cv-view="preview"]').click();
    await expect(page.locator('#cv-preview-panel')).toBeVisible();
    /* Phones get a full-page view without zoom clutter, plus an immersive
     * full-screen mode that Escape closes. */
    await expect(page.locator('.cv-zoom-group')).toBeHidden();
    await page.locator('#cv-preview-full').click();
    await expect(page.locator('#cv-preview-panel')).toHaveClass(/is-fullscreen/);
    await expect(page.locator('#cv-preview-full')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#cv-preview-panel')).not.toHaveClass(/is-fullscreen/);
    await page.evaluate(() => {
      const panel = document.querySelector('#cv-preview-panel');
      window.scrollTo({ top: panel.getBoundingClientRect().top + window.scrollY - 80, behavior: 'instant' });
    });
    const before = await page.evaluate(() => window.scrollY);
    const cdp = await context.newCDPSession(page);
    const box = await page.locator('#cv-canvas').boundingBox();
    const startX = box.x + box.width / 2;
    const startY = box.y + box.height * 0.72;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: startX, y: startY, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
    for (let step = 1; step <= 8; step += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: startX, y: startY - (box.height * 0.52 * step) / 8, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => window.scrollY);
    expect(after).toBeGreaterThan(before + 40);
    expect(problems).toEqual([]);
    await context.close();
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
