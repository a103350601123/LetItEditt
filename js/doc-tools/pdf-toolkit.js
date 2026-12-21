/* LetitEdit PDF toolkit: merger, splitter, compressor, JPG-to-PDF,
 * PDF-to-JPG and organizer. One module, driven by data-pdf-tool on the page.
 * Everything runs locally: pdf-lib writes, PDF.js renders, JSZip bundles.
 * No file is uploaded anywhere. */

import {
  $, escapeHtml, formatBytes, safeFileName, downloadBlob, toast,
  ensurePdfLib, ensureJSZip, loadPdfjs, readAsArrayBuffer, canvasToBlob,
  renderPdfPageToCanvas
} from './common.js';
import {
  PDF_LIMITS, parsePageRanges, parseRangeGroups, moveItem, normalizeRotation,
  pageSizeFor, fitRect, targetBytesFromKb, compressionPlan,
  rasterSettingsForBudget, validatePdfFile, validateImageFile,
  pdfLoadErrorMessage
} from './pdf-core.js';

const app = $('#pdf-tool-app');
const TOOL = app?.dataset.pdfTool || '';

const state = {
  files: [],        // merger: {file, bytes, pages} ; jpg-to-pdf: {file, url, width, height}
  pdf: null,        // single-PDF tools: {file, bytes, pages, pdfjsDoc}
  organizer: [],    // [{index, rotation, deleted, thumb}]
  resultUrl: null,
  busy: false
};

/* ------------------------------------------------------------------ */
/* Shared UI helpers                                                   */
/* ------------------------------------------------------------------ */

function setStatus(message, kind = 'info') {
  const el = $('#pdf-status');
  if (!el) return;
  el.hidden = !message;
  el.className = `doc-notice${kind === 'error' ? ' doc-notice-error' : kind === 'warn' ? ' doc-notice-warn' : ''}`;
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  el.textContent = message || '';
}

function setProgress(done, total, label) {
  const wrap = $('#pdf-progress');
  if (!wrap) return;
  if (total == null) { wrap.hidden = true; return; }
  wrap.hidden = false;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  wrap.querySelector('.doc-progress-fill').style.width = `${pct}%`;
  wrap.querySelector('.doc-progress-label').innerHTML =
    `<span>${escapeHtml(label || 'Working')}</span><span>${done} / ${total}</span>`;
}

function showResult(blob, filename, summaryHtml) {
  if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
  state.resultUrl = URL.createObjectURL(blob);
  const panel = $('#pdf-result');
  panel.hidden = false;
  panel.innerHTML = `
    <div class="doc-panel-head"><h2>Your file is ready</h2>
      <span class="doc-small doc-muted">${escapeHtml(formatBytes(blob.size))}</span></div>
    <div class="doc-panel-body doc-stack">
      <div class="pdf-result-summary">${summaryHtml}</div>
      <div class="doc-row pdf-result-actions">
        <a class="doc-btn doc-btn-primary" href="${state.resultUrl}" download="${escapeHtml(filename)}">Download ${escapeHtml(filename)}</a>
        <span class="doc-hint">Created locally in this tab. Download it before closing the page.</span>
      </div>
    </div>`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function baseName(name) {
  return safeFileName(String(name || 'document').replace(/\.[^.]+$/, ''), 'document');
}

async function loadPdfLibDoc(bytes, fileName) {
  const PDFLib = await ensurePdfLib();
  let doc;
  try {
    doc = await PDFLib.PDFDocument.load(bytes.slice(), { ignoreEncryption: false });
  } catch (error) {
    throw new Error(pdfLoadErrorMessage(error, fileName));
  }
  if (doc.isEncrypted) {
    throw new Error(pdfLoadErrorMessage(new Error('encrypted'), fileName));
  }
  return { PDFLib, doc };
}

async function readSinglePdf(file) {
  const problem = validatePdfFile(file);
  if (problem) throw new Error(problem);
  const bytes = new Uint8Array(await readAsArrayBuffer(file));
  const { doc } = await loadPdfLibDoc(bytes, file.name);
  const pages = doc.getPageCount();
  if (pages > PDF_LIMITS.maxPages) {
    throw new Error(`"${file.name}" has ${pages} pages. This browser tool supports up to ${PDF_LIMITS.maxPages} pages at a time.`);
  }
  return { file, bytes, pages, pdfjsDoc: null };
}

async function pdfjsFor(entry) {
  if (!entry.pdfjsDoc) {
    const pdfjs = await loadPdfjs();
    try {
      entry.pdfjsDoc = await pdfjs.getDocument({
        data: new Uint8Array(entry.bytes), isEvalSupported: false
      }).promise;
    } catch (error) {
      throw new Error(pdfLoadErrorMessage(error, entry.file.name));
    }
  }
  return entry.pdfjsDoc;
}

function dropzoneHtml({ id, accept, multiple, title, hint }) {
  return `
    <div class="doc-dropzone" id="${id}-dropzone" role="button" tabindex="0" aria-label="${escapeHtml(title)}">
      <input id="${id}-file" type="file" accept="${accept}"${multiple ? ' multiple' : ''}>
      <strong>${escapeHtml(title)}</strong>
      <span>${escapeHtml(hint)}</span>
      <span class="doc-btn doc-btn-soft doc-btn-small" aria-hidden="true">Choose ${multiple ? 'files' : 'a file'}</span>
    </div>`;
}

function wireDropzone(id, onFiles) {
  const zone = $(`#${id}-dropzone`);
  const input = $(`#${id}-file`);
  if (!zone || !input) return;
  input.addEventListener('change', () => {
    if (input.files.length) onFiles(Array.from(input.files));
    input.value = '';
  });
  zone.addEventListener('click', (event) => {
    if (event.target !== input) input.click();
  });
  zone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); }
  });
  ['dragenter', 'dragover'].forEach((name) => zone.addEventListener(name, (event) => {
    event.preventDefault(); zone.classList.add('is-dragover');
  }));
  ['dragleave', 'drop'].forEach((name) => zone.addEventListener(name, (event) => {
    event.preventDefault(); zone.classList.remove('is-dragover');
  }));
  zone.addEventListener('drop', (event) => {
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) onFiles(files);
  });
}

