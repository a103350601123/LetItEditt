import {
  $, $$, escapeHtml, debounce, toast, downloadBlob, safeFileName, clamp,
  readAsText, parseDocx, extractPdfTextPreservingLines, pdfFromCanvasPages,
  canvasToBlob, loadGoogleFont, observeFontPreview, timestampSlug, formatBytes
} from './common.js';
import {
  HANDWRITING_FONTS, HANDWRITING_CATEGORIES, detectScripts, detectDirection,
  detectArabicLanguage, detectChineseVariant, suggestedFontForText, findMissingGlyphs,
  clearCoverageCache, detectFontScripts, readFontCoverage, registerFontCoverage,
  clearFontCoverage, fontScripts, fontSupportsAny, fontSupportsScript,
  requiredScriptsForText, scriptLanguageLabel, SCRIPT_SAMPLES, SCRIPT_FALLBACK_FONTS,
  SCRIPT_HANDWRITING_SUPPORT, splitScriptRuns
} from './handwriting-fonts.js';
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
  directionStatus: $('#hw-direction-status'),
  fontSearch: $('#hw-font-search'),
  fontCategory: $('#hw-font-category'),
  fontGrid: $('#hw-font-grid'),
  fontCount: $('#hw-font-count'),
  fontFilterNote: $('#hw-font-filter-note'),
  fontStatus: $('#hw-font-status'),
  fontFile: $('#hw-font-file'),
  fontUploadStatus: $('#hw-font-upload-status'),
  fontRemove: $('#hw-font-remove'),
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
  fontTouched: false,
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
  alignTouched: false,
  direction: 'ltr',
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
  mobileTab: 'write',
  customFonts: [],
  coverage: null,
  scriptKey: '',
  companionFonts: []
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
    totalPages,
    rtl: documentRtl()
  });
}

function effectiveInk() {
  const paper = getPaper(state.paper);
  if (paper.dark && !state.inkTouched) return '#f8fafc';
  return state.ink;
}

function documentRtl() {
  return state.direction === 'rtl';
}

function isComplex(text) {
  return detectScripts(text).length > 0;
}

