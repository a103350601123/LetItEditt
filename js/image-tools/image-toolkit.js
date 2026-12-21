/* LetitEdit image toolkit app: signature resizer, image resizer,
 * image converter and HEIC-to-JPG. Everything runs locally in this tab:
 * files are decoded with native browser APIs (createImageBitmap / Image)
 * and never uploaded. HEIC uses native decode only — where the browser
 * cannot decode HEIC, the tool says so plainly instead of faking it. */

import { $, escapeHtml, downloadBlob, ensureJSZip } from '../doc-tools/common.js';
import {
  IMAGE_LIMITS, SIGNATURE_PRESETS, SIGNATURE_KB_TARGETS, RESIZE_PRESETS,
  findResizePreset, computeResize, fitFillRect, applySignatureThreshold,
  trimBounds, fitToTargetBytes, OUTPUT_FORMATS, formatFromName, isHeicFile,
  conversionNote, outputName, validateImageFile, heicUnsupportedMessage,
  formatKB
} from './image-core.js';

const app = $('#image-tool-app');
if (app) init(app.dataset.imageTool);

function init(tool) {
  if (tool === 'signature-resizer') initSignature(app);
  else if (tool === 'image-resizer') initResizer(app);
  else if (tool === 'image-converter') initConverter(app);
  else if (tool === 'heic-to-jpg') initHeic(app);
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function canvasBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The browser could not encode this image.'))),
      mime, quality);
  });
}

/* Decode with native APIs only. Throws a plain-language error; HEIC
 * failures get the honest unsupported-browser message. */
async function decodeFile(file) {
  try {
    if (window.createImageBitmap) {
      try {
        return await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch (_) {
        return await createImageBitmap(file);
      }
    }
    throw new Error('no createImageBitmap');
  } catch (_) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch (error) {
      if (isHeicFile(file)) throw new Error(heicUnsupportedMessage(`"${file.name}"`));
      throw new Error(`"${file.name}" could not be decoded by this browser. It may be corrupt or in a format this browser cannot open.`);
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  }
}

function sourceSize(source) {
  return {
    width: source.naturalWidth || source.width,
    height: source.naturalHeight || source.height
  };
}

async function encodeCanvas(canvas, format, quality, background = '#ffffff') {
  const spec = OUTPUT_FORMATS[format];
  let target = canvas;
  if (!spec.transparency) {
    target = makeCanvas(canvas.width, canvas.height);
    const ctx = target.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(canvas, 0, 0);
  }
  const blob = await canvasBlob(target, spec.mime, spec.lossy ? quality : undefined);
  if (format === 'webp' && blob.type !== 'image/webp') {
    throw new Error('This browser cannot encode WebP. Choose JPG or PNG instead.');
  }
  return blob;
}

async function downloadZip(entries, zipName) {
  const JSZip = await ensureJSZip();
  const zip = new JSZip();
  const used = new Set();
  for (const entry of entries) {
    let name = entry.name;
    let n = 2;
    while (used.has(name)) {
      name = entry.name.replace(/(\.[^.]+)$/, `-${n}$1`);
      n += 1;
    }
    used.add(name);
    zip.file(name, entry.blob);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, zipName);
}

function dropzoneHtml(id, accept, title, note, multiple) {
  return `<div class="img-drop" id="${id}" role="button" tabindex="0"
      aria-label="${escapeHtml(title)}">
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(note)}</span>
    <input type="file" accept="${accept}" ${multiple ? 'multiple' : ''} hidden>
  </div>`;
}

function bindDropzone(root, onFiles) {
  const input = root.querySelector('input[type="file"]');
  const open = () => input.click();
  root.addEventListener('click', (event) => { if (event.target !== input) open(); });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
  });
  input.addEventListener('change', () => {
    if (input.files.length) onFiles(Array.from(input.files));
    input.value = '';
  });
  for (const type of ['dragenter', 'dragover']) {
    root.addEventListener(type, (event) => {
      event.preventDefault();
      root.classList.add('is-dragover');
    });
  }
  for (const type of ['dragleave', 'drop']) {
    root.addEventListener(type, (event) => {
      event.preventDefault();
      root.classList.remove('is-dragover');
    });
  }
  root.addEventListener('drop', (event) => {
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) onFiles(files);
  });
}

function setStatus(el, message, isError = false) {
  el.textContent = message;
  el.classList.toggle('is-error', isError);
}