function fileRowButtons(index, total, kind) {
  return `
    <div class="pdf-row-actions">
      <button class="doc-btn doc-btn-small" type="button" data-move="-1" data-index="${index}" ${index === 0 ? 'disabled' : ''} aria-label="Move ${kind} ${index + 1} up">↑</button>
      <button class="doc-btn doc-btn-small" type="button" data-move="1" data-index="${index}" ${index === total - 1 ? 'disabled' : ''} aria-label="Move ${kind} ${index + 1} down">↓</button>
      <button class="doc-btn doc-btn-small doc-btn-danger" type="button" data-remove="${index}" aria-label="Remove ${kind} ${index + 1}">Remove</button>
    </div>`;
}

async function guard(fn) {
  if (state.busy) return;
  state.busy = true;
  setStatus('');
  try {
    await fn();
  } catch (error) {
    setStatus(error.message || 'Something went wrong. Your original file is unchanged.', 'error');
  } finally {
    state.busy = false;
    setProgress(null);
  }
}

/* ------------------------------------------------------------------ */
/* 1. PDF Merger                                                       */
/* ------------------------------------------------------------------ */

function renderMerger() {
  app.innerHTML = `
    ${dropzoneHtml({ id: 'pdf', accept: 'application/pdf,.pdf', multiple: true,
      title: 'Add PDF files to merge',
      hint: 'Choose files or drop them here · up to 50 files, 100 MB each · nothing is uploaded' })}
    <div class="doc-notice" id="pdf-status" role="status" aria-live="polite" hidden></div>
    <div id="pdf-list"></div>
    <div class="doc-progress" id="pdf-progress" hidden>
      <div class="doc-progress-track"><div class="doc-progress-fill"></div></div>
      <div class="doc-progress-label"><span>Merging</span><span></span></div>
    </div>
    <div class="doc-row pdf-main-actions">
      <button class="doc-btn doc-btn-primary" id="pdf-run" type="button" disabled>Merge PDFs</button>
      <span class="doc-hint" id="pdf-summary">Add at least two PDFs. Use ↑ ↓ to set the order — pages follow file order.</span>
    </div>
    <section class="doc-panel" id="pdf-result" hidden></section>`;

  const listEl = $('#pdf-list');
  const draw = () => {
    const totalPages = state.files.reduce((sum, f) => sum + f.pages, 0);
    listEl.innerHTML = state.files.length ? `<ol class="pdf-file-list">${state.files.map((entry, i) => `
      <li class="pdf-file-row" draggable="true" data-index="${i}">
        <span class="pdf-file-order" aria-hidden="true">${i + 1}</span>
        <span class="pdf-file-meta"><strong>${escapeHtml(entry.file.name)}</strong>
          <span class="doc-small doc-muted">${entry.pages} page${entry.pages === 1 ? '' : 's'} · ${formatBytes(entry.file.size)}</span></span>
        ${fileRowButtons(i, state.files.length, 'file')}
      </li>`).join('')}</ol>` : '';
    $('#pdf-run').disabled = state.files.length < 2;
    $('#pdf-summary').textContent = state.files.length
      ? `${state.files.length} file${state.files.length === 1 ? '' : 's'} · ${totalPages} pages total. Drag rows or use ↑ ↓ to reorder.`
      : 'Add at least two PDFs. Use ↑ ↓ to set the order — pages follow file order.';
  };

  listEl.addEventListener('click', (event) => {
    const move = event.target.closest('[data-move]');
    const remove = event.target.closest('[data-remove]');
    if (move) {
      const from = Number(move.dataset.index);
      state.files = moveItem(state.files, from, from + Number(move.dataset.move));
      draw();
    } else if (remove) {
      state.files.splice(Number(remove.dataset.remove), 1);
      draw();
    }
  });
  let dragIndex = null;
  listEl.addEventListener('dragstart', (event) => {
    dragIndex = Number(event.target.closest('[data-index]')?.dataset.index);
  });
  listEl.addEventListener('dragover', (event) => event.preventDefault());
  listEl.addEventListener('drop', (event) => {
    event.preventDefault();
    const target = Number(event.target.closest('[data-index]')?.dataset.index);
    if (Number.isInteger(dragIndex) && Number.isInteger(target)) {
      state.files = moveItem(state.files, dragIndex, target);
      draw();
    }
    dragIndex = null;
  });

  wireDropzone('pdf', (files) => guard(async () => {
    for (const file of files) {
      if (state.files.length >= PDF_LIMITS.maxMergeFiles) {
        throw new Error(`You can merge up to ${PDF_LIMITS.maxMergeFiles} files at a time.`);
      }
      const totalBytes = state.files.reduce((sum, f) => sum + f.file.size, 0) + file.size;
      if (totalBytes > PDF_LIMITS.maxTotalBytes) {
        throw new Error('Those files add up to more than 200 MB, which is too much for reliable browser merging. Merge in smaller batches.');
      }
      state.files.push(await readSinglePdf(file));
      draw();
    }
    const totalPages = state.files.reduce((sum, f) => sum + f.pages, 0);
    if (totalPages > PDF_LIMITS.maxPages) {
      setStatus(`That is ${totalPages} pages in total. Merging supports up to ${PDF_LIMITS.maxPages} pages — remove a file or merge in batches.`, 'warn');
    }
  }));

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const totalPages = state.files.reduce((sum, f) => sum + f.pages, 0);
    if (totalPages > PDF_LIMITS.maxPages) {
      throw new Error(`That is ${totalPages} pages. Merging supports up to ${PDF_LIMITS.maxPages} pages at a time.`);
    }
    const PDFLib = await ensurePdfLib();
    const out = await PDFLib.PDFDocument.create();
    let done = 0;
    for (const entry of state.files) {
      const { doc } = await loadPdfLibDoc(entry.bytes, entry.file.name);
      const copied = await out.copyPages(doc, doc.getPageIndices());
      copied.forEach((page) => out.addPage(page));
      done += 1;
      setProgress(done, state.files.length, 'Merging');
    }
    out.setProducer('LetitEdit PDF Merger');
    out.setCreator('LetitEdit');
    const bytes = await out.save({ useObjectStreams: true });
    showResult(new Blob([bytes], { type: 'application/pdf' }), 'merged.pdf',
      `<p>Merged <strong>${state.files.length} PDFs</strong> into one file with <strong>${out.getPageCount()} pages</strong>, in the order you set. Text stays selectable — pages are copied, not photographed.</p>`);
    toast('Merged PDF ready', 'success');
  }));
  draw();
}

