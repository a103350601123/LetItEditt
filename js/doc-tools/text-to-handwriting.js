import {
  $, $$, escapeHtml, debounce, toast, downloadBlob, safeFileName, clamp,
  readAsText, parseDocx, extractPdfTextPreservingLines, pdfFromCanvasPages,
  canvasToBlob, loadGoogleFont, observeFontPreview, timestampSlug, formatBytes
} from './common.js';
import { HANDWRITING_FONTS, HANDWRITING_CATEGORIES, detectScripts } from './handwriting-fonts.js';
import { PAPER_DESIGNS, getPaper } from './paper.js';

const PAGE_SIZES = {
  a4: { width: 1240, height: 1754, widthPt: 595.28, heightPt: 841.89, label: 'A4' },
  letter: { width: 1275, height: 1650, widthPt: 612, heightPt: 792, label: 'US Letter' }
};

const els = {
  text: $('#hw-text'),
  sample: $('#hw-sample'),
  clear: $('#hw-clear'),
  file: $('#hw-file'),
  dropzone: $('#hw-dropzone'),
  importStatus: $('#hw-import-status'),
  charCount: $('#hw-char-count'),
  scriptWarning: $('#hw-script-warning'),
  fontSearch: $('#hw-font-search'),
  fontCategory: $('#hw-font-category'),
  fontGrid: $('#hw-font-grid'),
  fontCount: $('#hw-font-count'),
  fontStatus: $('#hw-font-status'),
  paperGrid: $('#hw-paper-grid'),
  paperCount: $('#hw-paper-count'),
  fontSize: $('#hw-font-size'),
  fontSizeValue: $('#hw-font-size-value'),
  lineHeight: $('#hw-line-height'),
  lineHeightValue: $('#hw-line-height-value'),
  letterSpacing: $('#hw-letter-spacing'),
  letterSpacingValue: $('#hw-letter-spacing-value'),
  wordSpacing: $('#hw-word-spacing'),
  wordSpacingValue: $('#hw-word-spacing-value'),
  margin: $('#hw-margin'),
  marginValue: $('#hw-margin-value'),
  pen: $('#hw-pen'),
  penValue: $('#hw-pen-value'),
  ink: $('#hw-ink'),
  pageSize: $('#hw-page-size'),
  variation: $('#hw-variation'),
  alignButtons: $$('[data-hw-align]'),
  previewCanvas: $('#hw-canvas'),
  previewScroll: $('#hw-preview-scroll'),
  pageLabel: $('#hw-page-label'),
  prev: $('#hw-prev'),
  next: $('#hw-next'),
  zoomOut: $('#hw-zoom-out'),
  zoomIn: $('#hw-zoom-in'),
  zoomLabel: $('#hw-zoom-label'),
  fitWidth: $('#hw-fit-width'),
  fitPage: $('#hw-fit-page'),
  exportPdf: $('#hw-export-pdf'),
  exportPdfTop: $('#hw-export-pdf-top'),
  exportPng: $('#hw-export-png'),
  editAgain: $('#hw-edit-again'),
  progress: $('#hw-progress'),
  tabWrite: $('#hw-tab-write'),
  tabPreview: $('#hw-tab-preview'),
  editorPanel: $('#hw-editor-panel'),
  previewPanel: $('#hw-preview-panel'),
  paperName: $('#hw-paper-name'),
  pageCount: $('#hw-page-count'),
  pageStrip: $('#hw-page-strip'),
  previewMeta: $('#hw-preview-meta')
};

const state = {
  text: '',
  font: 'Caveat',
  fontLoaded: false,
  fontSize: 34,
  lineHeight: 1.8,
  letterSpacing: 0,
  wordSpacing: 0,
  margin: 90,
  penThickness: 0.45,
  ink: '#1f2937',
  inkTouched: false,
  paper: 'ruled',
  pageSize: 'a4',
  align: 'left',
  variation: true,
  zoom: 1,
  fitMode: 'width',
  pageIndex: 0,
  pages: [],
  renderedPageCount: -1,
  fontCategory: 'All',
  fontSearch: '',
  rendering: false,
  pendingRender: false,
  mobileTab: 'write'
};

