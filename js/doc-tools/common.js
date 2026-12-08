/* Shared helpers for the LetitEdit document tools.
 *
 * Everything here runs in the browser. Libraries are vendored locally:
 *   - pdf-lib  (create and modify PDF files)
 *   - pdf.js   (read and render existing PDF files)
 *   - JSZip    (read and write DOCX containers)
 */

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

export function on(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function debounce(fn, wait = 200) {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function safeFileName(name, fallback = 'document') {
  const cleaned = String(name || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);
  return cleaned || fallback;
}

export function timestampSlug(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function downloadText(text, filename, type = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], { type }), filename);
}

/* ------------------------------------------------------------------------- */
/* Toast + modal                                                             */
/* ------------------------------------------------------------------------- */

function toastStack() {
  let stack = document.querySelector('.doc-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'doc-toast-stack';
    stack.setAttribute('role', 'status');
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  return stack;
}

export function toast(message, kind = 'info', timeout = 4200) {
  const stack = toastStack();
  const item = document.createElement('div');
  item.className = `doc-toast${kind === 'success' ? ' doc-toast-success' : kind === 'error' ? ' doc-toast-error' : ''}`;
  item.textContent = message;
  stack.appendChild(item);
  setTimeout(() => {
    item.style.opacity = '0';
    item.style.transform = 'translateY(6px)';
    item.style.transition = 'opacity .18s ease, transform .18s ease';
    setTimeout(() => item.remove(), 220);
  }, timeout);
}

let modalResolve = null;

export function openModal({ title, body, actions = [], dismissible = true }) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'doc-modal';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-labelledby', 'doc-modal-title');
  wrap.innerHTML = `
    <div class="doc-modal-backdrop" data-modal-close></div>
    <div class="doc-modal-card" role="document">
      <h2 id="doc-modal-title">${escapeHtml(title)}</h2>
      <div class="doc-modal-body">${body}</div>
      <div class="doc-modal-actions"></div>
    </div>`;
  const actionWrap = $('.doc-modal-actions', wrap);
  actions.forEach((action) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `doc-btn ${action.kind === 'primary' ? 'doc-btn-primary' : action.kind === 'danger' ? 'doc-btn-danger' : 'doc-btn-ghost'}`;
    button.textContent = action.label;
    button.addEventListener('click', () => {
      if (action.onClick) action.onClick(wrap);
      if (action.close !== false) closeModal(action.value ?? action.label);
    });
    actionWrap.appendChild(button);
  });
  if (dismissible) {
    $('[data-modal-close]', wrap)?.addEventListener('click', () => closeModal(null));
    wrap.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeModal(null);
    });
  }
  document.body.appendChild(wrap);
  wrap.querySelector('button, input, textarea, select')?.focus();
  return new Promise((resolve) => { modalResolve = resolve; });
}

export function closeModal(value = null) {
  const existing = document.querySelector('.doc-modal');
  if (existing) existing.remove();
  if (modalResolve) {
    const resolve = modalResolve;
    modalResolve = null;
    resolve(value);
  }
}

export function confirmAction({ title = 'Are you sure?', message = '', confirmLabel = 'Continue', danger = false }) {
  return openModal({
    title,
    body: `<p class="doc-small" style="margin:0;color:var(--doc-muted)">${escapeHtml(message)}</p>`,
    actions: [
      { label: 'Cancel', kind: 'ghost', value: false },
      { label: confirmLabel, kind: danger ? 'danger' : 'primary', value: true }
    ]
  });
}

/* ------------------------------------------------------------------------- */
/* Local storage                                                             */
/* ------------------------------------------------------------------------- */

export function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function storageRemove(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

/* ------------------------------------------------------------------------- */
/* Lazy library loading                                                      */
/* ------------------------------------------------------------------------- */

const scriptCache = new Map();

export function ensureScript(src) {
  if (scriptCache.has(src)) return scriptCache.get(src);
  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === '1') { resolve(); return; }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.addEventListener('load', () => { script.dataset.loaded = '1'; resolve(); }, { once: true });
    script.addEventListener('error', () => reject(new Error(`Could not load ${src}`)), { once: true });
    document.head.appendChild(script);
  });
  scriptCache.set(src, promise);
  return promise;
}

