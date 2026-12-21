import {
  $, $$, escapeHtml, debounce, toast, downloadBlob, safeFileName, clamp,
  confirmAction, readAsArrayBuffer, formatBytes, openPdfDocument, loadPdfjs,
  sampleRegionColors, ensurePdfLib, canvasToBytes, renderPdfPageToCanvas,
  setProgress, revealProgress, timestampSlug
} from './common.js';

/* ------------------------------------------------------------------------- */
/* Constants                                                                 */
/* ------------------------------------------------------------------------- */

const MAX_BYTES = 100 * 1024 * 1024;
const MIN_SIZE = 0.006;
const HANDLE_THRESHOLD = 9;
const TEXT_EXPORT_SCALE = 3;
const FONT_STACKS = {
  sans: '"Helvetica Neue", Helvetica, Arial, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  mono: '"Courier New", Courier, monospace',
  script: '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive'
};
const FONT_LABELS = {
  sans: 'Sans-serif (Helvetica / Arial)',
  serif: 'Serif (Times / Georgia)',
  mono: 'Monospace (Courier)'
};
const TOOL_INFO = {
  select: {
    label: 'Select and move',
    hint: 'Click an edit or annotation to select it. Drag to move. Drag a handle to resize.'
  },
  cover: {
    label: 'Cover (whiteout)',
    hint: 'Drag over existing content to cover it. This hides the content; it does not remove it from the PDF. Add replacement text on top with the Text tool.'
  },
  text: {
    label: 'Replacement text',
    hint: 'Click to place a text box, then type in the properties panel. A background fill is added so the text covers what is underneath.'
  },
  highlight: {
    label: 'Highlight',
    hint: 'Drag over text to add a translucent highlight. This is an annotation; the original text remains underneath.'
  },
  underline: {
    label: 'Underline',
    hint: 'Drag along a line of text to draw an underline annotation.'
  },
  strike: {
    label: 'Strikethrough',
    hint: 'Drag across a line of text to draw a strikethrough annotation.'
  },
  freehand: {
    label: 'Freehand',
    hint: 'Draw with the pointer or a pen. The stroke is stored as vector line segments in the exported PDF.'
  },
  rect: {
    label: 'Rectangle',
    hint: 'Drag to draw a rectangle. Turn on the fill option to cover an area, or leave it empty for an outline.'
  },
  ellipse: {
    label: 'Ellipse',
    hint: 'Drag to draw an ellipse. Turn on the fill option to cover an area, or leave it empty for an outline.'
  },
  line: {
    label: 'Line',
    hint: 'Drag from the start point to the end point.'
  },
  arrow: {
    label: 'Arrow',
    hint: 'Drag from the tail to the tip. The arrowhead is drawn at the end point.'
  },
  signature: {
    label: 'Signature',
    hint: 'Drag a box where you want to sign, then type your name in the properties panel. It is placed as a script-style signature image. This is a visual signature, not a cryptographic digital signature.'
  },
  redact: {
    label: 'Redact',
    hint: 'Drag over sensitive content. On export, any page with a redaction is rasterized to an image so the hidden text is truly removed, not just covered. That page will no longer have selectable text.'
  }
};

/* ------------------------------------------------------------------------- */
/* Elements and state                                                        */
/* ------------------------------------------------------------------------- */

const els = {
  file: $('#pdf-file'),
  dropzone: $('#pdf-dropzone'),
  importStatus: $('#pdf-import-status'),
  empty: $('#pdf-empty'),
  workspace: $('#pdf-workspace'),
  fileName: $('#pdf-file-name'),
  fileMeta: $('#pdf-file-meta'),
  pageCount: $('#pdf-page-count'),
  prev: $('#pdf-prev'),
  next: $('#pdf-next'),
  pageInput: $('#pdf-page-input'),
  pageTotal: $('#pdf-page-total'),
  zoomOut: $('#pdf-zoom-out'),
  zoomIn: $('#pdf-zoom-in'),
  zoomFit: $('#pdf-zoom-fit'),
  zoomLabel: $('#pdf-zoom-label'),
  undo: $('#pdf-undo'),
  redo: $('#pdf-redo'),
  exportButton: $('#pdf-export'),
  exportStatus: $('#pdf-export-status'),
  progress: $('#pdf-progress'),
  replace: $('#pdf-replace'),
  thumbs: $('#pdf-thumbs'),
  stageWrap: $('#pdf-stage-wrap'),
  stage: $('#pdf-stage'),
  canvas: $('#pdf-canvas'),
  annotationCanvas: $('#pdf-annotation-canvas'),
  overlay: $('#pdf-overlay'),
  selection: $('#pdf-selection'),
  toolHint: $('#pdf-tool-hint'),
  toolButtons: $$('[data-pdf-tool]'),
  annCount: $('#pdf-ann-count'),
  pageFonts: $('#pdf-page-fonts'),
  propsEmpty: $('#pdf-props-empty'),
  propsBody: $('#pdf-props-body'),
  propType: $('#pdf-prop-type'),
  propColor: $('#pdf-prop-color'),
  propColorLabel: $('#pdf-prop-color-label'),
  propFillEnabled: $('#pdf-prop-fill-enabled'),
  propFill: $('#pdf-prop-fill'),
  propFillLabel: $('#pdf-prop-fill-label'),
  propOpacity: $('#pdf-prop-opacity'),
  propOpacityValue: $('#pdf-prop-opacity-value'),
  propLineWidth: $('#pdf-prop-line-width'),
  propLineWidthValue: $('#pdf-prop-line-width-value'),
  propText: $('#pdf-prop-text'),
  propFont: $('#pdf-prop-font'),
  propSize: $('#pdf-prop-size'),
  propSizeValue: $('#pdf-prop-size-value'),
  propBold: $('#pdf-prop-bold'),
  propItalic: $('#pdf-prop-italic'),
  propAlign: $('#pdf-prop-align'),
  propLineHeight: $('#pdf-prop-line-height'),
  propLineHeightValue: $('#pdf-prop-line-height-value'),
  propDelete: $('#pdf-prop-delete'),
  propDuplicate: $('#pdf-prop-duplicate'),
  propMatch: $('#pdf-prop-match'),
  detected: $('#pdf-detected'),
  groupText: $('#pdf-group-text'),
  groupFill: $('#pdf-group-fill'),
  groupStroke: $('#pdf-group-stroke'),
  groupLine: $('#pdf-group-line'),
  detected: $('#pdf-detected')
};

const state = {
  bytes: null,
  fileName: '',
  pdfjsDoc: null,
  pages: [],
  currentPage: 0,
  zoom: 1.25,
  tool: 'select',
  selectedId: null,
  loading: false,
  exporting: false,
  renderToken: 0,
  renderTask: null,
  thumbToken: 0,
  textItemsPromise: null
};

const history = { past: [], future: [], last: '[]' };
let textCommitTimer = null;

/* ------------------------------------------------------------------------- */
/* Small helpers                                                             */
/* ------------------------------------------------------------------------- */

function currentPage() {
  return state.pages[state.currentPage] || null;
}

function currentAnnotations() {
  return currentPage()?.annotations || [];
}

function selectedAnnotation() {
  if (!state.selectedId) return null;
  return currentAnnotations().find((ann) => ann.id === state.selectedId) || null;
}

function findAnnotation(id) {
  return currentAnnotations().find((ann) => ann.id === id) || null;
}