/* Batch file list shared by resizer / converter / HEIC. */
function createBatch(root, options) {
  const items = [];
  root.innerHTML = `
    ${dropzoneHtml('img-drop', options.accept, options.dropTitle, options.dropNote, true)}
    <div class="img-file-list" data-list></div>
    <p class="img-status" data-status role="status" aria-live="polite"></p>`;
  const listEl = root.querySelector('[data-list]');
  const statusEl = root.querySelector('[data-status]');

  function render() {
    listEl.innerHTML = items.map((item, index) => `
      <div class="img-file-row">
        ${item.thumb ? `<img src="${item.thumb}" alt="">` : ''}
        <div class="img-file-main">
          <strong>${escapeHtml(item.file.name)}</strong>
          <span>${escapeHtml(item.meta || formatKB(item.file.size))}</span>
          ${item.result ? `<span class="img-file-ok"> → ${escapeHtml(item.result.meta)}</span>` : ''}
        </div>
        ${item.result ? `<button class="doc-btn doc-btn-soft" type="button" data-download="${index}">Download</button>` : ''}
        <button class="doc-btn doc-btn-ghost" type="button" data-remove="${index}" aria-label="Remove ${escapeHtml(item.file.name)}">Remove</button>
        ${item.error ? `<p class="img-file-error">${escapeHtml(item.error)}</p>` : ''}
      </div>`).join('');
    listEl.querySelectorAll('[data-remove]').forEach((button) => {
      button.addEventListener('click', () => {
        const [removed] = items.splice(Number(button.dataset.remove), 1);
        if (removed?.thumb) URL.revokeObjectURL(removed.thumb);
        render();
        options.onChange?.(items);
      });
    });
    listEl.querySelectorAll('[data-download]').forEach((button) => {
      button.addEventListener('click', () => {
        const item = items[Number(button.dataset.download)];
        if (item?.result) downloadBlob(item.result.blob, item.result.name);
      });
    });
  }

  async function addFiles(files) {
    for (const file of files) {
      if (items.length >= IMAGE_LIMITS.maxFiles) {
        setStatus(statusEl, `Batch limit is ${IMAGE_LIMITS.maxFiles} files.`, true);
        break;
      }
      const error = validateImageFile(file, { heicOnly: options.heicOnly });
      const item = { file, error, result: null, source: null, thumb: null, meta: '' };
      items.push(item);
      if (!error) {
        try {
          item.source = await decodeFile(file);
          const { width, height } = sourceSize(item.source);
          if (width * height > IMAGE_LIMITS.maxPixels) {
            item.error = `"${file.name}" is ${width} × ${height} — over the ${IMAGE_LIMITS.maxPixels / 1000000} megapixel safety limit.`;
            item.source = null;
          } else {
            item.width = width;
            item.height = height;
            item.meta = `${width} × ${height} px · ${formatKB(file.size)}`;
            item.thumb = URL.createObjectURL(file);
          }
        } catch (decodeError) {
          item.error = decodeError.message;
        }
      }
      render();
    }
    const ready = items.filter((item) => item.source).length;
    setStatus(statusEl, ready
      ? `${ready} image${ready === 1 ? '' : 's'} ready. Nothing was uploaded.`
      : 'No usable images yet — see the messages above.', !ready && items.length > 0);
    options.onChange?.(items);
  }

  bindDropzone(root.querySelector('.img-drop'), addFiles);
  return { items, render, statusEl, setStatus: (m, e) => setStatus(statusEl, m, e) };
}

function batchActionsHtml(processLabel) {
  return `<div class="img-actions">
    <button class="doc-btn doc-btn-primary" type="button" data-process>${processLabel}</button>
    <button class="doc-btn doc-btn-soft" type="button" data-zip disabled>Download all as ZIP</button>
  </div>
  <div class="img-result" data-result hidden></div>`;
}

function wireBatchActions(root, batch, processOne, zipName) {
  const processBtn = root.querySelector('[data-process]');
  const zipBtn = root.querySelector('[data-zip]');
  const resultEl = root.querySelector('[data-result]');
  processBtn.addEventListener('click', async () => {
    const ready = batch.items.filter((item) => item.source);
    if (!ready.length) {
      batch.setStatus('Add at least one usable image first.', true);
      return;
    }
    processBtn.disabled = true;
    let done = 0;
    for (const item of ready) {
      try {
        item.result = await processOne(item);
        item.error = null;
        done += 1;
      } catch (error) {
        item.result = null;
        item.error = error.message;
      }
      batch.render();
    }
    processBtn.disabled = false;
    zipBtn.disabled = done === 0;
    resultEl.hidden = false;
    resultEl.classList.toggle('is-over', done === 0);
    resultEl.innerHTML = done
      ? `<strong>${done} file${done === 1 ? '' : 's'} ready.</strong> Download individually or as one ZIP. Originals were not changed.`
      : '<strong>Nothing could be processed.</strong> See the per-file messages above.';
    batch.setStatus(done ? 'Done. Results are listed with each file.' : 'Processing failed.', !done);
  });
  zipBtn.addEventListener('click', async () => {
    const entries = batch.items.filter((item) => item.result)
      .map((item) => ({ name: item.result.name, blob: item.result.blob }));
    if (entries.length) await downloadZip(entries, zipName);
  });
}