export async function ensurePdfLib() {
  if (!window.PDFLib) await ensureScript('/vendor/pdf-lib/pdf-lib.min.js');
  return window.PDFLib;
}

export async function ensureJSZip() {
  if (!window.JSZip) await ensureScript('/vendor/jszip/jszip.min.js');
  return window.JSZip;
}

let pdfjsPromise = null;
export function loadPdfjs() {
  if (window.__LETITEDIT_PDFJS__) return Promise.resolve(window.__LETITEDIT_PDFJS__);
  if (pdfjsPromise) return pdfjsPromise;
  pdfjsPromise = import('/vendor/pdfjs/pdf.min.mjs').then((module) => {
    module.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
    window.__LETITEDIT_PDFJS__ = module;
    return module;
  });
  return pdfjsPromise;
}

/* ------------------------------------------------------------------------- */
/* File reading                                                              */
/* ------------------------------------------------------------------------- */

export function readAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('Could not read the file.'));
    reader.readAsArrayBuffer(file);
  });
}

export function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read the file.'));
    reader.readAsText(file);
  });
}

export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open the image.'));
    image.src = src;
  });
}

/* ------------------------------------------------------------------------- */
/* PDF reading                                                               */
/* ------------------------------------------------------------------------- */

export async function openPdfDocument(data) {
  const pdfjs = await loadPdfjs();
  /* PDF.js may transfer the buffer to its worker. Keep the caller's array
   * intact by passing a copy; exports verify and then download the same bytes. */
  const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new Uint8Array(data);
  return pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise;
}

export async function extractPdfText(file) {
  const buffer = file instanceof ArrayBuffer ? file : await readAsArrayBuffer(file);
  const doc = await openPdfDocument(buffer);
  const pages = [];
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    const items = content.items
      .filter((item) => typeof item.str === 'string')
      .map((item) => ({
        text: item.str,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width,
        height: item.height,
        fontSize: item.height || Math.hypot(item.transform[2], item.transform[3]) || 12,
        fontName: item.fontName || '',
        hasEol: Boolean(item.hasEOL)
      }));
    const text = items.map((item) => item.text).join(' ').replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
    pages.push({ number, text, items, width: page.view[2] - page.view[0], height: page.view[3] - page.view[1] });
  }
  const total = pages.reduce((sum, page) => sum + page.text.length, 0);
  return { pages, text: pages.map((page) => page.text).join('\n\n').trim(), characters: total, numPages: doc.numPages };
}

/* Extract PDF text while keeping visual lines and page breaks. Useful for
 * handwriting conversion, where paragraph structure matters. */
export async function extractPdfTextPreservingLines(file) {
  const buffer = file instanceof ArrayBuffer ? file : await readAsArrayBuffer(file);
  const doc = await openPdfDocument(buffer);
  const pages = [];
  let characters = 0;
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    const rows = new Map();
    for (const item of content.items) {
      if (typeof item.str !== 'string' || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] * 2) / 2;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push({ x: item.transform[4], text: item.str });
    }
    const lines = Array.from(rows.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([, items]) => items.sort((a, b) => a.x - b.x).map((item) => item.text).join('').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const text = lines.join('\n').trim();
    characters += text.length;
    pages.push({ number, text, lines });
  }
  return {
    pages,
    text: pages.map((page) => page.text).join('\n\n').trim(),
    characters,
    numPages: doc.numPages
  };
}

export async function renderPdfPageToCanvas(page, canvas, scale = 1.4) {
  const viewport = page.getViewport({ scale });
  const context = canvas.getContext('2d', { alpha: false });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: context, viewport }).promise;
  return viewport;
}

/* Best-effort font metadata for a rendered PDF page. PDF.js exposes font
 * objects on the page after the operator list is built. Some files return
 * only an internal name; callers must treat unknown values honestly. */