function safeFamily(family) {
  return String(family || '').replace(/["\\]/g, '').trim();
}

/* Handwriting families that should accompany the selected family for the
 * scripts in the current text. This is what keeps a mixed English + Arabic or
 * Arabic + Hindi paragraph in handwriting instead of dropping the second script
 * to a printed system font. */
function companionFamilies(text = state.text, selected = state.font) {
  const scripts = detectScripts(text);
  if (!scripts.length) return [];
  const selectedName = safeFamily(selected);
  const selectedEntry = HANDWRITING_FONTS.find((font) => font.name === selectedName)
    || customFontByName(selectedName)
    || { scripts: ['Latin'] };
  const needs = (script) => !fontSupportsScript(selectedEntry, script);
  const families = new Set();
  /* Two companions per script are enough for a reliable fallback. Loading the
   * whole list would pull several large CJK fonts into every page. */
  const add = (list, max = 2) => {
    for (const name of (list || []).slice(0, max)) {
      if (name !== selectedName) families.add(name);
    }
  };
  /* Urdu, Persian and Arabic share a script but prefer different handwriting
   * faces. Put the language-specific suggestion first so a fallback for an
   * unsupported selection still looks native to the reader. */
  if (scripts.includes('Arabic') && needs('Arabic')) {
    const language = detectArabicLanguage(text);
    add(SCRIPT_FALLBACK_FONTS[language] || SCRIPT_FALLBACK_FONTS.Arabic);
  }
  for (const script of scripts) {
    if (!needs(script)) continue;
    add(SCRIPT_FALLBACK_FONTS[script]);
  }
  /* A non-Latin selection can still contain English words. Add a Latin
   * handwriting companion so those words do not fall back to a printed face
   * when the selected family ships no Latin glyphs. */
  if (/[A-Za-z\u00c0-\u024f]/.test(text) && needs('Latin')) {
    add(SCRIPT_FALLBACK_FONTS.Latin, 2);
  }
  return [...families].filter((name) => HANDWRITING_FONTS.some((font) => font.name === name));
}

/* Build a per-document font stack. The selected family is first; the detected
 * scripts add handwriting companions and a broad system fallback guarantees
 * that a missing glyph is substituted rather than drawn as a blank box. */
function fontStack(family = state.font, text = state.text) {
  const selected = safeFamily(family) || 'Caveat';
  const fallbacks = new Set(companionFamilies(text, selected));
  for (const fallback of [
    'Segoe UI', 'Tahoma', 'Arial', 'Nirmala UI', 'Microsoft YaHei',
    'Malgun Gothic', 'Noto Sans', 'Segoe UI Symbol'
  ]) {
    fallbacks.add(fallback);
  }
  return `"${selected}", ${Array.from(fallbacks).map((name) => `"${safeFamily(name)}"`).join(', ')}, cursive, sans-serif`;
}

function fontEntryFor(name) {
  return HANDWRITING_FONTS.find((font) => font.name === name)
    || customFontByName(name)
    || { scripts: ['Latin'] };
}

/* Pick the family that should actually draw a run of one script. The selected
 * family wins when it really contains the script. Otherwise the verified
 * handwriting fallback for that script is used, so a mixed page keeps genuine
 * handwriting in every script instead of falling back to printed type. */
function runFamily(script, runText) {
  const selected = safeFamily(state.font) || 'Caveat';
  if (!script) return selected;
  if (fontSupportsScript(fontEntryFor(selected), script)) return selected;
  if (script === 'Arabic') {
    const language = detectArabicLanguage(runText);
    const preferred = SCRIPT_FALLBACK_FONTS[language];
    if (preferred?.length) return preferred[0];
  }
  return SCRIPT_FALLBACK_FONTS[script]?.[0] || selected;
}

/* A stack for one explicit run: the chosen handwriting family first, then only
 * system faces. Other handwriting families are left out on purpose so a missing
 * punctuation mark cannot drag the run into a different script's face. */
function runFontStack(family) {
  return `"${safeFamily(family)}", "Segoe UI", Tahoma, Arial, "Nirmala UI", "Microsoft YaHei", "Malgun Gothic", "Noto Sans", "Segoe UI Symbol", cursive, sans-serif`;
}

function scriptRuns(text) {
  return splitScriptRuns(text).map((run) => ({
    ...run,
    family: runFamily(run.script, run.text)
  }));
}

function measureRuns(ctx, runs) {
  const savedFont = ctx.font;
  const savedDirection = ctx.direction;
  let width = 0;
  for (const run of runs) {
    ctx.font = `${state.fontSize}px ${runFontStack(run.family)}`;
    ctx.direction = run.direction;
    width += ctx.measureText(run.text).width;
  }
  ctx.font = savedFont;
  ctx.direction = savedDirection;
  return width;
}

function measureLine(ctx, text) {
  if (!text) return 0;
  if (isComplex(text)) return measureRuns(ctx, scriptRuns(text));
  if (!state.letterSpacing && !state.wordSpacing) {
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
  measureCtx.direction = documentRtl() ? 'rtl' : 'ltr';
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

function directionForLine(line, fallback) {
  const direction = detectDirection(line);
  if (direction === 'neutral') return fallback ? 'rtl' : 'ltr';
  return direction;
}

function drawLineText(ctx, text, x, baseline) {
  if (!text) return;
  const ink = effectiveInk();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(0, state.penThickness);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const paint = (value, drawX) => {
    ctx.fillText(value, drawX, baseline);
    if (state.penThickness > 0) ctx.strokeText(value, drawX, baseline);
  };

  /* Mixed-script lines are painted one script run at a time with that run's own
   * handwriting family. A single fillText over the whole line lets the browser
   * resolve per-character fallback, which on a long-lived canvas can pick
   * different faces for neighbouring characters and overlap the runs. */
  const runs = scriptRuns(text);
  const selected = safeFamily(state.font) || 'Caveat';
  const needsExplicitRuns = runs.length > 1
    || (runs.length === 1 && runs[0].script && runs[0].family !== selected);
  if (needsExplicitRuns && runs.length) {
    drawScriptRuns(ctx, runs, x, baseline, ctx.direction === 'rtl');
    return;
  }

  /* The page already prepared the document stack and preserves it with
   * save()/restore() around each line, so the single-script path can paint
   * directly without rebuilding the stack. */
  const complex = isComplex(text);
  const rtl = ctx.direction === 'rtl';

  /* Complex scripts and every right-to-left line are painted as one string so
   * the browser can apply Unicode bidi reordering and Arabic/Indic shaping.
   * Splitting those lines into words or characters would break the joins. */
  if (complex || rtl || (!state.letterSpacing && !state.wordSpacing)) {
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

/* Draw each run with its own family and direction. The base direction decides
 * the visual order: a left-to-right line advances the cursor rightwards, a
 * right-to-left line anchors each run at its right edge and advances leftwards. */
function drawScriptRuns(ctx, runs, x, baseline, baseRtl) {
  ctx.textAlign = baseRtl ? 'right' : 'left';
  let cursor = x;
  for (const run of runs) {
    if (!run.text) continue;
    ctx.font = `${state.fontSize}px ${runFontStack(run.family)}`;
    ctx.direction = run.direction;
    const width = ctx.measureText(run.text).width;
    ctx.fillText(run.text, cursor, baseline);
    if (state.penThickness > 0) ctx.strokeText(run.text, cursor, baseline);
    cursor += baseRtl ? -width : width;
  }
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
    totalPages,
    rtl: documentRtl()
  });
  ctx.font = `${state.fontSize}px ${fontStack()}`;
  ctx.textBaseline = 'alphabetic';
  const lineHeight = layout.lineHeight || baseLineHeight();
  const maxWidth = Math.max(0, layout.right - layout.left);
  const docRtl = documentRtl();
  lines.forEach((line, index) => {
    if (!line) return;
    /* The first ruled line is drawn at top + lineHeight, so the first
     * baseline sits exactly on it. Every following baseline lands on the next
     * printed rule, which keeps pen and paper in the same rhythm. */
    const baseline = layout.top + lineHeight * (index + 1);
    const lineDir = directionForLine(line, docRtl);
    ctx.direction = lineDir;
    const width = measureLine(ctx, line);
    let boxLeft = layout.left;
    if (state.align === 'center') boxLeft = layout.left + Math.max(0, (maxWidth - width) / 2);
    else if (state.align === 'right') boxLeft = layout.left + Math.max(0, maxWidth - width);
    /* A right-to-left run is anchored at its right edge; a left-to-right run at
     * its left edge. This keeps the visual box inside the paper's text area
     * instead of letting RTL text grow off the left side of the page. */
    const anchorX = lineDir === 'rtl' ? boxLeft + width : boxLeft;
    ctx.textAlign = lineDir === 'rtl' ? 'right' : 'left';
    ctx.save();
    if (state.variation) {
      const seed = (index + 1) * 9301 + pageIndex * 49297 + 233280;
      const jitterX = ((seed % 17) / 17 - 0.5) * 1.6;
      const jitterY = ((seed % 13) / 13 - 0.5) * 1.2;
      const angle = ((seed % 11) / 11 - 0.5) * 0.0035;
      ctx.translate(jitterX, jitterY);
      ctx.rotate(angle);
    }
    drawLineText(ctx, line, anchorX, baseline);
    ctx.restore();
  });
  return canvas;
}

function updatePreviewMeta() {
  if (!els.previewMeta) return;
  const paper = getPaper(state.paper);
  const direction = state.direction === 'rtl' ? 'RTL' : 'LTR';
  const unsupported = detectScripts(state.text).filter((script) => SCRIPT_HANDWRITING_SUPPORT[script] === false);
  const fallback = unsupported.length ? ` · ${unsupported.map(scriptLanguageLabel).join(' / ')} fallback` : '';
  els.previewMeta.textContent = `${paper.name} · ${pageSize().label} · ${state.font} · ${state.fontSize}px · ${direction}${fallback}`;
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

function updateDirection() {
  const next = detectDirection(state.text) === 'rtl' ? 'rtl' : 'ltr';
  const changed = next !== state.direction;
  state.direction = next;

  if (changed && !state.alignTouched) {
    state.align = next === 'rtl' ? 'right' : 'left';
    els.alignButtons?.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.hwAlign === state.align));
    });
  }

  if (els.text) {
    const scripts = detectScripts(state.text);
    let lang = 'en';
    if (scripts.includes('Hebrew')) lang = 'he';
    else {
      const arabic = detectArabicLanguage(state.text);
      if (arabic === 'Urdu') lang = 'ur';
      else if (arabic === 'Persian') lang = 'fa';
      else if (arabic === 'Arabic') lang = 'ar';
    }
    els.text.dir = next;
    els.text.lang = lang;
  }

  if (els.directionStatus) {
    const scripts = detectScripts(state.text);
    const arabic = detectArabicLanguage(state.text);
    const detail = arabic && scripts.includes('Arabic') ? arabic : scripts[0] || '';
    const label = next === 'rtl' ? 'RTL' : 'LTR';
    els.directionStatus.textContent = detail ? `${label} · ${detail}` : label;
    els.directionStatus.dataset.direction = next;
  }
  return changed;
}

function coverageSample() {
  const scripts = detectScripts(state.text);
  const samples = scripts.map((script) => SCRIPT_SAMPLES[script] || '').filter(Boolean);
  const text = `${state.text.slice(0, 120)} ${samples.join(' ')}`.trim();
  return text || 'Aa Bb Cc 123';
}

function customFontByName(name) {
  return state.customFonts.find((font) => font.family === name) || null;
}

function updateCustomFontControls() {
  if (els.fontRemove) els.fontRemove.hidden = !customFontByName(state.font);
}

function updateFontButtons() {
  $$('[data-font]', els.fontGrid).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.font === state.font));
  });
}