/* ------------------------------------------------------------------ */
/* Shared single-PDF shell (splitter, compressor, pdf-to-jpg, organizer) */
/* ------------------------------------------------------------------ */

function singlePdfShell({ title, hint, controlsHtml, runLabel }) {
  app.innerHTML = `
    ${dropzoneHtml({ id: 'pdf', accept: 'application/pdf,.pdf', multiple: false, title, hint })}
    <div class="doc-notice" id="pdf-status" role="status" aria-live="polite" hidden></div>
    <div id="pdf-loaded" hidden>
      <p class="pdf-loaded-meta" id="pdf-loaded-meta"></p>
      ${controlsHtml}
      <div id="pdf-pages"></div>
      <div class="doc-progress" id="pdf-progress" hidden>
        <div class="doc-progress-track"><div class="doc-progress-fill"></div></div>
        <div class="doc-progress-label"><span>Working</span><span></span></div>
      </div>
      <div class="doc-row pdf-main-actions">
        <button class="doc-btn doc-btn-primary" id="pdf-run" type="button">${escapeHtml(runLabel)}</button>
        <button class="doc-btn doc-btn-ghost" id="pdf-reset" type="button">Open a different PDF</button>
      </div>
    </div>
    <section class="doc-panel" id="pdf-result" hidden></section>`;
  $('#pdf-reset').addEventListener('click', () => {
    state.pdf = null;
    state.organizer = [];
    $('#pdf-loaded').hidden = true;
    $('#pdf-result').hidden = true;
    setStatus('');
  });
}

function wireSinglePdf(onLoaded) {
  wireDropzone('pdf', (files) => guard(async () => {
    state.pdf = await readSinglePdf(files[0]);
    state.organizer = [];
    $('#pdf-loaded').hidden = false;
    $('#pdf-result').hidden = true;
    $('#pdf-loaded-meta').innerHTML =
      `<strong>${escapeHtml(state.pdf.file.name)}</strong> · ${state.pdf.pages} page${state.pdf.pages === 1 ? '' : 's'} · ${formatBytes(state.pdf.file.size)} · processed locally, never uploaded`;
    if (onLoaded) await onLoaded(state.pdf);
  }));
}

async function renderThumbs(container, entry, maxThumbs = 100) {
  const doc = await pdfjsFor(entry);
  const count = Math.min(entry.pages, maxThumbs);
  container.innerHTML = Array.from({ length: count }, (_, i) => `
    <figure class="pdf-thumb" data-page="${i}">
      <span class="pdf-thumb-canvas"></span>
      <figcaption>Page ${i + 1}</figcaption>
    </figure>`).join('') +
    (entry.pages > maxThumbs
      ? `<p class="doc-hint">Showing the first ${maxThumbs} of ${entry.pages} pages as thumbnails.</p>` : '');
  for (let i = 0; i < count; i += 1) {
    const page = await doc.getPage(i + 1);
    const canvas = document.createElement('canvas');
    await renderPdfPageToCanvas(page, canvas, 0.28);
    container.querySelector(`[data-page="${i}"] .pdf-thumb-canvas`)?.replaceChildren(canvas);
  }
}

/* ------------------------------------------------------------------ */
/* 2. PDF Splitter                                                     */
/* ------------------------------------------------------------------ */

