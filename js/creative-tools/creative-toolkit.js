/* LetItEdit creative toolkit UI (Redesign Batch C).
 * Image, video/audio and social tools in the brand shell.
 * Everything runs locally; the only network loads are the self-hosted
 * OCR engine/model on first OCR use and YouTube thumbnail images. */
import {
  collageLayout, coverCrop, mergerSize, rgbToHex, rgbToHsl, extractPalette,
  applyFilterToPixels, asciiFromLuminance, ASCII_CHARSETS, FAVICON_SIZES,
  buildIco, parseImageMetadata, buildSubtitles, parseSubtitles,
  formatSubtitleTime, parseYouTubeId, YOUTUBE_THUMB_SIZES, youtubeThumbUrl,
  fancyFonts, hashtagSets, twitterCount, formatSocialPost, templateIdeas,
  EMOJI_GROUPS, outputName, formatBytes, validateCreativeFile
} from './creative-core.js';

const $ = (root, sel) => root.querySelector(sel);
const $$ = (root, sel) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function status(root, message, isError = false) {
  let el = $(root, '.cr-status');
  if (!el) {
    el = document.createElement('div');
    el.className = 'cr-status';
    el.setAttribute('role', 'status');
    root.prepend(el);
  }
  el.textContent = message;
  el.classList.toggle('cr-error', isError);
  el.hidden = !message;
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}

function canvasBlob(canvas, mime = 'image/png', quality = 0.92) {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

async function decodeImage(file) {
  const err = validateCreativeFile(file, 'image');
  if (err) throw new Error(err);
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file); } catch (e) { /* fall through */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('That image could not be decoded by this browser.'));
      img.src = url;
    });
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

const imgW = (img) => img.naturalWidth || img.width;
const imgH = (img) => img.naturalHeight || img.height;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function drawCover(ctx, img, x, y, w, h, radius = 0) {
  const crop = coverCrop(imgW(img), imgH(img), w, h);
  ctx.save();
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
    ctx.clip();
  }
  ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, x, y, w, h);
  ctx.restore();
}

function dropzoneHtml(title, note, accept = 'image/*', multiple = false) {
  return `<div class="cr-drop" tabindex="0" role="button" aria-label="${esc(title)}">
    <strong>${esc(title)}</strong><span>${esc(note)}</span>
    <input type="file" accept="${accept}" ${multiple ? 'multiple' : ''} hidden>
  </div>`;
}

function bindDrop(root, onFiles) {
  const zone = $(root, '.cr-drop');
  const input = $(zone, 'input[type=file]');
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => { if (input.files.length) onFiles([...input.files]); input.value = ''; });
  ['dragover', 'dragenter'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('cr-over'); }));
  ['dragleave', 'drop'].forEach((ev) => zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('cr-over'); }));
  zone.addEventListener('drop', (e) => {
    const files = [...(e.dataTransfer.files || [])];
    if (files.length) onFiles(files);
  });
  root.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData.files || [])];
    if (files.length) onFiles(files);
  });
}

function field(label, inner) {
  return `<label class="cr-field">${esc(label)}${inner}</label>`;
}
const numField = (id, label, value, min, max, step = 1) =>
  field(label, `<input type="number" id="${id}" value="${value}" min="${min}" max="${max}" step="${step}">`);
const rangeField = (id, label, value, min, max, step = 1) =>
  field(label, `<input type="range" id="${id}" value="${value}" min="${min}" max="${max}" step="${step}">`);
const colorField = (id, label, value) =>
  field(label, `<input type="color" id="${id}" value="${value}">`);
const selectField = (id, label, options, value) =>
  field(label, `<select id="${id}">${options.map(([v, l]) =>
    `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`);
const textField = (id, label, value = '', placeholder = '') =>
  field(label, `<input type="text" id="${id}" value="${esc(value)}" placeholder="${esc(placeholder)}">`);

const val = (root, id) => $(root, `#${id}`)?.value;
const num = (root, id, fallback = 0) => {
  const n = Number(val(root, id));
  return Number.isFinite(n) ? n : fallback;
};

function statsHtml(items) {
  return `<div class="cr-stats">${items.map((i) => `<span class="cr-stat">${esc(i)}</span>`).join('')}</div>`;
}

async function copyText(root, text, message = 'Copied to clipboard.') {
  try {
    await navigator.clipboard.writeText(text);
    status(root, message);
  } catch (e) {
    status(root, 'Copy was blocked by the browser — select the text and copy manually.', true);
  }
}

/* Multi-photo picker with thumbnails, remove and reorder. */
function photoPicker(root, max, onChange) {
  const state = { items: [] };
  const host = document.createElement('div');
  host.innerHTML = dropzoneHtml('Add photos', `Tap, drop or paste up to ${max} images. They stay on your device.`, 'image/*', true) +
    '<div class="cr-thumbs"></div>';
  root.appendChild(host);
  const thumbs = $(host, '.cr-thumbs');
  function render() {
    thumbs.innerHTML = state.items.map((item, i) => `
      <div class="cr-thumb">
        <img src="${item.url}" alt="Photo ${i + 1}">
        <button type="button" data-remove="${i}" aria-label="Remove photo ${i + 1}">×</button>
        <div class="cr-move">
          <button type="button" data-move="${i}:-1" aria-label="Move earlier">←</button>
          <button type="button" data-move="${i}:1" aria-label="Move later">→</button>
        </div>
      </div>`).join('');
    thumbs.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => {
      const [removed] = state.items.splice(Number(b.dataset.remove), 1);
      URL.revokeObjectURL(removed.url);
      render(); onChange(state.items);
    }));
    thumbs.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', () => {
      const [i, dir] = b.dataset.move.split(':').map(Number);
      const j = i + dir;
      if (j < 0 || j >= state.items.length) return;
      [state.items[i], state.items[j]] = [state.items[j], state.items[i]];
      render(); onChange(state.items);
    }));
  }
  bindDrop(host, async (files) => {
    for (const file of files.slice(0, max - state.items.length)) {
      try {
        const img = await decodeImage(file);
        state.items.push({ file, img, url: URL.createObjectURL(file) });
      } catch (e) {
        status(root, e.message, true);
      }
    }
    if (files.length > max) status(root, `Only the first ${max} photos were added.`, true);
    render(); onChange(state.items);
  });
  return state;
}

/* Single image loader with preview canvas host. */
function singleImage(root, onLoad) {
  const state = { img: null, file: null };
  const host = document.createElement('div');
  host.innerHTML = dropzoneHtml('Add an image', 'Tap, drop or paste an image. It stays on your device.');
  root.appendChild(host);
  bindDrop(host, async (files) => {
    try {
      state.img = await decodeImage(files[0]);
      state.file = files[0];
      status(root, `Loaded ${files[0].name} — ${imgW(state.img)} × ${imgH(state.img)} px, ${formatBytes(files[0].size)}.`);
      onLoad(state);
    } catch (e) {
      status(root, e.message, true);
    }
  });
  return state;
}

async function downloadCanvas(root, canvas, name, format = 'png') {
  const mime = format === 'jpg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
  const blob = await canvasBlob(canvas, mime, 0.92);
  if (!blob) { status(root, 'Export failed in this browser. Try PNG.', true); return null; }
  download(blob, name);
  status(root, `Downloaded ${name} — ${canvas.width} × ${canvas.height} px, ${formatBytes(blob.size)}.`);
  return blob;
}

async function downloadZip(root, entries, zipName) {
  if (!window.JSZip) {
    const script = document.createElement('script');
    script.src = '../../vendor/jszip/jszip.min.js';
    await new Promise((resolve, reject) => { script.onload = resolve; script.onerror = reject; document.head.appendChild(script); });
  }
  const zip = new window.JSZip();
  entries.forEach((entry) => zip.file(entry.name, entry.blob));
  const blob = await zip.generateAsync({ type: 'blob' });
  download(blob, zipName);
  status(root, `Downloaded ${zipName} with ${entries.length} files (${formatBytes(blob.size)}).`);
}

/* ---------------- IMAGE TOOLS ---------------- */