/* ------------------------------------------------------------------ */
/* Signature resizer & maker                                           */
/* ------------------------------------------------------------------ */

function initSignature(root) {
  root.innerHTML = `
    <div class="img-preset-row" role="group" aria-label="Signature source">
      <button class="doc-btn doc-btn-soft" type="button" data-mode="upload" aria-pressed="true">Upload a signature photo</button>
      <button class="doc-btn doc-btn-soft" type="button" data-mode="draw" aria-pressed="false">Draw my signature</button>
    </div>
    <div data-upload-pane>
      ${dropzoneHtml('sig-drop', 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.heic,.heif',
        'Drop your signature photo or scan here',
        'JPG, PNG, WebP or HEIC where your browser can open it. Paper background is removed locally — nothing is uploaded.', false)}
    </div>
    <div data-draw-pane hidden>
      <div class="img-stage">
        <canvas class="img-draw" data-draw width="900" height="300" aria-label="Draw your signature with mouse, finger or stylus"></canvas>
        <p class="img-preview-meta">Draw with finger, mouse or stylus. Use your own signature only.</p>
      </div>
      <div class="img-inline">
        <div class="img-field"><label for="sig-ink">Ink colour</label>
          <input id="sig-ink" type="color" value="#111827" data-ink></div>
        <div class="img-field"><label for="sig-pen">Pen width <span data-pen-value>4</span></label>
          <input id="sig-pen" type="range" min="1" max="12" step="1" value="4" data-pen></div>
        <button class="doc-btn doc-btn-ghost" type="button" data-undo>Undo stroke</button>
        <button class="doc-btn doc-btn-ghost" type="button" data-clear>Clear</button>
      </div>
    </div>
    <div class="img-controls">
      <div class="img-field"><span>Exact size preset</span>
        <div class="img-preset-row" data-presets>
          ${SIGNATURE_PRESETS.map((p) => `<button class="doc-btn doc-btn-soft" type="button" data-preset="${p.id}" aria-pressed="${p.id === '140x60'}">${p.width} × ${p.height}</button>`).join('')}
        </div>
      </div>
      <div class="img-inline">
        <div class="img-field"><label for="sig-w">Width (px)</label>
          <input id="sig-w" type="number" min="10" max="4000" value="140" data-width></div>
        <div class="img-field"><label for="sig-h">Height (px)</label>
          <input id="sig-h" type="number" min="10" max="4000" value="60" data-height></div>
      </div>
      <div class="img-field"><label for="sig-threshold">Paper removal strength <span data-threshold-value>200</span></label>
        <input id="sig-threshold" type="range" min="120" max="252" step="1" value="200" data-threshold>
        <span class="img-note">Higher removes more grey paper and shadows; too high can fade light pen strokes.</span></div>
      <div class="img-field"><label for="sig-softness">Edge softness <span data-softness-value>60</span></label>
        <input id="sig-softness" type="range" min="5" max="140" step="1" value="60" data-softness></div>
      <div class="img-field"><label for="sig-pad">Padding around signature <span data-pad-value>6%</span></label>
        <input id="sig-pad" type="range" min="0" max="25" step="1" value="6" data-pad></div>
      <label class="img-check"><input type="checkbox" data-trim checked> Auto-crop empty margins</label>
      <div class="img-field"><label for="sig-target">Maximum file size</label>
        <select id="sig-target" data-target>
          <option value="0">No limit</option>
          ${SIGNATURE_KB_TARGETS.map((kb) => `<option value="${kb}"${kb === 20 ? ' selected' : ''}>Under ${kb} KB</option>`).join('')}
          <option value="custom">Custom KB…</option>
        </select></div>
      <div class="img-field" data-custom-kb-wrap hidden><label for="sig-custom-kb">Custom limit (KB)</label>
        <input id="sig-custom-kb" type="number" min="2" max="5000" value="15" data-custom-kb></div>
      <div class="img-field"><label for="sig-format">Download format</label>
        <select id="sig-format" data-format>
          <option value="png" selected>PNG — transparent background</option>
          <option value="jpeg">JPG — white background</option>
        </select>
        <span class="img-note" data-format-note></span></div>
    </div>
    <div class="img-stage">
      <canvas data-preview width="140" height="60" aria-label="Signature preview at exact output size"></canvas>
      <p class="img-preview-meta" data-preview-meta>Add or draw a signature to preview the exact output.</p>
    </div>
    <div class="img-actions">
      <button class="doc-btn doc-btn-primary" type="button" data-download disabled>Download signature</button>
    </div>
    <div class="img-result" data-result hidden></div>
    <p class="img-status" data-status role="status" aria-live="polite"></p>
    <p class="img-note"><strong>Honest use:</strong> this makes a signature <em>image</em> for forms and documents that ask for your own signature. It is not a legal e-signature service, and it must not be used to copy or forge someone else's signature.</p>`;

  const els = {
    uploadPane: root.querySelector('[data-upload-pane]'),
    drawPane: root.querySelector('[data-draw-pane]'),
    draw: root.querySelector('[data-draw]'),
    ink: root.querySelector('[data-ink]'),
    pen: root.querySelector('[data-pen]'),
    penValue: root.querySelector('[data-pen-value]'),
    width: root.querySelector('[data-width]'),
    height: root.querySelector('[data-height]'),
    threshold: root.querySelector('[data-threshold]'),
    thresholdValue: root.querySelector('[data-threshold-value]'),
    softness: root.querySelector('[data-softness]'),
    softnessValue: root.querySelector('[data-softness-value]'),
    pad: root.querySelector('[data-pad]'),
    padValue: root.querySelector('[data-pad-value]'),
    trim: root.querySelector('[data-trim]'),
    target: root.querySelector('[data-target]'),
    customWrap: root.querySelector('[data-custom-kb-wrap]'),
    customKb: root.querySelector('[data-custom-kb]'),
    format: root.querySelector('[data-format]'),
    formatNote: root.querySelector('[data-format-note]'),
    preview: root.querySelector('[data-preview]'),
    previewMeta: root.querySelector('[data-preview-meta]'),
    download: root.querySelector('[data-download]'),
    result: root.querySelector('[data-result]'),
    status: root.querySelector('[data-status]')
  };

  const state = { mode: 'upload', source: null, sourceName: 'signature', strokes: [] };

  function targetBytes() {
    if (els.target.value === 'custom') return Math.max(2, Number(els.customKb.value) || 0) * 1000;
    return Number(els.target.value) * 1000;
  }

  /* Build the transparent signature canvas from upload or drawing. */
  function signatureCanvas() {
    let work;
    if (state.mode === 'draw') {
      if (!state.strokes.length) return null;
      work = makeCanvas(els.draw.width, els.draw.height);
      drawStrokes(work.getContext('2d'), state.strokes);
    } else {
      if (!state.source) return null;
      const { width, height } = sourceSize(state.source);
      const scale = Math.min(1, 1800 / Math.max(width, height));
      work = makeCanvas(width * scale, height * scale);
      const ctx = work.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(state.source, 0, 0, work.width, work.height);
      const imageData = ctx.getImageData(0, 0, work.width, work.height);
      applySignatureThreshold(imageData.data, Number(els.threshold.value), Number(els.softness.value));
      ctx.putImageData(imageData, 0, 0);
    }
    if (els.trim.checked) {
      const ctx = work.getContext('2d', { willReadFrequently: true });
      const data = ctx.getImageData(0, 0, work.width, work.height);
      const bounds = trimBounds(data.data, work.width, work.height, 6);
      if (bounds && (bounds.width < work.width || bounds.height < work.height)) {
        const cropped = makeCanvas(bounds.width, bounds.height);
        cropped.getContext('2d').drawImage(work, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
        work = cropped;
      }
    }
    return work;
  }

  function outputCanvas() {
    const sig = signatureCanvas();
    if (!sig) return null;
    const outW = Math.min(4000, Math.max(10, Number(els.width.value) || 140));
    const outH = Math.min(4000, Math.max(10, Number(els.height.value) || 60));
    const pad = Number(els.pad.value) / 100;
    const innerW = Math.max(1, outW * (1 - pad * 2));
    const innerH = Math.max(1, outH * (1 - pad * 2));
    const rect = fitFillRect(sig.width, sig.height, innerW, innerH, 'fit');
    const out = makeCanvas(outW, outH);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sig, rect.dx + outW * pad, rect.dy + outH * pad, rect.dw, rect.dh);
    return out;
  }

  function renderPreview() {
    const out = outputCanvas();
    els.download.disabled = !out;
    if (!out) {
      els.previewMeta.textContent = state.mode === 'draw'
        ? 'Draw your signature above to preview the exact output.'
        : 'Add a signature photo to preview the exact output.';
      return;
    }
    els.preview.width = out.width;
    els.preview.height = out.height;
    els.preview.getContext('2d').drawImage(out, 0, 0);
    const format = els.format.value;
    els.previewMeta.innerHTML =
      `Output: <strong>${out.width} × ${out.height} px</strong> · ${OUTPUT_FORMATS[format].label}` +
      (format === 'png' ? ' with transparency (checkerboard shows through)' : ' on white') +
      (targetBytes() ? ` · target under <strong>${formatKB(targetBytes())}</strong>` : '');
  }

  function drawStrokes(ctx, strokes) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.beginPath();
      stroke.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (stroke.points.length === 1) ctx.lineTo(stroke.points[0][0] + 0.1, stroke.points[0][1] + 0.1);
      ctx.stroke();
    }
  }

  function redrawDrawCanvas() {
    const ctx = els.draw.getContext('2d');
    ctx.clearRect(0, 0, els.draw.width, els.draw.height);
    drawStrokes(ctx, state.strokes);
  }

  /* Drawing with pointer events (touch, mouse, stylus). */
  let activeStroke = null;
  const drawPoint = (event) => {
    const rect = els.draw.getBoundingClientRect();
    return [
      (event.clientX - rect.left) / rect.width * els.draw.width,
      (event.clientY - rect.top) / rect.height * els.draw.height
    ];
  };
  els.draw.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    els.draw.setPointerCapture(event.pointerId);
    activeStroke = { color: els.ink.value, width: Number(els.pen.value), points: [drawPoint(event)] };
    state.strokes.push(activeStroke);
    redrawDrawCanvas();
  });
  els.draw.addEventListener('pointermove', (event) => {
    if (!activeStroke) return;
    activeStroke.points.push(drawPoint(event));
    redrawDrawCanvas();
  });
  const endStroke = () => { activeStroke = null; renderPreview(); };
  els.draw.addEventListener('pointerup', endStroke);
  els.draw.addEventListener('pointercancel', endStroke);
  root.querySelector('[data-undo]').addEventListener('click', () => {
    state.strokes.pop();
    redrawDrawCanvas();
    renderPreview();
  });
  root.querySelector('[data-clear]').addEventListener('click', () => {
    state.strokes = [];
    redrawDrawCanvas();
    renderPreview();
  });
  els.pen.addEventListener('input', () => { els.penValue.textContent = els.pen.value; });

  root.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      state.mode = button.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button)));
      els.uploadPane.hidden = state.mode !== 'upload';
      els.drawPane.hidden = state.mode !== 'draw';
      renderPreview();
    });
  });

  bindDropzone(root.querySelector('.img-drop'), async (files) => {
    const file = files[0];
    const error = validateImageFile(file);
    if (error) { setStatus(els.status, error, true); return; }
    try {
      state.source = await decodeFile(file);
      state.sourceName = file.name.replace(/\.[^.]+$/, '') || 'signature';
      setStatus(els.status, `Loaded "${file.name}". Adjust paper removal until only the ink remains.`);
      renderPreview();
    } catch (decodeError) {
      setStatus(els.status, decodeError.message, true);
    }
  });

  root.querySelectorAll('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      const preset = SIGNATURE_PRESETS.find((p) => p.id === button.dataset.preset);
      els.width.value = preset.width;
      els.height.value = preset.height;
      root.querySelectorAll('[data-preset]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button)));
      renderPreview();
    });
  });

  const syncLabels = () => {
    els.thresholdValue.textContent = els.threshold.value;
    els.softnessValue.textContent = els.softness.value;
    els.padValue.textContent = `${els.pad.value}%`;
    els.customWrap.hidden = els.target.value !== 'custom';
    els.formatNote.textContent = els.format.value === 'png'
      ? 'Transparent PNG drops cleanly onto documents and PDFs. For a strict KB limit, JPG usually fits more easily.'
      : 'JPG has no transparency, so the signature is placed on white — what most form portals expect.';
  };
  for (const el of [els.width, els.height, els.threshold, els.softness, els.pad,
                    els.trim, els.target, els.customKb, els.format]) {
    el.addEventListener('input', () => { syncLabels(); renderPreview(); });
    el.addEventListener('change', () => { syncLabels(); renderPreview(); });
  }
  syncLabels();

  els.download.addEventListener('click', async () => {
    const out = outputCanvas();
    if (!out) return;
    els.download.disabled = true;
    try {
      const format = els.format.value;
      const target = targetBytes();
      let blob;
      let over = false;
      let detail = '';
      if (format === 'jpeg') {
        if (target) {
          const fit = await fitToTargetBytes(
            (quality) => encodeCanvas(out, 'jpeg', quality, '#ffffff'), target);
          blob = fit.result;
          over = fit.over;
          detail = `JPEG quality ${Math.round(fit.quality * 100)}%`;
        } else {
          blob = await encodeCanvas(out, 'jpeg', 0.92, '#ffffff');
        }
      } else {
        blob = await encodeCanvas(out, 'png');
        if (target && blob.size > target) {
          /* PNG is lossless, so shrink it by reducing alpha levels —
           * signature ink survives posterizing far better than photos. */
          for (const levels of [32, 16, 8, 4]) {
            const reduced = posterizeAlpha(out, levels);
            const candidate = await encodeCanvas(reduced, 'png');
            if (candidate.size < blob.size) blob = candidate;
            if (blob.size <= target) { detail = `PNG alpha reduced to ${levels} levels to fit`; break; }
          }
          over = blob.size > target;
          if (over) detail = 'PNG could not fit this limit at exact dimensions — JPG usually can.';
        }
      }
      const name = outputName(state.sourceName, format, `-${out.width}x${out.height}`);
      downloadBlob(blob, name);
      els.result.hidden = false;
      els.result.classList.toggle('is-over', over);
      els.result.innerHTML =
        `<strong>${escapeHtml(name)}</strong> — ${out.width} × ${out.height} px · <strong>${formatKB(blob.size)}</strong>` +
        (target ? (over
          ? ` — <strong>still over your ${formatKB(target)} limit.</strong> ${escapeHtml(detail)} Try JPG, a smaller preset, or stronger paper removal.`
          : ` — under your ${formatKB(target)} limit. ${escapeHtml(detail)}`)
          : ` ${escapeHtml(detail)}`);
      setStatus(els.status, 'Downloaded. Check the file opens and the ink is dark enough before submitting your form.');
    } catch (error) {
      setStatus(els.status, error.message, true);
    } finally {
      els.download.disabled = false;
    }
  });

  renderPreview();
}