function renderSplitter() {
  singlePdfShell({
    title: 'Open a PDF to split',
    hint: 'Choose a file or drop it here · up to 100 MB · nothing is uploaded',
    runLabel: 'Split PDF',
    controlsHtml: `
      <div class="doc-stack">
        <fieldset class="pdf-fieldset">
          <legend>How do you want to split it?</legend>
          <label class="doc-check"><input type="radio" name="split-mode" value="extract" checked>
            <span><strong>Extract pages into one PDF</strong> — keep only the pages below</span></label>
          <label class="doc-check"><input type="radio" name="split-mode" value="ranges">
            <span><strong>Each range as its own PDF</strong> — downloaded together as a ZIP</span></label>
          <label class="doc-check"><input type="radio" name="split-mode" value="every">
            <span><strong>Every page as its own PDF</strong> — downloaded together as a ZIP</span></label>
        </fieldset>
        <div class="doc-field" id="split-range-field">
          <label class="doc-label" for="split-range">Pages or ranges</label>
          <input class="doc-input" id="split-range" type="text" inputmode="text"
            placeholder="For example 1-3, 5, 8-" autocomplete="off">
          <p class="doc-hint" id="split-range-hint">Use commas between pages or ranges. “8-” means page 8 to the end.</p>
        </div>
      </div>`
  });

  const mode = () => document.querySelector('input[name="split-mode"]:checked').value;
  app.addEventListener('change', (event) => {
    if (event.target.name === 'split-mode') {
      $('#split-range-field').hidden = mode() === 'every';
    }
  });

  wireSinglePdf(async (entry) => {
    $('#split-range').placeholder = `For example 1-${Math.min(3, entry.pages)}, ${entry.pages}`;
    await renderThumbs($('#pdf-pages'), entry);
  });

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const entry = state.pdf;
    if (!entry) throw new Error('Open a PDF first.');
    const PDFLib = await ensurePdfLib();
    const { doc } = await loadPdfLibDoc(entry.bytes, entry.file.name);
    const makePdf = async (indexes) => {
      const out = await PDFLib.PDFDocument.create();
      const copied = await out.copyPages(doc, indexes);
      copied.forEach((page) => out.addPage(page));
      out.setProducer('LetitEdit PDF Splitter');
      return out.save({ useObjectStreams: true });
    };
    const stem = baseName(entry.file.name);

    if (mode() === 'extract') {
      const { pages, errors } = parsePageRanges($('#split-range').value, entry.pages);
      if (errors.length) throw new Error(errors.join(' '));
      const bytes = await makePdf(pages);
      showResult(new Blob([bytes], { type: 'application/pdf' }), `${stem}-pages.pdf`,
        `<p>Extracted <strong>${pages.length} page${pages.length === 1 ? '' : 's'}</strong> (${pages.map((p) => p + 1).join(', ')}) into a new PDF. Text stays selectable.</p>`);
    } else if (mode() === 'ranges') {
      const { groups, errors } = parseRangeGroups($('#split-range').value, entry.pages);
      if (errors.length) throw new Error(errors.join(' '));
      const JSZip = await ensureJSZip();
      const zip = new JSZip();
      for (let i = 0; i < groups.length; i += 1) {
        const label = groups[i].length === 1
          ? `page-${groups[i][0] + 1}`
          : `pages-${groups[i][0] + 1}-${groups[i][groups[i].length - 1] + 1}`;
        zip.file(`${stem}-${label}.pdf`, await makePdf(groups[i]));
        setProgress(i + 1, groups.length, 'Splitting');
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      showResult(blob, `${stem}-split.zip`,
        `<p>Created <strong>${groups.length} PDFs</strong>, one per range, bundled in a ZIP.</p>`);
    } else {
      if (entry.pages > PDF_LIMITS.maxRenderPages) {
        throw new Error(`This PDF has ${entry.pages} pages. Splitting into single pages supports up to ${PDF_LIMITS.maxRenderPages} at a time — use ranges instead.`);
      }
      const JSZip = await ensureJSZip();
      const zip = new JSZip();
      for (let i = 0; i < entry.pages; i += 1) {
        zip.file(`${stem}-page-${String(i + 1).padStart(3, '0')}.pdf`, await makePdf([i]));
        setProgress(i + 1, entry.pages, 'Splitting');
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      showResult(blob, `${stem}-pages.zip`,
        `<p>Split into <strong>${entry.pages} single-page PDFs</strong>, bundled in a ZIP.</p>`);
    }
    toast('Split complete', 'success');
  }));
}

/* ------------------------------------------------------------------ */
/* 3. PDF Compressor                                                   */
/* ------------------------------------------------------------------ */