function initCollage(root) {
  root.innerHTML = '';
  const picker = photoPicker(root, 9, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${selectField('cr-layout', 'Layout', [['auto', 'Auto grid'], ['row', 'Single row'], ['column', 'Single column']], 'auto')}
    ${selectField('cr-size', 'Canvas size', [['1200x1200', 'Square 1200 × 1200'], ['1600x900', 'Wide 1600 × 900'], ['1080x1350', 'Portrait 1080 × 1350'], ['1920x1080', 'Full HD 1920 × 1080']], '1200x1200')}
    ${rangeField('cr-gap', 'Spacing (px)', 12, 0, 60)}
    ${rangeField('cr-radius', 'Corner radius', 16, 0, 60)}
    ${colorField('cr-bg', 'Background', '#ffffff')}
  </div>
  <div class="cr-canvas-wrap"><canvas id="cr-canvas" width="1200" height="1200" aria-label="Collage preview"></canvas></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download collage PNG</button>
    <button type="button" class="cr-btn" id="cr-download-jpg">Download JPG</button>
  </div><div id="cr-stats"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function render() {
    const [w, h] = val(root, 'cr-size').split('x').map(Number);
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = val(root, 'cr-bg');
    ctx.fillRect(0, 0, w, h);
    const items = picker.items;
    if (!items.length) {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Add 2–9 photos to build your collage', w / 2, h / 2);
      return;
    }
    const cells = collageLayout(items.length, w, h, num(root, 'cr-gap', 12), val(root, 'cr-layout'));
    cells.forEach((cell, i) => drawCover(ctx, items[i].img, cell.x, cell.y, cell.width, cell.height, num(root, 'cr-radius', 16)));
    $(root, '#cr-stats').innerHTML = statsHtml([`${items.length} photos`, `${w} × ${h} px`]);
  }
  controls.addEventListener('input', render);
  $(root, '#cr-use-emoji').addEventListener('click', () => {
    const text = (val(root, 'cr-emoji') || '🚀').trim().slice(0, 4) || '🚀';
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = val(root, 'cr-bg'); ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = val(root, 'cr-emoji-color');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${text.length > 2 ? 200 : 300}px system-ui, sans-serif`;
    ctx.fillText(text, 256, 268);
    state.img = c; render();
    status(root, `Emoji / letter favicon ready: ${text}. Download the ZIP below.`);
  });
  $(root, '#cr-use-url').addEventListener('click', async () => {
    const url = (val(root, 'cr-url') || '').trim();
    if (!/^https?:\/\//i.test(url)) return status(root, 'Paste a full image URL starting with https://', true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
      state.img = img; render();
      status(root, 'Image loaded from URL. Download the ZIP below.');
    } catch (e) {
      status(root, 'That site blocked cross-origin loading (CORS) or the URL is not an image. Download it and upload above instead.', true);
    }
  });
  const drawCanvas = $(root, '#cr-draw');
  const dctx = drawCanvas.getContext('2d');
  dctx.lineWidth = 14; dctx.lineCap = 'round'; dctx.strokeStyle = '#0f172a';
  let drawing = false, lastPoint = null;
  const drawPoint = (e) => {
    const rect = drawCanvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width * 256, y: (e.clientY - rect.top) / rect.height * 256 };
  };
  drawCanvas.addEventListener('pointerdown', (e) => { drawing = true; lastPoint = drawPoint(e); drawCanvas.setPointerCapture(e.pointerId); });
  drawCanvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const pt = drawPoint(e);
    dctx.beginPath(); dctx.moveTo(lastPoint.x, lastPoint.y); dctx.lineTo(pt.x, pt.y); dctx.stroke();
    lastPoint = pt;
  });
  drawCanvas.addEventListener('pointerup', () => { drawing = false; });
  $(root, '#cr-draw-clear').addEventListener('click', () => dctx.clearRect(0, 0, 256, 256));
  $(root, '#cr-use-draw').addEventListener('click', () => {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = val(root, 'cr-bg'); ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(drawCanvas, 0, 0, 512, 512);
    state.img = c; render();
    status(root, 'Drawing favicon ready. Download the ZIP below.');
  });
  $(root, '#cr-download').addEventListener('click', () => {
    if (picker.items.length < 2) return status(root, 'Add at least 2 photos first.', true);
    downloadCanvas(root, canvas, 'letitedit-collage.png');
  });
  $(root, '#cr-download-jpg').addEventListener('click', () => {
    if (picker.items.length < 2) return status(root, 'Add at least 2 photos first.', true);
    downloadCanvas(root, canvas, 'letitedit-collage.jpg', 'jpg');
  });
  render();
}

function initMerger(root) {
  root.innerHTML = '';
  const picker = photoPicker(root, 6, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${selectField('cr-mode', 'Join direction', [['horizontal', 'Side by side'], ['vertical', 'Stacked vertically'], ['grid', 'Grid']], 'horizontal')}
    ${rangeField('cr-gap', 'Gap (px)', 0, 0, 60)}
    ${colorField('cr-bg', 'Gap colour', '#ffffff')}
  </div>
  <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Merged photo preview"></canvas></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download merged PNG</button>
    <button type="button" class="cr-btn" id="cr-download-jpg">Download JPG</button>
  </div><div id="cr-stats"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function render() {
    const items = picker.items;
    const ctx = canvas.getContext('2d');
    if (!items.length) { canvas.width = 900; canvas.height = 500; ctx.fillStyle = '#eff6ff'; ctx.fillRect(0, 0, 900, 500); return; }
    const sizes = items.map((i) => ({ width: imgW(i.img), height: imgH(i.img) }));
    const mode = val(root, 'cr-mode');
    const gap = num(root, 'cr-gap', 0);
    const out = mergerSize(sizes, mode, gap);
    const scale = Math.min(1, 4000 / Math.max(out.width, out.height));
    canvas.width = Math.round(out.width * scale);
    canvas.height = Math.round(out.height * scale);
    ctx.fillStyle = val(root, 'cr-bg');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    if (mode === 'grid') {
      items.forEach((item, i) => {
        const x = (i % out.cols) * (out.cell + gap);
        const y = Math.floor(i / out.cols) * (out.cell + gap);
        drawCover(ctx, item.img, x, y, out.cell, out.cell);
      });
    } else if (mode === 'vertical') {
      let y = 0;
      items.forEach((item) => {
        const h = Math.round(imgH(item.img) * out.width / imgW(item.img));
        ctx.drawImage(item.img, 0, y, out.width, h);
        y += h + gap;
      });
    } else {
      let x = 0;
      items.forEach((item) => {
        const w = Math.round(imgW(item.img) * out.height / imgH(item.img));
        ctx.drawImage(item.img, x, 0, w, out.height);
        x += w + gap;
      });
    }
    ctx.restore();
    $(root, '#cr-stats').innerHTML = statsHtml([`${items.length} photos`, `Output ${canvas.width} × ${canvas.height} px`]);
  }
  controls.addEventListener('input', render);
  const guard = () => picker.items.length >= 2 || (status(root, 'Add at least 2 photos first.', true), false);
  $(root, '#cr-download').addEventListener('click', () => guard() && downloadCanvas(root, canvas, 'letitedit-merged.png'));
  $(root, '#cr-download-jpg').addEventListener('click', () => guard() && downloadCanvas(root, canvas, 'letitedit-merged.jpg', 'jpg'));
  render();
}

/* Shared single-image canvas editor scaffold. */
function canvasEditor(root, renderFn, controlsHtml, downloadName) {
  root.innerHTML = '';
  const state = singleImage(root, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">${controlsHtml}</div>
    <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Preview"></canvas></div>
    <div class="cr-toolbar" style="margin-top:1rem">
      <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download PNG</button>
      <button type="button" class="cr-btn" id="cr-download-jpg">Download JPG</button>
    </div><div id="cr-stats"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function render() {
    if (!state.img) {
      canvas.width = 900; canvas.height = 520;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#eff6ff'; ctx.fillRect(0, 0, 900, 520);
      ctx.fillStyle = '#64748b'; ctx.font = '600 30px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Add an image to start', 450, 260);
      return;
    }
    renderFn(canvas, state);
  }
  controls.addEventListener('input', render);
  const guard = () => state.img || (status(root, 'Add an image first.', true), false);
  $(root, '#cr-download').addEventListener('click', () => guard() && downloadCanvas(root, canvas, downloadName));
  $(root, '#cr-download-jpg').addEventListener('click', () => guard() && downloadCanvas(root, canvas, downloadName.replace(/\.png$/, '.jpg'), 'jpg'));
  render();
  return { state, canvas, render };
}

function initAddText(root) {
  const pos = { x: 0.5, y: 0.85 };
  const editor = canvasEditor(root, (canvas, state) => {
    canvas.width = imgW(state.img); canvas.height = imgH(state.img);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(state.img, 0, 0);
    const text = val(root, 'cr-text') || 'Your text';
    const size = Math.max(12, canvas.width * num(root, 'cr-size', 7) / 100);
    ctx.font = `${val(root, 'cr-weight')} ${size}px ${val(root, 'cr-font')}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = pos.x * canvas.width;
    const y = pos.y * canvas.height;
    if (num(root, 'cr-shadow', 0) > 0) {
      ctx.shadowColor = 'rgba(0,0,0,.55)';
      ctx.shadowBlur = num(root, 'cr-shadow', 0);
      ctx.shadowOffsetY = num(root, 'cr-shadow', 0) / 2;
    }
    const outline = num(root, 'cr-outline', 0);
    if (outline > 0) {
      ctx.lineWidth = outline;
      ctx.strokeStyle = val(root, 'cr-outline-color');
      ctx.lineJoin = 'round';
      text.split('\n').forEach((line, i, arr) => ctx.strokeText(line, x, y + (i - (arr.length - 1) / 2) * size * 1.2));
    }
    ctx.fillStyle = val(root, 'cr-color');
    text.split('\n').forEach((line, i, arr) => ctx.fillText(line, x, y + (i - (arr.length - 1) / 2) * size * 1.2));
  }, `
    ${field('Text', '<textarea id="cr-text" rows="2">Your text here</textarea>')}
    ${selectField('cr-font', 'Font', [['system-ui, sans-serif', 'Modern sans'], ['Georgia, serif', 'Serif'], ['"Comic Sans MS", cursive', 'Playful'], ['Impact, sans-serif', 'Impact'], ['"Courier New", monospace', 'Typewriter']], 'system-ui, sans-serif')}
    ${selectField('cr-weight', 'Weight', [['700', 'Bold'], ['400', 'Regular'], ['900', 'Extra bold']], '700')}
    ${rangeField('cr-size', 'Size (% of width)', 7, 2, 20)}
    ${colorField('cr-color', 'Text colour', '#ffffff')}
    ${rangeField('cr-outline', 'Outline width', 6, 0, 24)}
    ${colorField('cr-outline-color', 'Outline colour', '#0f172a')}
    ${rangeField('cr-shadow', 'Shadow', 8, 0, 40)}
  `, 'letitedit-text-photo.png');
  /* Drag text position on preview. */
  let dragging = false;
  const move = (e) => {
    if (!dragging) return;
    const rect = editor.canvas.getBoundingClientRect();
    const point = e.touches ? e.touches[0] : e;
    pos.x = Math.min(1, Math.max(0, (point.clientX - rect.left) / rect.width));
    pos.y = Math.min(1, Math.max(0, (point.clientY - rect.top) / rect.height));
    editor.render();
  };
  editor.canvas.addEventListener('pointerdown', (e) => { dragging = true; move(e); });
  editor.canvas.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel'].forEach((ev) => editor.canvas.addEventListener(ev, () => { dragging = false; }));
  status(root, 'Tip: drag on the preview to move the text.');
}

function initMeme(root) {
  canvasEditor(root, (canvas, state) => {
    canvas.width = imgW(state.img); canvas.height = imgH(state.img);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(state.img, 0, 0);
    const size = Math.max(16, canvas.width * num(root, 'cr-size', 9) / 100);
    ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(2, size / 9);
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#fff';
    ctx.lineJoin = 'round';
    const draw = (text, y) => {
      String(text || '').toUpperCase().split('\n').forEach((line, i) => {
        ctx.strokeText(line, canvas.width / 2, y + i * size * 1.1);
        ctx.fillText(line, canvas.width / 2, y + i * size * 1.1);
      });
    };
    ctx.textBaseline = 'top';
    draw(val(root, 'cr-top'), canvas.height * 0.03);
    ctx.textBaseline = 'bottom';
    const bottomLines = String(val(root, 'cr-bottom') || '').split('\n').length;
    draw(val(root, 'cr-bottom'), canvas.height * 0.97 - (bottomLines - 1) * size * 1.1);
  }, `
    ${textField('cr-top', 'Top text', 'WHEN THE CODE WORKS')}
    ${textField('cr-bottom', 'Bottom text', 'FIRST TRY')}
    ${rangeField('cr-size', 'Text size (% of width)', 9, 4, 18)}
  `, 'letitedit-meme.png');
}

function initWatermark(root) {
  root.innerHTML = '';
  const picker = photoPicker(root, 30, () => render());
  let logo = null;
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${field('Logo image (PNG with transparency works best)', '<input type="file" id="cr-logo" accept="image/*">')}
    ${selectField('cr-pos', 'Position', [['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['top-right', 'Top right'], ['top-left', 'Top left'], ['center', 'Centre']], 'bottom-right')}
    ${rangeField('cr-size', 'Logo width (% of photo)', 18, 5, 60)}
    ${rangeField('cr-opacity', 'Opacity (%)', 85, 10, 100)}
    ${rangeField('cr-margin', 'Margin (% of width)', 3, 0, 12)}
  </div>
  <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Watermark preview"></canvas></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download watermarked</button>
  </div><div id="cr-stats"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function stamp(ctx, img, w, h) {
    ctx.drawImage(img, 0, 0, w, h);
    if (!logo) return;
    const lw = w * num(root, 'cr-size', 18) / 100;
    const lh = lw * imgH(logo) / imgW(logo);
    const margin = w * num(root, 'cr-margin', 3) / 100;
    const pos = val(root, 'cr-pos');
    const x = pos.includes('left') ? margin : pos === 'center' ? (w - lw) / 2 : w - lw - margin;
    const y = pos.includes('top') ? margin : pos === 'center' ? (h - lh) / 2 : h - lh - margin;
    ctx.save();
    ctx.globalAlpha = num(root, 'cr-opacity', 85) / 100;
    ctx.drawImage(logo, x, y, lw, lh);
    ctx.restore();
  }
  function render() {
    const first = picker.items[0];
    if (!first) { canvas.width = 900; canvas.height = 520; const ctx = canvas.getContext('2d'); ctx.fillStyle = '#eff6ff'; ctx.fillRect(0, 0, 900, 520); return; }
    canvas.width = imgW(first.img); canvas.height = imgH(first.img);
    stamp(canvas.getContext('2d'), first.img, canvas.width, canvas.height);
    $(root, '#cr-stats').innerHTML = statsHtml([`${picker.items.length} photo(s)`, logo ? 'Logo loaded' : 'Add a logo']);
  }
  $(root, '#cr-logo').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    try { logo = await decodeImage(e.target.files[0]); render(); } catch (err) { status(root, err.message, true); }
  });
  controls.addEventListener('input', render);
  $(root, '#cr-download').addEventListener('click', async () => {
    if (!picker.items.length) return status(root, 'Add at least one photo first.', true);
    if (!logo) return status(root, 'Add your logo image first.', true);
    const entries = [];
    for (const item of picker.items) {
      const c = makeCanvas(imgW(item.img), imgH(item.img));
      stamp(c.getContext('2d'), item.img, c.width, c.height);
      entries.push({ name: outputName(item.file.name, 'watermarked', 'png'), blob: await canvasBlob(c) });
    }
    if (entries.length === 1) { download(entries[0].blob, entries[0].name); status(root, `Downloaded ${entries[0].name}.`); }
    else downloadZip(root, entries, 'letitedit-watermarked.zip');
  });
  render();
}

function initBlur(root) {
  root.innerHTML = '';
  const state = singleImage(root, () => setup());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${selectField('cr-mode', 'Effect', [['blur', 'Blur'], ['pixelate', 'Pixelate']], 'blur')}
    ${rangeField('cr-strength', 'Strength', 18, 4, 60)}
    ${rangeField('cr-brush', 'Brush size (px on screen)', 60, 16, 180)}
    ${field('Whole image', '<label class="cr-check"><input type="checkbox" id="cr-whole"> Apply to whole image</label>')}
  </div>
  <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Blur preview — paint over areas to hide"></canvas></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn" id="cr-undo">Undo stroke</button>
    <button type="button" class="cr-btn" id="cr-reset">Reset</button>
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download PNG</button>
  </div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  let strokes = [];
  let current = null;
  function effectCanvas() {
    const src = makeCanvas(imgW(state.img), imgH(state.img));
    const sctx = src.getContext('2d');
    const strength = num(root, 'cr-strength', 18);
    if (val(root, 'cr-mode') === 'pixelate') {
      const small = makeCanvas(Math.max(1, src.width / strength), Math.max(1, src.height / strength));
      small.getContext('2d').drawImage(state.img, 0, 0, small.width, small.height);
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(small, 0, 0, src.width, src.height);
    } else {
      sctx.filter = `blur(${strength}px)`;
      sctx.drawImage(state.img, -strength, -strength, src.width + strength * 2, src.height + strength * 2);
    }
    return src;
  }
  function render() {
    if (!state.img) return;
    canvas.width = imgW(state.img); canvas.height = imgH(state.img);
    const ctx = canvas.getContext('2d');
    const fx = effectCanvas();
    if ($(root, '#cr-whole').checked) { ctx.drawImage(fx, 0, 0); return; }
    ctx.drawImage(state.img, 0, 0);
    const scale = canvas.width / Math.max(1, canvas.getBoundingClientRect().width || canvas.width);
    for (const stroke of strokes.concat(current ? [current] : [])) {
      ctx.save();
      ctx.beginPath();
      stroke.points.forEach((p, i) => {
        const x = p.x * canvas.width; const y = p.y * canvas.height;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.lineWidth = stroke.size * scale;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      ctx.clip();
      /* Clip to a thick path approximation: redraw effect inside clip of circles. */
      ctx.restore();
      for (const p of stroke.points) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, stroke.size * scale / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(fx, 0, 0);
        ctx.restore();
      }
    }
  }
  function setup() { strokes = []; render(); status(root, 'Paint over the areas you want to hide.'); }
  const point = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.img || $(root, '#cr-whole').checked) return;
    canvas.setPointerCapture(e.pointerId);
    current = { size: num(root, 'cr-brush', 60), points: [point(e)] };
    render();
  });
  canvas.addEventListener('pointermove', (e) => { if (current) { current.points.push(point(e)); render(); } });
  ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => {
    if (current) { strokes.push(current); current = null; render(); }
  }));
  controls.addEventListener('input', render);
  $(root, '#cr-undo').addEventListener('click', () => { strokes.pop(); render(); });
  $(root, '#cr-reset').addEventListener('click', () => { strokes = []; render(); });
  $(root, '#cr-download').addEventListener('click', () => {
    if (!state.img) return status(root, 'Add an image first.', true);
    downloadCanvas(root, canvas, 'letitedit-blurred.png');
  });
}