function posterizeAlpha(canvas, levels) {
  const copy = makeCanvas(canvas.width, canvas.height);
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0);
  const imageData = ctx.getImageData(0, 0, copy.width, copy.height);
  const step = 255 / (levels - 1);
  for (let i = 3; i < imageData.data.length; i += 4) {
    imageData.data[i] = Math.round(Math.round(imageData.data[i] / step) * step);
  }
  ctx.putImageData(imageData, 0, 0);
  return copy;
}

/* ------------------------------------------------------------------ */
/* Image resizer (single + batch)                                      */
/* ------------------------------------------------------------------ */

function initResizer(root) {
  root.innerHTML = `
    <div data-batch></div>
    <div class="img-controls">
      <div class="img-field"><label for="rs-preset">Size preset</label>
        <select id="rs-preset" data-preset>
          <option value="">Custom size…</option>
          ${RESIZE_PRESETS.map((group) => `<optgroup label="${escapeHtml(group.group)}">
            ${group.items.map((item) => `<option value="${item.id}">${escapeHtml(item.label)}</option>`).join('')}
          </optgroup>`).join('')}
        </select></div>
      <div class="img-field"><label for="rs-mode">Resize mode</label>
        <select id="rs-mode" data-mode>
          <option value="exact" selected>Exact width × height</option>
          <option value="width">Width only (keep ratio)</option>
          <option value="height">Height only (keep ratio)</option>
          <option value="percent">Percentage</option>
        </select></div>
      <div class="img-inline">
        <div class="img-field"><label for="rs-w">Width (px)</label>
          <input id="rs-w" type="number" min="1" max="12000" value="1080" data-width></div>
        <div class="img-field"><label for="rs-h">Height (px)</label>
          <input id="rs-h" type="number" min="1" max="12000" value="1080" data-height></div>
        <div class="img-field"><label for="rs-pct">Percent (%)</label>
          <input id="rs-pct" type="number" min="1" max="1000" value="50" data-percent></div>
      </div>
      <label class="img-check"><input type="checkbox" data-lock checked> Lock aspect ratio when editing width/height</label>
      <div class="img-field"><label for="rs-fit">Fit mode (exact size)</label>
        <select id="rs-fit" data-fit>
          <option value="fit" selected>Fit — whole image, borders added</option>
          <option value="fill">Fill — centre-crop to exact size</option>
          <option value="stretch">Stretch — distort to exact size</option>
        </select>
        <span class="img-note">Fill crops from the centre. For an off-centre crop, use the Image &amp; Photo Editor first.</span></div>
      <div class="img-field"><label for="rs-bg">Border / background colour</label>
        <input id="rs-bg" type="color" value="#ffffff" data-bg></div>
      <div class="img-field"><label for="rs-format">Output format</label>
        <select id="rs-format" data-format>
          <option value="keep" selected>Keep original format</option>
          <option value="jpeg">JPG</option>
          <option value="png">PNG</option>
          <option value="webp">WebP</option>
        </select></div>
      <div class="img-field"><label for="rs-quality">Quality (JPG/WebP) <span data-quality-value>90%</span></label>
        <input id="rs-quality" type="range" min="30" max="100" step="1" value="90" data-quality></div>
    </div>
    <div class="img-stage">
      <canvas data-preview width="320" height="240" aria-label="Resize preview of the first image"></canvas>
      <p class="img-preview-meta" data-preview-meta>Add an image to preview the resized result.</p>
    </div>
    ${batchActionsHtml('Resize images')}`;

  const els = {
    preset: root.querySelector('[data-preset]'),
    mode: root.querySelector('[data-mode]'),
    width: root.querySelector('[data-width]'),
    height: root.querySelector('[data-height]'),
    percent: root.querySelector('[data-percent]'),
    lock: root.querySelector('[data-lock]'),
    fit: root.querySelector('[data-fit]'),
    bg: root.querySelector('[data-bg]'),
    format: root.querySelector('[data-format]'),
    quality: root.querySelector('[data-quality]'),
    qualityValue: root.querySelector('[data-quality-value]'),
    preview: root.querySelector('[data-preview]'),
    previewMeta: root.querySelector('[data-preview-meta]')
  };

  const batch = createBatch(root.querySelector('[data-batch]'), {
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.heic,.heif',
    dropTitle: 'Drop images here — one or many',
    dropNote: 'JPG, PNG, WebP, GIF, BMP, AVIF, and HEIC where your browser can open it. Resizing happens locally; nothing is uploaded.',
    onChange: () => renderPreview()
  });

  function settings() {
    return {
      mode: els.mode.value,
      width: Number(els.width.value),
      height: Number(els.height.value),
      percent: Number(els.percent.value),
      fit: els.fit.value,
      bg: els.bg.value,
      format: els.format.value,
      quality: Number(els.quality.value) / 100
    };
  }

  function renderOne(item, opts) {
    const size = computeResize(item.width, item.height, opts);
    if (size.error) throw new Error(size.error);
    const out = makeCanvas(size.width, size.height);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (opts.mode === 'exact') {
      if (opts.fit === 'fit') {
        ctx.fillStyle = opts.bg;
        ctx.fillRect(0, 0, out.width, out.height);
      }
      const rect = fitFillRect(item.width, item.height, out.width, out.height, opts.fit);
      ctx.drawImage(item.source, rect.dx, rect.dy, rect.dw, rect.dh);
    } else {
      ctx.drawImage(item.source, 0, 0, out.width, out.height);
    }
    return { canvas: out, size };
  }

  function renderPreview() {
    const item = batch.items.find((entry) => entry.source);
    if (!item) {
      els.previewMeta.textContent = 'Add an image to preview the resized result.';
      return;
    }
    try {
      const { canvas, size } = renderOne(item, settings());
      const scale = Math.min(1, 640 / Math.max(canvas.width, canvas.height));
      els.preview.width = Math.max(1, Math.round(canvas.width * scale));
      els.preview.height = Math.max(1, Math.round(canvas.height * scale));
      els.preview.getContext('2d').drawImage(canvas, 0, 0, els.preview.width, els.preview.height);
      els.previewMeta.innerHTML =
        `First image: ${item.width} × ${item.height} px → <strong>${size.width} × ${size.height} px</strong>` +
        (batch.items.filter((entry) => entry.source).length > 1 ? ' (same settings apply to the whole batch)' : '');
    } catch (error) {
      els.previewMeta.textContent = error.message;
    }
  }

  els.preset.addEventListener('change', () => {
    const preset = findResizePreset(els.preset.value);
    if (preset) {
      els.mode.value = 'exact';
      els.width.value = preset.width;
      els.height.value = preset.height;
    }
    renderPreview();
  });

  let ratio = 1;
  const syncRatio = () => {
    const item = batch.items.find((entry) => entry.source);
    ratio = item ? item.width / item.height
      : (Number(els.width.value) || 1) / (Number(els.height.value) || 1);
  };
  els.width.addEventListener('input', () => {
    if (els.lock.checked && els.mode.value === 'exact' && Number(els.width.value) > 0) {
      els.height.value = Math.max(1, Math.round(Number(els.width.value) / ratio));
    }
    els.preset.value = '';
    renderPreview();
  });
  els.height.addEventListener('input', () => {
    if (els.lock.checked && els.mode.value === 'exact' && Number(els.height.value) > 0) {
      els.width.value = Math.max(1, Math.round(Number(els.height.value) * ratio));
    }
    els.preset.value = '';
    renderPreview();
  });
  for (const el of [els.mode, els.percent, els.fit, els.bg, els.format, els.quality]) {
    el.addEventListener('input', () => {
      els.qualityValue.textContent = `${els.quality.value}%`;
      syncRatio();
      renderPreview();
    });
    el.addEventListener('change', renderPreview);
  }
  els.lock.addEventListener('change', syncRatio);
  syncRatio();

  wireBatchActions(root, batch, async (item) => {
    const opts = settings();
    const { canvas, size } = renderOne(item, opts);
    let format = opts.format;
    if (format === 'keep') {
      const original = formatFromName(item.file.name);
      format = OUTPUT_FORMATS[original] ? original : 'jpeg';
    }
    const blob = await encodeCanvas(canvas, format, opts.quality, opts.bg);
    return {
      blob,
      name: outputName(item.file.name, format, `-${size.width}x${size.height}`),
      meta: `${size.width} × ${size.height} px · ${formatKB(blob.size)} (was ${formatKB(item.file.size)})`
    };
  }, 'letitedit-resized-images.zip');
}