const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d');

function pageSize() {
  return PAGE_SIZES[state.pageSize] || PAGE_SIZES.a4;
}

function baseLineHeight() {
  return state.fontSize * state.lineHeight;
}

function layoutForPage(pageIndex = 0, totalPages = 1) {
  const size = pageSize();
  const paper = getPaper(state.paper);
  return paper.layout(size.width, size.height, {
    lineHeight: baseLineHeight(),
    margin: state.margin,
    pageIndex,
    totalPages
  });
}

function effectiveInk() {
  const paper = getPaper(state.paper);
  if (paper.dark && !state.inkTouched) return '#f8fafc';
  return state.ink;
}

function isRtl(text) {
  return /[\u0590-\u05ff\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(text);
}

function isComplex(text) {
  return detectScripts(text).length > 0;
}

function fontStack(family = state.font) {
  return `"${family}", "Segoe Script", "Comic Sans MS", cursive`;
}

function measureLine(ctx, text) {
  if (!text) return 0;
  if (isComplex(text) || (!state.letterSpacing && !state.wordSpacing)) {
    return ctx.measureText(text).width;
  }
  const words = text.split(' ');
  let width = 0;
  words.forEach((word, index) => {
    let wordWidth = 0;
    if (state.letterSpacing) {
      for (const char of word) wordWidth += ctx.measureText(char).width + state.letterSpacing;
      if (word.length) wordWidth -= state.letterSpacing;
    } else {
      wordWidth = ctx.measureText(word).width;
    }
    width += wordWidth;
    if (index < words.length - 1) width += ctx.measureText(' ').width + state.wordSpacing;
  });
  return width;
}

function wrapParagraph(ctx, paragraph, maxWidth) {
  const lines = [];
  if (!paragraph.trim()) {
    lines.push('');
    return lines;
  }
  const words = paragraph.split(/\s+/).filter(Boolean);
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (measureLine(ctx, test) <= maxWidth || !line) {
      if (!line && measureLine(ctx, word) > maxWidth) {
        /* Break a single long token by characters so it cannot run off-page. */
        let chunk = '';
        for (const char of word) {
          if (measureLine(ctx, chunk + char) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        line = chunk;
      } else {
        line = test;
      }
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function buildLines() {
  const layout = layoutForPage();
  const width = Math.max(40, layout.right - layout.left);
  measureCtx.font = `${state.fontSize}px ${fontStack()}`;
  measureCtx.direction = isRtl(state.text) ? 'rtl' : 'ltr';
  const paragraphs = state.text.replace(/\r\n?/g, '\n').split('\n');
  const lines = [];
  for (const paragraph of paragraphs) {
    const wrapped = wrapParagraph(measureCtx, paragraph, width);
    for (const line of wrapped) lines.push(line);
  }
  return { lines, layout };
}

function paginate() {
  const { lines, layout } = buildLines();
  const lineHeight = layout.lineHeight || baseLineHeight();
  const available = Math.max(lineHeight, layout.bottom - layout.top);
  const perPage = Math.max(1, Math.floor(available / lineHeight));
  const pages = [];
  for (let index = 0; index < lines.length; index += perPage) {
    pages.push(lines.slice(index, index + perPage));
  }
  if (!pages.length) pages.push(['']);
  return { pages, layout, perPage, lineHeight };
}

function drawLineText(ctx, text, x, baseline, maxWidth) {
  if (!text) return;
  const ink = effectiveInk();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0, state.penThickness);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const complex = isComplex(text);
  const rtl = isRtl(text);
  ctx.direction = rtl ? 'rtl' : 'ltr';

  const paint = (value, drawX) => {
    ctx.fillText(value, drawX, baseline);
    if (state.penThickness > 0) ctx.strokeText(value, drawX, baseline);
  };

  if (complex || (!state.letterSpacing && !state.wordSpacing)) {
    paint(text, x);
    return;
  }

  const words = text.split(' ');
  let cursor = x;
  const spaceWidth = ctx.measureText(' ').width;
  words.forEach((word, wordIndex) => {
    if (state.letterSpacing) {
      for (const char of word) {
        paint(char, cursor);
        cursor += ctx.measureText(char).width + state.letterSpacing;
      }
    } else {
      paint(word, cursor);
      cursor += ctx.measureText(word).width;
    }
    if (wordIndex < words.length - 1) cursor += spaceWidth + state.wordSpacing;
  });
}

function drawPage(canvas, pageIndex, totalPages) {
  const size = pageSize();
  const paper = getPaper(state.paper);
  const layout = layoutForPage(pageIndex, totalPages);
  const lines = state.pages[pageIndex] || [];
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size.width, size.height);
  paper.draw(ctx, size.width, size.height, {
    lineHeight: layout.lineHeight || baseLineHeight(),
    margin: state.margin,
    pageIndex,
    totalPages
  });
  ctx.font = `${state.fontSize}px ${fontStack()}`;
  ctx.textBaseline = 'alphabetic';
  const lineHeight = layout.lineHeight || baseLineHeight();
  const maxWidth = layout.right - layout.left;
  const rtl = isRtl(state.text);
  ctx.direction = rtl ? 'rtl' : 'ltr';
  lines.forEach((line, index) => {
    if (!line) return;
    /* The first ruled line is drawn at top + lineHeight, so the first
     * baseline sits exactly on it. Every following baseline lands on the next
     * printed rule, which keeps pen and paper in the same rhythm. */
    const baseline = layout.top + lineHeight * (index + 1);
    let width = measureLine(ctx, line);
    let x = layout.left;
    if (state.align === 'center') x = layout.left + Math.max(0, (maxWidth - width) / 2);
    else if (state.align === 'right') x = layout.left + Math.max(0, maxWidth - width);
    ctx.save();
    if (state.variation) {
      const seed = (index + 1) * 9301 + pageIndex * 49297 + 233280;
      const jitterX = ((seed % 17) / 17 - 0.5) * 1.6;
      const jitterY = ((seed % 13) / 13 - 0.5) * 1.2;
      const angle = ((seed % 11) / 11 - 0.5) * 0.0035;
      ctx.translate(jitterX, jitterY);
      ctx.rotate(angle);
    }
    drawLineText(ctx, line, x, baseline, maxWidth);
    ctx.restore();
  });
  return canvas;
}

function updatePreviewMeta() {
  if (!els.previewMeta) return;
  const paper = getPaper(state.paper);
  els.previewMeta.textContent = `${paper.name} · ${pageSize().label} · ${state.font} · ${state.fontSize}px`;
}

function renderPageStrip() {
  const strip = els.pageStrip;
  if (!strip) return;
  const total = state.pages.length || 1;
  if (total <= 1) {
    strip.hidden = true;
    strip.innerHTML = '';
    state.renderedPageCount = total;
    return;
  }
  strip.hidden = false;
  if (state.renderedPageCount !== total) {
    strip.innerHTML = Array.from({ length: total }, (_, index) => (
      `<button class="hw-page-btn" type="button" data-page="${index}">${index + 1}</button>`
    )).join('');
    state.renderedPageCount = total;
  }
  $$('[data-page]', strip).forEach((button) => {
    const current = Number(button.dataset.page) === state.pageIndex;
    button.setAttribute('aria-current', current ? 'true' : 'false');
  });
}

function renderPreviewNow() {
  if (!els.previewCanvas) return;
  const { pages } = paginate();
  state.pages = pages;
  state.pageIndex = clamp(state.pageIndex, 0, pages.length - 1);
  drawPage(els.previewCanvas, state.pageIndex, pages.length);
  updatePageNav();
  updatePreviewMeta();
  updateZoom();
  if (els.pageCount) els.pageCount.textContent = `${pages.length} page${pages.length === 1 ? '' : 's'}`;
}

const scheduleRender = debounce(() => {
  if (state.rendering) { state.pendingRender = true; return; }
  state.rendering = true;
  try {
    renderPreviewNow();
  } finally {
    state.rendering = false;
    if (state.pendingRender) {
      state.pendingRender = false;
      scheduleRender();
    }
  }
}, 140);

function updatePageNav() {
  const total = state.pages.length || 1;
  if (els.pageLabel) els.pageLabel.textContent = `Page ${state.pageIndex + 1} of ${total}`;
  if (els.prev) els.prev.disabled = state.pageIndex <= 0;
  if (els.next) els.next.disabled = state.pageIndex >= total - 1;
  if (els.previewCanvas) {
    els.previewCanvas.setAttribute('aria-label', `Handwriting page preview, page ${state.pageIndex + 1} of ${total}`);
  }
  renderPageStrip();
}

function previewMetrics() {
  const scroll = els.previewScroll;
  if (!scroll) return null;
  const style = getComputedStyle(scroll);
  const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
  const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  return {
    width: Math.max(0, scroll.clientWidth - padX),
    height: Math.max(0, scroll.clientHeight - padY)
  };
}

function basePreviewWidth() {
  const metrics = previewMetrics();
  if (!metrics || metrics.width < 80) return 0;
  const size = pageSize();
  let width = metrics.width;
  if (state.fitMode === 'page' && metrics.height > 80) {
    width = Math.min(width, metrics.height * (size.width / size.height));
  }
  return Math.floor(width);
}

function updateFitButtons() {
  if (els.fitWidth) els.fitWidth.setAttribute('aria-pressed', String(state.fitMode === 'width'));
  if (els.fitPage) els.fitPage.setAttribute('aria-pressed', String(state.fitMode === 'page'));
}

function updateZoom() {
  if (!els.previewCanvas) return;
  const base = basePreviewWidth();
  if (base > 0) {
    els.previewCanvas.style.width = `${Math.max(80, Math.round(base * state.zoom))}px`;
    els.previewCanvas.style.maxWidth = 'none';
    els.previewCanvas.style.height = 'auto';
  }
  els.previewScroll?.classList.toggle('is-zoomed', state.zoom > 1.001);
  if (els.zoomLabel) els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  updateFitButtons();
}

function setFitMode(mode) {
  state.fitMode = mode === 'page' ? 'page' : 'width';
  state.zoom = 1;
  updateZoom();
}

function setZoom(value) {
  state.zoom = clamp(value, 0.5, 2.5);
  updateZoom();
}

function updateRangeLabels() {
  if (els.fontSizeValue) els.fontSizeValue.textContent = `${state.fontSize}px`;
  if (els.lineHeightValue) els.lineHeightValue.textContent = `${state.lineHeight.toFixed(2)}×`;
  if (els.letterSpacingValue) els.letterSpacingValue.textContent = `${state.letterSpacing.toFixed(1)}px`;
  if (els.wordSpacingValue) els.wordSpacingValue.textContent = `${state.wordSpacing.toFixed(1)}px`;
  if (els.marginValue) els.marginValue.textContent = `${state.margin}px`;
  if (els.penValue) els.penValue.textContent = state.penThickness.toFixed(2);
}

function updateCounts() {
  if (els.charCount) {
    const words = state.text.trim() ? state.text.trim().split(/\s+/).length : 0;
    els.charCount.textContent = `${state.text.length.toLocaleString()} characters · ${words.toLocaleString()} words`;
  }
  if (els.scriptWarning) {
    const scripts = detectScripts(state.text);
    if (scripts.length) {
      els.scriptWarning.hidden = false;
      els.scriptWarning.innerHTML = `<span aria-hidden="true">ⓘ</span><span>Your text contains ${escapeHtml(scripts.join(', '))}. The Latin handwriting fonts in this catalogue cannot shape that script correctly; the browser will fall back to a system font. Use a font that covers the script, or paste Latin text.</span>`;
    } else {
      els.scriptWarning.hidden = true;
    }
  }
}

function updateFontStatus(message, kind = '') {
  if (!els.fontStatus) return;
  els.fontStatus.textContent = message;
  els.fontStatus.className = `doc-hint${kind === 'error' ? ' doc-notice-danger' : kind === 'warn' ? ' doc-notice-warn' : ''}`;
}

async function selectFont(name, { announce = true } = {}) {
  state.font = name;
  updatePreviewMeta();
  updateFontStatus(`Loading ${name}…`);
  const ok = await loadGoogleFont(name);
  state.fontLoaded = ok;
  if (ok) updateFontStatus(`${name} loaded. It will be embedded in the PDF as rendered pixels.`);
  else updateFontStatus(`${name} could not be loaded. The preview uses a cursive fallback; check your connection and try again.`, 'error');
  $$('[data-font]', els.fontGrid).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.font === name));
  });
  const selected = HANDWRITING_FONTS.find((font) => font.name === name);
  if (els.fontStatus && selected) {
    els.fontStatus.dataset.category = selected.category;
  }
  scheduleRender();
  if (announce && !ok) toast(`${name} did not load; a fallback is shown.`, 'error');
}