function batchTransform(root, controlsHtml, transform, suffix) {
  root.innerHTML = '';
  const picker = photoPicker(root, 30, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">${controlsHtml}</div>
    <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Preview"></canvas></div>
    <div class="cr-toolbar" style="margin-top:1rem">
      <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download</button>
    </div><div id="cr-stats"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function render() {
    const first = picker.items[0];
    if (!first) { canvas.width = 900; canvas.height = 520; const ctx = canvas.getContext('2d'); ctx.fillStyle = '#eff6ff'; ctx.fillRect(0, 0, 900, 520); return; }
    const out = transform(first.img);
    canvas.width = out.width; canvas.height = out.height;
    canvas.getContext('2d').drawImage(out, 0, 0);
    $(root, '#cr-stats').innerHTML = statsHtml([`${picker.items.length} image(s)`, `Preview ${out.width} × ${out.height} px`]);
  }
  controls.addEventListener('input', render);
  $(root, '#cr-download').addEventListener('click', async () => {
    if (!picker.items.length) return status(root, 'Add at least one image first.', true);
    const entries = [];
    for (const item of picker.items) {
      const out = transform(item.img);
      entries.push({ name: outputName(item.file.name, suffix, 'png'), blob: await canvasBlob(out) });
    }
    if (entries.length === 1) { download(entries[0].blob, entries[0].name); status(root, `Downloaded ${entries[0].name}.`); }
    else downloadZip(root, entries, `letitedit-${suffix}.zip`);
  });
  render();
  return { picker, render };
}

function initRotateFlip(root) {
  batchTransform(root, `
    ${selectField('cr-angle', 'Rotate', [['0', 'No rotation'], ['90', '90° clockwise'], ['180', '180°'], ['270', '90° anti-clockwise'], ['custom', 'Custom angle…']], '90')}
    ${rangeField('cr-custom', 'Custom angle (°)', 15, -180, 180)}
    ${field('Flip', '<label class="cr-check"><input type="checkbox" id="cr-flip-h"> Horizontal</label><label class="cr-check"><input type="checkbox" id="cr-flip-v"> Vertical</label>')}
    ${colorField('cr-bg', 'Corner background', '#ffffff')}
  `, (img) => {
    const angle = val(root, 'cr-angle') === 'custom' ? num(root, 'cr-custom', 0) : Number(val(root, 'cr-angle'));
    const rad = angle * Math.PI / 180;
    const w = imgW(img); const h = imgH(img);
    const outW = Math.round(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad)));
    const outH = Math.round(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad)));
    const c = makeCanvas(outW, outH);
    const ctx = c.getContext('2d');
    ctx.fillStyle = val(root, 'cr-bg');
    ctx.fillRect(0, 0, outW, outH);
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(rad);
    ctx.scale($(root, '#cr-flip-h').checked ? -1 : 1, $(root, '#cr-flip-v').checked ? -1 : 1);
    ctx.drawImage(img, -w / 2, -h / 2);
    return c;
  }, 'rotated');
}