function renderScriptWarning() {
  if (!els.scriptWarning) return;
  if (!state.text.trim()) {
    els.scriptWarning.hidden = true;
    els.scriptWarning.innerHTML = '';
    return;
  }
  const scripts = detectScripts(state.text);
  const unsupported = scripts.filter((script) => SCRIPT_HANDWRITING_SUPPORT[script] === false);
  const coverage = state.coverage;
  const missing = coverage?.missing || [];
  const parts = [];

  /* A script with no verified handwriting family is a real limitation. Say so
   * before the generic coverage note, and never call the system fallback
   * handwriting. */
  if (unsupported.length) {
    const labels = unsupported.map(scriptLanguageLabel).join(', ');
    parts.push(`<strong>No verified handwriting font yet:</strong> ${escapeHtml(labels)}. This text is drawn with a system fallback so it stays readable, but it is not genuine handwriting. The other supported scripts on the page still use their handwriting fonts.`);
  }

  /* A WOFF2 upload keeps its coverage unverified: Brotli is not available to
   * JavaScript, so the tool cannot promise which characters the file contains.
   * Say that plainly instead of pretending the check passed. */
  if (coverage?.unknown && customFontByName(state.font)) {
    parts.push('<strong>Coverage not verified:</strong> this WOFF2 font’s character map cannot be read in the browser. Any character the font lacks is drawn with a system fallback; check the preview before you export.');
  }

  if (missing.length) {
    const suggestion = suggestedFontForText(state.text);
    const canSuggest = suggestion && suggestion !== state.font && HANDWRITING_FONTS.some((font) => font.name === suggestion);
    const sample = missing.slice(0, 8).join(' ');
    const arabicLanguage = detectArabicLanguage(state.text);
    const scriptLabel = arabicLanguage && scripts.includes('Arabic')
      ? arabicLanguage
      : (scripts.length ? scripts.join(', ') : 'this text');
    const fallbackNote = 'The browser substitutes a fallback so nothing disappears, but the result may not match the selected handwriting.';
    const action = canSuggest
      ? ` <button class="doc-btn doc-btn-small hw-suggest-font" type="button" data-hw-suggest-font="${escapeHtml(suggestion)}">Use ${escapeHtml(suggestion)}</button>`
      : ' Choose a font that covers the script or upload a font that does.';
    parts.push(`<strong>Font coverage:</strong> “${escapeHtml(state.font)}” is missing ${missing.length} of ${coverage.checked} checked characters in your text (for example ${escapeHtml(sample)}). ${fallbackNote} The text appears to use ${escapeHtml(scriptLabel)}.${action}`);
  }

  if (!parts.length) {
    els.scriptWarning.hidden = true;
    els.scriptWarning.innerHTML = '';
    return;
  }
  els.scriptWarning.hidden = false;
  els.scriptWarning.innerHTML = `<span aria-hidden="true">⚠</span><span>${parts.join(' ')}</span>`;
}

