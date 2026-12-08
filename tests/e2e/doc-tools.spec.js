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

  test('mirrors the page for right-to-left Urdu, Arabic and Persian text', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');
    await page.locator('[data-paper="margin"]').click();

    const samples = [
      ['ur', 'یہ اردو میں لکھا ہوا ایک نمونہ ہے۔ ہم دیکھتے ہیں کہ متن دائیں سے شروع ہوتا ہے اور صفحے کے کنارے پر نہیں جاتا۔'],
      ['ar', 'هذا نص عربي للاختبار. يجب أن تبدأ الكتابة من اليمين وتنكسر بشكل صحيح على الصفحة.'],
      ['fa', 'این یک متن فارسی برای آزمایش است. نوشتن باید از سمت راست شروع شود و درست بشکند.']
    ];

    for (const [lang, text] of samples) {
      await page.locator('#hw-text').fill(text);
      await expect(page.locator('#hw-direction-status')).toHaveAttribute('data-direction', 'rtl');
      await expect(page.locator('#hw-direction-status')).toContainText('RTL');
      await expect(page.locator('#hw-text')).toHaveAttribute('dir', 'rtl');
      await page.waitForTimeout(320);

      const geometry = await page.evaluate(async () => {
        const { PAPER_DESIGNS } = await import('/js/doc-tools/paper.js');
        const canvas = document.querySelector('#hw-canvas');
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        const half = Math.floor(height * 0.5);
        const data = ctx.getImageData(0, 0, width, half).data;
        let minX = width;
        let maxX = 0;
        let redX = 0;
        for (let y = 0; y < half; y += 2) {
          for (let x = 0; x < width; x += 1) {
            const i = (y * width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (r < 90 && g < 90 && b < 90) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
            }
            if (r > 200 && g > 100 && g < 190 && b > 100 && b < 190 && x > redX) redX = x;
          }
        }
        const margin = Number(document.querySelector('#hw-margin').value);
        const fontSize = Number(document.querySelector('#hw-font-size').value);
        const lineHeight = Number(document.querySelector('#hw-line-height').value);
        const design = PAPER_DESIGNS.find((item) => item.id === 'margin');
        const layout = design.layout(width, height, {
          lineHeight: fontSize * lineHeight, margin, pageIndex: 0, totalPages: 1, rtl: true
        });
        return { width, minX, maxX, redX, ruleX: layout.ruleX, left: layout.left, right: layout.right };
      });

      expect(geometry.ruleX).toBeGreaterThan(geometry.width / 2);
      expect(geometry.redX).toBeGreaterThan(geometry.width / 2);
      expect(geometry.maxX).toBeGreaterThan(geometry.right - 240);
      expect(geometry.maxX).toBeLessThanOrEqual(geometry.right + 14);
      expect(geometry.minX).toBeGreaterThanOrEqual(geometry.left - 6);
      expect(lang).toBeTruthy();
    }

    expect(problems).toEqual([]);
  });

  test('keeps left-to-right layout for Chinese, Korean, Hindi, Japanese, Bengali, Punjabi and Russian', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');

    const samples = [
      '这是一个中文手写测试。文字应该从左到右排列，并在纸张边缘正确换行。',
      '這是一個中文手寫測試。文字應該從左到右排列，並在紙張邊緣正確換行。',
      '이것은 한국어 손글씨 테스트입니다. 텍스트는 왼쪽에서 오른쪽으로 표시되어야 합니다.',
      'यह हिंदी में एक हस्तलेखन परीक्षण है। पाठ बाएँ से दाएँ लिखा जाना चाहिए।',
      'これは日本語の手書きテストです。テキストは左から右に表示される必要があります。',
      'এটি বাংলায় একটি হস্তলিপি পরীক্ষা। পাঠ্যটি বাম থেকে ডানে লেখা উচিত।',
      'ਇਹ ਪੰਜਾਬੀ ਵਿੱਚ ਇੱਕ ਹੱਥ ਲਿਖਤ ਟੈਸਟ ਹੈ।',
      'Это тест рукописного текста на русском языке. Текст должен отображаться слева направо.'
    ];

    for (const text of samples) {
      await page.locator('#hw-text').fill(text);
      await expect(page.locator('#hw-direction-status')).toHaveAttribute('data-direction', 'ltr');
      await expect(page.locator('#hw-direction-status')).toContainText('LTR');
      await expect(page.locator('#hw-text')).toHaveAttribute('dir', 'ltr');
    }

    await page.locator('#hw-text').fill('This is an English sentence with one Urdu word کتاب included.');
    await expect(page.locator('#hw-direction-status')).toHaveAttribute('data-direction', 'ltr');

    await page.locator('#hw-text').fill('یہ ایک اردو جملہ ہے جس میں English word شامل ہے۔');
    await expect(page.locator('#hw-direction-status')).toHaveAttribute('data-direction', 'rtl');

    expect(problems).toEqual([]);
  });

  test('filters the selector by script and switches to a verified handwriting family', async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');

    /* Urdu: only Arabic-script families remain, and the default Latin family is
     * replaced automatically instead of leaving the page in a printed fallback. */
    await page.locator('#hw-text').fill('یہ اردو میں لکھا ہوا ایک نمونہ ہے۔');
    await expect(page.locator('#hw-font-status')).toContainText('Noto Nastaliq Urdu', { timeout: 20000 });
    await expect(page.locator('#hw-font-grid [data-font="Caveat"]')).toHaveCount(0);
    await expect(page.locator('#hw-font-grid [data-font="Noto Nastaliq Urdu"]')).toHaveCount(1);
    await expect(page.locator('#hw-font-filter-note')).toContainText('Urdu');
    const urduCount = await page.locator('#hw-font-grid [data-font]').count();
    expect(urduCount).toBeGreaterThan(2);
    expect(urduCount).toBeLessThan(122);

    /* Chinese: Japanese families are valid for kanji, but a Chinese-only
     * selection must still be present and the Latin catalogue must be gone. */
    await page.locator('#hw-text').fill('这是一个中文手写测试。');
    await expect(page.locator('#hw-font-status')).toContainText('Ma Shan Zheng', { timeout: 25000 });
    await expect(page.locator('#hw-font-grid [data-font="Caveat"]')).toHaveCount(0);
    await expect(page.locator('#hw-font-grid [data-font="Ma Shan Zheng"]')).toHaveCount(1);

    /* Punjabi has no verified handwriting family. The tool must say so instead
     * of presenting a printed Gurmukhi face as handwriting. */
    await page.locator('#hw-text').fill('ਇਹ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖਿਆ ਇੱਕ ਨਮੂਨਾ ਹੈ।');
    await expect(page.locator('#hw-script-warning')).toContainText('No verified handwriting font yet', { timeout: 15000 });
    await expect(page.locator('#hw-script-warning')).toContainText('Punjabi');
    await expect(page.locator('#hw-font-filter-note')).toContainText('Punjabi');

    expect(problems).toEqual([]);
  });

  test('loads a local font upload and removes it without uploading', async ({ page }) => {
    const problems = watchErrors(page);
    const fontPath = 'C:\\Windows\\Fonts\\arial.ttf';
    test.skip(!fs.existsSync(fontPath), 'Arial TTF is not available on this machine');

    await page.goto('/media-and-motion/text-to-handwriting/');
    await page.locator('#hw-text').fill('Custom font preview sentence for the uploaded handwriting test.');
    await page.setInputFiles('#hw-font-file', fontPath);

    await expect(page.locator('#hw-font-upload-status')).toContainText('loaded from this tab', { timeout: 15000 });
    await expect(page.locator('#hw-font-grid [data-custom-font="true"]')).toHaveCount(1);
    await expect(page.locator('#hw-font-remove')).toBeVisible();
    await expect(page.locator('#hw-font-status')).toContainText(/arial/i);

    const size = await page.locator('#hw-canvas').evaluate((el) => ({ width: el.width, height: el.height }));
    expect(size.width).toBeGreaterThan(1000);
    expect(size.height).toBeGreaterThan(1000);

    /* A Latin-only upload cannot cover Chinese; the tool must warn and suggest
     * a covering handwriting family instead of showing blank boxes. */
    await page.locator('#hw-text').fill('这是一个中文手写测试。');
    await expect(page.locator('#hw-script-warning')).toBeVisible();
    await expect(page.locator('#hw-script-warning')).toContainText('Font coverage');
    await expect(page.locator('#hw-script-warning')).toContainText('Ma Shan Zheng');

    /* The uploaded font must also reach the PDF export. */
    await page.locator('#hw-text').fill('Custom font PDF export sentence.');
    const pdf = await downloadSize(page, '#hw-export-pdf', 120000);
    expect(pdf.name).toMatch(/\.pdf$/i);
    expect(pdf.size).toBeGreaterThan(10000);

    await page.locator('#hw-font-remove').click();
    await expect(page.locator('#hw-font-grid [data-custom-font="true"]')).toHaveCount(0);
    await expect(page.locator('#hw-font-remove')).toBeHidden();
    expect(problems).toEqual([]);
  });

  test('exports a right-to-left Urdu document to PDF', async ({ page }) => {
    test.setTimeout(120000);
    const problems = watchErrors(page);
    await page.goto('/media-and-motion/text-to-handwriting/');
    await page.locator('#hw-text').fill('یہ اردو میں لکھا ہوا ایک نمونہ ہے۔ ہم دیکھتے ہیں کہ متن دائیں سے شروع ہوتا ہے اور صفحے کے کنارے پر نہیں جاتا۔');
    await expect(page.locator('#hw-direction-status')).toHaveAttribute('data-direction', 'rtl');

    const pdf = await downloadSize(page, '#hw-export-pdf', 120000);
    expect(pdf.name).toMatch(/\.pdf$/i);
    expect(pdf.size).toBeGreaterThan(10000);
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