function initFilter(root) {
  batchTransform(root, `
    ${selectField('cr-filter', 'Effect', [['grayscale', 'Black & white'], ['sepia', 'Sepia vintage'], ['invert', 'Invert colours']], 'grayscale')}
  `, (img) => {
    const c = makeCanvas(imgW(img), imgH(img));
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, c.width, c.height);
    imageData.data.set(applyFilterToPixels(imageData.data, val(root, 'cr-filter')));
    ctx.putImageData(imageData, 0, 0);
    return c;
  }, 'filtered');
}

function initBorder(root) {
  batchTransform(root, `
    ${rangeField('cr-width', 'Border width (px)', 40, 0, 300)}
    ${colorField('cr-color', 'Border colour', '#ffffff')}
    ${rangeField('cr-radius', 'Corner radius', 0, 0, 120)}
  `, (img) => {
    const border = num(root, 'cr-width', 40);
    const radius = num(root, 'cr-radius', 0);
    const c = makeCanvas(imgW(img) + border * 2, imgH(img) + border * 2);
    const ctx = c.getContext('2d');
    ctx.fillStyle = val(root, 'cr-color');
    if (radius > 0) { ctx.beginPath(); ctx.roundRect(0, 0, c.width, c.height, radius + border); ctx.fill(); }
    else ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    if (radius > 0) { ctx.beginPath(); ctx.roundRect(border, border, imgW(img), imgH(img), radius); ctx.clip(); }
    ctx.drawImage(img, border, border);
    ctx.restore();
    return c;
  }, 'bordered');
}

function initColorPicker(root) {
  root.innerHTML = '';
  const state = singleImage(root, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `
    <div class="cr-canvas-wrap"><canvas id="cr-canvas" aria-label="Tap the image to pick a colour"></canvas></div>
    <div id="cr-picked"></div>
    <h3>Dominant palette</h3><div class="cr-grid" id="cr-palette"></div>`;
  root.appendChild(controls);
  const canvas = $(root, '#cr-canvas');
  function swatchCard(r, g, b, extra = '') {
    const hex = rgbToHex(r, g, b);
    const hsl = rgbToHsl(r, g, b);
    return `<div class="cr-card"><div class="cr-swatch" style="background:${hex}"></div>
      <p><strong>${hex}</strong>${extra}<br>RGB ${r}, ${g}, ${b}<br>HSL ${hsl.h}°, ${hsl.s}%, ${hsl.l}%</p>
      <button type="button" class="cr-btn" data-copy="${hex}">Copy HEX</button></div>`;
  }
  function render() {
    if (!state.img) return;
    canvas.width = imgW(state.img); canvas.height = imgH(state.img);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(state.img, 0, 0);
    const sample = makeCanvas(120, Math.max(1, Math.round(120 * canvas.height / canvas.width)));
    const sctx = sample.getContext('2d');
    sctx.drawImage(state.img, 0, 0, sample.width, sample.height);
    const palette = extractPalette(sctx.getImageData(0, 0, sample.width, sample.height).data, 8);
    $(root, '#cr-palette').innerHTML = palette.map((c) => swatchCard(c.r, c.g, c.b, ` · ${c.share}%`)).join('');
    bindCopy();
    status(root, 'Tap any point on the image to pick its exact colour.');
  }
  function bindCopy() {
    $$ (root, '[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(root, b.dataset.copy, `Copied ${b.dataset.copy}.`)));
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.img) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / rect.width * canvas.width);
    const y = Math.floor((e.clientY - rect.top) / rect.height * canvas.height);
    const [r, g, b] = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
    $(root, '#cr-picked').innerHTML = `<h3>Picked colour</h3><div class="cr-grid">${swatchCard(r, g, b)}</div>`;
    bindCopy();
  });
}

function initFavicon(root) {
  root.innerHTML = '';
  const state = singleImage(root, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${colorField('cr-bg', 'Background (for transparency)', '#2563eb')}
    ${rangeField('cr-padding', 'Padding (%)', 8, 0, 30)}
    ${textField('cr-emoji', 'Or use an emoji / letters', '🚀', 'e.g. 🚀 or LE')}
    ${colorField('cr-emoji-color', 'Letter colour', '#ffffff')}
  </div>
  <div class="cr-toolbar">
    <button type="button" class="cr-btn" id="cr-use-emoji">Use emoji / letters</button>
  </div>
  <div class="cr-controls">
    ${textField('cr-url', 'Or load an image URL', '', 'https://example.com/logo.png')}
  </div>
  <div class="cr-toolbar">
    <button type="button" class="cr-btn" id="cr-use-url">Load from URL</button>
  </div>
  <p class="doc-hint">URL loading only works when the other site allows cross-origin use (CORS). If it is blocked, download the image and upload it above instead.</p>
  <div class="cr-canvas-wrap"><canvas id="cr-draw" width="256" height="256" aria-label="Draw your favicon" style="width:192px;height:192px;touch-action:none;background:#fff;border:1px solid var(--border,#ccc);border-radius:12px"></canvas></div>
  <div class="cr-toolbar">
    <button type="button" class="cr-btn" id="cr-draw-clear">Clear drawing</button>
    <button type="button" class="cr-btn" id="cr-use-draw">Use drawing</button>
  </div>
  <div class="cr-grid" id="cr-previews"></div>
  <div class="cr-toolbar">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download favicon ZIP</button>
    <button type="button" class="cr-btn" id="cr-copy-html">Copy HTML snippet</button>
  </div>
  <pre class="cr-card" id="cr-html" style="overflow:auto"></pre>`;
  root.appendChild(controls);
  const snippet = [
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">'
  ].join('\n');
  $(root, '#cr-html').textContent = snippet;
  function iconCanvas(size) {
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = val(root, 'cr-bg');
    ctx.fillRect(0, 0, size, size);
    if (state.img) {
      const pad = size * num(root, 'cr-padding', 8) / 100;
      drawCover(ctx, state.img, pad, pad, size - pad * 2, size - pad * 2, size * 0.12);
    }
    return c;
  }
  function render() {
    $(root, '#cr-previews').innerHTML = FAVICON_SIZES.map((size) =>
      `<div class="cr-card" style="text-align:center"><img src="${iconCanvas(size).toDataURL()}" width="${Math.min(size, 96)}" height="${Math.min(size, 96)}" alt="Favicon ${size} pixels"><p><strong>${size} × ${size}</strong></p></div>`
    ).join('');
  }
  controls.addEventListener('input', render);
  $(root, '#cr-copy-html').addEventListener('click', () => copyText(root, snippet, 'HTML snippet copied.'));
  $(root, '#cr-download').addEventListener('click', async () => {
    if (!state.img) return status(root, 'Add a logo image, emoji, drawing or URL first.', true);
    const entries = [];
    const icoEntries = [];
    for (const size of FAVICON_SIZES) {
      const blob = await canvasBlob(iconCanvas(size));
      const name = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}x${size}.png`;
      entries.push({ name, blob });
      if ([16, 32, 48].includes(size)) {
        icoEntries.push({ size, png: new Uint8Array(await blob.arrayBuffer()) });
      }
    }
    const ico = buildIco(icoEntries);
    entries.push({ name: 'favicon.ico', blob: new Blob([ico], { type: 'image/x-icon' }) });
    entries.push({
      name: 'site.webmanifest',
      blob: new Blob([JSON.stringify({
        name: 'My Site', short_name: 'My Site',
        icons: [
          { src: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/favicon-512x512.png', sizes: '512x512', type: 'image/png' }
        ],
        display: 'standalone'
      }, null, 2)], { type: 'application/manifest+json' })
    });
    entries.push({ name: 'favicon-html-snippet.txt', blob: new Blob([snippet], { type: 'text/plain' }) });
    downloadZip(root, entries, 'letitedit-favicons.zip');
  });
  render();
}