function renderCompressor() {
  singlePdfShell({
    title: 'Open a PDF to compress',
    hint: 'Choose a file or drop it here · up to 100 MB · nothing is uploaded',
    runLabel: 'Compress PDF',
    controlsHtml: `
      <div class="doc-stack">
        <div class="doc-field">
          <span class="doc-label" id="target-label">Target size</span>
          <div class="pdf-target-row" role="group" aria-labelledby="target-label">
            ${[100, 200, 500, 1024].map((kb) => `
              <button class="doc-btn doc-btn-small pdf-target-btn" type="button" data-target-kb="${kb}"
                aria-pressed="${kb === 200}">${kb >= 1024 ? '1 MB' : `${kb} KB`}</button>`).join('')}
            <label class="pdf-custom-target">Custom
              <input class="doc-input doc-input-small" id="target-custom" type="number" min="20" max="51200"
                inputmode="numeric" placeholder="KB" aria-label="Custom target size in kilobytes"> KB
            </label>
          </div>
          <p class="doc-hint">1 KB here means 1,000 bytes, so the result also fits limits counted as 1,024-byte KB.</p>
        </div>
        <fieldset class="pdf-fieldset">
          <legend>Compression method</legend>
          <label class="doc-check"><input type="radio" name="compress-mode" value="auto" checked>
            <span><strong>Auto</strong> — first re-save efficiently (keeps selectable text); only if that is still over target, rebuild pages as compressed images</span></label>
          <label class="doc-check"><input type="radio" name="compress-mode" value="optimize">
            <span><strong>Keep text (optimize only)</strong> — never rasterize; may not reach a small target</span></label>
          <label class="doc-check"><input type="radio" name="compress-mode" value="raster">
            <span><strong>Smallest size (rebuild as images)</strong> — strongest compression; text becomes part of the image and is no longer selectable or searchable</span></label>
        </fieldset>
        <div class="doc-notice doc-notice-warn">
          <span aria-hidden="true">ⓘ</span>
          <span><strong>Honest limit:</strong> a text-heavy PDF cannot always shrink to 100 KB while keeping selectable text. If the target needs the image rebuild, the result panel will say so clearly — it is never labelled lossless.</span>
        </div>
      </div>`
  });

  let targetKb = 200;
  app.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-target-kb]');
    if (!btn) return;
    targetKb = Number(btn.dataset.targetKb);
    $('#target-custom').value = '';
    app.querySelectorAll('[data-target-kb]').forEach((el) =>
      el.setAttribute('aria-pressed', String(el === btn)));
  });
  $('#target-custom').addEventListener('input', (event) => {
    const value = Number(event.target.value);
    if (value > 0) {
      targetKb = value;
      app.querySelectorAll('[data-target-kb]').forEach((el) => el.setAttribute('aria-pressed', 'false'));
    }
  });

  wireSinglePdf(async (entry) => {
    const plan = compressionPlan(entry.file.size, targetBytesFromKb(targetKb));
    if (plan.tier === 'already') {
      setStatus(`This PDF is already ${formatBytes(entry.file.size)}, under your ${targetKb} KB target. You can still optimize it, or choose a smaller target.`, 'info');
    }
  });

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const entry = state.pdf;
    if (!entry) throw new Error('Open a PDF first.');
    const target = targetBytesFromKb(targetKb);
    if (!target) throw new Error('Choose a target size first.');
    const mode = document.querySelector('input[name="compress-mode"]:checked').value;
    const stem = baseName(entry.file.name);
    const PDFLib = await ensurePdfLib();

    /* Tier 1: efficient re-save. Keeps text, fonts and vectors. */
    let optimized = null;
    if (mode !== 'raster') {
      setProgress(0, 1, 'Optimizing');
      const { doc } = await loadPdfLibDoc(entry.bytes, entry.file.name);
      doc.setProducer('LetitEdit PDF Compressor');
      optimized = await doc.save({ useObjectStreams: true });
      setProgress(1, 1, 'Optimizing');
      if (optimized.length <= target || mode === 'optimize') {
        const smaller = optimized.length < entry.file.size;
        const bytes = smaller ? optimized : entry.bytes;
        showResult(new Blob([bytes], { type: 'application/pdf' }), `${stem}-compressed.pdf`, `
          <p>Before: <strong>${formatBytes(entry.file.size)}</strong> · After: <strong>${formatBytes(bytes.length)}</strong>
          · Target: ${targetKb} KB.</p>
          <p>${bytes.length <= target
            ? 'Under your target with selectable text kept (efficient re-save, no rasterizing).'
            : `<strong>Still over your ${targetKb} KB target.</strong> Keeping selectable text has a size floor for this file. Choose Auto or “Smallest size” to rebuild pages as images, or pick a larger target.`}
          ${smaller ? '' : ' The re-save was not smaller than the original, so the original file is offered unchanged.'}</p>`);
        toast('Compression finished', 'success');
        return;
      }
    }

    /* Tier 2: rasterize pages to JPEG and rebuild. Clearly labelled. */
    if (entry.pages > PDF_LIMITS.maxRenderPages) {
      throw new Error(`Rebuilding as images supports up to ${PDF_LIMITS.maxRenderPages} pages; this PDF has ${entry.pages}. Use “Keep text” or split the PDF first.`);
    }
    const doc = await pdfjsFor(entry);
    const budgetPerPage = Math.max(6000, Math.floor((target * 0.92) / entry.pages));
    let { dpi } = rasterSettingsForBudget(budgetPerPage);
    let result = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const out = await PDFLib.PDFDocument.create();
      for (let i = 0; i < entry.pages; i += 1) {
        const page = await doc.getPage(i + 1);
        const viewport = page.getViewport({ scale: 1 });
        const canvas = document.createElement('canvas');
        await renderPdfPageToCanvas(page, canvas, dpi / 72);
        /* Binary-search JPEG quality to fit the per-page budget. */
        let lo = 0.25; let hi = 0.92; let best = null;
        for (let step = 0; step < 6; step += 1) {
          const quality = (lo + hi) / 2;
          const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
          if (blob.size <= budgetPerPage) { best = blob; lo = quality; } else { hi = quality; }
        }
        if (!best) best = await canvasToBlob(canvas, 'image/jpeg', 0.25);
        const image = await out.embedJpg(new Uint8Array(await best.arrayBuffer()));
        const pdfPage = out.addPage([viewport.width, viewport.height]);
        pdfPage.drawImage(image, { x: 0, y: 0, width: viewport.width, height: viewport.height });
        setProgress(i + 1, entry.pages, `Rebuilding pages at ${dpi} DPI`);
      }
      out.setProducer('LetitEdit PDF Compressor');
      result = await out.save({ useObjectStreams: true });
      if (result.length <= target) break;
      dpi = Math.max(45, Math.round(dpi * 0.72));
    }

    const keptOptimized = optimized && optimized.length < result.length;
    const bytes = keptOptimized ? optimized : result;
    showResult(new Blob([bytes], { type: 'application/pdf' }), `${stem}-compressed.pdf`, `
      <p>Before: <strong>${formatBytes(entry.file.size)}</strong> · After: <strong>${formatBytes(bytes.length)}</strong>
      · Target: ${targetKb} KB.</p>
      <p>${bytes.length <= target
        ? 'Under your target.'
        : `<strong>Still over your ${targetKb} KB target</strong> — this is the smallest result reached. Very small targets may be impossible for this document; try a larger target or split the PDF.`}</p>
      <p>${keptOptimized
        ? 'The efficient re-save (selectable text kept) was smaller than the image rebuild, so that version is offered.'
        : '<strong>Method used: pages rebuilt as compressed images.</strong> Text is now part of the image — it looks the same but is no longer selectable, searchable or copyable. Keep your original if you need the text layer.'}</p>`);
    toast('Compression finished', 'success');
  }));
}

/* ------------------------------------------------------------------ */
/* 4. JPG to PDF                                                       */
/* ------------------------------------------------------------------ */