/* ------------------------------------------------------------------ */
/* Image converter + HEIC to JPG (shared batch converter)              */
/* ------------------------------------------------------------------ */

function initConverter(root) {
  root.innerHTML = `
    <div data-batch></div>
    <div class="img-controls">
      <div class="img-field"><label for="cv-format">Convert to</label>
        <select id="cv-format" data-format>
          <option value="jpeg" selected>JPG — smallest photos, no transparency</option>
          <option value="png">PNG — lossless, keeps transparency</option>
          <option value="webp">WebP — small files, keeps transparency</option>
        </select>
        <span class="img-note" data-note></span></div>
      <div class="img-field"><label for="cv-quality">Quality (JPG/WebP) <span data-quality-value>90%</span></label>
        <input id="cv-quality" type="range" min="30" max="100" step="1" value="90" data-quality></div>
      <div class="img-field"><label for="cv-bg">Background for transparency (JPG)</label>
        <input id="cv-bg" type="color" value="#ffffff" data-bg></div>
    </div>
    ${batchActionsHtml('Convert images')}`;

  const els = {
    format: root.querySelector('[data-format]'),
    quality: root.querySelector('[data-quality]'),
    qualityValue: root.querySelector('[data-quality-value]'),
    bg: root.querySelector('[data-bg]'),
    note: root.querySelector('[data-note]')
  };
  const batch = createBatch(root.querySelector('[data-batch]'), {
    accept: 'image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif,.heic,.heif',
    dropTitle: 'Drop images here — one or many',
    dropNote: 'Convert between JPG, PNG and WebP in batch. GIF, BMP, AVIF and HEIC inputs work where your browser can open them. Nothing is uploaded.'
  });

  const syncNote = () => {
    els.qualityValue.textContent = `${els.quality.value}%`;
    const first = batch.items.find((item) => item.source);
    els.note.textContent = conversionNote(
      first ? formatFromName(first.file.name) : 'png', els.format.value);
  };
  els.format.addEventListener('change', syncNote);
  els.quality.addEventListener('input', syncNote);
  syncNote();

  wireBatchActions(root, batch, async (item) => {
    const format = els.format.value;
    const canvas = makeCanvas(item.width, item.height);
    canvas.getContext('2d').drawImage(item.source, 0, 0);
    const blob = await encodeCanvas(canvas, format, Number(els.quality.value) / 100, els.bg.value);
    return {
      blob,
      name: outputName(item.file.name, format),
      meta: `${OUTPUT_FORMATS[format].label} · ${formatKB(blob.size)} (was ${formatKB(item.file.size)})`
    };
  }, 'letitedit-converted-images.zip');
}