function initScreenshot(root) {
  canvasEditor(root, (canvas, state) => {
    const pad = num(root, 'cr-pad', 8) / 100;
    const w = imgW(state.img); const h = imgH(state.img);
    const titleBar = $(root, '#cr-titlebar').checked ? Math.round(h * 0.055) : 0;
    canvas.width = Math.round(w * (1 + pad * 2));
    canvas.height = Math.round(h * (1 + pad * 2)) + titleBar;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, val(root, 'cr-from'));
    grad.addColorStop(1, val(root, 'cr-to'));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const x = Math.round(w * pad);
    const y = Math.round(h * pad);
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,.35)';
    ctx.shadowBlur = num(root, 'cr-shadow', 40);
    ctx.shadowOffsetY = num(root, 'cr-shadow', 40) / 3;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h + titleBar, num(root, 'cr-radius', 18));
    ctx.fill();
    ctx.restore();
    if (titleBar) {
      ['#f87171', '#fbbf24', '#34d399'].forEach((colour, i) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x + titleBar * (0.7 + i * 0.9), y + titleBar / 2, titleBar * 0.22, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y + titleBar, w, h, [0, 0, num(root, 'cr-radius', 18), num(root, 'cr-radius', 18)]);
    ctx.clip();
    ctx.drawImage(state.img, x, y + titleBar);
    ctx.restore();
  }, `
    ${rangeField('cr-pad', 'Padding (%)', 8, 0, 25)}
    ${colorField('cr-from', 'Gradient start', '#2563eb')}
    ${colorField('cr-to', 'Gradient end', '#7c3aed')}
    ${rangeField('cr-radius', 'Corner radius', 18, 0, 60)}
    ${rangeField('cr-shadow', 'Shadow', 40, 0, 100)}
    ${field('Title bar', '<label class="cr-check"><input type="checkbox" id="cr-titlebar" checked> Browser title bar dots</label>')}
  `, 'letitedit-screenshot.png');
}