function buildFontGrid() {
  if (!els.fontGrid) return;
  const category = state.fontCategory;
  const needle = state.fontSearch.trim().toLowerCase();
  const fonts = HANDWRITING_FONTS.filter((font) => {
    if (category !== 'All' && font.category !== category) return false;
    if (needle && !font.name.toLowerCase().includes(needle) && !font.category.toLowerCase().includes(needle)) return false;
    return true;
  });
  els.fontGrid.innerHTML = fonts.map((font) => `
    <button class="hw-font-option" type="button" data-font="${escapeHtml(font.name)}" aria-pressed="${font.name === state.font}">
      <span style="font-family:'${escapeHtml(font.name)}', cursive" data-font-preview="${escapeHtml(font.name)}">Handwriting</span>
      <small>${escapeHtml(font.category)}</small>
    </button>`).join('');
  if (els.fontCount) els.fontCount.textContent = `${HANDWRITING_FONTS.length} fonts`;
  $$('[data-font]', els.fontGrid).forEach((button) => {
    button.addEventListener('click', () => selectFont(button.dataset.font));
    const preview = button.querySelector('[data-font-preview]');
    if (preview) observeFontPreview(preview, button.dataset.font, 'Handwriting');
  });
  if (!fonts.length) {
    els.fontGrid.innerHTML = '<p class="doc-hint">No handwriting font matches that search.</p>';
  }
}