function uid() {
  return `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

function clampRect(rect) {
  const x = clamp(rect.x, 0, 1);
  const y = clamp(rect.y, 0, 1);
  const w = clamp(rect.w, 0, 1 - x);
  const h = clamp(rect.h, 0, 1 - y);
  return { x, y, w, h };
}

function rectFromPoints(a, b) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y)
  };
}

function annotationBox(ann) {
  if (ann.type === 'freehand') {
    const pts = ann.points || [];
    if (!pts.length) return { x: ann.x || 0, y: ann.y || 0, w: 0, h: 0 };
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  if (ann.type === 'line' || ann.type === 'arrow') {
    return rectFromPoints({ x: ann.x1, y: ann.y1 }, { x: ann.x2, y: ann.y2 });
  }
  return { x: ann.x || 0, y: ann.y || 0, w: ann.w || 0, h: ann.h || 0 };
}

function translateAnnotation(ann, dx, dy) {
  if (ann.type === 'freehand') {
    ann.points = (ann.points || []).map((p) => ({ x: clamp(p.x + dx, 0, 1), y: clamp(p.y + dy, 0, 1) }));
  } else if (ann.type === 'line' || ann.type === 'arrow') {
    ann.x1 = clamp(ann.x1 + dx, 0, 1);
    ann.y1 = clamp(ann.y1 + dy, 0, 1);
    ann.x2 = clamp(ann.x2 + dx, 0, 1);
    ann.y2 = clamp(ann.y2 + dy, 0, 1);
  } else {
    ann.x = clamp((ann.x || 0) + dx, 0, 1 - (ann.w || 0));
    ann.y = clamp((ann.y || 0) + dy, 0, 1 - (ann.h || 0));
  }
}

function mapPointThroughBoxes(point, from, to) {
  return {
    x: to.x + ((point.x - from.x) / Math.max(from.w, 1e-6)) * to.w,
    y: to.y + ((point.y - from.y) / Math.max(from.h, 1e-6)) * to.h
  };
}

function resizeAnnotation(ann, handle, startBox, point) {
  let x = startBox.x;
  let y = startBox.y;
  let x2 = startBox.x + startBox.w;
  let y2 = startBox.y + startBox.h;
  if (handle.includes('w')) x = Math.min(point.x, x2 - MIN_SIZE);
  if (handle.includes('e')) x2 = Math.max(point.x, x + MIN_SIZE);
  if (handle.includes('n')) y = Math.min(point.y, y2 - MIN_SIZE);
  if (handle.includes('s')) y2 = Math.max(point.y, y + MIN_SIZE);
  x = clamp(x, 0, 1);
  y = clamp(y, 0, 1);
  x2 = clamp(x2, 0, 1);
  y2 = clamp(y2, 0, 1);
  const next = { x, y, w: Math.max(MIN_SIZE, x2 - x), h: Math.max(MIN_SIZE, y2 - y) };
  if (ann.type === 'freehand') {
    ann.points = (ann.points || []).map((p) => mapPointThroughBoxes(p, startBox, next));
  } else if (ann.type === 'line' || ann.type === 'arrow') {
    const start = mapPointThroughBoxes({ x: ann.x1, y: ann.y1 }, startBox, next);
    const end = mapPointThroughBoxes({ x: ann.x2, y: ann.y2 }, startBox, next);
    ann.x1 = start.x;
    ann.y1 = start.y;
    ann.x2 = end.x;
    ann.y2 = end.y;
  } else {
    ann.x = next.x;
    ann.y = next.y;
    ann.w = next.w;
    ann.h = next.h;
  }
}

function distanceToSegment(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  if (!lengthSq) return Math.hypot(point.x - a.x, point.y - a.y);
  let t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSq;
  t = clamp(t, 0, 1);
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

function hitTest(ann, point) {
  const box = annotationBox(ann);
  if (ann.type === 'freehand') {
    const pts = ann.points || [];
    for (let i = 1; i < pts.length; i += 1) {
      if (distanceToSegment(point, pts[i - 1], pts[i]) < 0.012) return true;
    }
    return point.x >= box.x - 0.006 && point.x <= box.x + box.w + 0.006
      && point.y >= box.y - 0.006 && point.y <= box.y + box.h + 0.006;
  }
  if (ann.type === 'line' || ann.type === 'arrow') {
    return distanceToSegment(point, { x: ann.x1, y: ann.y1 }, { x: ann.x2, y: ann.y2 }) < 0.012;
  }
  if (ann.type === 'underline') {
    const y = box.y + box.h;
    return point.x >= box.x && point.x <= box.x + box.w && Math.abs(point.y - y) < 0.012;
  }
  if (ann.type === 'strike') {
    const y = box.y + box.h / 2;
    return point.x >= box.x && point.x <= box.x + box.w && Math.abs(point.y - y) < 0.012;
  }
  return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
}

function topAnnotationAt(point) {
  const list = currentAnnotations();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (hitTest(list[i], point)) return list[i];
  }
  return null;
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function colorDistance(a, b) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return Math.max(Math.abs(x.r - y.r), Math.abs(x.g - y.g), Math.abs(x.b - y.b));
}

/* ------------------------------------------------------------------------- */
/* Font detection                                                            */
/* ------------------------------------------------------------------------- */

function cleanFontName(fontName, family) {
  let name = String(fontName || '').replace(/^[A-Z]{6}\+/, '');
  const raw = name.trim();
  const generic = raw === '' || raw.length <= 4 || /^(g_?)?d?\d+_?f\d+$/i.test(raw) || /^f\d+$/i.test(raw);
  if (generic) {
    const key = familyKey('', family);
    return key === 'serif' ? 'Serif text' : key === 'mono' ? 'Monospace text' : 'Sans-serif text';
  }
  name = name.replace(/(PSMT|MT|PS|BoldMT|ItalicMT|BoldItalicMT)$/i, '');
  name = name.replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  if (!name) {
    const key = familyKey('', family);
    return key === 'serif' ? 'Serif text' : key === 'mono' ? 'Monospace text' : 'Sans-serif text';
  }
  const lower = name.toLowerCase();
  if (/courier|mono|consol|code/.test(lower)) return 'Courier New';
  if (/sans|arial|helvetica|verdana|calibri|segoe|roboto|lato|open sans/.test(lower)) return 'Arial / Helvetica';
  if (/times|serif|georgia|garamond|minion|book|roman/.test(lower)) return 'Times New Roman';
  if (/symbol|wingding/.test(lower)) return 'Symbol font';
  return name;
}

function familyKey(fontName, family) {
  const text = `${fontName || ''} ${family || ''}`.toLowerCase();
  if (/courier|mono|consol|code/.test(text)) return 'mono';
  if (/sans|arial|helvetica|verdana|calibri|segoe|roboto|lato|open sans/.test(text)) return 'sans';
  if (/times|serif|georgia|garamond|minion|book|roman/.test(text)) return 'serif';
  return 'sans';
}

function friendlyFamily(key) {
  return FONT_LABELS[key] || FONT_LABELS.sans;
}

function summarizeFonts(items) {
  const map = new Map();
  for (const item of items) {
    const key = item.fontName || 'unknown';
    if (!map.has(key)) {
      map.set(key, {
        fontName: key,
        family: item.fontFamily,
        count: 0,
        sizes: [],
        clean: cleanFontName(key, item.fontFamily)
      });
    }
    const entry = map.get(key);
    entry.count += 1;
    entry.sizes.push(item.sizePx);
  }
  return [...map.values()]
    .map((entry) => ({ ...entry, size: median(entry.sizes) }))
    .sort((a, b) => b.count - a.count);
}

async function ensurePageTextItems(pageIndex) {
  const page = state.pages[pageIndex];
  if (!page || page.textItems) return page?.textItems || [];
  const pdfjs = await loadPdfjs();
  const jsPage = await state.pdfjsDoc.getPage(pageIndex + 1);
  let content;
  try {
    content = await jsPage.getTextContent();
  } catch {
    page.textItems = [];
    page.fonts = [];
    return [];
  }
  const viewport = jsPage.getViewport({ scale: 1 });
  const items = [];
  for (const item of content.items) {
    if (!item.str || !item.str.trim()) continue;
    const tx = pdfjs.Util.transform(viewport.transform, item.transform);
    const height = Math.hypot(tx[2], tx[3]) || item.height || 10;
    const style = content.styles?.[item.fontName] || {};
    items.push({
      str: item.str,
      x: tx[4] / viewport.width,
      y: (tx[5] - height) / viewport.height,
      w: Math.max(0, (item.width || 0) / viewport.width),
      h: height / viewport.height,
      sizePx: height,
      fontName: item.fontName,
      fontFamily: style.fontFamily || ''
    });
  }
  page.textItems = items;
  page.fonts = summarizeFonts(items);
  return items;
}

function itemsInBox(items, box) {
  const inside = items.filter((item) => {
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    return cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h;
  });
  if (inside.length) return inside;
  return items.filter((item) => (
    item.x < box.x + box.w && item.x + item.w > box.x
    && item.y < box.y + box.h && item.y + item.h > box.y
  ));
}

async function detectUnderBox(box) {
  const pageIndex = state.currentPage;
  const page = state.pages[pageIndex];
  if (!page) return null;
  const items = await ensurePageTextItems(pageIndex);
  const found = itemsInBox(items, box);
  let fontName = '';
  let family = 'sans';
  let sizePx = 0;
  let label = 'No selectable text detected under this area.';
  if (found.length) {
    const counts = new Map();
    for (const item of found) counts.set(item.fontName, (counts.get(item.fontName) || 0) + 1);
    fontName = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const primary = found.find((item) => item.fontName === fontName);
    family = familyKey(fontName, primary?.fontFamily);
    sizePx = median(found.filter((item) => item.fontName === fontName).map((item) => item.sizePx));
    label = `${cleanFontName(fontName, primary?.fontFamily)} · approx. ${sizePx.toFixed(1)} pt`;
  }

  let sampled = { text: '#111827', background: '#ffffff' };
  try {
    const canvas = els.canvas;
    if (canvas && canvas.width) {
      sampled = sampleRegionColors(canvas, {
        x: box.x * canvas.width,
        y: box.y * canvas.height,
        width: Math.max(1, box.w * canvas.width),
        height: Math.max(1, box.h * canvas.height)
      });
    }
  } catch { /* keep defaults */ }

  return {
    fontName,
    family,
    sizePx,
    sizeNorm: sizePx ? sizePx / (page.displayH || 1) : 0,
    label,
    textColor: sampled.text,
    backgroundColor: sampled.background,
    count: found.length
  };
}

async function applyDetection(ann) {
  if (!ann || (ann.type !== 'text' && ann.type !== 'cover' && ann.type !== 'rect')) return;
  const box = annotationBox(ann);
  const detected = await detectUnderBox(box);
  if (!detected) return;
  ann.detected = detected;
  if (ann.type === 'cover') {
    ann.color = detected.backgroundColor || '#ffffff';
  } else if (ann.type === 'text') {
    ann.fill = detected.backgroundColor || '#ffffff';
    ann.color = detected.textColor || '#111827';
    if (detected.sizeNorm) ann.size = clamp(detected.sizeNorm * 0.92, 0.006, 0.06);
    ann.family = detected.family || 'sans';
  }
  renderProperties();
  drawAnnotations();
}

async function refreshPageFonts() {
  const page = currentPage();
  if (!els.pageFonts) return;
  if (!page) {
    els.pageFonts.innerHTML = '';
    return;
  }
  await ensurePageTextItems(state.currentPage);
  const fonts = page.fonts || [];
  if (!fonts.length) {
    els.pageFonts.innerHTML = '<p class="doc-hint">No selectable text was found on this page. It may be a scan or an image-only PDF; font matching is not available.</p>';
    return;
  }
  els.pageFonts.innerHTML = fonts.slice(0, 8).map((font) => `
    <div class="pdf-font-row">
      <span class="pdf-font-swatch" style="font-family:${FONT_STACKS[familyKey(font.fontName, font.family)]}">Aa</span>
      <span>
        <strong>${escapeHtml(font.clean)}</strong>
        <span class="doc-small doc-muted">${font.count} item${font.count === 1 ? '' : 's'} · approx. ${font.size.toFixed(1)} pt · closest match: ${escapeHtml(friendlyFamily(familyKey(font.fontName, font.family)))}</span>
      </span>
    </div>`).join('');
}

/* ------------------------------------------------------------------------- */
/* History                                                                   */
/* ------------------------------------------------------------------------- */

function snapshot() {
  return JSON.stringify(state.pages.map((page) => page.annotations));
}

function resetHistory() {
  history.past = [];
  history.future = [];
  history.last = snapshot();
  updateHistoryButtons();
}

function commitHistory() {
  const current = snapshot();
  if (current === history.last) return;
  history.past.push(history.last);
  if (history.past.length > 60) history.past.shift();
  history.future = [];
  history.last = current;
  updateHistoryButtons();
}

function scheduleTextCommit() {
  clearTimeout(textCommitTimer);
  textCommitTimer = setTimeout(commitHistory, 500);
}

function updateHistoryButtons() {
  if (els.undo) els.undo.disabled = !history.past.length;
  if (els.redo) els.redo.disabled = !history.future.length;
}

function restoreSnapshot(json) {
  const parsed = JSON.parse(json);
  parsed.forEach((annotations, index) => {
    if (state.pages[index]) state.pages[index].annotations = annotations;
  });
  if (!selectedAnnotation()) state.selectedId = null;
  drawAnnotations();
  renderSelection();
  renderProperties();
  updateAnnotationCount();
}

function undo() {
  if (!history.past.length) return;
  history.future.push(snapshot());
  const previous = history.past.pop();
  history.last = previous;
  restoreSnapshot(previous);
  updateHistoryButtons();
  toast('Undid the last edit.');
}

function redo() {
  if (!history.future.length) return;
  history.past.push(snapshot());
  const next = history.future.pop();
  history.last = next;
  restoreSnapshot(next);
  updateHistoryButtons();
  toast('Redid the edit.');
}

/* ------------------------------------------------------------------------- */
/* Annotation drawing                                                        */
/* ------------------------------------------------------------------------- */

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  const paragraphs = String(text || '').split(/\r?\n/);
  for (const paragraph of paragraphs) {
    if (!paragraph) { lines.push(''); continue; }
    const tokens = paragraph.split(/(\s+)/).filter((token) => token !== '');
    let line = '';
    for (const token of tokens) {
      const candidate = line + token;
      if (ctx.measureText(candidate).width <= maxWidth || !line.trim()) {
        if (!line.trim() && ctx.measureText(token).width > maxWidth) {
          let chunk = '';
          for (const character of token) {
            if (chunk && ctx.measureText(chunk + character).width > maxWidth) {
              lines.push(chunk);
              chunk = character;
            } else {
              chunk += character;
            }
          }
          line = chunk;
        } else {
          line = candidate;
        }
      } else {
        lines.push(line.trimEnd());
        line = token.trimStart();
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawTextContent(ctx, ann, x, y, width, height, pageHeightPx) {
  const fill = ann.fill && ann.fill !== 'none' ? ann.fill : '';
  if (fill) {
    ctx.save();
    ctx.globalAlpha = clamp(ann.opacity ?? 1, 0, 1);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    ctx.restore();
  }
  const fontPx = Math.max(4, (ann.size || 0.016) * pageHeightPx);
  const pad = Math.max(1.5, fontPx * 0.14);
  const lineHeight = fontPx * clamp(ann.lineHeight || 1.25, 0.9, 2.4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.font = `${ann.italic ? 'italic ' : ''}${ann.bold ? '700' : '400'} ${fontPx}px ${FONT_STACKS[ann.family] || FONT_STACKS.sans}`;
  ctx.fillStyle = ann.color || '#111827';
  ctx.textBaseline = 'top';
  ctx.globalAlpha = clamp(ann.opacity ?? 1, 0, 1);
  const lines = wrapText(ctx, ann.text || '', Math.max(1, width - pad * 2));
  lines.forEach((line, index) => {
    let lineX = x + pad;
    if (ann.align === 'center') lineX = x + width / 2 - ctx.measureText(line).width / 2;
    else if (ann.align === 'right') lineX = x + width - pad - ctx.measureText(line).width;
    ctx.fillText(line, lineX, y + pad + index * lineHeight);
  });
  ctx.restore();
}

function drawAnnotation(ctx, ann, widthPx, heightPx) {
  const box = annotationBox(ann);
  const x = box.x * widthPx;
  const y = box.y * heightPx;
  const w = box.w * widthPx;
  const h = box.h * heightPx;
  const lineWidth = Math.max(0.7, (ann.lineWidth || 0.002) * heightPx);
  ctx.save();
  ctx.globalAlpha = clamp(ann.opacity ?? 1, 0, 1);
  ctx.strokeStyle = ann.color || '#2563eb';
  ctx.fillStyle = ann.color || '#2563eb';
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ann.type === 'cover' || ann.type === 'redact') {
    ctx.fillStyle = ann.type === 'redact' ? '#000000' : (ann.color || '#ffffff');
    ctx.fillRect(x, y, w, h);
  } else if (ann.type === 'highlight') {
    ctx.fillRect(x, y, w, h);
  } else if (ann.type === 'rect') {
    if (ann.fill && ann.fill !== 'none') {
      ctx.fillStyle = ann.fill;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = ann.color || '#2563eb';
    }
    if (lineWidth > 0) ctx.strokeRect(x, y, w, h);
  } else if (ann.type === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2);
    if (ann.fill && ann.fill !== 'none') {
      ctx.fillStyle = ann.fill;
      ctx.fill();
      ctx.fillStyle = ann.color || '#2563eb';
    }
    ctx.stroke();
  } else if (ann.type === 'underline') {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  } else if (ann.type === 'strike') {
    ctx.beginPath();
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
  } else if (ann.type === 'line' || ann.type === 'arrow') {
    const start = { x: ann.x1 * widthPx, y: ann.y1 * heightPx };
    const end = { x: ann.x2 * widthPx, y: ann.y2 * heightPx };
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    if (ann.type === 'arrow') {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy);
      if (length > 1) {
        const angle = Math.atan2(dy, dx);
        const head = Math.min(Math.max(8, lineWidth * 4.5), length * 0.42);
        for (const offset of [-0.42, 0.42]) {
          ctx.beginPath();
          ctx.moveTo(end.x, end.y);
          ctx.lineTo(end.x - head * Math.cos(angle + offset), end.y - head * Math.sin(angle + offset));
          ctx.stroke();
        }
      }
    }
  } else if (ann.type === 'freehand') {
    const pts = ann.points || [];
    if (pts.length) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x * widthPx, pts[0].y * heightPx);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x * widthPx, pts[i].y * heightPx);
      }
      ctx.stroke();
    }
  } else if (ann.type === 'text' || ann.type === 'signature') {
    drawTextContent(ctx, ann, x, y, w, h, heightPx);
  }
  ctx.restore();
}

function drawAnnotations() {
  const canvas = els.annotationCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const ann of currentAnnotations()) drawAnnotation(ctx, ann, canvas.width, canvas.height);
}

/* ------------------------------------------------------------------------- */
/* Rendering the page and selection                                          */
/* ------------------------------------------------------------------------- */

async function renderCurrentPage() {
  const page = currentPage();
  if (!page || !state.pdfjsDoc) return;
  const token = ++state.renderToken;
  if (state.renderTask) {
    try { state.renderTask.cancel(); } catch { /* already done */ }
    state.renderTask = null;
  }
  const jsPage = await state.pdfjsDoc.getPage(state.currentPage + 1);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = state.zoom;
  const viewport = jsPage.getViewport({ scale: scale * dpr });
  const cssWidth = viewport.width / dpr;
  const cssHeight = viewport.height / dpr;

  const canvas = els.canvas;
  const annotationCanvas = els.annotationCanvas;
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  annotationCanvas.width = canvas.width;
  annotationCanvas.height = canvas.height;
  annotationCanvas.style.width = `${cssWidth}px`;
  annotationCanvas.style.height = `${cssHeight}px`;
  els.stage.style.width = `${cssWidth}px`;
  els.stage.style.height = `${cssHeight}px`;

  const context = canvas.getContext('2d', { alpha: false });
  context.save();
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();
  const task = jsPage.render({ canvasContext: context, viewport });
  state.renderTask = task;
  try {
    await task.promise;
  } catch (error) {
    if (error?.name !== 'RenderingCancelledException') throw error;
    return;
  }
  if (token !== state.renderToken) return;
  state.renderTask = null;
  drawAnnotations();
  renderSelection();
  updatePageLabel();
  refreshPageFonts();
}

function renderSelection() {
  const ann = selectedAnnotation();
  if (!ann || !els.selection) {
    if (els.selection) els.selection.hidden = true;
    return;
  }
  els.selection.hidden = false;
  const box = annotationBox(ann);
  const stageRect = els.stage.getBoundingClientRect();
  const overlayRect = els.overlay.getBoundingClientRect();
  const width = overlayRect.width || stageRect.width;
  const height = overlayRect.height || stageRect.height;
  const left = box.x * width;
  const top = box.y * height;
  const boxWidth = Math.max(12, box.w * width);
  const boxHeight = Math.max(12, box.h * height);
  const selectionBox = els.selection.querySelector('.pdf-selection-box');
  if (!selectionBox) return;
  selectionBox.style.left = `${left}px`;
  selectionBox.style.top = `${top}px`;
  selectionBox.style.width = `${boxWidth}px`;
  selectionBox.style.height = `${boxHeight}px`;
  selectionBox.dataset.selectedId = ann.id;
  const showHandles = state.tool === 'select';
  selectionBox.querySelectorAll('.pdf-sel-handle').forEach((handle) => {
    handle.hidden = !showHandles;
  });
}

function updatePageLabel() {
  const total = state.pages.length;
  if (els.pageInput) {
    els.pageInput.value = String(state.currentPage + 1);
    els.pageInput.max = String(total);
  }
  if (els.pageTotal) els.pageTotal.textContent = String(total);
  if (els.pageCount) els.pageCount.textContent = `${total} page${total === 1 ? '' : 's'}`;
  if (els.prev) els.prev.disabled = state.currentPage <= 0;
  if (els.next) els.next.disabled = state.currentPage >= total - 1;
  if (els.zoomLabel) els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  $$('.pdf-thumb', els.thumbs).forEach((thumb, index) => {
    thumb.classList.toggle('is-active', index === state.currentPage);
    thumb.setAttribute('aria-current', index === state.currentPage ? 'page' : 'false');
  });
}

function updateAnnotationCount() {
  if (!els.annCount) return;
  const count = currentAnnotations().length;
  els.annCount.textContent = count ? `${count} edit${count === 1 ? '' : 's'} on this page` : 'No edits on this page';
}

/* ------------------------------------------------------------------------- */
/* Thumbnails                                                                */
/* ------------------------------------------------------------------------- */

function queueThumbnails() {
  const token = ++state.thumbToken;
  const total = state.pages.length;
  const limit = Math.min(total, 120);
  const run = async () => {
    for (let index = 0; index < limit; index += 1) {
      if (token !== state.thumbToken) return;
      const thumb = els.thumbs?.querySelector(`[data-thumb-index="${index}"] canvas`);
      if (!thumb) continue;
      try {
        const jsPage = await state.pdfjsDoc.getPage(index + 1);
        const viewport = jsPage.getViewport({ scale: 1 });
        const scale = 104 / viewport.width;
        await renderPdfPageToCanvas(jsPage, thumb, scale);
      } catch { /* leave the placeholder */ }
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  };
  run();
}

/* ------------------------------------------------------------------------- */
/* Loading a PDF                                                             */
/* ------------------------------------------------------------------------- */

function setImportStatus(message, kind = 'info') {
  if (!els.importStatus) return;
  els.importStatus.hidden = !message;
  els.importStatus.className = `doc-notice${kind === 'error' ? ' doc-notice-danger' : kind === 'success' ? ' doc-notice-success' : ''}`;
  els.importStatus.textContent = message;
}

async function loadFile(file) {
  if (!file) return;
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
    toast('Choose a PDF file.', 'error');
    return;
  }
  if (file.size > MAX_BYTES) {
    toast(`That PDF is ${formatBytes(file.size)}. Use a file under 100 MB.`, 'error');
    return;
  }
  state.loading = true;
  setImportStatus('Reading the PDF…');
  revealProgress(els.progress, false);
  try {
    const buffer = await readAsArrayBuffer(file);
    state.bytes = new Uint8Array(buffer);
    state.fileName = file.name;
    const doc = await openPdfDocument(state.bytes);
    state.pdfjsDoc = doc;
    state.pages = [];
    state.currentPage = 0;
    state.selectedId = null;
    for (let i = 0; i < doc.numPages; i += 1) {
      const page = await doc.getPage(i + 1);
      const viewport = page.getViewport({ scale: 1 });
      state.pages.push({
        index: i,
        displayW: viewport.width,
        displayH: viewport.height,
        rotation: page.rotate || 0,
        annotations: [],
        textItems: null,
        fonts: null
      });
    }
    if (!state.pages.length) throw new Error('The PDF has no pages.');
    resetHistory();
    els.empty.hidden = true;
    els.workspace.hidden = false;
    if (els.fileName) els.fileName.textContent = file.name;
    if (els.fileMeta) els.fileMeta.textContent = `${formatBytes(file.size)} · ${state.pages.length} page${state.pages.length === 1 ? '' : 's'}`;
    renderThumbnails();
    await renderCurrentPage();
    updateAnnotationCount();
    refreshPageFonts();
    setImportStatus(`Opened ${file.name}. Nothing has been uploaded; the file stays in this browser tab.`, 'success');
    toast(`Opened ${state.pages.length} page${state.pages.length === 1 ? '' : 's'}.`, 'success');
    if (state.pages.length > 200) {
      toast('This PDF has more than 200 pages. Thumbnails stop at 120 to keep the browser responsive.', 'info', 6000);
    }
  } catch (error) {
    console.error(error);
    state.pdfjsDoc = null;
    state.pages = [];
    els.workspace.hidden = true;
    els.empty.hidden = false;
    setImportStatus(error?.message?.includes('password')
      ? 'This PDF is password-protected. Remove the password in a PDF reader, then try again.'
      : (error?.message || 'The PDF could not be opened. It may be damaged or use an unsupported feature.'), 'error');
  } finally {
    state.loading = false;
  }
}

function renderThumbnails() {
  if (!els.thumbs) return;
  els.thumbs.innerHTML = state.pages.map((page, index) => `
    <button class="pdf-thumb" type="button" data-thumb-index="${index}" aria-label="Go to page ${index + 1}">
      <canvas width="104" height="${Math.round(104 * (page.displayH / page.displayW))}" aria-hidden="true"></canvas>
      <span>${index + 1}</span>
    </button>`).join('');
  $$('.pdf-thumb', els.thumbs).forEach((thumb) => {
    thumb.addEventListener('click', () => goToPage(Number(thumb.dataset.thumbIndex)));
  });
  queueThumbnails();
}

async function goToPage(index) {
  if (index < 0 || index >= state.pages.length || index === state.currentPage) return;
  state.currentPage = index;
  state.selectedId = null;
  updatePageLabel();
  updateAnnotationCount();
  await renderCurrentPage();
  if (els.thumbs) {
    els.thumbs.querySelector(`[data-thumb-index="${index}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

/* ------------------------------------------------------------------------- */
/* Tool selection and properties                                             */
/* ------------------------------------------------------------------------- */

function setTool(tool) {
  state.tool = tool;
  els.toolButtons.forEach((button) => {
    const active = button.dataset.pdfTool === tool;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-active', active);
  });
  if (els.toolHint) els.toolHint.textContent = TOOL_INFO[tool]?.hint || '';
  if (els.overlay) {
    els.overlay.classList.toggle('is-drawing', tool !== 'select');
    els.overlay.style.cursor = tool === 'select' ? 'default' : (tool === 'text' ? 'text' : 'crosshair');
  }
  if (tool !== 'select') {
    state.selectedId = null;
    renderSelection();
    renderProperties();
  } else {
    renderSelection();
  }
}

function propertyGroupsFor(type) {
  return {
    text: type === 'text' || type === 'signature',
    fill: type === 'rect' || type === 'ellipse' || type === 'text',
    stroke: true,
    line: ['underline', 'strike', 'freehand', 'rect', 'ellipse', 'line', 'arrow'].includes(type)
  };
}

function renderProperties() {
  const ann = selectedAnnotation();
  if (!ann) {
    if (els.propsEmpty) els.propsEmpty.hidden = false;
    if (els.propsBody) els.propsBody.hidden = true;
    if (els.detected) els.detected.hidden = true;
    return;
  }
  if (els.propsEmpty) els.propsEmpty.hidden = true;
  if (els.propsBody) els.propsBody.hidden = false;
  if (els.propType) els.propType.textContent = TOOL_INFO[ann.type]?.label || ann.type;
  const groups = propertyGroupsFor(ann.type);
  if (els.groupText) els.groupText.hidden = !groups.text;
  if (els.groupFill) els.groupFill.hidden = !groups.fill;
  if (els.groupLine) els.groupLine.hidden = !groups.line;

  if (els.propColor) els.propColor.value = ann.color || '#2563eb';
  if (els.propColorLabel) {
    els.propColorLabel.textContent = ann.type === 'cover' || ann.type === 'highlight' ? 'Cover colour' : 'Colour';
  }
  if (els.propFillEnabled) els.propFillEnabled.checked = Boolean(ann.fill && ann.fill !== 'none');
  if (els.propFill) els.propFill.value = ann.fill && ann.fill !== 'none' ? ann.fill : '#ffffff';
  if (els.propFillLabel) {
    els.propFillLabel.textContent = ann.type === 'text' ? 'Background fill' : 'Shape fill';
  }
  if (els.propOpacity) els.propOpacity.value = String(Math.round((ann.opacity ?? 1) * 100));
  if (els.propOpacityValue) els.propOpacityValue.textContent = `${Math.round((ann.opacity ?? 1) * 100)}%`;
  if (els.propLineWidth) els.propLineWidth.value = String(Math.round((ann.lineWidth || 0.002) * 1000));
  if (els.propLineWidthValue) els.propLineWidthValue.textContent = `${((ann.lineWidth || 0.002) * 1000).toFixed(1)}`;
  if (els.propText) els.propText.value = ann.text || '';
  if (els.propFont) els.propFont.value = ann.family || 'sans';
  if (els.propSize) els.propSize.value = String(Math.round((ann.size || 0.016) * 1000));
  if (els.propSizeValue) {
    const page = currentPage();
    const pt = (ann.size || 0.016) * (page?.displayH || 842);
    els.propSizeValue.textContent = `${pt.toFixed(1)} pt`;
  }
  if (els.propBold) els.propBold.checked = Boolean(ann.bold);
  if (els.propItalic) els.propItalic.checked = Boolean(ann.italic);
  if (els.propAlign) els.propAlign.value = ann.align || 'left';
  if (els.propLineHeight) els.propLineHeight.value = String(ann.lineHeight || 1.25);
  if (els.propLineHeightValue) els.propLineHeightValue.textContent = `${(ann.lineHeight || 1.25).toFixed(2)}×`;

  if (els.detected) {
    els.detected.hidden = !ann.detected;
    if (ann.detected) {
      els.detected.innerHTML = `<span aria-hidden="true">ⓘ</span><span><strong>Detected underneath:</strong> ${escapeHtml(ann.detected.label)}${ann.detected.family ? ` · closest available match: ${escapeHtml(friendlyFamily(ann.detected.family))}` : ''}${ann.detected.count ? '' : ' · colours sampled from the page'}</span>`;
    }
  }
  if (els.propMatch) els.propMatch.hidden = !ann.detected;
}

function applyPropertyChange(mutator, { redraw = true, commit = true } = {}) {
  const ann = selectedAnnotation();
  if (!ann) return;
  mutator(ann);
  if (redraw) drawAnnotations();
  renderSelection();
  if (commit) commitHistory();
}

function autoGrowText(ann) {
  const page = currentPage();
  if (!page) return;
  const displayHeight = (els.annotationCanvas?.height) || page.displayH;
  const width = Math.max(8, (ann.w || 0.3) * (els.annotationCanvas?.width || page.displayW));
  const fontPx = Math.max(4, (ann.size || 0.016) * displayHeight);
  const pad = Math.max(1.5, fontPx * 0.14);
  const ctx = els.annotationCanvas.getContext('2d');
  ctx.save();
  ctx.font = `${ann.italic ? 'italic ' : ''}${ann.bold ? '700' : '400'} ${fontPx}px ${FONT_STACKS[ann.family] || FONT_STACKS.sans}`;
  const lines = wrapText(ctx, ann.text || '', Math.max(1, width - pad * 2));
  ctx.restore();
  const needed = (pad * 2 + Math.max(1, lines.length) * fontPx * clamp(ann.lineHeight || 1.25, 0.9, 2.4)) / displayHeight;
  if (needed > (ann.h || 0)) {
    ann.h = clamp(needed, MIN_SIZE, 0.95);
    const box = annotationBox(ann);
    if (box.y + ann.h > 1) ann.y = Math.max(0, 1 - ann.h);
  }
}

function createAnnotation(type, box) {
  const page = currentPage();
  const base = {
    id: uid(),
    type,
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    color: '#2563eb',
    fill: '',
    opacity: 1,
    lineWidth: 0.002
  };
  if (type === 'cover') {
    base.color = '#ffffff';
    base.opacity = 1;
  } else if (type === 'highlight') {
    base.color = '#fde047';
    base.opacity = 0.35;
  } else if (type === 'underline' || type === 'strike') {
    base.color = type === 'strike' ? '#dc2626' : '#2563eb';
    base.lineWidth = 0.002;
  } else if (type === 'freehand') {
    base.color = '#dc2626';
    base.lineWidth = 0.0024;
    base.points = [{ x: box.x, y: box.y }];
  } else if (type === 'line' || type === 'arrow') {
    base.color = '#2563eb';
    base.lineWidth = 0.0022;
    base.x1 = box.x;
    base.y1 = box.y;
    base.x2 = box.x + box.w;
    base.y2 = box.y + box.h;
  } else if (type === 'text') {
    base.color = '#111827';
    base.fill = '#ffffff';
    base.size = 0.018;
    base.family = 'sans';
    base.bold = false;
    base.italic = false;
    base.align = 'left';
    base.lineHeight = 1.25;
    base.text = '';
  }
  if (type === 'redact') {
    base.color = '#000000';
    base.opacity = 1;
  } else if (type === 'signature') {
    base.color = '#111827';
    base.fill = '';
    base.size = 0.032;
    base.family = 'script';
    base.bold = false;
    base.italic = true;
    base.align = 'left';
    base.lineHeight = 1.1;
    base.text = 'Your Name';
  }
  if (type === 'rect' || type === 'ellipse') {
    base.fill = '';
    base.lineWidth = 0.0022;
  }
  if (page) base.page = page.index;
  return base;
}

/* ------------------------------------------------------------------------- */
/* Pointer interaction                                                       */
/* ------------------------------------------------------------------------- */

let drag = null;

function normalizedPoint(event) {
  const rect = els.overlay.getBoundingClientRect();
  return {
    x: clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
    y: clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1)
  };
}

function selectAnnotation(id) {
  state.selectedId = id;
  renderSelection();
  renderProperties();
}

function startCreate(tool, point) {
  const ann = createAnnotation(tool, { x: point.x, y: point.y, w: 0, h: 0 });
  currentAnnotations().push(ann);
  state.selectedId = ann.id;
  drag = { mode: 'create', tool, id: ann.id, start: point, current: point, moved: false };
  return ann;
}

function updateCreate(point) {
  const ann = findAnnotation(drag.id);
  if (!ann) return;
  drag.current = point;
  drag.moved = Math.abs(point.x - drag.start.x) > 0.002 || Math.abs(point.y - drag.start.y) > 0.002;
  if (ann.type === 'freehand') {
    const last = ann.points[ann.points.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 0.0015) ann.points.push(point);
  } else if (ann.type === 'line' || ann.type === 'arrow') {
    ann.x1 = drag.start.x;
    ann.y1 = drag.start.y;
    ann.x2 = point.x;
    ann.y2 = point.y;
  } else {
    const rect = clampRect(rectFromPoints(drag.start, point));
    ann.x = rect.x;
    ann.y = rect.y;
    ann.w = rect.w;
    ann.h = rect.h;
  }
  drawAnnotations();
  renderSelection();
}

async function finishCreate() {
  const ann = findAnnotation(drag.id);
  if (!ann) return;
  const box = annotationBox(ann);
  if (box.w < MIN_SIZE && box.h < MIN_SIZE) {
    currentAnnotations().splice(currentAnnotations().indexOf(ann), 1);
    state.selectedId = null;
    drawAnnotations();
    renderSelection();
    renderProperties();
    return;
  }
  if (ann.type !== 'freehand' && ann.type !== 'line' && ann.type !== 'arrow') {
    if (box.w < MIN_SIZE) ann.w = MIN_SIZE;
    if (box.h < MIN_SIZE) ann.h = MIN_SIZE;
  }
  if (ann.type === 'text') {
    ann.x = clamp(ann.x, 0, 0.68);
    ann.y = clamp(ann.y, 0, 0.94);
    ann.w = clamp(ann.w || 0.32, 0.12, 0.8);
    ann.h = clamp(ann.h || 0.06, 0.03, 0.5);
  }
  await applyDetection(ann);
  updateAnnotationCount();
  commitHistory();
}

function bindOverlay() {
  const overlay = els.overlay;
  if (!overlay) return;

  overlay.addEventListener('pointerdown', async (event) => {
    if (event.button !== 0 || !state.pdfjsDoc) return;
    const point = normalizedPoint(event);
    if (state.tool === 'select') {
      const hit = topAnnotationAt(point);
      if (hit) {
        selectAnnotation(hit.id);
        if (hit.type === 'text' && event.detail >= 2) {
          els.propText?.focus();
          return;
        }
        drag = {
          mode: 'move',
          id: hit.id,
          start: point,
          original: JSON.parse(JSON.stringify(hit)),
          moved: false
        };
        overlay.setPointerCapture(event.pointerId);
      } else {
        selectAnnotation(null);
      }
      return;
    }

    if (state.tool === 'text') {
      const ann = createAnnotation('text', {
        x: clamp(point.x, 0, 0.62),
        y: clamp(point.y, 0, 0.92),
        w: 0.34,
        h: 0.065
      });
      currentAnnotations().push(ann);
      state.selectedId = ann.id;
      await applyDetection(ann);
      autoGrowText(ann);
      drawAnnotations();
      renderSelection();
      renderProperties();
      updateAnnotationCount();
      commitHistory();
      setTool('select');
      setTimeout(() => els.propText?.focus(), 60);
      return;
    }

    const ann = startCreate(state.tool, point);
    overlay.setPointerCapture(event.pointerId);
    if (ann.type === 'freehand') {
      drawAnnotations();
      renderSelection();
    }
  });

  overlay.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const point = normalizedPoint(event);
    if (drag.mode === 'create') {
      updateCreate(point);
      return;
    }
    if (drag.mode === 'move') {
      const ann = findAnnotation(drag.id);
      if (!ann) return;
      const dx = point.x - drag.start.x;
      const dy = point.y - drag.start.y;
      if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) drag.moved = true;
      const restored = JSON.parse(JSON.stringify(drag.original));
      Object.assign(ann, restored);
      translateAnnotation(ann, dx, dy);
      drawAnnotations();
      renderSelection();
    }
  });

  const finish = async (event) => {
    if (!drag) return;
    if (drag.mode === 'create') await finishCreate();
    else if (drag.mode === 'move' && drag.moved) commitHistory();
    drag = null;
    try { overlay.releasePointerCapture(event.pointerId); } catch { /* not captured */ }
    renderProperties();
  };
  overlay.addEventListener('pointerup', finish);
  overlay.addEventListener('pointercancel', finish);
}