function initHeic(root) {
  root.innerHTML = `
    <p class="img-note"><strong>How this works, honestly:</strong> this tool uses your
    browser's built-in HEIC decoding — Safari on iPhone, iPad and Mac can usually open
    HEIC; most Chrome, Edge and Firefox installs on Windows/Android cannot. If decoding
    fails, the file is reported with your options and is <strong>never uploaded</strong>
    to a conversion server.</p>
    <div data-batch></div>
    <div class="img-controls">
      <div class="img-field"><label for="heic-format">Convert to</label>
        <select id="heic-format" data-format>
          <option value="jpeg" selected>JPG — works everywhere</option>
          <option value="png">PNG — lossless, larger files</option>
        </select></div>
      <div class="img-field"><label for="heic-quality">JPG quality <span data-quality-value>92%</span></label>
        <input id="heic-quality" type="range" min="50" max="100" step="1" value="92" data-quality></div>
    </div>
    ${batchActionsHtml('Convert HEIC photos')}`;

  const els = {
    format: root.querySelector('[data-format]'),
    quality: root.querySelector('[data-quality]'),
    qualityValue: root.querySelector('[data-quality-value]')
  };
  const batch = createBatch(root.querySelector('[data-batch]'), {
    accept: '.heic,.heif,image/heic,image/heif',
    dropTitle: 'Drop HEIC / HEIF photos here — one or many',
    dropNote: 'iPhone photos in HEIC format. Decoded locally by your browser where supported; nothing is uploaded.',
    heicOnly: true
  });
  els.quality.addEventListener('input', () => {
    els.qualityValue.textContent = `${els.quality.value}%`;
  });

  wireBatchActions(root, batch, async (item) => {
    const format = els.format.value;
    const canvas = makeCanvas(item.width, item.height);
    canvas.getContext('2d').drawImage(item.source, 0, 0);
    const blob = await encodeCanvas(canvas, format, Number(els.quality.value) / 100, '#ffffff');
    return {
      blob,
      name: outputName(item.file.name, format),
      meta: `${OUTPUT_FORMATS[format].label} ${item.width} × ${item.height} px · ${formatKB(blob.size)} (was ${formatKB(item.file.size)})`
    };
  }, 'letitedit-heic-converted.zip');
}