function buildCategoryChips() {
  const select = els.fontCategory;
  if (!select) return;
  select.innerHTML = HANDWRITING_CATEGORIES.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
  select.value = state.fontCategory;
  select.addEventListener('change', () => {
    state.fontCategory = select.value;
    buildFontGrid();
  });
}

function buildPaperGrid() {
  if (!els.paperGrid) return;
  els.paperGrid.innerHTML = PAPER_DESIGNS.map((paper) => `
    <button class="hw-paper-option" type="button" data-paper="${paper.id}" aria-pressed="${paper.id === state.paper}">
      <span class="hw-paper-swatch"><canvas width="120" height="160" data-paper-swatch="${paper.id}"></canvas></span>
      <small>${escapeHtml(paper.name)}</small>
    </button>`).join('');
  if (els.paperCount) els.paperCount.textContent = `${PAPER_DESIGNS.length} designs`;
  $$('[data-paper]', els.paperGrid).forEach((button) => {
    const swatch = button.querySelector('canvas');
    const paper = getPaper(button.dataset.paper);
    if (swatch) {
      const ctx = swatch.getContext('2d');
      paper.draw(ctx, swatch.width, swatch.height, {
        lineHeight: 20,
        margin: 12,
        pageIndex: 0,
        totalPages: 1
      });
    }
    button.addEventListener('click', () => {
      state.paper = button.dataset.paper;
      const selected = getPaper(state.paper);
      if (els.paperName) els.paperName.textContent = selected.name;
      updatePreviewMeta();
      if (selected.dark && !state.inkTouched) {
        state.ink = '#f8fafc';
        if (els.ink) els.ink.value = state.ink;
        toast('Blueprint paper selected. Ink switched to light so the text stays readable.', 'info');
      }
      $$('[data-paper]', els.paperGrid).forEach((item) => item.setAttribute('aria-pressed', String(item.dataset.paper === state.paper)));
      scheduleRender();
    });
  });
}