export async function pageFontInfo(page) {
  const info = new Map();
  try {
    await page.getOperatorList();
  } catch {
    return info;
  }
  const store = page.commonObjs;
  if (!store) return info;
  const seen = new Set();
  try {
    const content = await page.getTextContent();
    for (const item of content.items) {
      if (item.fontName && !seen.has(item.fontName)) {
        seen.add(item.fontName);
        if (store.has && store.has(item.fontName)) {
          const font = store.get(item.fontName);
          info.set(item.fontName, {
            name: font?.name || font?.loadedName || item.fontName,
            fallbackName: font?.fallbackName || '',
            bold: Boolean(font?.bold),
            italic: Boolean(font?.italic)
          });
        }
      }
    }
  } catch { /* keep whatever was found */ }
  return info;
}

/* Sample the rendered page under a rectangle to estimate text and background
 * colours. Returns CSS colours. */
export function sampleRegionColors(canvas, rect) {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const x = clamp(Math.round(rect.x), 0, canvas.width - 1);
  const y = clamp(Math.round(rect.y), 0, canvas.height - 1);
  const w = clamp(Math.round(rect.width), 1, canvas.width - x);
  const h = clamp(Math.round(rect.height), 1, canvas.height - y);
  let data;
  try {
    data = context.getImageData(x, y, w, h).data;
  } catch {
    return { text: '#111827', background: '#ffffff' };
  }
  const counts = new Map();
  let darkest = { l: 999, r: 17, g: 24, b: 39 };
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    if (data[i + 3] < 24) continue;
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (l < darkest.l) darkest = { l, r, g, b };
  }
  let bestKey = '15,15,15';
  let bestCount = -1;
  for (const [key, count] of counts) {
    if (count > bestCount) { bestCount = count; bestKey = key; }
  }
  const [br, bg, bb] = bestKey.split(',').map((value) => clamp((Number(value) << 4) + 8, 0, 255));
  const toHex = (r, g, b) => `#${[r, g, b].map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')).join('')}`;
  return {
    background: toHex(br, bg, bb),
    text: toHex(darkest.r, darkest.g, darkest.b)
  };
}

/* ------------------------------------------------------------------------- */
/* Canvas + PDF writing                                                      */
/* ------------------------------------------------------------------------- */

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The browser could not encode this image.'));
    }, type, quality);
  });
}

export async function canvasToBytes(canvas, type = 'image/png') {
  const blob = await canvasToBlob(canvas, type);
  return new Uint8Array(await blob.arrayBuffer());
}

export const A4 = { widthPt: 595.28, heightPt: 841.89, widthPx: 1240, heightPx: 1754 };

export async function pdfFromCanvasPages(canvases, options = {}) {
  const { PDFDocument } = await ensurePdfLib();
  const doc = await PDFDocument.create();
  const widthPt = options.widthPt || A4.widthPt;
  const heightPt = options.heightPt || A4.heightPt;
  for (const canvas of canvases) {
    const bytes = await canvasToBytes(canvas, options.imageType || 'image/png');
    const image = (options.imageType === 'image/jpeg')
      ? await doc.embedJpg(bytes)
      : await doc.embedPng(bytes);
    const page = doc.addPage([widthPt, heightPt]);
    page.drawImage(image, { x: 0, y: 0, width: widthPt, height: heightPt });
  }
  if (options.title) doc.setTitle(options.title);
  if (options.author) doc.setAuthor(options.author);
  if (options.subject) doc.setSubject(options.subject);
  doc.setProducer('LetitEdit browser tools');
  doc.setCreator('LetitEdit');
  return doc.save();
}

/* ------------------------------------------------------------------------- */
/* DOCX reading                                                              */
/* ------------------------------------------------------------------------- */