function initAscii(root) {
  root.innerHTML = '';
  const state = singleImage(root, () => render());
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${rangeField('cr-width', 'Width (characters)', 100, 30, 220)}
    ${selectField('cr-charset', 'Character set', [['standard', 'Standard @%#*+=-:.'], ['blocks', 'Blocks █▓▒░'], ['simple', 'Simple #*+-.']], 'standard')}
    ${field('Invert', '<label class="cr-check"><input type="checkbox" id="cr-invert"> Invert (for dark background)</label>')}
  </div>
  <pre id="cr-output" class="cr-card" style="overflow:auto;font-size:7px;line-height:1.05;white-space:pre" aria-label="ASCII art result"></pre>
  <div class="cr-toolbar">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-copy">Copy ASCII</button>
    <button type="button" class="cr-btn" id="cr-download-txt">Download .txt</button>
    <button type="button" class="cr-btn" id="cr-download-png">Download PNG</button>
  </div>`;
  root.appendChild(controls);
  let art = '';
  function render() {
    if (!state.img) return;
    const width = num(root, 'cr-width', 100);
    const height = Math.max(1, Math.round(width * imgH(state.img) / imgW(state.img) * 0.5));
    const small = makeCanvas(width, height);
    const sctx = small.getContext('2d');
    sctx.drawImage(state.img, 0, 0, width, height);
    const data = sctx.getImageData(0, 0, width, height).data;
    const luminance = new Float32Array(width * height);
    for (let i = 0; i < width * height; i += 1) {
      luminance[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    }
    art = asciiFromLuminance(luminance, width, height, {
      charset: val(root, 'cr-charset'),
      invert: $(root, '#cr-invert').checked
    });
    $(root, '#cr-output').textContent = art;
    status(root, `ASCII art ready — ${width} × ${height} characters.`);
  }
  controls.addEventListener('input', render);
  $(root, '#cr-copy').addEventListener('click', () => art && copyText(root, art, 'ASCII art copied.'));
  $(root, '#cr-download-txt').addEventListener('click', () => {
    if (art) download(new Blob([art], { type: 'text/plain' }), 'letitedit-ascii.txt');
  });
  $(root, '#cr-download-png').addEventListener('click', async () => {
    if (!art) return;
    const lines = art.split('\n');
    const c = makeCanvas(Math.max(...lines.map((l) => l.length)) * 8 + 20, lines.length * 13 + 20);
    const ctx = c.getContext('2d');
    ctx.fillStyle = $(root, '#cr-invert').checked ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = $(root, '#cr-invert').checked ? '#e2e8f0' : '#0f172a';
    ctx.font = '12px monospace';
    lines.forEach((line, i) => ctx.fillText(line, 10, 20 + i * 13));
    downloadCanvas(root, c, 'letitedit-ascii.png');
  });
}

function initWhiteboard(root) {
  root.innerHTML = `<div class="cr-controls">
    ${colorField('cr-pen', 'Pen colour', '#0f172a')}
    ${rangeField('cr-size', 'Pen size', 5, 1, 40)}
    ${selectField('cr-bg', 'Background', [['#ffffff', 'White'], ['#0f172a', 'Dark board'], ['#fffbeb', 'Paper cream'], ['transparent', 'Transparent']], '#ffffff')}
  </div>
  <div class="cr-canvas-wrap"><canvas id="cr-canvas" width="1600" height="1000" aria-label="Drawing canvas"></canvas></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn" id="cr-eraser" aria-pressed="false">Eraser</button>
    <button type="button" class="cr-btn" id="cr-undo">Undo</button>
    <button type="button" class="cr-btn cr-btn-danger" id="cr-clear">Clear</button>
    <button type="button" class="cr-btn cr-btn-primary" id="cr-download">Download PNG</button>
  </div>`;
  const canvas = $(root, '#cr-canvas');
  const ctx = canvas.getContext('2d');
  let strokes = [];
  let current = null;
  let erasing = false;
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bg = val(root, 'cr-bg');
    if (bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    for (const stroke of strokes.concat(current ? [current] : [])) {
      ctx.save();
      ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
      ctx.strokeStyle = stroke.colour;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      stroke.points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      if (stroke.points.length === 1) ctx.lineTo(stroke.points[0].x + 0.1, stroke.points[0].y + 0.1);
      ctx.stroke();
      ctx.restore();
    }
  }
  const point = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * canvas.width,
      y: (e.clientY - rect.top) / rect.height * canvas.height
    };
  };
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    current = { colour: val(root, 'cr-pen'), size: num(root, 'cr-size', 5) * 2, erase: erasing, points: [point(e)] };
    render();
  });
  canvas.addEventListener('pointermove', (e) => { if (current) { current.points.push(point(e)); render(); } });
  ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => {
    if (current) { strokes.push(current); current = null; render(); }
  }));
  $(root, '#cr-eraser').addEventListener('click', (e) => {
    erasing = !erasing;
    e.currentTarget.setAttribute('aria-pressed', String(erasing));
    e.currentTarget.classList.toggle('cr-btn-primary', erasing);
  });
  $(root, '#cr-undo').addEventListener('click', () => { strokes.pop(); render(); });
  $(root, '#cr-clear').addEventListener('click', () => { strokes = []; render(); status(root, 'Board cleared.'); });
  $(root, '#cr-bg').addEventListener('input', render);
  $(root, '#cr-download').addEventListener('click', () => downloadCanvas(root, canvas, 'letitedit-drawing.png'));
  render();
  status(root, 'Draw with finger, mouse or stylus.');
}

function initMetadata(root) {
  root.innerHTML = '';
  let file = null;
  let img = null;
  const host = document.createElement('div');
  host.innerHTML = dropzoneHtml('Add an image to inspect', 'JPG, PNG or WebP. Metadata is read locally — nothing uploads.');
  root.appendChild(host);
  const out = document.createElement('div');
  root.appendChild(out);
  bindDrop(host, async (files) => {
    file = files[0];
    try {
      img = await decodeImage(file);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const meta = parseImageMetadata(bytes);
      const rows = Object.entries(meta.fields)
        .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
      out.innerHTML = `
        ${statsHtml([meta.format, formatBytes(file.size), `${imgW(img)} × ${imgH(img)} px`,
          meta.hasGps ? '⚠ GPS location present' : 'No GPS tag found'])}
        ${rows ? `<table class="cr-table">${rows}</table>` : '<p>No EXIF fields found in this file.</p>'}
        ${meta.textChunks.length ? `<p>Text chunks: ${meta.textChunks.map(esc).join(', ')}</p>` : ''}
        <div class="cr-toolbar" style="margin-top:1rem">
          <button type="button" class="cr-btn cr-btn-primary" id="cr-strip-png">Download clean PNG (metadata removed)</button>
          <button type="button" class="cr-btn" id="cr-strip-jpg">Download clean JPG</button>
        </div>
        <p class="doc-hint">Clean copies are re-encoded from pixels, so EXIF, comments and text chunks cannot survive. JPG re-encoding is slightly lossy; PNG is lossless.</p>`;
      const strip = async (format) => {
        const c = makeCanvas(imgW(img), imgH(img));
        const ctx = c.getContext('2d');
        if (format === 'jpg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0);
        downloadCanvas(root, c, outputName(file.name, 'clean', format), format);
      };
      $(out, '#cr-strip-png').addEventListener('click', () => strip('png'));
      $(out, '#cr-strip-jpg').addEventListener('click', () => strip('jpg'));
      status(root, meta.hasGps
        ? 'GPS location tag found — download a clean copy before sharing.'
        : 'Metadata read locally. Download a clean copy to strip it.');
    } catch (e) {
      status(root, e.message, true);
    }
  });
}

function initOcr(root) {
  root.innerHTML = '';
  const state = singleImage(root, () => {
    $(root, '#cr-preview').src = URL.createObjectURL(state.file);
    $(root, '#cr-preview-wrap').hidden = false;
  });
  const controls = document.createElement('div');
  controls.innerHTML = `<div class="cr-controls">
    ${selectField('cr-lang', 'Language', [['eng', 'English'], ['urd', 'Urdu'], ['eng+urd', 'English + Urdu']], 'eng')}
  </div>
  <div class="cr-canvas-wrap" id="cr-preview-wrap" hidden><img class="cr-preview" id="cr-preview" alt="Image to recognise"></div>
  <div class="cr-progress" hidden id="cr-progress"><div></div></div>
  <div class="cr-toolbar" style="margin-top:1rem">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-run">Extract text</button>
    <button type="button" class="cr-btn" id="cr-copy">Copy text</button>
    <button type="button" class="cr-btn" id="cr-download">Download .txt</button>
  </div>
  <div id="cr-confidence"></div>
  <textarea class="cr-textarea" id="cr-output" placeholder="Recognised text will appear here…" aria-label="Recognised text"></textarea>
  <p class="doc-hint">First use downloads the self-hosted Tesseract engine and language data (about 9 MB for English, +1 MB for Urdu) from LetitEdit and caches it in your browser. Your image is never uploaded.</p>`;
  root.appendChild(controls);
  let worker = null;
  $(root, '#cr-run').addEventListener('click', async () => {
    if (!state.file) return status(root, 'Add an image first.', true);
    const progress = $(root, '#cr-progress');
    const bar = $(progress, 'div');
    progress.hidden = false;
    bar.style.width = '5%';
    status(root, 'Loading OCR engine (first use downloads about 9 MB, then it is cached)…');
    try {
      if (!window.Tesseract) {
        const script = document.createElement('script');
        script.src = '../../vendor/tesseract/tesseract.min.js';
        await new Promise((resolve, reject) => { script.onload = resolve; script.onerror = reject; document.head.appendChild(script); });
      }
      if (worker) { await worker.terminate(); worker = null; }
      worker = await window.Tesseract.createWorker(val(root, 'cr-lang'), 1, {
        workerPath: '../../vendor/tesseract/worker.min.js',
        corePath: '../../vendor/tesseract',
        langPath: '../../vendor/tesseract/lang',
        gzip: true,
        logger: (m) => {
          if (m.status === 'recognizing text') bar.style.width = `${Math.round(m.progress * 100)}%`;
        }
      });
      const { data } = await worker.recognize(state.file);
      $(root, '#cr-output').value = data.text || '';
      const confidence = Math.round(data.confidence || 0);
      $(root, '#cr-confidence').innerHTML = statsHtml([`Mean confidence ${confidence}%`,
        confidence >= 80 ? 'Good quality' : confidence >= 60 ? 'Check carefully' : 'Low — try a sharper, straighter photo']);
      status(root, data.text.trim() ? 'Text extracted locally.' : 'No text was recognised. Try a sharper, higher-contrast image.', !data.text.trim());
    } catch (e) {
      status(root, `OCR failed: ${e.message || e}. Check your connection for the first engine download, then retry.`, true);
    } finally {
      progress.hidden = true;
    }
  });
  $(root, '#cr-copy').addEventListener('click', () => copyText(root, $(root, '#cr-output').value, 'Text copied.'));
  $(root, '#cr-download').addEventListener('click', () => {
    const text = $(root, '#cr-output').value;
    if (text) download(new Blob([text], { type: 'text/plain' }), 'letitedit-ocr.txt');
  });
}

/* ---------------- VIDEO / AUDIO ---------------- */

function initVoiceRecorder(root) {
  root.innerHTML = `
    <div class="cr-canvas-wrap"><canvas id="cr-wave" width="1200" height="260" aria-label="Live waveform"></canvas></div>
    <div id="cr-timer" style="text-align:center;font-size:2rem;font-weight:800;margin:.8rem 0">00:00</div>
    <div class="cr-toolbar" style="justify-content:center">
      <button type="button" class="cr-btn cr-btn-primary" id="cr-record">● Start recording</button>
      <button type="button" class="cr-btn" id="cr-stop" disabled>■ Stop</button>
    </div>
    <div id="cr-result"></div>`;
  const canvas = $(root, '#cr-wave');
  const ctx = canvas.getContext('2d');
  let recorder = null;
  let chunks = [];
  let stream = null;
  let audioCtx = null;
  let analyser = null;
  let startedAt = 0;
  let timerId = null;
  let rafId = null;
  let blob = null;
  let audioBuffer = null;

  function drawIdle() {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#334155';
    ctx.beginPath(); ctx.moveTo(0, 130); ctx.lineTo(canvas.width, 130); ctx.stroke();
  }
  drawIdle();

  function drawWave() {
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = i / data.length * canvas.width;
      const y = v / 255 * canvas.height;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    rafId = requestAnimationFrame(drawWave);
  }

  $(root, '#cr-record').addEventListener('click', async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      status(root, 'Microphone access was blocked. Allow microphone permission in your browser, then try again.', true);
      return;
    }
    chunks = [];
    blob = null;
    $(root, '#cr-result').innerHTML = '';
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    audioCtx.createMediaStreamSource(stream).connect(analyser);
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = finish;
    recorder.start(250);
    startedAt = Date.now();
    timerId = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt) / 1000);
      $(root, '#cr-timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 250);
    $(root, '#cr-record').disabled = true;
    $(root, '#cr-stop').disabled = false;
    drawWave();
    status(root, 'Recording… speak now.');
  });

  $(root, '#cr-stop').addEventListener('click', () => {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  });

  async function finish() {
    clearInterval(timerId);
    cancelAnimationFrame(rafId);
    stream.getTracks().forEach((t) => t.stop());
    $(root, '#cr-record').disabled = false;
    $(root, '#cr-stop').disabled = true;
    blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
    try {
      audioBuffer = await audioCtx.decodeAudioData(await blob.arrayBuffer());
    } catch (e) {
      audioBuffer = null;
    }
    const duration = audioBuffer ? audioBuffer.duration : (Date.now() - startedAt) / 1000;
    const url = URL.createObjectURL(blob);
    $(root, '#cr-result').innerHTML = `
      ${statsHtml([`Duration ${duration.toFixed(1)}s`, `Size ${formatBytes(blob.size)}`])}
      <audio controls src="${url}" style="width:100%"></audio>
      <div class="cr-controls">
        ${numField('cr-trim-start', 'Trim start (seconds)', 0, 0, Math.floor(duration), 0.1)}
        ${numField('cr-trim-end', 'Trim end (seconds)', Math.round(duration * 10) / 10, 0, Math.ceil(duration), 0.1)}
      </div>
      <div class="cr-toolbar">
        <button type="button" class="cr-btn cr-btn-primary" id="cr-dl-mp3">Download MP3</button>
        <button type="button" class="cr-btn" id="cr-dl-webm">Download original</button>
      </div>`;
    status(root, 'Recording ready. Trim the ends if needed, then download.');
    $(root, '#cr-dl-webm').addEventListener('click', () => {
      download(blob, `letitedit-recording.${blob.type.includes('mp4') ? 'm4a' : 'webm'}`);
    });
    $(root, '#cr-dl-mp3').addEventListener('click', async () => {
      if (!audioBuffer) return status(root, 'MP3 conversion is not available for this recording in this browser — download the original instead.', true);
      status(root, 'Encoding MP3 locally…');
      try {
        const lame = await import('../../vendor/lamejs/lamejs.mjs');
        const Mp3Encoder = lame.Mp3Encoder || lame.default?.Mp3Encoder;
        const start = Math.max(0, num(root, 'cr-trim-start', 0));
        const end = Math.min(audioBuffer.duration, num(root, 'cr-trim-end', audioBuffer.duration));
        const rate = audioBuffer.sampleRate;
        const from = Math.floor(start * rate);
        const to = Math.floor(end * rate);
        const left = audioBuffer.getChannelData(0).subarray(from, to);
        const right = audioBuffer.numberOfChannels > 1
          ? audioBuffer.getChannelData(1).subarray(from, to) : left;
        const toInt16 = (floats) => {
          const out = new Int16Array(floats.length);
          for (let i = 0; i < floats.length; i += 1) {
            out[i] = Math.max(-32768, Math.min(32767, floats[i] * 32767));
          }
          return out;
        };
        const encoder = new Mp3Encoder(2, rate, 128);
        const parts = [];
        const l16 = toInt16(left);
        const r16 = toInt16(right);
        for (let i = 0; i < l16.length; i += 1152) {
          const chunk = encoder.encodeBuffer(l16.subarray(i, i + 1152), r16.subarray(i, i + 1152));
          if (chunk.length) parts.push(new Uint8Array(chunk));
        }
        const endChunk = encoder.flush();
        if (endChunk.length) parts.push(new Uint8Array(endChunk));
        download(new Blob(parts, { type: 'audio/mpeg' }), 'letitedit-recording.mp3');
        status(root, 'MP3 downloaded.');
      } catch (e) {
        status(root, `MP3 encoding failed: ${e.message}. Download the original instead.`, true);
      }
    });
  }
}

function initSubtitles(root) {
  root.innerHTML = '';
  let cues = [
    { start: 0, end: 2.5, text: 'Welcome to my video.' },
    { start: 2.5, end: 5, text: 'Edit these captions, then export SRT or VTT.' }
  ];
  const host = document.createElement('div');
  host.innerHTML = dropzoneHtml('Add your video (optional)', 'Preview while you caption. The video stays on your device.', 'video/*', false) +
    '<div class="cr-canvas-wrap" id="cr-video-wrap" hidden><video id="cr-video" controls style="max-width:100%;border-radius:10px"></video></div>';
  root.appendChild(host);
  const video = $(host, '#cr-video');
  bindDrop(host, (files) => {
    video.src = URL.createObjectURL(files[0]);
    $(host, '#cr-video-wrap').hidden = false;
    status(root, 'Video loaded locally. Play it and add cues at the playhead.');
  });
  const controls = document.createElement('div');
  controls.innerHTML = `
    <div class="cr-toolbar">
      <button type="button" class="cr-btn cr-btn-primary" id="cr-add">+ Add cue at playhead</button>
      <label class="cr-btn">Import SRT/VTT<input type="file" id="cr-import" accept=".srt,.vtt,text/plain" hidden></label>
      <button type="button" class="cr-btn" id="cr-dl-srt">Download SRT</button>
      <button type="button" class="cr-btn" id="cr-dl-vtt">Download VTT</button>
      <button type="button" class="cr-btn" id="cr-copy">Copy SRT</button>
      <button type="button" class="cr-btn" id="cr-auto">🎙 Auto-caption draft (microphone)</button>
      <button type="button" class="cr-btn" id="cr-burn">Burn captions into video (WebM)</button>
    </div>
    <div id="cr-cues"></div>
    <p class="doc-hint">Times are in seconds. Auto-caption uses your browser speech recognition on your microphone (play the video aloud or speak the lines); it is a draft you must correct, and audio may be processed by the browser vendor service. Burn-in records in real time to WebM with captions drawn into the pixels.</p>`;
  root.appendChild(controls);

  function render() {
    $(root, '#cr-cues').innerHTML = cues.map((cue, i) => `
      <div class="cr-cue">
        <input type="number" step="0.1" min="0" value="${cue.start}" data-cue="${i}:start" aria-label="Cue ${i + 1} start seconds">
        <input type="number" step="0.1" min="0" value="${cue.end}" data-cue="${i}:end" aria-label="Cue ${i + 1} end seconds">
        <textarea rows="2" data-cue="${i}:text" aria-label="Cue ${i + 1} text">${esc(cue.text)}</textarea>
        <button type="button" class="cr-btn cr-btn-danger" data-delete="${i}" aria-label="Delete cue ${i + 1}">×</button>
      </div>`).join('') || '<p>No cues yet — add your first caption.</p>';
    $$ (root, '[data-cue]').forEach((input) => input.addEventListener('input', () => {
      const [i, key] = input.dataset.cue.split(':');
      cues[Number(i)][key] = key === 'text' ? input.value : Number(input.value) || 0;
    }));
    $$ (root, '[data-delete]').forEach((b) => b.addEventListener('click', () => {
      cues.splice(Number(b.dataset.delete), 1);
      render();
    }));
  }
  $(root, '#cr-add').addEventListener('click', () => {
    const at = video.currentTime || (cues.length ? cues[cues.length - 1].end : 0);
    cues.push({ start: Math.round(at * 10) / 10, end: Math.round((at + 2.5) * 10) / 10, text: 'New caption' });
    cues.sort((a, b) => a.start - b.start);
    render();
  });
  $(root, '#cr-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const parsed = parseSubtitles(await file.text());
    if (!parsed.length) return status(root, 'No captions were found in that file. Check it is a valid SRT or VTT.', true);
    cues = parsed;
    render();
    status(root, `Imported ${parsed.length} cues.`);
  });
  $(root, '#cr-dl-srt').addEventListener('click', () => {
    download(new Blob([buildSubtitles(cues, 'srt')], { type: 'text/plain' }), 'letitedit-subtitles.srt');
    status(root, 'SRT downloaded.');
  });
  $(root, '#cr-dl-vtt').addEventListener('click', () => {
    download(new Blob([buildSubtitles(cues, 'vtt')], { type: 'text/vtt' }), 'letitedit-subtitles.vtt');
    status(root, 'WebVTT downloaded.');
  });
  $(root, '#cr-copy').addEventListener('click', () => copyText(root, buildSubtitles(cues, 'srt'), 'SRT copied.'));
  let recognition = null;
  $(root, '#cr-auto').addEventListener('click', () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return status(root, 'Speech recognition is not available in this browser. Try Chrome or Edge, or add cues manually.', true);
    if (recognition) { recognition.stop(); recognition = null; $(root, '#cr-auto').textContent = '🎙 Auto-caption draft (microphone)'; return; }
    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (!event.results[i].isFinal) continue;
        const text = event.results[i][0].transcript.trim();
        if (!text) continue;
        const at = video.currentTime || (cues.length ? cues[cues.length - 1].end : 0);
        cues.push({ start: Math.round(at * 10) / 10, end: Math.round((at + Math.max(1.5, text.split(/\s+/).length * 0.4)) * 10) / 10, text });
      }
      cues.sort((a, b) => a.start - b.start);
      render();
    };
    recognition.onerror = (e) => status(root, 'Speech recognition stopped: ' + (e.error || 'unknown error') + '. Check microphone permission.', true);
    recognition.onend = () => { recognition = null; const b = $(root, '#cr-auto'); if (b) b.textContent = '🎙 Auto-caption draft (microphone)'; };
    recognition.start();
    $(root, '#cr-auto').textContent = '⏹ Stop auto-caption';
    status(root, 'Listening… play the video aloud or speak. Tap Stop when done, then correct the draft cues.');
  });
  $(root, '#cr-burn').addEventListener('click', async () => {
    if (!video.src) return status(root, 'Add your video first, then burn captions in.', true);
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      return status(root, 'Burn-in recording is not supported in this browser. Export SRT/VTT instead.', true);
    }
    const w = video.videoWidth || 1280, h = video.videoHeight || 720;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30);
    try {
      const vStream = video.captureStream ? video.captureStream() : null;
      if (vStream) vStream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch (e) { /* audio track optional */ }
    const chunks = [];
    const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      download(new Blob(chunks, { type: 'video/webm' }), 'letitedit-captioned-video.webm');
      status(root, 'Captioned WebM downloaded. Captions are burned into the pixels.');
    };
    video.currentTime = 0;
    await video.play();
    recorder.start(250);
    status(root, 'Burning captions in real time — keep this tab open until the video ends…');
    const drawFrame = () => {
      ctx.drawImage(video, 0, 0, w, h);
      const t = video.currentTime;
      const cue = cues.find((c) => t >= c.start && t <= c.end);
      if (cue) {
        ctx.font = `700 ${Math.max(20, Math.round(h * 0.045))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        const lines = cue.text.split('\n');
        lines.forEach((line, i) => {
          const y = h - Math.round(h * 0.06) - (lines.length - 1 - i) * Math.round(h * 0.055);
          const tw = ctx.measureText(line).width;
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(w / 2 - tw / 2 - 14, y - Math.round(h * 0.045), tw + 28, Math.round(h * 0.06));
          ctx.fillStyle = '#ffffff';
          ctx.fillText(line, w / 2, y);
        });
      }
      if (!video.ended && !video.paused) requestAnimationFrame(drawFrame);
      else if (recorder.state !== 'inactive') recorder.stop();
    };
    video.addEventListener('ended', () => { if (recorder.state !== 'inactive') recorder.stop(); }, { once: true });
    drawFrame();
  });
  render();
}