function renderJpgToPdf() {
  app.innerHTML = `
    ${dropzoneHtml({ id: 'pdf', accept: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp', multiple: true,
      title: 'Add images to convert',
      hint: 'JPG, PNG or WebP · up to 100 images, 50 MB each · one image per page · nothing is uploaded' })}
    <div class="doc-notice" id="pdf-status" role="status" aria-live="polite" hidden></div>
    <div id="pdf-list"></div>
    <div class="doc-stack" id="pdf-controls" hidden>
      <div class="doc-grid doc-grid-3">
        <div class="doc-field">
          <label class="doc-label" for="jpg-size">Page size</label>
          <select class="doc-select" id="jpg-size">
            <option value="a4" selected>A4</option>
            <option value="letter">US Letter</option>
            <option value="fit">Fit image (no white border)</option>
          </select>
        </div>
        <div class="doc-field">
          <label class="doc-label" for="jpg-orientation">Orientation</label>
          <select class="doc-select" id="jpg-orientation">
            <option value="auto" selected>Auto per image</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </div>
        <div class="doc-field">
          <label class="doc-label" for="jpg-margin">Margin</label>
          <select class="doc-select" id="jpg-margin">
            <option value="0">None</option>
            <option value="18">Small (6 mm)</option>
            <option value="36" selected>Normal (13 mm)</option>
            <option value="54">Large (19 mm)</option>
          </select>
        </div>
      </div>
    </div>
    <div class="doc-progress" id="pdf-progress" hidden>
      <div class="doc-progress-track"><div class="doc-progress-fill"></div></div>
      <div class="doc-progress-label"><span>Building PDF</span><span></span></div>
    </div>
    <div class="doc-row pdf-main-actions">
      <button class="doc-btn doc-btn-primary" id="pdf-run" type="button" disabled>Create PDF</button>
      <span class="doc-hint" id="pdf-summary">Add at least one image. Use ↑ ↓ to set page order.</span>
    </div>
    <section class="doc-panel" id="pdf-result" hidden></section>`;

  const listEl = $('#pdf-list');
  const draw = () => {
    listEl.innerHTML = state.files.length ? `<ol class="pdf-file-list">${state.files.map((entry, i) => `
      <li class="pdf-file-row">
        <img class="pdf-file-thumb" src="${entry.url}" alt="">
        <span class="pdf-file-meta"><strong>${escapeHtml(entry.file.name)}</strong>
          <span class="doc-small doc-muted">${entry.width} × ${entry.height}px · ${formatBytes(entry.file.size)}</span></span>
        ${fileRowButtons(i, state.files.length, 'image')}
      </li>`).join('')}</ol>` : '';
    $('#pdf-controls').hidden = !state.files.length;
    $('#pdf-run').disabled = !state.files.length;
    $('#pdf-summary').textContent = state.files.length
      ? `${state.files.length} image${state.files.length === 1 ? '' : 's'} → ${state.files.length} page${state.files.length === 1 ? '' : 's'}. Use ↑ ↓ to set page order.`
      : 'Add at least one image. Use ↑ ↓ to set page order.';
  };
  listEl.addEventListener('click', (event) => {
    const move = event.target.closest('[data-move]');
    const remove = event.target.closest('[data-remove]');
    if (move) {
      const from = Number(move.dataset.index);
      state.files = moveItem(state.files, from, from + Number(move.dataset.move));
      draw();
    } else if (remove) {
      const [gone] = state.files.splice(Number(remove.dataset.remove), 1);
      if (gone) URL.revokeObjectURL(gone.url);
      draw();
    }
  });

  wireDropzone('pdf', (files) => guard(async () => {
    for (const file of files) {
      if (state.files.length >= PDF_LIMITS.maxImages) {
        throw new Error(`You can convert up to ${PDF_LIMITS.maxImages} images at a time.`);
      }
      const problem = validateImageFile(file);
      if (problem) throw new Error(problem);
      const url = URL.createObjectURL(file);
      const bitmap = await createImageBitmap(file).catch(() => null);
      if (!bitmap) { URL.revokeObjectURL(url); throw new Error(`"${file.name}" could not be decoded as an image.`); }
      state.files.push({ file, url, width: bitmap.width, height: bitmap.height });
      bitmap.close?.();
      draw();
    }
  }));

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const PDFLib = await ensurePdfLib();
    const out = await PDFLib.PDFDocument.create();
    const sizeKey = $('#jpg-size').value;
    const orientation = $('#jpg-orientation').value;
    const margin = sizeKey === 'fit' ? 0 : Number($('#jpg-margin').value);
    for (let i = 0; i < state.files.length; i += 1) {
      const entry = state.files[i];
      const bytes = new Uint8Array(await readAsArrayBuffer(entry.file));
      let image;
      if (/\.png$/i.test(entry.file.name) || entry.file.type === 'image/png') {
        image = await out.embedPng(bytes);
      } else if (/\.jpe?g$/i.test(entry.file.name) || entry.file.type === 'image/jpeg') {
        image = await out.embedJpg(bytes);
      } else {
        /* WebP: re-encode through canvas so pdf-lib can embed it. */
        const bitmap = await createImageBitmap(entry.file);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width; canvas.height = bitmap.height;
        canvas.getContext('2d').drawImage(bitmap, 0, 0);
        bitmap.close?.();
        image = await out.embedJpg(new Uint8Array(
          await (await canvasToBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer()));
      }
      const pageSize = pageSizeFor(sizeKey, orientation, entry.width, entry.height);
      const page = out.addPage([pageSize.width, pageSize.height]);
      const rect = fitRect(entry.width, entry.height, pageSize.width, pageSize.height, margin);
      page.drawImage(image, rect);
      setProgress(i + 1, state.files.length, 'Building PDF');
    }
    out.setProducer('LetitEdit JPG to PDF');
    const bytes = await out.save({ useObjectStreams: true });
    showResult(new Blob([bytes], { type: 'application/pdf' }), 'images.pdf',
      `<p>Created a <strong>${out.getPageCount()}-page PDF</strong> from your images, in the order shown. JPG and PNG files are embedded without re-encoding; WebP is converted to JPG first.</p>`);
    toast('PDF ready', 'success');
  }));
  draw();
}