function isMobileLayout() {
  /* Phones and tablets share the Write/Preview workspace. The two-column
   * desktop layout returns at 1000 px, where both panels have enough room. */
  return window.matchMedia('(max-width: 999px)').matches;
}

function switchMobileTab(tab) {
  state.mobileTab = tab;
  const mobile = isMobileLayout();
  if (els.tabWrite) els.tabWrite.setAttribute('aria-selected', String(tab === 'write'));
  if (els.tabPreview) els.tabPreview.setAttribute('aria-selected', String(tab === 'preview'));
  if (els.editorPanel) els.editorPanel.classList.toggle('is-mobile-hidden', mobile && tab !== 'write');
  if (els.previewPanel) els.previewPanel.classList.toggle('is-mobile-active', mobile && tab === 'preview');
  /* The preview panel is display:none while the Write tab is active, so its
   * measured width is zero. Re-fit on the next frame after it becomes visible
   * instead of leaving the canvas at a stale desktop size. */
  if (mobile && tab === 'preview') requestAnimationFrame(() => renderPreviewNow());
}

function setText(text, { importedName = '' } = {}) {
  state.text = text;
  if (els.text) els.text.value = text;
  state.pageIndex = 0;
  updateCounts();
  scheduleRender();
  if (importedName) updateFontStatus(`Loaded ${importedName}.`);
}