/* ---------------- SOCIAL ---------------- */

function copyRows(root, rows) {
  return rows.map((row) => `
    <div class="cr-copy-row">
      <span class="cr-copy-text">${esc(row.text)}</span>
      <button type="button" class="cr-btn" data-copy="${esc(row.copy ?? row.text)}">Copy</button>
    </div>`).join('');
}

function bindCopyRows(root) {
  $$ (root, '[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(root, b.dataset.copy)));
}

function textTool(root, controlsHtml, renderFn) {
  root.innerHTML = `<div class="cr-controls">${controlsHtml}</div><div id="cr-output"></div>`;
  const render = () => renderFn($(root, '#cr-output'));
  root.addEventListener('input', render);
  render();
  return render;
}

function initYoutubeThumb(root) {
  textTool(root, `
    ${field('YouTube video URL or ID', '<input type="text" id="cr-url" placeholder="https://www.youtube.com/watch?v=…">')}
  `, (out) => {
    const id = parseYouTubeId(val(root, 'cr-url'));
    if (!id) {
      out.innerHTML = '<p class="doc-hint">Paste a YouTube link (watch, Shorts, youtu.be) or an 11-character video ID to see every thumbnail size.</p>';
      return;
    }
    out.innerHTML = `<div class="cr-grid">${YOUTUBE_THUMB_SIZES.map((size) => `
      <div class="cr-card">
        <img src="${youtubeThumbUrl(id, size.id)}" alt="YouTube thumbnail ${esc(size.label)}" loading="lazy">
        <p><strong>${esc(size.label)}</strong></p>
        <div class="cr-toolbar">
          <button type="button" class="cr-btn cr-btn-primary" data-dl="${size.id}">Download</button>
          <button type="button" class="cr-btn" data-copy="${youtubeThumbUrl(id, size.id)}">Copy URL</button>
        </div>
      </div>`).join('')}</div>
      <p class="doc-hint">Thumbnails load from YouTube\u2019s public image host. Only download thumbnails you own or have permission to use. Maximum size exists only if the creator uploaded a large thumbnail.</p>`;
    bindCopyRows(root);
    $$ (root, '[data-dl]').forEach((b) => b.addEventListener('click', async () => {
      const url = youtubeThumbUrl(id, b.dataset.dl);
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('not available');
        download(await response.blob(), `youtube-thumbnail-${id}-${b.dataset.dl}.jpg`);
        status(root, 'Thumbnail downloaded.');
      } catch (e) {
        window.open(url, '_blank', 'noopener');
        status(root, 'Opened the thumbnail in a new tab — long-press or right-click to save it.');
      }
    }));
  });
}