/* ------------------------------------------------------------------ */
/* 5. PDF to JPG                                                       */
/* ------------------------------------------------------------------ */

function renderPdfToJpg() {
  singlePdfShell({
    title: 'Open a PDF to convert to images',
    hint: 'Choose a file or drop it here · up to 100 MB · nothing is uploaded',
    runLabel: 'Convert to images',
    controlsHtml: `
      <div class="doc-stack">
        <div class="doc-field">
          <label class="doc-label" for="pages-range">Pages</label>
          <input class="doc-input" id="pages-range" type="text" placeholder="All pages" autocomplete="off">
          <p class="doc-hint">Leave empty for all pages, or enter ranges like 1-3, 5.</p>
        </div>
        <div class="doc-grid doc-grid-3">
          <div class="doc-field">
            <label class="doc-label" for="pages-format">Format</label>
            <select class="doc-select" id="pages-format">
              <option value="image/jpeg" selected>JPG (smaller)</option>
              <option value="image/png">PNG (sharper text)</option>
            </select>
          </div>
          <div class="doc-field">
            <label class="doc-label" for="pages-dpi">Resolution</label>
            <select class="doc-select" id="pages-dpi">
              <option value="72">72 DPI — screen</option>
              <option value="150" selected>150 DPI — documents</option>
              <option value="200">200 DPI — print</option>
              <option value="300">300 DPI — high print (slow, large)</option>
            </select>
          </div>
          <div class="doc-field">
            <label class="doc-label" for="pages-quality">JPG quality <span class="doc-muted" id="pages-quality-value">88%</span></label>
            <input class="doc-range" id="pages-quality" type="range" min="40" max="98" step="1" value="88">
          </div>
        </div>
      </div>`
  });
  $('#pages-quality').addEventListener('input', (event) => {
    $('#pages-quality-value').textContent = `${event.target.value}%`;
  });

  wireSinglePdf(async (entry) => {
    await renderThumbs($('#pdf-pages'), entry);
  });

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const entry = state.pdf;
    if (!entry) throw new Error('Open a PDF first.');
    const rangeText = $('#pages-range').value.trim();
    let indexes;
    if (!rangeText) {
      indexes = Array.from({ length: entry.pages }, (_, i) => i);
    } else {
      const parsed = parsePageRanges(rangeText, entry.pages);
      if (parsed.errors.length) throw new Error(parsed.errors.join(' '));
      indexes = parsed.pages;
    }
    if (indexes.length > PDF_LIMITS.maxRenderPages) {
      throw new Error(`That is ${indexes.length} pages. Converting supports up to ${PDF_LIMITS.maxRenderPages} pages at a time — enter a smaller range.`);
    }
    const format = $('#pages-format').value;
    const ext = format === 'image/png' ? 'png' : 'jpg';
    const dpi = Number($('#pages-dpi').value);
    const quality = Number($('#pages-quality').value) / 100;
    const doc = await pdfjsFor(entry);
    const stem = baseName(entry.file.name);
    const rendered = [];
    for (let n = 0; n < indexes.length; n += 1) {
      const page = await doc.getPage(indexes[n] + 1);
      const canvas = document.createElement('canvas');
      await renderPdfPageToCanvas(page, canvas, dpi / 72);
      if (format === 'image/jpeg') {
        /* JPEG has no transparency: flatten on white. */
        const flat = document.createElement('canvas');
        flat.width = canvas.width; flat.height = canvas.height;
        const ctx = flat.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, flat.width, flat.height);
        ctx.drawImage(canvas, 0, 0);
        rendered.push(await canvasToBlob(flat, format, quality));
      } else {
        rendered.push(await canvasToBlob(canvas, format));
      }
      setProgress(n + 1, indexes.length, `Rendering at ${dpi} DPI`);
    }
    if (rendered.length === 1) {
      showResult(rendered[0], `${stem}-page-${indexes[0] + 1}.${ext}`,
        `<p>Rendered page ${indexes[0] + 1} at ${dpi} DPI as ${ext.toUpperCase()}.</p>`);
    } else {
      const JSZip = await ensureJSZip();
      const zip = new JSZip();
      rendered.forEach((blob, n) => {
        zip.file(`${stem}-page-${String(indexes[n] + 1).padStart(3, '0')}.${ext}`, blob);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      showResult(blob, `${stem}-images.zip`,
        `<p>Rendered <strong>${rendered.length} pages</strong> at ${dpi} DPI as ${ext.toUpperCase()}, bundled in a ZIP.</p>`);
    }
    toast('Images ready', 'success');
  }));
}

/* ------------------------------------------------------------------ */
/* 6. PDF Organizer                                                    */
/* ------------------------------------------------------------------ */