const scheduleCoverageCheck = debounce(() => {
  if (!state.text.trim()) {
    state.coverage = null;
    renderScriptWarning();
    return;
  }
  const custom = customFontByName(state.font);
  const limit = custom ? 160 : 90;
  state.coverage = findMissingGlyphs(state.font, state.text.slice(0, 4000), limit);
  renderScriptWarning();
}, 420);

/* Load the selected family plus every handwriting companion the detected
 * scripts need. CJK families are split into unicode-range subsets, so the text
 * itself is passed to document.fonts.load to fetch exactly the subsets the page
 * will draw. */
async function loadHandwritingFonts(text = state.text, sample = '') {
  if (!document.fonts?.load) return false;
  const selected = safeFamily(state.font);
  const families = [selected, ...companionFamilies(text, selected)].filter(Boolean);
  const probe = (sample || text || coverageSample()).slice(0, 20000) || 'Aa Bb Cc';
  await Promise.allSettled(families.map(async (family) => {
    if (customFontByName(family)) return true;
    await loadGoogleFont(family, probe);
    try {
      await document.fonts.load(`${state.fontSize}px "${family}"`, probe);
    } catch { /* A missing subset is reported by the coverage check. */ }
    return true;
  }));
  try { await document.fonts.ready; } catch { /* Font loading is best effort. */ }
  return true;
}