function initInstagramFonts(root) {
  textTool(root, `
    ${field('Your text', '<input type="text" id="cr-text" value="Your Name ✨" maxlength="80">')}
  `, (out) => {
    const text = val(root, 'cr-text') || 'Your Name';
    out.innerHTML = copyRows(root, fancyFonts(text).map((f) => ({
      text: `${f.text}`,
      copy: f.text
    }))) + '<p class="doc-hint">Styles are Unicode characters, so they paste into bios and captions. Some styles may not render on very old devices.</p>';
    bindCopyRows(root);
  });
}

function initHashtags(root) {
  textTool(root, `
    ${textField('cr-keyword', 'Keyword', 'fitness journey', 'e.g. home baking')}
    ${selectField('cr-topic', 'Topic', [['general', 'General'], ['fitness', 'Fitness'], ['food', 'Food'], ['travel', 'Travel'], ['business', 'Business'], ['photography', 'Photography']], 'general')}
  `, (out) => {
    const sets = hashtagSets(val(root, 'cr-keyword'), { topic: val(root, 'cr-topic') });
    out.innerHTML = sets.length
      ? sets.map((set) => `<h3>${esc(set.name)} (${set.tags.length})</h3>` + copyRows(root, [{ text: set.text }])).join('') +
        '<p class="doc-hint">Sets are built from your keyword and topic patterns — not live trend data. Mix core and niche tags; Instagram allows up to 30.</p>'
      : '<p class="doc-hint">Enter a keyword to generate hashtag sets.</p>';
    bindCopyRows(root);
  });
}

function initSocialFormatter(root) {
  root.innerHTML = `<div class="cr-controls">
    ${selectField('cr-platform', 'Platform', [['instagram', 'Instagram (preserve line breaks)'], ['linkedin', 'LinkedIn (clean paragraphs)'], ['x', 'X (tidy spacing)']], 'instagram')}
  </div>
  <textarea class="cr-textarea" id="cr-input" placeholder="Write your caption here…&#10;&#10;Blank lines included.">New post alert! 🚀

Blank lines like this one usually disappear on Instagram.

Not anymore.</textarea>
  <h3>Formatted — copy and paste</h3>
  <textarea class="cr-textarea" id="cr-output" readonly aria-label="Formatted post"></textarea>
  <div id="cr-count"></div>
  <div class="cr-toolbar" style="margin-top:.8rem">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-copy">Copy formatted post</button>
  </div>`;
  const render = () => {
    const formatted = formatSocialPost(val(root, 'cr-input'), val(root, 'cr-platform'));
    $(root, '#cr-output').value = formatted;
    $(root, '#cr-count').innerHTML = statsHtml([
      `${[...formatted].length} characters`,
      `${formatted.split('\n').length} lines`
    ]);
  };
  root.addEventListener('input', render);
  $(root, '#cr-copy').addEventListener('click', () => copyText(root, $(root, '#cr-output').value, 'Formatted post copied — paste it into the app.'));
  render();
}

function initEmojiPicker(root) {
  root.innerHTML = `<div class="cr-controls">
    ${field('Search category', '<input type="search" id="cr-search" placeholder="hearts, food, travel…">')}
  </div>
  <textarea class="cr-textarea" id="cr-built" placeholder="Tap emojis to build your string…" aria-label="Your emoji string"></textarea>
  <div class="cr-toolbar" style="margin:.8rem 0">
    <button type="button" class="cr-btn cr-btn-primary" id="cr-copy">Copy emojis</button>
    <button type="button" class="cr-btn" id="cr-clear">Clear</button>
  </div>
  <div id="cr-groups"></div>`;
  const render = () => {
    const query = val(root, 'cr-search').trim().toLowerCase();
    const groups = query
      ? EMOJI_GROUPS.filter((g) => g.name.toLowerCase().includes(query))
      : EMOJI_GROUPS;
    $(root, '#cr-groups').innerHTML = groups.map((group) => `
      <h3>${esc(group.name)}</h3>
      <div class="cr-emoji-grid">${group.emojis.map((e) =>
        `<button type="button" class="cr-emoji" data-emoji="${e}" aria-label="Copy ${e}">${e}</button>`).join('')}</div>`).join('')
      || '<p>No category matches — try hearts, food, travel, animals…</p>';
    $$ (root, '[data-emoji]').forEach((b) => b.addEventListener('click', async () => {
      const built = $(root, '#cr-built');
      built.value += b.dataset.emoji;
      await copyText(root, b.dataset.emoji, `Copied ${b.dataset.emoji}`);
    }));
  };
  $(root, '#cr-search').addEventListener('input', render);
  $(root, '#cr-copy').addEventListener('click', () => copyText(root, $(root, '#cr-built').value, 'Emoji string copied.'));
  $(root, '#cr-clear').addEventListener('click', () => { $(root, '#cr-built').value = ''; });
  render();
}

function initTwitterCounter(root) {
  root.innerHTML = `
    <textarea class="cr-textarea" id="cr-input" placeholder="Draft your post… links count as 23 characters." aria-label="Post draft"></textarea>
    <div id="cr-count"></div>
    <div class="cr-progress"><div id="cr-bar"></div></div>
    <div class="cr-toolbar">
      <button type="button" class="cr-btn cr-btn-primary" id="cr-copy">Copy post</button>
      <button type="button" class="cr-btn" id="cr-clear">Clear</button>
    </div>
    <p class="doc-hint">Weighted counting follows X\u2019s published rules: URLs count as 23, CJK and most emoji count double. The X composer is final if rules change.</p>`;
  const render = () => {
    const { count, remaining, urls } = twitterCount(val(root, 'cr-input'));
    $(root, '#cr-count').innerHTML = statsHtml([
      `${count} / 280 weighted characters`,
      remaining >= 0 ? `${remaining} remaining` : `${Math.abs(remaining)} over the limit`,
      `${urls} link(s) counted as 23 each`
    ]);
    const bar = $(root, '#cr-bar');
    bar.style.width = `${Math.min(100, count / 280 * 100)}%`;
    bar.style.background = remaining < 0 ? '#dc2626' : '';
  };
  root.addEventListener('input', render);
  $(root, '#cr-copy').addEventListener('click', () => copyText(root, val(root, 'cr-input'), 'Post copied.'));
  $(root, '#cr-clear').addEventListener('click', () => { $(root, '#cr-input').value = ''; render(); });
  render();
}

function initTemplateIdeas(kind) {
  return (root) => {
    textTool(root, `
      ${textField('cr-topic', kind === 'caption' ? 'Your topic' : 'Video topic', kind === 'caption' ? 'morning workout' : 'learn photography', 'e.g. home baking')}
    `, (out) => {
      const ideas = templateIdeas(val(root, 'cr-topic'), kind);
      out.innerHTML = ideas.length
        ? copyRows(root, ideas.map((idea) => ({
            text: kind === 'title' ? `${idea} (${[...idea].length} chars)` : idea,
            copy: idea
          }))) + '<p class="doc-hint">Template-based starting points — polish with your own specifics for best results.</p>'
        : '<p class="doc-hint">Enter a topic to generate ideas.</p>';
      bindCopyRows(root);
    });
  };
}

/* ---------------- dispatch ---------------- */

const INIT = {
  'photo-collage-maker': initCollage,
  'add-text-to-photo': initAddText,
  'add-logo-watermark': initWatermark,
  'image-blur-pixelate': initBlur,
  'rotate-flip-image': initRotateFlip,
  'image-color-picker': initColorPicker,
  'favicon-generator': initFavicon,
  'meme-generator': initMeme,
  'screenshot-beautifier': initScreenshot,
  'black-and-white-converter': initFilter,
  'image-to-ascii': initAscii,
  'draw-whiteboard': initWhiteboard,
  'add-border-to-image': initBorder,
  'photo-merger': initMerger,
  'image-metadata-viewer-remover': initMetadata,
  'ocr-image-to-text': initOcr,
  'voice-recorder': initVoiceRecorder,
  'subtitle-generator': initSubtitles,
  'youtube-thumbnail-downloader': initYoutubeThumb,
  'instagram-font-generator': initInstagramFonts,
  'hashtag-generator': initHashtags,
  'social-post-formatter': initSocialFormatter,
  'emoji-picker': initEmojiPicker,
  'twitter-character-counter': initTwitterCounter,
  'youtube-title-generator': initTemplateIdeas('title'),
  'tiktok-caption-generator': initTemplateIdeas('caption')
};

const host = document.getElementById('creative-tool-app');
if (host) {
  const init = INIT[host.dataset.creativeTool];
  if (init) {
    try {
      init(host);
    } catch (err) {
      host.innerHTML = `<div class="cr-status cr-error">This tool hit a problem starting up: ${esc(err.message)}. Try refreshing the page.</div>`;
    }
  }
}