function setImportStatus(message, kind = 'info') {
  if (!els.importStatus) return;
  els.importStatus.hidden = false;
  els.importStatus.className = `doc-notice${kind === 'warn' ? ' doc-notice-warn' : kind === 'error' ? ' doc-notice-danger' : kind === 'success' ? ' doc-notice-success' : ''}`;
  els.importStatus.innerHTML = `<span aria-hidden="true">${kind === 'error' ? '⚠' : kind === 'success' ? '✓' : 'ⓘ'}</span><span>${escapeHtml(message)}</span>`;
}

async function handleFile(file) {
  if (!file) return;
  const name = file.name || 'file';
  const ext = name.toLowerCase().split('.').pop();
  if (file.size > 30 * 1024 * 1024) {
    setImportStatus(`“${name}” is ${formatBytes(file.size)}. Files over 30 MB are not loaded.`, 'error');
    return;
  }
  try {
    if (ext === 'txt' || ext === 'md' || file.type.startsWith('text/')) {
      const text = await readAsText(file);
      setText(text, { importedName: name });
      setImportStatus(`Imported ${name}. Line breaks were preserved.`, 'success');
    } else if (ext === 'docx') {
      setImportStatus('Reading the Word document…');
      const parsed = await parseDocx(file);
      if (!parsed.text.trim()) throw new Error('The Word document contains no readable text.');
      setText(parsed.text, { importedName: name });
      setImportStatus(`Imported ${name}. Headings, paragraphs and list items were converted to editable text.`, 'success');
    } else if (ext === 'pdf') {
      setImportStatus('Reading the PDF text layer…');
      const extracted = await extractPdfTextPreservingLines(file);
      if (extracted.characters < 10) {
        setImportStatus('No selectable text was found. This PDF is probably scanned or image-only, so it needs OCR first. Nothing was replaced, and your existing text is unchanged.', 'warn');
        return;
      }
      setText(extracted.text, { importedName: name });
      setImportStatus(`Imported ${name}: ${extracted.numPages} page(s), ${extracted.characters.toLocaleString()} characters. Scanned pages may be incomplete.`, 'success');
    } else if (ext === 'doc') {
      setImportStatus('Legacy .doc files are not parsed in the browser. Save as .docx or paste the text.', 'warn');
    } else {
      setImportStatus(`“${name}” is not supported. Use TXT, DOCX or a text-based PDF.`, 'error');
    }
  } catch (error) {
    setImportStatus(error.message || 'The file could not be read.', 'error');
  }
}