/* The first draw can happen before every unicode-range subset has arrived.
 * Loading against the current text and re-rendering once it settles keeps the
 * preview honest without blocking typing. */
const ensureFontForText = debounce(async () => {
  if (!safeFamily(state.font)) return;
  try {
    await loadHandwritingFonts(state.text);
    scheduleRender();
  } catch { /* The coverage warning already reports a missing or broken font. */ }
}, 320);

/* When the text switches to a script the current catalogue family cannot draw,
 * choose the verified handwriting family for that script instead of leaving the
 * page in a printed fallback. An uploaded font is never replaced automatically;
 * its coverage warning explains what is missing. */
function maybeAutoSelectScriptFont() {
  const required = requiredScriptsForText(state.text);
  if (!required.length) return;
  if (customFontByName(state.font)) return;
  const current = HANDWRITING_FONTS.find((font) => font.name === state.font);
  if (!current || fontSupportsAny(current, required)) return;
  const suggestion = suggestedFontForText(state.text);
  if (!suggestion || suggestion === state.font) return;
  const label = requiredScriptLabels(required).join(' / ');
  selectFont(suggestion, { announce: false });
  toast(`Switched to ${suggestion} for ${label}.`, 'info');
}

function updateCounts() {
  if (els.charCount) {
    const words = state.text.trim() ? state.text.trim().split(/\s+/).length : 0;
    els.charCount.textContent = `${state.text.length.toLocaleString()} characters · ${words.toLocaleString()} words`;
  }
  const scriptKey = requiredScriptsForText(state.text).join(',');
  if (scriptKey !== state.scriptKey) {
    state.scriptKey = scriptKey;
    buildFontGrid();
    maybeAutoSelectScriptFont();
  }
  updateDirection();
  updateCustomFontControls();
  scheduleCoverageCheck();
}