function bindSelectionHandles() {
  const layer = els.selection;
  if (!layer) return;
  layer.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('[data-handle]');
    if (!handle) return;
    const ann = selectedAnnotation();
    if (!ann) return;
    event.preventDefault();
    event.stopPropagation();
    drag = {
      mode: 'resize',
      id: ann.id,
      handle: handle.dataset.handle,
      start: normalizedPoint(event),
      startBox: annotationBox(ann),
      original: JSON.parse(JSON.stringify(ann)),
      moved: false
    };
    layer.setPointerCapture?.(event.pointerId);
  });
  layer.addEventListener('pointermove', (event) => {
    if (!drag || drag.mode !== 'resize') return;
    const ann = findAnnotation(drag.id);
    if (!ann) return;
    const point = normalizedPoint(event);
    Object.assign(ann, JSON.parse(JSON.stringify(drag.original)));
    resizeAnnotation(ann, drag.handle, drag.startBox, point);
    drag.moved = true;
    drawAnnotations();
    renderSelection();
  });
  const finish = (event) => {
    if (!drag || drag.mode !== 'resize') return;
    if (drag.moved) commitHistory();
    drag = null;
    try { layer.releasePointerCapture(event.pointerId); } catch { /* not captured */ }
    renderProperties();
  };
  layer.addEventListener('pointerup', finish);
  layer.addEventListener('pointercancel', finish);
}