async function exportPdf() {
  if (!state.text.trim()) { toast('Add some text before exporting.', 'error'); return; }
  /* Measure and draw with the same real font the preview uses. If the request
   * is still in flight, wait for it instead of silently exporting a fallback. */
  try {
    if (state.fontLoaded && document.fonts?.load) {
      await document.fonts.load(`${state.fontSize}px "${state.font}"`, state.text.slice(0, 80) || 'Aa Bb Cc');
      await document.fonts.ready;
    }
  } catch { /* A failed font request already falls back honestly in drawPage. */ }
  const { pages } = paginate();
  if (pages.length > 60) {
    toast(`This document would be ${pages.length} pages. Reduce the text, increase the page size, or use a smaller font before exporting.`, 'error');
    return;
  }
  if (els.exportPdf) els.exportPdf.disabled = true;
  if (els.exportPdfTop) els.exportPdfTop.disabled = true;
  if (els.progress) els.progress.hidden = false;
  const size = pageSize();
  const canvases = [];
  try {
    for (let index = 0; index < pages.length; index += 1) {
      const canvas = document.createElement('canvas');
      state.pages = pages;
      drawPage(canvas, index, pages.length);
      canvases.push(canvas);
      const percent = Math.round(((index + 1) / pages.length) * 80);
      const fill = els.progress?.querySelector('.doc-progress-fill');
      const label = els.progress?.querySelector('.doc-progress-label span:last-child');
      if (fill) fill.style.width = `${percent}%`;
      if (label) label.textContent = `Rendering page ${index + 1} of ${pages.length}`;
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    const fill = els.progress?.querySelector('.doc-progress-fill');
    const label = els.progress?.querySelector('.doc-progress-label span:last-child');
    if (fill) fill.style.width = '90%';
    if (label) label.textContent = 'Writing the PDF…';
    const bytes = await pdfFromCanvasPages(canvases, {
      widthPt: size.widthPt,
      heightPt: size.heightPt,
      title: 'Handwritten notes',
      author: 'LetitEdit'
    });
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `letitedit-handwriting-${timestampSlug()}.pdf`);
    if (fill) fill.style.width = '100%';
    if (label) label.textContent = 'Done';
    toast(`PDF downloaded: ${pages.length} page${pages.length === 1 ? '' : 's'}, ${size.label}.`, 'success');
  } catch (error) {
    toast(error.message || 'The PDF could not be created.', 'error');
  } finally {
    if (els.exportPdf) els.exportPdf.disabled = false;
    if (els.exportPdfTop) els.exportPdfTop.disabled = false;
    setTimeout(() => { if (els.progress) els.progress.hidden = true; }, 900);
  }
}

async function exportPng() {
  if (!state.pages.length) renderPreviewNow();
  const canvas = document.createElement('canvas');
  drawPage(canvas, state.pageIndex, state.pages.length);
  const blob = await canvasToBlob(canvas, 'image/png');
  downloadBlob(blob, `letitedit-handwriting-page-${state.pageIndex + 1}-${timestampSlug()}.png`);
  toast('Current page PNG downloaded.', 'success');
}