function updateFontStatus(message, kind = '') {
  if (!els.fontStatus) return;
  els.fontStatus.textContent = message;
  els.fontStatus.className = `doc-hint${kind === 'error' ? ' doc-notice-danger' : kind === 'warn' ? ' doc-notice-warn' : ''}`;
}

function setFontUploadStatus(message, kind = '') {
  if (!els.fontUploadStatus) return;
  els.fontUploadStatus.textContent = message;
  els.fontUploadStatus.className = `doc-hint${kind === 'error' ? ' doc-notice-danger' : kind === 'warn' ? ' doc-notice-warn' : kind === 'success' ? ' doc-notice-success' : ''}`;
}

async function selectFont(name, { announce = true } = {}) {
  state.font = name;
  state.fontTouched = true;
  updatePreviewMeta();
  const custom = customFontByName(name);
  if (custom) {
    state.fontLoaded = custom.loaded;
    clearCoverageCache(name);
    updateFontStatus(`${custom.displayName} is loaded from this tab. It is never uploaded or saved.`);
  } else {
    updateFontStatus(`Loading ${name}…`);
    const ok = await loadGoogleFont(name, coverageSample());
    state.fontLoaded = ok;
    clearCoverageCache(name);
    if (ok) updateFontStatus(`${name} loaded. It will be embedded in the PDF as rendered pixels.`);
    else updateFontStatus(`${name} could not be loaded. The preview uses a fallback; check your connection and try again.`, 'error');
  }
  updateFontButtons();
  updateCustomFontControls();
  const selected = HANDWRITING_FONTS.find((font) => font.name === name);
  if (els.fontStatus && selected) els.fontStatus.dataset.category = selected.category;
  state.coverage = null;
  scheduleCoverageCheck();
  scheduleRender();
  if (announce && !state.fontLoaded) toast(`${name} did not load; a fallback is shown.`, 'error');
}

function fontEntries() {
  const custom = state.customFonts.map((font) => ({
    name: font.displayName,
    family: font.family,
    category: 'Your font',
    scripts: font.scripts && font.scripts.length ? font.scripts : ['Latin'],
    custom: true
  }));
  const catalogue = HANDWRITING_FONTS.map((font) => ({
    ...font,
    family: font.name,
    scripts: fontScripts(font)
  }));
  return [...custom, ...catalogue];
}

/* Show a sentence in the script the user is actually writing, not the word
 * "Handwriting" in every card. This makes the preview meaningful for Arabic,
 * Devanagari, CJK and the rest. */
function fontPreviewSample() {
  const scripts = detectScripts(state.text);
  for (const script of scripts) {
    const sample = SCRIPT_SAMPLES[script];
    if (sample) return sample;
  }
  return 'Handwriting';
}

/* Arabic script is shared by Urdu, Persian and Arabic. Show the reader the
 * language the detector found instead of the generic script name. */
function requiredScriptLabels(scripts) {
  const arabicLanguage = scripts.includes('Arabic') ? detectArabicLanguage(state.text) : null;
  return scripts.map((script) => (
    script === 'Arabic' && arabicLanguage ? arabicLanguage : scriptLanguageLabel(script)
  ));
}