function renderOrganizer() {
  singlePdfShell({
    title: 'Open a PDF to organize',
    hint: 'Choose a file or drop it here · up to 100 MB · nothing is uploaded',
    runLabel: 'Download reorganized PDF',
    controlsHtml: `
      <p class="doc-hint">Move pages with ↑ ↓ (or drag on desktop), rotate, or delete pages you do not need. The original file is never changed.</p>
      <div class="doc-row">
        <button class="doc-btn doc-btn-small" id="org-reset" type="button">Reset order</button>
        <span class="doc-small doc-muted" id="org-summary"></span>
      </div>`
  });

  const draw = () => {
    const kept = state.organizer.filter((p) => !p.deleted);
    $('#org-summary').textContent = state.organizer.length
      ? `${kept.length} of ${state.organizer.length} pages will be kept, in the order shown.`
      : '';
    $('#pdf-pages').innerHTML = `<div class="pdf-organizer-grid">${state.organizer.map((page, i) => `
      <figure class="pdf-org-card${page.deleted ? ' is-deleted' : ''}" draggable="true" data-index="${i}">
        <span class="pdf-thumb-canvas" style="transform: rotate(${page.rotation}deg)">${page.thumb ? `<img src="${page.thumb}" alt="">` : ''}</span>
        <figcaption>Page ${page.index + 1}${page.rotation ? ` · rotated ${page.rotation}°` : ''}${page.deleted ? ' · deleted' : ''}</figcaption>
        <div class="pdf-row-actions">
          <button class="doc-btn doc-btn-small" type="button" data-org-move="-1" data-index="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move page ${page.index + 1} earlier">↑</button>
          <button class="doc-btn doc-btn-small" type="button" data-org-move="1" data-index="${i}" ${i === state.organizer.length - 1 ? 'disabled' : ''} aria-label="Move page ${page.index + 1} later">↓</button>
          <button class="doc-btn doc-btn-small" type="button" data-org-rotate="${i}" aria-label="Rotate page ${page.index + 1}">⟳</button>
          <button class="doc-btn doc-btn-small ${page.deleted ? '' : 'doc-btn-danger'}" type="button" data-org-delete="${i}">${page.deleted ? 'Restore' : 'Delete'}</button>
        </div>
      </figure>`).join('')}</div>`;
  };

  $('#pdf-pages').addEventListener('click', (event) => {
    const move = event.target.closest('[data-org-move]');
    const rotate = event.target.closest('[data-org-rotate]');
    const del = event.target.closest('[data-org-delete]');
    if (move) {
      const from = Number(move.dataset.index);
      state.organizer = moveItem(state.organizer, from, from + Number(move.dataset.orgMove));
    } else if (rotate) {
      const page = state.organizer[Number(rotate.dataset.orgRotate)];
      page.rotation = normalizeRotation(page.rotation + 90);
    } else if (del) {
      const page = state.organizer[Number(del.dataset.orgDelete)];
      page.deleted = !page.deleted;
    } else return;
    draw();
  });
  let dragIndex = null;
  $('#pdf-pages').addEventListener('dragstart', (event) => {
    dragIndex = Number(event.target.closest('[data-index]')?.dataset.index);
  });
  $('#pdf-pages').addEventListener('dragover', (event) => event.preventDefault());
  $('#pdf-pages').addEventListener('drop', (event) => {
    event.preventDefault();
    const target = Number(event.target.closest('[data-index]')?.dataset.index);
    if (Number.isInteger(dragIndex) && Number.isInteger(target)) {
      state.organizer = moveItem(state.organizer, dragIndex, target);
      draw();
    }
    dragIndex = null;
  });
  $('#org-reset').addEventListener('click', () => {
    state.organizer.sort((a, b) => a.index - b.index)
      .forEach((page) => { page.rotation = 0; page.deleted = false; });
    draw();
  });

  wireSinglePdf(async (entry) => {
    state.organizer = Array.from({ length: entry.pages }, (_, i) => ({
      index: i, rotation: 0, deleted: false, thumb: null
    }));
    draw();
    const doc = await pdfjsFor(entry);
    const count = Math.min(entry.pages, 100);
    for (let i = 0; i < count; i += 1) {
      const page = await doc.getPage(i + 1);
      const canvas = document.createElement('canvas');
      await renderPdfPageToCanvas(page, canvas, 0.28);
      const target = state.organizer.find((p) => p.index === i);
      if (target) target.thumb = canvas.toDataURL('image/jpeg', 0.7);
      if (i % 8 === 7 || i === count - 1) draw();
    }
    if (entry.pages > 100) {
      setStatus(`Thumbnails are shown for the first 100 of ${entry.pages} pages; every page can still be moved, rotated and deleted.`, 'info');
    }
  });

  $('#pdf-run').addEventListener('click', () => guard(async () => {
    const entry = state.pdf;
    if (!entry) throw new Error('Open a PDF first.');
    const kept = state.organizer.filter((p) => !p.deleted);
    if (!kept.length) throw new Error('Every page is marked deleted. Restore at least one page.');
    const PDFLib = await ensurePdfLib();
    const { doc } = await loadPdfLibDoc(entry.bytes, entry.file.name);
    const out = await PDFLib.PDFDocument.create();
    const copied = await out.copyPages(doc, kept.map((p) => p.index));
    copied.forEach((page, n) => {
      if (kept[n].rotation) {
        const existing = page.getRotation().angle || 0;
        page.setRotation(PDFLib.degrees(normalizeRotation(existing + kept[n].rotation)));
      }
      out.addPage(page);
    });
    out.setProducer('LetitEdit PDF Organizer');
    const bytes = await out.save({ useObjectStreams: true });
    showResult(new Blob([bytes], { type: 'application/pdf' }), `${baseName(entry.file.name)}-organized.pdf`,
      `<p>Saved <strong>${kept.length} page${kept.length === 1 ? '' : 's'}</strong> in your new order${kept.some((p) => p.rotation) ? ', with rotations applied' : ''}. Text stays selectable — pages are copied, not photographed.</p>`);
    toast('Organized PDF ready', 'success');
  }));
}

/* ------------------------------------------------------------------ */

const RENDERERS = {
  'pdf-merger': renderMerger,
  'pdf-splitter': renderSplitter,
  'pdf-compressor': renderCompressor,
  'jpg-to-pdf': renderJpgToPdf,
  'pdf-to-jpg': renderPdfToJpg,
  'pdf-organizer': renderOrganizer
};

if (app && RENDERERS[TOOL]) RENDERERS[TOOL]();