function bindControls() {
  els.text?.addEventListener('input', () => {
    state.text = els.text.value;
    state.pageIndex = 0;
    updateCounts();
    scheduleRender();
  });

  els.fontSearch?.addEventListener('input', debounce(() => {
    state.fontSearch = els.fontSearch.value;
    buildFontGrid();
  }, 160));

  const bindRange = (element, key, transform = Number, after) => {
    if (!element) return;
    element.addEventListener('input', () => {
      state[key] = transform(element.value);
      updateRangeLabels();
      after?.();
      scheduleRender();
    });
  };
  bindRange(els.fontSize, 'fontSize', Number, updatePreviewMeta);
  bindRange(els.lineHeight, 'lineHeight', Number);
  bindRange(els.letterSpacing, 'letterSpacing', Number);
  bindRange(els.wordSpacing, 'wordSpacing', Number);
  bindRange(els.margin, 'margin', Number);
  bindRange(els.pen, 'penThickness', Number);

  els.ink?.addEventListener('input', () => {
    state.ink = els.ink.value;
    state.inkTouched = true;
    scheduleRender();
  });
  els.pageSize?.addEventListener('change', () => {
    state.pageSize = els.pageSize.value;
    state.pageIndex = 0;
    updatePreviewMeta();
    updateZoom();
    scheduleRender();
  });
  els.variation?.addEventListener('change', () => {
    state.variation = els.variation.checked;
    scheduleRender();
  });
  els.alignButtons?.forEach((button) => {
    button.addEventListener('click', () => {
      state.align = button.dataset.hwAlign;
      els.alignButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      scheduleRender();
    });
  });
  els.prev?.addEventListener('click', () => {
    state.pageIndex = Math.max(0, state.pageIndex - 1);
    renderPreviewNow();
  });
  els.next?.addEventListener('click', () => {
    state.pageIndex = Math.min(state.pages.length - 1, state.pageIndex + 1);
    renderPreviewNow();
  });
  els.pageStrip?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    state.pageIndex = clamp(Number(button.dataset.page), 0, state.pages.length - 1);
    renderPreviewNow();
  });
  els.zoomOut?.addEventListener('click', () => setZoom(state.zoom - 0.25));
  els.zoomIn?.addEventListener('click', () => setZoom(state.zoom + 0.25));
  els.fitWidth?.addEventListener('click', () => setFitMode('width'));
  els.fitPage?.addEventListener('click', () => setFitMode('page'));
  els.exportPdf?.addEventListener('click', exportPdf);
  els.exportPdfTop?.addEventListener('click', exportPdf);
  els.exportPng?.addEventListener('click', exportPng);
  els.sample?.addEventListener('click', () => {
    setText(`Dear diary,

Today I want to remember the small things: the sound of rain on the window, a warm cup of tea, and the quiet hour before everyone wakes up.

Handwriting makes a page feel personal. Try changing the pen, the paper and the spacing until the notes look the way you imagine them.`);
    toast('Sample notes loaded.', 'success');
  });
  els.clear?.addEventListener('click', () => {
    setText('');
    if (els.importStatus) els.importStatus.hidden = true;
    toast('The page was cleared.');
  });
  els.file?.addEventListener('change', () => {
    handleFile(els.file.files?.[0]);
    els.file.value = '';
  });
  if (els.dropzone) {
    els.dropzone.addEventListener('click', () => els.file?.click());
    els.dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); els.file?.click(); }
    });
    els.dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      els.dropzone.classList.add('is-dragover');
    });
    els.dropzone.addEventListener('dragleave', () => els.dropzone.classList.remove('is-dragover'));
    els.dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      els.dropzone.classList.remove('is-dragover');
      const file = event.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  }
  els.tabWrite?.addEventListener('click', () => switchMobileTab('write'));
  els.tabPreview?.addEventListener('click', () => switchMobileTab('preview'));
  els.editAgain?.addEventListener('click', () => switchMobileTab('write'));

  let wasMobile = isMobileLayout();
  window.addEventListener('resize', debounce(() => {
    const mobile = isMobileLayout();
    if (mobile !== wasMobile) {
      wasMobile = mobile;
      state.fitMode = 'width';
      state.zoom = 1;
      switchMobileTab(mobile ? state.mobileTab : 'write');
    } else if (state.zoom === 1) {
      updateZoom();
    }
  }, 150));

  if ('ResizeObserver' in window && els.previewScroll) {
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (state.zoom === 1) updateZoom();
      });
    });
    observer.observe(els.previewScroll);
  }

  /* The mobile export bar is fixed to the bottom of the screen, but only while
   * the preview workspace is actually on screen. Without this guard it would
   * float over the hero or the content below the tool after the user scrolls
   * away. */
  if ('IntersectionObserver' in window && els.previewPanel) {
    const exportObserver = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry) els.previewPanel.classList.toggle('is-preview-offscreen', !entry.isIntersecting);
    });
    exportObserver.observe(els.previewPanel);
  }
}

async function init() {
  if (!els.previewCanvas) return;
  buildCategoryChips();
  buildFontGrid();
  buildPaperGrid();
  updateRangeLabels();
  updateZoom();
  bindControls();
  if (els.pageSize) els.pageSize.value = state.pageSize;
  if (els.ink) els.ink.value = state.ink;
  if (els.variation) els.variation.checked = state.variation;
  if (els.paperName) els.paperName.textContent = getPaper(state.paper).name;
  state.text = els.text?.value || '';
  updateCounts();
  updatePreviewMeta();
  switchMobileTab('write');
  await selectFont(state.font, { announce: false });
  renderPreviewNow();
  updateZoom();
}

init();