function buildFontGrid() {
  if (!els.fontGrid) return;
  const category = state.fontCategory;
  const needle = state.fontSearch.trim().toLowerCase();
  const required = requiredScriptsForText(state.text);
  const all = fontEntries();
  /* Uploaded fonts are always listed: the user chose to load them, and the
   * coverage notice explains which characters they cannot draw. Catalogue
   * fonts are limited to families that really support a script in the text, so
   * the selector cannot silently offer printed or non-covering typography. */
  const compatible = all.filter((font) => font.custom || fontSupportsAny(font, required));
  const fonts = compatible.filter((font) => {
    if (category !== 'All' && font.category !== category) return false;
    if (needle && !font.name.toLowerCase().includes(needle) && !font.category.toLowerCase().includes(needle)) return false;
    return true;
  });
  const sample = fontPreviewSample();
  els.fontGrid.innerHTML = fonts.map((font) => {
    const scriptLabel = font.scripts.length
      ? font.scripts.join(' / ')
      : (font.custom && font.coverageKnown === false ? 'Coverage unverified' : 'Not in the tested scripts');
    return `
    <button class="hw-font-option" type="button" data-font="${escapeHtml(font.family)}" aria-pressed="${font.family === state.font}"${font.custom ? ' data-custom-font="true"' : ''}>
      <span style="font-family:'${escapeHtml(font.family)}', cursive" data-font-preview="${escapeHtml(font.family)}">${escapeHtml(sample)}</span>
      <small>${escapeHtml(font.category)} · ${escapeHtml(scriptLabel)}${font.custom ? ' · uploaded' : ''}</small>
    </button>`;
  }).join('');
  const requiredLabels = requiredScriptLabels(required);
  if (els.fontCount) {
    const total = all.length;
    const note = required.length ? ` for ${requiredLabels.join(' / ')}` : '';
    els.fontCount.textContent = `${fonts.length} of ${total} fonts${note}`;
  }
  if (els.fontFilterNote) {
    const unsupported = required.filter((script) => SCRIPT_HANDWRITING_SUPPORT[script] === false);
    if (unsupported.length) {
      els.fontFilterNote.hidden = false;
      els.fontFilterNote.textContent = `No verified handwriting family exists yet for ${unsupported.map(scriptLanguageLabel).join(', ')}. Those characters use a labelled system fallback; they are not presented as handwriting.`;
    } else if (required.length) {
      els.fontFilterNote.hidden = false;
      els.fontFilterNote.textContent = `Showing families that support ${requiredLabels.join(' / ')}. Mixed-script text automatically loads a handwriting companion for the other scripts.`;
    } else {
      els.fontFilterNote.hidden = true;
      els.fontFilterNote.textContent = '';
    }
  }
  $$('[data-font]', els.fontGrid).forEach((button) => {
    button.addEventListener('click', () => selectFont(button.dataset.font));
    const preview = button.querySelector('[data-font-preview]');
    if (preview && !customFontByName(button.dataset.font)) {
      observeFontPreview(preview, button.dataset.font, sample);
    }
  });
  if (!fonts.length) {
    const unsupported = required.filter((script) => SCRIPT_HANDWRITING_SUPPORT[script] === false);
    els.fontGrid.innerHTML = unsupported.length
      ? `<p class="doc-hint">No verified handwriting family for ${escapeHtml(unsupported.map(scriptLanguageLabel).join(', '))} yet. The text stays readable through a system fallback; upload a ${escapeHtml(unsupported.map(scriptLanguageLabel).join(' or '))} handwriting font to use your own.</p>`
      : '<p class="doc-hint">No handwriting font matches that search. Try clearing the search or choosing another style.</p>';
  }
}

function buildCategoryChips() {
  const select = els.fontCategory;
  if (!select) return;
  const categories = [...HANDWRITING_CATEGORIES];
  if (state.customFonts.length && !categories.includes('Your font')) categories.push('Your font');
  if (!categories.includes(state.fontCategory)) state.fontCategory = 'All';
  select.innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join('');
  select.value = state.fontCategory;
  select.onchange = () => {
    state.fontCategory = select.value;
    buildFontGrid();
  };
}

const FONT_EXTENSIONS = new Set(['ttf', 'otf', 'woff', 'woff2']);
const MAX_FONT_BYTES = 30 * 1024 * 1024;

function uniqueFontFamily(name) {
  const base = String(name || 'Custom font')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w\s.-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Custom font';
  const taken = new Set([
    ...HANDWRITING_FONTS.map((font) => font.name),
    ...state.customFonts.map((font) => font.family)
  ]);
  let family = base;
  let suffix = 2;
  while (taken.has(family)) {
    family = `${base} (${suffix})`;
    suffix += 1;
  }
  return family;
}