export async function parseDocx(file) {
  const JSZip = await ensureJSZip();
  const buffer = file instanceof ArrayBuffer ? file : await readAsArrayBuffer(file);
  const zip = await JSZip.loadAsync(buffer);
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('This does not look like a Word .docx document.');
  const xml = await documentFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('The Word document XML could not be read.');
  const NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const blocks = [];
  const body = doc.getElementsByTagNameNS(NS, 'body')[0] || doc.documentElement;

  const textOf = (node) => {
    let out = '';
    const walk = (current) => {
      for (const child of current.childNodes) {
        if (child.nodeType !== 1) continue;
        if (child.localName === 't') out += child.textContent || '';
        else if (child.localName === 'tab') out += '\t';
        else if (child.localName === 'br' || child.localName === 'cr') out += '\n';
        else walk(child);
      }
    };
    walk(node);
    return out;
  };

  const styleOf = (paragraph) => {
    const style = paragraph.getElementsByTagNameNS(NS, 'pStyle')[0];
    return style ? style.getAttributeNS(NS, 'val') || style.getAttribute('w:val') || '' : '';
  };

  const readParagraph = (paragraph) => {
    const text = textOf(paragraph).replace(/\u00a0/g, ' ').trim();
    if (!text) return null;
    const style = styleOf(paragraph);
    const numbered = paragraph.getElementsByTagNameNS(NS, 'numPr').length > 0;
    let type = 'paragraph';
    if (/^Heading([1-6])$/i.test(style) || /^Title$/i.test(style)) type = 'heading';
    else if (numbered) type = 'bullet';
    return { type, text, style };
  };

  for (const child of body.children) {
    if (child.localName === 'p') {
      const block = readParagraph(child);
      if (block) blocks.push(block);
    } else if (child.localName === 'tbl') {
      const rows = [];
      for (const row of child.getElementsByTagNameNS(NS, 'tr')) {
        const cells = [];
        for (const cell of row.getElementsByTagNameNS(NS, 'tc')) {
          const paragraphs = Array.from(cell.getElementsByTagNameNS(NS, 'p')).map((p) => textOf(p).trim()).filter(Boolean);
          cells.push(paragraphs.join(' '));
        }
        if (cells.length) rows.push(cells);
      }
      if (rows.length) blocks.push({ type: 'table', rows });
    }
  }

  const text = blocks.map((block) => {
    if (block.type === 'table') return block.rows.map((row) => row.join('\t')).join('\n');
    if (block.type === 'heading') return `\n${block.text}\n`;
    if (block.type === 'bullet') return `• ${block.text}`;
    return block.text;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();

  return { blocks, text, paragraphs: blocks.filter((block) => block.type !== 'table') };
}

/* ------------------------------------------------------------------------- */
/* DOCX writing                                                              */
/* ------------------------------------------------------------------------- */

function docxRun(text, options = {}) {
  const props = [];
  if (options.bold) props.push('<w:b/>');
  if (options.italic) props.push('<w:i/>');
  if (options.underline) props.push('<w:u w:val="single"/>');
  if (options.color) props.push(`<w:color w:val="${String(options.color).replace('#', '').toUpperCase()}"/>`);
  if (options.size) props.push(`<w:sz w:val="${Math.round(options.size * 2)}"/><w:szCs w:val="${Math.round(options.size * 2)}"/>`);
  if (options.rtl) props.push('<w:rtl/>');
  if (options.font) props.push(`<w:rFonts w:ascii="${escapeXml(options.font)}" w:hAnsi="${escapeXml(options.font)}" w:cs="${escapeXml(options.font)}"/>`);
  const rPr = props.length ? `<w:rPr>${props.join('')}</w:rPr>` : '';
  return `<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
}

function docxParagraph(block) {
  const pPr = [];
  if (block.rtl) pPr.push('<w:bidi/>');
  if (block.align) pPr.push(`<w:jc w:val="${escapeXml(block.align)}"/>`);
  if (block.spacingAfter != null || block.spacingBefore != null) {
    pPr.push(`<w:spacing${block.spacingBefore != null ? ` w:before="${Math.round(block.spacingBefore * 20)}"` : ''}${block.spacingAfter != null ? ` w:after="${Math.round(block.spacingAfter * 20)}"` : ''} w:line="${Math.round((block.lineHeight || 1.15) * 240)}" w:lineRule="auto"/>`);
  }
  if (block.indent) pPr.push(`<w:ind w:left="${Math.round(block.indent * 20)}" w:hanging="${Math.round((block.hanging || 0) * 20)}"/>`);
  if (block.borderBottom) pPr.push('<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="D8E2F0"/></w:pBdr>');
  if (block.keepNext) pPr.push('<w:keepNext/>');
  const props = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
  const runs = Array.isArray(block.runs)
    ? block.runs.map((run) => docxRun(run.text, run)).join('')
    : docxRun(block.text || '', block);
  return `<w:p>${props}${runs}</w:p>`;
}

function docxImage(block, context) {
  const dataUrl = block.dataUrl || '';
  const match = /^data:(image\/(png|jpeg|jpg));base64,(.+)$/.exec(dataUrl);
  if (!match) return '';
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const extension = mime === 'image/png' ? 'png' : 'jpeg';
  const index = context.images.length + 1;
  const relId = `rIdImg${index}`;
  const fileName = `image${index}.${extension}`;
  context.images.push({ relId, fileName, mime, base64: match[3] });
  const cx = Math.round((block.widthInches || 1.2) * 914400);
  const cy = Math.round((block.heightInches || 1.2) * 914400);
  return `<w:p><w:pPr><w:jc w:val="${escapeXml(block.align || 'center')}"/><w:spacing w:after="80"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="Photo ${index}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${index}" name="${fileName}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function docxTable(block, context) {
  const rows = block.rows || [];
  const border = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="D8E2F0"/><w:left w:val="single" w:sz="4" w:color="D8E2F0"/><w:bottom w:val="single" w:sz="4" w:color="D8E2F0"/><w:right w:val="single" w:sz="4" w:color="D8E2F0"/><w:insideH w:val="single" w:sz="4" w:color="D8E2F0"/><w:insideV w:val="single" w:sz="4" w:color="D8E2F0"/></w:tblBorders>';
  const body = rows.map((row) => {
    const cells = row.map((cell) => {
      const width = typeof cell === 'object' && cell?.width ? `<w:tcW w:w="${Math.round(cell.width)}" w:type="pct"/>` : '<w:tcW w:w="0" w:type="auto"/>';
      let content;
      if (cell && Array.isArray(cell.blocks)) {
        content = cell.blocks.map((item) => docxBlock(item, context)).join('');
      } else {
        const text = typeof cell === 'string' ? cell : (cell?.text || '');
        const bold = typeof cell === 'object' && cell?.bold;
        content = docxParagraph({ text, bold, size: block.size || 10, color: block.color, rtl: block.rtl });
      }
      return `<w:tc><w:tcPr>${width}</w:tcPr>${content}</w:tc>`;
    }).join('');
    return `<w:tr>${cells}</w:tr>`;
  }).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${border}</w:tblPr>${body}</w:tbl>`;
}

function docxBlock(block, context) {
  if (!block) return '';
  if (block.type === 'table') return docxTable(block, context);
  if (block.type === 'image') return docxImage(block, context);
  if (block.type === 'pageBreak') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  if (block.type === 'spacer') return `<w:p><w:pPr><w:spacing w:after="${Math.round((block.height || 8) * 20)}"/></w:pPr></w:p>`;
  if (block.type === 'heading') {
    return docxParagraph({
      ...block,
      bold: true,
      size: block.size || 15,
      color: block.color || '0F172A',
      spacingBefore: block.spacingBefore ?? 10,
      spacingAfter: block.spacingAfter ?? 4,
      borderBottom: block.borderBottom ?? false,
      keepNext: true
    });
  }
  if (block.type === 'bullet') {
    return docxParagraph({ ...block, text: `•  ${block.text}`, indent: block.indent || 8, hanging: 8, size: block.size || 10.5 });
  }
  return docxParagraph({ ...block, size: block.size || 10.5 });
}

export async function createDocx(blocks, options = {}) {
  const JSZip = await ensureJSZip();
  const zip = new JSZip();
  const context = { images: [] };
  const body = (blocks || []).map((block) => docxBlock(block, context)).join('');

  const pageWidth = options.pageWidth || 11906;
  const pageHeight = options.pageHeight || 16838;
  const margin = options.margin || 850;
  const sectPr = `<w:sectPr><w:pgSz w:w="${pageWidth}" w:h="${pageHeight}"/><w:pgMar w:top="${margin}" w:right="${margin}" w:bottom="${margin}" w:left="${margin}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
<w:body>${body}${sectPr}</w:body></w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style>
</w:styles>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Default Extension="png" ContentType="image/png"/>
<Default Extension="jpeg" ContentType="image/jpeg"/>
<Default Extension="jpg" ContentType="image/jpeg"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

  const imageRels = context.images.map((image) => `<Relationship Id="${image.relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${image.fileName}"/>`).join('');
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
${imageRels}
</Relationships>`;

  const now = new Date().toISOString();
  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<dc:title>${escapeXml(options.title || 'Document')}</dc:title><dc:creator>${escapeXml(options.author || 'LetitEdit')}</dc:creator><cp:lastModifiedBy>LetitEdit</cp:lastModifiedBy><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`;

  const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>LetitEdit</Application></Properties>`;

  zip.file('[Content_Types].xml', contentTypes);
  zip.file('_rels/.rels', rootRels);
  zip.file('word/document.xml', documentXml);
  zip.file('word/styles.xml', stylesXml);
  zip.file('word/_rels/document.xml.rels', docRels);
  context.images.forEach((image) => {
    zip.file(`word/media/${image.fileName}`, image.base64, { base64: true });
  });
  zip.file('docProps/core.xml', coreXml);
  zip.file('docProps/app.xml', appXml);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
}

/* ------------------------------------------------------------------------- */
/* Google Fonts (handwriting)                                                */
/* ------------------------------------------------------------------------- */

const googleFontLinks = new Map();

export function googleFontHref(families) {
  const list = families
    .map((family) => `family=${encodeURIComponent(family).replace(/%20/g, '+')}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${list}&display=swap`;
}

export async function loadGoogleFont(family, sample = 'Aa Bb Cc 123') {
  if (!family) return false;
  const key = String(family);
  if (!googleFontLinks.has(key)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = googleFontHref([key]);
    link.dataset.googleFont = key;
    document.head.appendChild(link);
    googleFontLinks.set(key, new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        /* A slow CJK family should not poison the cache: a later attempt or the
         * PDF export can retry instead of silently using a printed fallback. */
        if (!ok) googleFontLinks.delete(key);
        resolve(ok);
      };
      link.addEventListener('load', async () => {
        try {
          await document.fonts.load(`40px "${key}"`, sample);
          await document.fonts.ready;
          /* Check the same sample that was loaded. A CJK family is split into
           * unicode-range subsets, so checking the default Latin probe can
           * report failure even when the requested script is ready. */
          done(document.fonts.check(`40px "${key}"`, sample));
        } catch {
          done(false);
        }
      }, { once: true });
      link.addEventListener('error', () => done(false), { once: true });
      /* Large CJK handwriting families can take longer than a Latin font. */
      setTimeout(() => done(false), 30000);
    }));
  }
  return googleFontLinks.get(key);
}

export async function loadGoogleFonts(families, sample) {
  const results = await Promise.allSettled(families.map((family) => loadGoogleFont(family, sample)));
  return results.map((result) => result.status === 'fulfilled' && result.value);
}

/* Load a font preview when its card becomes visible, so 60 handwriting fonts
 * are not requested at once. */
export function observeFontPreview(element, family, sample) {
  if (!('IntersectionObserver' in window)) {
    loadGoogleFont(family, sample);
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        observer.disconnect();
        loadGoogleFont(family, sample);
      }
    }
  }, { rootMargin: '120px' });
  observer.observe(element);
}

/* ------------------------------------------------------------------------- */
/* Pointer helpers                                                           */
/* ------------------------------------------------------------------------- */

export function pointerPosition(event, element) {
  const rect = element.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    clientX: event.clientX,
    clientY: event.clientY
  };
}

export function setProgress(container, percent, label) {
  const fill = container.querySelector('.doc-progress-fill');
  const text = container.querySelector('.doc-progress-label span:last-child');
  const left = container.querySelector('.doc-progress-label span:first-child');
  if (fill) fill.style.width = `${clamp(percent, 0, 100)}%`;
  if (text && label != null) text.textContent = label;
  if (left && label != null && !left.textContent) left.textContent = 'Working';
}

export function revealProgress(container, visible) {
  if (container) container.hidden = !visible;
}

/* ------------------------------------------------------------------------- */
/* Text statistics used by the word counter and reports                      */
/* ------------------------------------------------------------------------- */

export function splitSentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+(?=[A-Z0-9"“'‘])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function splitParagraphs(text) {
  return String(text || '')
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function splitWords(text) {
  return String(text || '')
    .replace(/[’']/g, "'")
    .match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
}