/* ------------------------------------------------------------------------- */
/* Export                                                                    */
/* ------------------------------------------------------------------------- */

async function textAnnotationCanvas(ann, viewport) {
  const width = Math.max(2, Math.round((ann.w || 0.3) * viewport.width * TEXT_EXPORT_SCALE));
  const height = Math.max(2, Math.round((ann.h || 0.06) * viewport.height * TEXT_EXPORT_SCALE));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawTextContent(ctx, ann, 0, 0, width, height, viewport.height * TEXT_EXPORT_SCALE);
  return canvas;
}

function hexToPdfColor(PDFLib, hex) {
  const rgb = hexToRgb(hex);
  return PDFLib.rgb(rgb.r / 255, rgb.g / 255, rgb.b / 255);
}

async function drawAnnotationOnPdf(pdfPage, ann, viewport, toPdf, theta, PDFLib, doc) {
  const box = annotationBox(ann);
  const toPdfPoint = (x, y) => toPdf(x, y);
  const bottomLeft = toPdfPoint(box.x, box.y + box.h);
  const widthPt = box.w * viewport.width;
  const heightPt = box.h * viewport.height;
  const color = hexToPdfColor(PDFLib, ann.color || '#2563eb');
  const opacity = clamp(ann.opacity ?? 1, 0, 1);
  const lineWidthPt = Math.max(0.4, (ann.lineWidth || 0.002) * viewport.height);

  if (ann.type === 'cover' || ann.type === 'highlight' || ann.type === 'redact') {
    pdfPage.drawRectangle({
      x: bottomLeft.x,
      y: bottomLeft.y,
      width: widthPt,
      height: heightPt,
      rotate: PDFLib.degrees(theta * 180 / Math.PI),
      color,
      opacity
    });
    return;
  }

  if (ann.type === 'rect' || ann.type === 'ellipse') {
    const fill = ann.fill && ann.fill !== 'none' ? hexToPdfColor(PDFLib, ann.fill) : undefined;
    if (ann.type === 'rect') {
      pdfPage.drawRectangle({
        x: bottomLeft.x,
        y: bottomLeft.y,
        width: widthPt,
        height: heightPt,
        rotate: PDFLib.degrees(theta * 180 / Math.PI),
        color: fill,
        opacity: fill ? opacity : undefined,
        borderColor: color,
        borderWidth: lineWidthPt,
        borderOpacity: opacity
      });
    } else {
      const center = toPdfPoint(box.x + box.w / 2, box.y + box.h / 2);
      pdfPage.drawEllipse({
        x: center.x,
        y: center.y,
        xScale: Math.max(0.4, widthPt / 2),
        yScale: Math.max(0.4, heightPt / 2),
        rotate: PDFLib.degrees(theta * 180 / Math.PI),
        color: fill,
        opacity: fill ? opacity : undefined,
        borderColor: color,
        borderWidth: lineWidthPt,
        borderOpacity: opacity
      });
    }
    return;
  }

  if (ann.type === 'underline' || ann.type === 'strike') {
    const y = ann.type === 'underline' ? box.y + box.h : box.y + box.h / 2;
    const start = toPdfPoint(box.x, y);
    const end = toPdfPoint(box.x + box.w, y);
    pdfPage.drawLine({
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
      thickness: lineWidthPt,
      color,
      opacity
    });
    return;
  }

  if (ann.type === 'line' || ann.type === 'arrow') {
    const start = toPdfPoint(ann.x1, ann.y1);
    const end = toPdfPoint(ann.x2, ann.y2);
    pdfPage.drawLine({
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
      thickness: lineWidthPt,
      color,
      opacity,
      lineCap: PDFLib.LineCapStyle.Round
    });
    if (ann.type === 'arrow') {
      const dx = ann.x2 - ann.x1;
      const dy = ann.y2 - ann.y1;
      const length = Math.hypot(dx, dy);
      if (length > 1e-5) {
        const angle = Math.atan2(dy, dx);
        const head = Math.min(0.035, Math.max(0.008, length * 0.3));
        for (const offset of [-0.42, 0.42]) {
          const point = toPdfPoint(
            ann.x2 - head * Math.cos(angle + offset),
            ann.y2 - head * Math.sin(angle + offset)
          );
          pdfPage.drawLine({
            start: { x: end.x, y: end.y },
            end: { x: point.x, y: point.y },
            thickness: lineWidthPt,
            color,
            opacity,
            lineCap: PDFLib.LineCapStyle.Round
          });
        }
      }
    }
    return;
  }

  if (ann.type === 'freehand') {
    const points = ann.points || [];
    for (let i = 1; i < points.length; i += 1) {
      const a = toPdfPoint(points[i - 1].x, points[i - 1].y);
      const b = toPdfPoint(points[i].x, points[i].y);
      pdfPage.drawLine({
        start: { x: a.x, y: a.y },
        end: { x: b.x, y: b.y },
        thickness: lineWidthPt,
        color,
        opacity,
        lineCap: PDFLib.LineCapStyle.Round
      });
    }
    return;
  }

  if (ann.type === 'text' || ann.type === 'signature') {
    const canvas = await textAnnotationCanvas(ann, viewport);
    const bytes = await canvasToBytes(canvas, 'image/png');
    const image = await doc.embedPng(bytes);
    pdfPage.drawImage(image, {
      x: bottomLeft.x,
      y: bottomLeft.y,
      width: widthPt,
      height: heightPt,
      rotate: PDFLib.degrees(theta * 180 / Math.PI)
    });
  }
}