async function handleFontFile(file) {
  if (!file) return;
  const name = file.name || 'font';
  const ext = name.toLowerCase().split('.').pop();
  if (!FONT_EXTENSIONS.has(ext)) {
    setFontUploadStatus(`“${name}” is not a supported font file. Use TTF, OTF, WOFF or WOFF2.`, 'error');
    return;
  }
  if (file.size > MAX_FONT_BYTES) {
    setFontUploadStatus(`“${name}” is ${formatBytes(file.size)}. Font files over 30 MB are not loaded.`, 'error');
    return;
  }
  if (!('FontFace' in window) || !document.fonts) {
    setFontUploadStatus('This browser cannot load a custom font. Try a current Chrome, Edge, Firefox or Safari.', 'error');
    return;
  }
  setFontUploadStatus(`Loading “${name}” from this tab…`);
  try {
    const buffer = await file.arrayBuffer();
    const family = uniqueFontFamily(name);
    const face = new FontFace(family, buffer);
    await face.load();
    document.fonts.add(face);
    clearCoverageCache(family);
    clearFontCoverage(family);
    /* Read the real character map from the file. This is exact for TTF, OTF
     * and WOFF and lets the tool name the scripts the upload can really draw.
     * WOFF2 is Brotli-compressed, which the browser cannot inflate here, so
     * its coverage stays explicitly unverified instead of guessed. */
    const codepoints = await readFontCoverage(buffer).catch(() => null);
    registerFontCoverage(family, codepoints);
    const coverageKnown = codepoints instanceof Set;
    const scripts = coverageKnown ? detectFontScripts(family) : [];
    state.customFonts.push({
      name: family,
      displayName: family,
      family,
      scripts,
      coverageKnown,
      fileName: name,
      size: file.size,
      loaded: true,
      face
    });
    buildCategoryChips();
    state.fontCategory = 'Your font';
    if (els.fontCategory) els.fontCategory.value = 'Your font';
    buildFontGrid();
    const scriptNote = coverageKnown
      ? (scripts.length
        ? `Scripts found in the font file: ${scripts.join(', ')}.`
        : 'The font file does not contain any of the scripts this tool checks.')
      : 'WOFF2 coverage cannot be read in the browser, so check the preview for substituted characters.';
    setFontUploadStatus(`“${name}” is loaded from this tab. It is not uploaded and not saved; reloading the page removes it. ${scriptNote}`, 'success');
    await selectFont(family);
    toast('Custom font loaded. Check the preview and the coverage note.', 'success');
  } catch (error) {
    setFontUploadStatus(`“${name}” could not be read as a font. The file may be damaged or protected. Use a valid TTF, OTF, WOFF or WOFF2 file.`, 'error');
  }
}

function removeSelectedCustomFont() {
  const custom = customFontByName(state.font);
  if (!custom) {
    setFontUploadStatus('Select an uploaded font in the grid before removing it.', 'warn');
    return;
  }
  try {
    document.fonts.delete(custom.face);
  } catch { /* The font may already be gone; removing it from the list is enough. */ }
  clearCoverageCache(custom.family);
  clearFontCoverage(custom.family);
  state.customFonts = state.customFonts.filter((font) => font !== custom);
  if (state.fontCategory === 'Your font' && !state.customFonts.length) state.fontCategory = 'All';
  buildCategoryChips();
  buildFontGrid();
  if (state.font === custom.family) {
    state.font = 'Caveat';
    selectFont('Caveat', { announce: false });
  }
  setFontUploadStatus(`Removed “${custom.displayName}” from this tab.`, 'info');
  updateCustomFontControls();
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
  /* Measure and draw with the same real fonts the preview uses. If a request
   * is still in flight, wait for it instead of silently exporting a fallback.
   * The full text is passed so CJK unicode-range subsets that appear later in
   * the document, and every companion script font, are loaded before the first
   * page is drawn. */
  try {
    await loadHandwritingFonts(state.text);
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
    ensureFontForText();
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
      state.alignTouched = true;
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
  els.fontFile?.addEventListener('change', () => {
    handleFontFile(els.fontFile.files?.[0]);
    els.fontFile.value = '';
  });
  els.fontRemove?.addEventListener('click', removeSelectedCustomFont);
  els.scriptWarning?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-hw-suggest-font]');
    if (!button) return;
    selectFont(button.dataset.hwSuggestFont);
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