async function verifyExport(bytes) {
  const reopened = await openPdfDocument(bytes);
  if (reopened.numPages !== state.pages.length) {
    throw new Error(`The exported PDF reopened with ${reopened.numPages} pages instead of ${state.pages.length}.`);
  }
  let rendered = 0;
  let coverChecked = 0;
  for (let index = 0; index < state.pages.length; index += 1) {
    const annotations = state.pages[index].annotations;
    if (!annotations.length) continue;
    const page = await reopened.getPage(index + 1);
    const canvas = document.createElement('canvas');
    await renderPdfPageToCanvas(page, canvas, 0.6);
    rendered += 1;
    const solidCovers = annotations.filter((ann) => ann.type === 'cover' && (ann.opacity ?? 1) >= 0.99);
    if (solidCovers.length && canvas.width > 4 && canvas.height > 4) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      for (const cover of solidCovers) {
        const box = annotationBox(cover);
        const sx = clamp(box.x + box.w * 0.12, 0, 0.99);
        const sy = clamp(box.y + box.h * 0.12, 0, 0.99);
        const px = Math.round(sx * (canvas.width - 1));
        const py = Math.round(sy * (canvas.height - 1));
        try {
          const data = ctx.getImageData(px, py, 1, 1).data;
          const actual = `#${[data[0], data[1], data[2]].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
          if (colorDistance(actual, cover.color) > 70) {
            throw new Error('The exported PDF reopened, but a cover rectangle did not land where the preview showed it. Nothing was downloaded.');
          }
          coverChecked += 1;
        } catch (error) {
          if (error?.message?.includes('cover rectangle')) throw error;
        }
      }
    }
  }
  return { pages: reopened.numPages, rendered, coverChecked };
}

async function exportPdf() {
  if (!state.pdfjsDoc || state.exporting) return;
  const annotated = state.pages.some((page) => page.annotations.length);
  if (!annotated) {
    const proceed = await confirmAction({
      title: 'Export without edits?',
      message: 'This PDF has no covers, text or annotations yet. The downloaded file will be a copy of the original. Continue?',
      confirmLabel: 'Export a copy'
    });
    if (!proceed) return;
  }
  state.exporting = true;
  if (els.exportButton) els.exportButton.disabled = true;
  revealProgress(els.progress, true);
  setProgress(els.progress, 6, 'Reading the original PDF');
  try {
    const PDFLib = await ensurePdfLib();
    const doc = await PDFLib.PDFDocument.load(state.bytes.slice(), { ignoreEncryption: true });
    const pages = doc.getPages();
    if (pages.length !== state.pages.length) {
      throw new Error('The PDF page count changed while it was open. Reload the file and try again.');
    }
    const totalAnnotated = state.pages.reduce((sum, page) => sum + page.annotations.length, 0);
    let done = 0;
    for (let index = 0; index < state.pages.length; index += 1) {
      const annotations = state.pages[index].annotations;
      if (!annotations.length) continue;
      const jsPage = await state.pdfjsDoc.getPage(index + 1);
      if (annotations.some((ann) => ann.type === 'redact')) {
        /* True redaction: rasterize the whole page with annotations baked
           in, then replace the page with that image so hidden text is gone. */
        const canvas = document.createElement('canvas');
        await renderPdfPageToCanvas(jsPage, canvas, 2);
        const rctx = canvas.getContext('2d');
        for (const ann of annotations) drawAnnotation(rctx, ann, canvas.width, canvas.height);
        const imgBytes = await canvasToBytes(canvas, 'image/jpeg', 0.92);
        const embedded = await doc.embedJpg(imgBytes);
        const oldPage = pages[index];
        const { width: pw, height: ph } = oldPage.getSize();
        const rotation = oldPage.getRotation().angle;
        doc.removePage(index);
        const newPage = doc.insertPage(index, [pw, ph]);
        newPage.setRotation(PDFLib.degrees(rotation));
        newPage.drawImage(embedded, { x: 0, y: 0, width: pw, height: ph });
        pages[index] = newPage;
        done += annotations.length;
        setProgress(els.progress, 8 + Math.round((done / Math.max(1, totalAnnotated)) * 66), `Redacting page ${index + 1} (rasterized)`);
        continue;
      }
      const pdfPage = pages[index];
      const viewport = jsPage.getViewport({ scale: 1 });
      const toPdf = (x, y) => {
        const point = viewport.convertToPdfPoint(x * viewport.width, y * viewport.height);
        return { x: point[0], y: point[1] };
      };
      const origin = toPdf(0, 0);
      const xAxis = toPdf(1, 0);
      const theta = Math.atan2(xAxis.y - origin.y, xAxis.x - origin.x);
      for (const ann of annotations) {
        await drawAnnotationOnPdf(pdfPage, ann, viewport, toPdf, theta, PDFLib, doc);
        done += 1;
        setProgress(els.progress, 8 + Math.round((done / Math.max(1, totalAnnotated)) * 66), `Writing edit ${done} of ${totalAnnotated}`);
      }
    }
    doc.setTitle(state.fileName.replace(/\.pdf$/i, '') + ' — edited');
    doc.setAuthor('LetitEdit');
    doc.setSubject('PDF edited locally in the browser');
    doc.setProducer('LetitEdit browser tools');
    doc.setCreator('LetitEdit');
    setProgress(els.progress, 78, 'Saving the PDF');
    const bytes = await doc.save();
    setProgress(els.progress, 86, 'Reopening the exported PDF');
    const verification = await verifyExport(bytes);
    const name = safeFileName(state.fileName.replace(/\.pdf$/i, ''), 'document');
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `${name}-edited-${timestampSlug()}.pdf`);
    setProgress(els.progress, 100, 'Done');
    const coverText = verification.coverChecked
      ? `, ${verification.coverChecked} cover${verification.coverChecked === 1 ? '' : 's'} position-checked`
      : '';
    if (els.exportStatus) {
      els.exportStatus.textContent = `PDF exported and reopened: ${verification.pages} page${verification.pages === 1 ? '' : 's'}, ${verification.rendered} edited page${verification.rendered === 1 ? '' : 's'} rendered${coverText}.`;
    }
    toast(`PDF downloaded and reopened successfully: ${verification.pages} pages${coverText}.`, 'success', 6000);
  } catch (error) {
    console.error(error);
    if (els.exportStatus) els.exportStatus.textContent = error.message || 'The PDF export failed.';
    toast(error.message || 'The PDF export failed.', 'error', 7000);
  } finally {
    state.exporting = false;
    if (els.exportButton) els.exportButton.disabled = false;
    setTimeout(() => revealProgress(els.progress, false), 1200);
  }
}

/* ------------------------------------------------------------------------- */
/* Bindings                                                                  */
/* ------------------------------------------------------------------------- */

function bindDropzone() {
  if (!els.dropzone || !els.file) return;
  const open = () => els.file.click();
  els.dropzone.addEventListener('click', open);
  els.dropzone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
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
    if (file) loadFile(file);
  });
  els.file.addEventListener('change', () => {
    const file = els.file.files?.[0];
    if (file) loadFile(file);
    els.file.value = '';
  });
  els.replace?.addEventListener('click', () => els.file.click());
}

function bindToolbar() {
  els.prev?.addEventListener('click', () => goToPage(state.currentPage - 1));
  els.next?.addEventListener('click', () => goToPage(state.currentPage + 1));
  els.pageInput?.addEventListener('change', () => {
    const value = clamp(Number(els.pageInput.value) || 1, 1, state.pages.length || 1);
    goToPage(value - 1);
  });
  els.zoomOut?.addEventListener('click', async () => {
    state.zoom = clamp(state.zoom - 0.15, 0.5, 3);
    await renderCurrentPage();
  });
  els.zoomIn?.addEventListener('click', async () => {
    state.zoom = clamp(state.zoom + 0.15, 0.5, 3);
    await renderCurrentPage();
  });
  els.zoomFit?.addEventListener('click', async () => {
    const page = currentPage();
    if (!page) return;
    const available = Math.max(240, (els.stageWrap?.clientWidth || 800) - 36);
    state.zoom = clamp(available / page.displayW, 0.5, 3);
    await renderCurrentPage();
  });
  els.undo?.addEventListener('click', undo);
  els.redo?.addEventListener('click', redo);
  els.exportButton?.addEventListener('click', exportPdf);
  els.toolButtons.forEach((button) => {
    button.addEventListener('click', () => setTool(button.dataset.pdfTool));
  });
}

function bindProperties() {
  const bind = (element, eventName, mutator) => {
    element?.addEventListener(eventName, () => applyPropertyChange(mutator));
  };
  bind(els.propColor, 'input', (ann) => { ann.color = els.propColor.value; });
  els.propFillEnabled?.addEventListener('change', () => applyPropertyChange((ann) => {
    ann.fill = els.propFillEnabled.checked ? (els.propFill?.value || '#ffffff') : '';
  }));
  bind(els.propFill, 'input', (ann) => {
    ann.fill = els.propFill.value;
    if (els.propFillEnabled) els.propFillEnabled.checked = true;
  });
  els.propOpacity?.addEventListener('input', () => {
    if (els.propOpacityValue) els.propOpacityValue.textContent = `${els.propOpacity.value}%`;
    applyPropertyChange((ann) => { ann.opacity = Number(els.propOpacity.value) / 100; });
  });
  els.propLineWidth?.addEventListener('input', () => {
    if (els.propLineWidthValue) els.propLineWidthValue.textContent = (Number(els.propLineWidth.value) / 1000).toFixed(1);
    applyPropertyChange((ann) => { ann.lineWidth = Number(els.propLineWidth.value) / 1000; });
  });
  els.propText?.addEventListener('input', () => {
    applyPropertyChange((ann) => {
      ann.text = els.propText.value;
      autoGrowText(ann);
    }, { commit: false });
    scheduleTextCommit();
  });
  els.propText?.addEventListener('blur', () => commitHistory());
  els.propFont?.addEventListener('change', () => applyPropertyChange((ann) => {
    ann.family = els.propFont.value;
    autoGrowText(ann);
  }));
  els.propSize?.addEventListener('input', () => {
    if (els.propSizeValue) {
      const page = currentPage();
      const pt = (Number(els.propSize.value) / 1000) * (page?.displayH || 842);
      els.propSizeValue.textContent = `${pt.toFixed(1)} pt`;
    }
    applyPropertyChange((ann) => {
      ann.size = Number(els.propSize.value) / 1000;
      autoGrowText(ann);
    });
  });
  els.propBold?.addEventListener('change', () => applyPropertyChange((ann) => {
    ann.bold = els.propBold.checked;
    autoGrowText(ann);
  }));
  els.propItalic?.addEventListener('change', () => applyPropertyChange((ann) => {
    ann.italic = els.propItalic.checked;
    autoGrowText(ann);
  }));
  els.propAlign?.addEventListener('change', () => applyPropertyChange((ann) => { ann.align = els.propAlign.value; }));
  els.propLineHeight?.addEventListener('input', () => {
    if (els.propLineHeightValue) els.propLineHeightValue.textContent = `${Number(els.propLineHeight.value).toFixed(2)}×`;
    applyPropertyChange((ann) => {
      ann.lineHeight = Number(els.propLineHeight.value);
      autoGrowText(ann);
    });
  });
  els.propDelete?.addEventListener('click', () => {
    const ann = selectedAnnotation();
    if (!ann) return;
    const index = currentAnnotations().indexOf(ann);
    if (index >= 0) currentAnnotations().splice(index, 1);
    state.selectedId = null;
    drawAnnotations();
    renderSelection();
    renderProperties();
    updateAnnotationCount();
    commitHistory();
    toast('Edit removed. Use Undo to restore it.');
  });
  els.propDuplicate?.addEventListener('click', () => {
    const ann = selectedAnnotation();
    if (!ann) return;
    const copy = JSON.parse(JSON.stringify(ann));
    copy.id = uid();
    if (copy.type === 'freehand') copy.points = copy.points.map((p) => ({ x: clamp(p.x + 0.02, 0, 1), y: clamp(p.y + 0.02, 0, 1) }));
    else if (copy.type === 'line' || copy.type === 'arrow') {
      copy.x1 = clamp(copy.x1 + 0.02, 0, 1); copy.y1 = clamp(copy.y1 + 0.02, 0, 1);
      copy.x2 = clamp(copy.x2 + 0.02, 0, 1); copy.y2 = clamp(copy.y2 + 0.02, 0, 1);
    } else {
      copy.x = clamp((copy.x || 0) + 0.02, 0, 0.98);
      copy.y = clamp((copy.y || 0) + 0.02, 0, 0.98);
    }
    currentAnnotations().push(copy);
    state.selectedId = copy.id;
    drawAnnotations();
    renderSelection();
    renderProperties();
    updateAnnotationCount();
    commitHistory();
  });
  els.propMatch?.addEventListener('click', () => {
    const ann = selectedAnnotation();
    if (!ann?.detected) return;
    applyPropertyChange((target) => {
      target.family = ann.detected.family || target.family;
      if (ann.detected.sizeNorm) target.size = clamp(ann.detected.sizeNorm * 0.92, 0.006, 0.06);
      if (ann.type === 'text') {
        target.color = ann.detected.textColor || target.color;
        target.fill = ann.detected.backgroundColor || target.fill;
      } else {
        target.color = ann.detected.backgroundColor || target.color;
      }
      autoGrowText(target);
    });
    renderProperties();
    toast('Matched the closest available font, size and sampled colour.', 'success');
  });
}

function bindKeyboard() {
  document.addEventListener('keydown', (event) => {
    const tag = event.target?.tagName?.toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable;
    const mod = event.ctrlKey || event.metaKey;
    if (mod && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      undo();
      return;
    }
    if (mod && (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey))) {
      event.preventDefault();
      redo();
      return;
    }
    if (typing || !state.pdfjsDoc) return;
    const shortcuts = {
      v: 'select', c: 'cover', t: 'text', h: 'highlight', u: 'underline',
      s: 'strike', p: 'freehand', r: 'rect', e: 'ellipse', l: 'line', a: 'arrow'
    };
    if (shortcuts[event.key.toLowerCase()]) {
      setTool(shortcuts[event.key.toLowerCase()]);
      return;
    }
    if (event.key === 'Escape') {
      setTool('select');
      selectAnnotation(null);
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && state.selectedId) {
      event.preventDefault();
      els.propDelete?.click();
    }
  });
}

function bindZoomResize() {
  let timer = null;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (state.pdfjsDoc) renderSelection();
    }, 160);
  });
}

function init() {
  bindDropzone();
  bindToolbar();
  bindProperties();
  bindOverlay();
  bindSelectionHandles();
  bindKeyboard();
  bindZoomResize();
  setTool('select');
  renderProperties();
  updateHistoryButtons();
  if (typeof window !== 'undefined') {
    window.__pdfEditorTest = { state, currentAnnotations, annotationBox, renderCurrentPage };
  }
}

init();
