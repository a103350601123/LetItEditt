import {
  LIMITS,
  canvasPoint,
  clamp,
  createCanvas,
  detectFaces,
  canvasToBlob,
  drawCrop,
  loadImageFile,
  renderPortrait,
  segmentPerson
} from './engine.js';
import { bindRange, initUpload, setBusy, setStatus, showError } from './ui.js';

const PRESETS = {
  us: {
    label: 'United States — passport (2 × 2 in)',
    width: 600,
    height: 600,
    headMin: 0.5,
    headMax: 0.69,
    eyeMin: 0.56,
    eyeMax: 0.69,
    background: '#ffffff',
    note: 'US digital passport and visa photos: 600 × 600 px, head 50–69% of the frame, eye line 56–69% from the bottom. Plain white or off-white background.'
  },
  uk: {
    label: 'United Kingdom — passport (35 × 45 mm)',
    width: 413,
    height: 531,
    headMin: 29 / 45,
    headMax: 34 / 45,
    background: '#eeeeee',
    note: 'UK printed passport photo: 35 × 45 mm at 300 DPI, head 29–34 mm from chin to crown, plain cream or light grey background.'
  },
  ca: {
    label: 'Canada — passport (50 × 70 mm)',
    width: 591,
    height: 827,
    headMin: 31 / 70,
    headMax: 36 / 70,
    background: '#ffffff',
    note: 'Canadian passport photo: 50 × 70 mm at 300 DPI, head 31–36 mm from chin to crown, plain white or light background.'
  },
  au: {
    label: 'Australia — passport (35 × 45 mm)',
    width: 413,
    height: 531,
    headMin: 32 / 45,
    headMax: 36 / 45,
    background: '#f3f4f6',
    note: 'Australian passport photo: 35 × 45 mm at 300 DPI, head 32–36 mm from chin to crown, plain white or light grey background.'
  },
  icao: {
    label: 'ICAO / Schengen — 35 × 45 mm',
    width: 413,
    height: 531,
    headMin: 32 / 45,
    headMax: 36 / 45,
    background: '#ffffff',
    note: 'ICAO Doc 9303 framing: 35 × 45 mm at 300 DPI, head about 70–80% of the frame. National rules can add their own background and recency conditions.'
  },
  pk: {
    label: 'Pakistan — passport / CNIC (35 × 45 mm)',
    width: 413,
    height: 531,
    headMin: 32 / 45,
    headMax: 36 / 45,
    background: '#ffffff',
    note: 'Pakistan passport / CNIC-style photo: 35 × 45 mm (413 × 531 px at 300 DPI), plain white background. Portal rules and file-size limits vary — check the official form before submitting; acceptance is not guaranteed.'
  },
  in: {
    label: 'India — passport / visa (2 × 2 in)',
    width: 600,
    height: 600,
    headMin: 25 / 51,
    headMax: 35 / 51,
    eyeMin: 28 / 51,
    eyeMax: 35 / 51,
    background: '#ffffff',
    note: 'Indian mission guidance: 51 × 51 mm (2 × 2 in), head 25–35 mm, eye line 28–35 mm from the bottom, plain light background. Confirm the current rule with the office handling your application.'
  }
};

const state = {
  image: null,
  faces: [],
  face: null,
  preset: 'us',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  cleanBackground: false,
  guides: true,
  mask: null,
  maskToken: 0,
  renderToken: 0,
  busy: false
};

const els = {
  drop: document.querySelector('[data-drop]'),
  file: document.querySelector('[data-file]'),
  browse: document.querySelector('[data-browse]'),
  editor: document.querySelector('[data-editor]'),
  preview: document.querySelector('[data-preview]'),
  status: document.querySelector('[data-status]'),
  loading: document.querySelector('[data-loading]'),
  loadingText: document.querySelector('[data-loading-text]'),
  preset: document.querySelector('[data-preset]'),
  presetNote: document.querySelector('[data-preset-note]'),
  zoom: document.querySelector('[data-zoom]'),
  zoomValue: document.querySelector('[data-zoom-value]'),
  offsetX: document.querySelector('[data-offset-x]'),
  offsetXValue: document.querySelector('[data-offset-x-value]'),
  offsetY: document.querySelector('[data-offset-y]'),
  offsetYValue: document.querySelector('[data-offset-y-value]'),
  clean: document.querySelector('[data-clean]'),
  guides: document.querySelector('[data-guides]'),
  background: document.querySelector('[data-background]'),
  download: document.querySelector('[data-download]'),
  downloadSheet: document.querySelector('[data-download-sheet]'),
  maxKb: document.querySelector('[data-max-kb]'),
  reset: document.querySelector('[data-reset]'),
  change: document.querySelector('[data-change]'),
  bottom: document.querySelector('[data-bottom]'),
  meta: document.querySelector('[data-meta]'),
  headCheck: document.querySelector('[data-head-check]'),
  eyeCheck: document.querySelector('[data-eye-check]')
};

initUpload({
  zone: els.drop,
  input: els.file,
  browse: els.browse,
  onFile: handleFile,
  onError: (message) => showError(els.status, new Error(message))
});

els.preset.addEventListener('change', () => {
  state.preset = els.preset.value;
  state.zoom = 1;
  state.offsetX = 0;
  state.offsetY = 0;
  els.zoom.value = '1';
  els.offsetX.value = '0';
  els.offsetY.value = '0';
  els.zoomValue.textContent = '100%';
  els.offsetXValue.textContent = '0';
  els.offsetYValue.textContent = '0';
  syncPreset();
  render();
});

bindRange(els.zoom, els.zoomValue, (value) => Math.round(value * 100) + '%');
bindRange(els.offsetX, els.offsetXValue, (value) => (value > 0 ? '+' : '') + value);
bindRange(els.offsetY, els.offsetYValue, (value) => (value > 0 ? '+' : '') + value);

els.zoom.addEventListener('input', () => {
  state.zoom = Number(els.zoom.value);
  render();
});
els.offsetX.addEventListener('input', () => {
  state.offsetX = Number(els.offsetX.value) / 100;
  render();
});
els.offsetY.addEventListener('input', () => {
  state.offsetY = Number(els.offsetY.value) / 100;
  render();
});
els.clean.addEventListener('change', async () => {
  state.cleanBackground = els.clean.checked;
  if (state.cleanBackground) await ensureMask();
  render();
});
els.guides.addEventListener('change', () => {
  state.guides = els.guides.checked;
  render();
});

els.background.addEventListener('click', (event) => {
  const button = event.target.closest('[data-color]');
  if (!button) return;
  Array.from(els.background.querySelectorAll('[data-color]')).forEach((item) => {
    item.setAttribute('aria-pressed', String(item === button));
  });
  render();
});

els.download.addEventListener('click', download);
if (els.downloadSheet) els.downloadSheet.addEventListener('click', downloadSheet);
els.reset.addEventListener('click', reset);
if (els.change) els.change.addEventListener('click', () => els.file.click());

/* Touch/mouse positioning: one pointer drags, two pointers pinch to zoom.
 * The zoom and offset sliders stay in sync so keyboard users keep full
 * control. touch-action:none on the preview (face-tools.css) stops the
 * page scrolling while framing. */
const activePointers = new Map();
let drag = null;
let pinch = null;

function syncPositionControls() {
  els.offsetX.value = String(Math.round(state.offsetX * 100));
  els.offsetY.value = String(Math.round(state.offsetY * 100));
  els.offsetXValue.textContent = (state.offsetX > 0 ? '+' : '') + Math.round(state.offsetX * 100);
  els.offsetYValue.textContent = (state.offsetY > 0 ? '+' : '') + Math.round(state.offsetY * 100);
  els.zoom.value = String(state.zoom);
  els.zoomValue.textContent = Math.round(state.zoom * 100) + '%';
}

els.preview.addEventListener('pointerdown', (event) => {
  if (!state.image) return;
  els.preview.setPointerCapture(event.pointerId);
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  els.preview.classList.add('is-interactive');
  if (activePointers.size === 1) {
    drag = { x: event.clientX, y: event.clientY, offsetX: state.offsetX, offsetY: state.offsetY };
    pinch = null;
  } else if (activePointers.size === 2) {
    const [a, b] = Array.from(activePointers.values());
    pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: state.zoom };
    drag = null;
  }
});
els.preview.addEventListener('pointermove', (event) => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinch && activePointers.size >= 2) {
    const [a, b] = Array.from(activePointers.values());
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch.distance > 0) {
      state.zoom = clamp(pinch.zoom * distance / pinch.distance, 0.7, 1.6);
      syncPositionControls();
      render();
    }
    return;
  }
  if (!drag) return;
  const rect = els.preview.getBoundingClientRect();
  const dx = (event.clientX - drag.x) / Math.max(1, rect.width);
  const dy = (event.clientY - drag.y) / Math.max(1, rect.height);
  state.offsetX = clamp(drag.offsetX + dx * 2, -1, 1);
  state.offsetY = clamp(drag.offsetY + dy * 2, -1, 1);
  syncPositionControls();
  render();
});
function endPointer(event) {
  activePointers.delete(event.pointerId);
  if (activePointers.size < 2) pinch = null;
  if (activePointers.size === 0) {
    drag = null;
    els.preview.classList.remove('is-interactive');
  } else if (activePointers.size === 1) {
    const [point] = Array.from(activePointers.values());
    drag = { x: point.x, y: point.y, offsetX: state.offsetX, offsetY: state.offsetY };
  }
}
els.preview.addEventListener('pointerup', endPointer);
els.preview.addEventListener('pointercancel', endPointer);

function preset() {
  return PRESETS[state.preset] || PRESETS.us;
}

function syncPreset() {
  const current = preset();
  els.presetNote.textContent = current.note;
  const colour = current.background;
  Array.from(els.background.querySelectorAll('[data-color]')).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.color.toLowerCase() === colour.toLowerCase()));
  });
}

function currentBackground() {
  const active = els.background.querySelector('[data-color][aria-pressed="true"]');
  return active ? active.dataset.color : preset().background;
}

async function handleFile(file) {
  setStatus(els.status, 'Reading your photo…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.faces = [];
    state.face = null;
    state.mask = null;
    state.maskToken += 1;
    els.preview.width = 1;
    els.preview.height = 1;
    els.editor.hidden = false;
    els.drop.hidden = true;
    if (els.bottom) els.bottom.hidden = false;
    setStatus(els.status, 'Finding the face and preparing the crop…', 'working');
    try {
      state.faces = await detectFaces(image.source);
      state.face = state.faces[0] || null;
    } catch (error) {
      state.faces = [];
      state.face = null;
    }
    if (!state.face) {
      setStatus(
        els.status,
        'No face was detected automatically. Use the position and zoom controls to frame the portrait manually.',
        'error'
      );
    } else if (state.faces.length > 1) {
      setStatus(
        els.status,
        state.faces.length + ' faces were detected. The largest left-most face is framed; crop tightly enough that only one person remains.',
        'info'
      );
    } else {
      setStatus(els.status, 'Face detected. Adjust the crop, then download.', 'success');
    }
    syncPreset();
    render();
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.browse, false);
  }
}

async function ensureMask() {
  if (state.mask || !state.image) return state.mask;
  const token = ++state.maskToken;
  setStatus(els.status, 'Separating the portrait from the background on your device…', 'working');
  try {
    const mask = await segmentPerson(state.image.source);
    if (token !== state.maskToken) return null;
    state.mask = mask;
    setStatus(els.status, 'Background separated. Check the hair and shoulder edges before downloading.', 'success');
    return mask;
  } catch (error) {
    state.cleanBackground = false;
    els.clean.checked = false;
    showError(els.status, error);
    return null;
  }
}

function cropRect() {
  const image = state.image;
  const settings = preset();
  const target = (settings.headMin + settings.headMax) / 2;
  const face = state.face;
  const headSource = face ? face.h * image.height * 1.3 : image.height * 0.52;
  let scale = (target * settings.height) / Math.max(1, headSource);
  let cropW = settings.width / scale / state.zoom;
  let cropH = settings.height / scale / state.zoom;

  const fit = Math.min(image.width / cropW, image.height / cropH, 1);
  cropW *= fit;
  cropH *= fit;
  scale *= fit;

  const crownSource = face ? (face.y - 0.28 * face.h) * image.height : image.height * 0.1;
  const topMargin = (1 - target) * 0.45;
  const baseCenterX = face ? (face.x + face.w / 2) * image.width : image.width / 2;
  const baseCenterY = crownSource - topMargin * cropH + cropH / 2;
  const centerX = baseCenterX - state.offsetX * cropW * 0.5;
  const centerY = baseCenterY - state.offsetY * cropH * 0.5;

  const x = clamp(centerX - cropW / 2, 0, Math.max(0, image.width - cropW));
  const y = clamp(centerY - cropH / 2, 0, Math.max(0, image.height - cropH));
  return { x, y, width: cropW, height: cropH, scale, target, topMargin };
}

async function renderOutput(includeGuides) {
  if (!state.image) return null;
  const settings = preset();
  const crop = cropRect();
  const out = createCanvas(settings.width, settings.height);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';

  if (state.cleanBackground && state.mask) {
    const cropped = createCanvas(settings.width, settings.height);
    drawCrop(cropped.getContext('2d'), state.image.source, crop, settings.width, settings.height);
    const croppedMask = createCanvas(settings.width, settings.height);
    const maskCtx = croppedMask.getContext('2d');
    const mw = state.mask.width;
    const mh = state.mask.height;
    maskCtx.drawImage(
      state.mask.maskCanvas,
      (crop.x / state.image.width) * mw,
      (crop.y / state.image.height) * mh,
      (crop.width / state.image.width) * mw,
      (crop.height / state.image.height) * mh,
      0,
      0,
      settings.width,
      settings.height
    );
    const composed = renderPortrait({
      source: cropped,
      mask: croppedMask,
      width: settings.width,
      height: settings.height,
      background: { type: 'color', color: currentBackground() },
      feather: 0.3
    });
    ctx.drawImage(composed, 0, 0);
  } else {
    ctx.fillStyle = currentBackground();
    ctx.fillRect(0, 0, settings.width, settings.height);
    drawCrop(ctx, state.image.source, crop, settings.width, settings.height);
  }

  if (includeGuides) drawGuides(ctx, settings, crop);
  return out;
}

function drawGuides(ctx, settings, crop) {
  const width = settings.width;
  const height = settings.height;
  const target = crop.target;
  const top = crop.topMargin * height;
  const headHeight = target * height;

  ctx.save();
  ctx.lineWidth = Math.max(1, width * 0.0022);
  ctx.setLineDash([width * 0.018, width * 0.012]);
  ctx.strokeStyle = 'rgba(255,255,255,.92)';
  ctx.shadowColor = 'rgba(15,23,42,.55)';
  ctx.shadowBlur = width * 0.008;

  ctx.beginPath();
  ctx.ellipse(width / 2, top + headHeight / 2, width * 0.27, headHeight / 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  const eyeY = top + headHeight * 0.44;
  ctx.beginPath();
  ctx.moveTo(width * 0.06, eyeY);
  ctx.lineTo(width * 0.94, eyeY);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(15,23,42,.72)';
  ctx.font = '600 ' + Math.max(10, width * 0.028) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HEAD ' + Math.round(target * 100) + '%', width / 2, top - width * 0.025);
  ctx.fillText('EYE LINE', width / 2, eyeY - width * 0.02);
  ctx.restore();
}

function render() {
  if (!state.image) return;
  const settings = preset();
  const crop = cropRect();
  els.preview.width = settings.width;
  els.preview.height = settings.height;
  const token = ++state.renderToken;
  renderOutput(state.guides).then((canvas) => {
    if (!canvas || token !== state.renderToken) return;
    const ctx = els.preview.getContext('2d');
    ctx.clearRect(0, 0, els.preview.width, els.preview.height);
    ctx.drawImage(canvas, 0, 0);
    updateChecks(crop, settings);
  });
}

function updateChecks(crop, settings) {
  const head = crop.target * state.zoom;
  const withinHead = head >= settings.headMin - 0.005 && head <= settings.headMax + 0.005;
  els.headCheck.textContent = 'Head ' + Math.round(head * 100) + '% (target ' + Math.round(settings.headMin * 100) + '–' + Math.round(settings.headMax * 100) + '%)';
  els.headCheck.className = 'fx-pill ' + (withinHead ? 'is-ok' : 'is-warn');

  if (settings.eyeMin && state.face) {
    const eyes = state.face.keypoints.slice(0, 2);
    if (eyes.length === 2) {
      const eyeSource = ((eyes[0].y + eyes[1].y) / 2) * state.image.height;
      const eyeOut = (eyeSource - crop.y) * crop.scale;
      const fromBottom = 1 - eyeOut / settings.height;
      const within = fromBottom >= settings.eyeMin - 0.01 && fromBottom <= settings.eyeMax + 0.01;
      els.eyeCheck.hidden = false;
      els.eyeCheck.textContent = 'Eye line ' + Math.round(fromBottom * 100) + '% from bottom (target ' + Math.round(settings.eyeMin * 100) + '–' + Math.round(settings.eyeMax * 100) + '%)';
      els.eyeCheck.className = 'fx-pill ' + (within ? 'is-ok' : 'is-warn');
    } else {
      els.eyeCheck.hidden = true;
    }
  } else {
    els.eyeCheck.hidden = true;
  }

  const dpi = Math.round(settings.width / (settings.width / 300));
  els.meta.textContent = settings.width + ' × ' + settings.height + ' px · print ' + dpi + ' DPI';
}

function setJpegDpi(blob, dpi) {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    // JFIF APP0: FF D8 FF E0 <len:2> 'JFIF\0' <ver:2> <units:1> <xdensity:2> <ydensity:2>
    if (bytes.length > 18 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes[3] === 0xe0 &&
        bytes[6] === 0x4a && bytes[7] === 0x46 && bytes[8] === 0x49 && bytes[9] === 0x46) {
      bytes[13] = 1; // density units: dots per inch
      bytes[14] = (dpi >> 8) & 0xff; bytes[15] = dpi & 0xff;
      bytes[16] = (dpi >> 8) & 0xff; bytes[17] = dpi & 0xff;
      return new Blob([bytes], { type: 'image/jpeg' });
    }
    return blob;
  });
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function encodeJpeg(canvas, maxKb) {
  if (!maxKb) return setJpegDpi(await canvasToBlob(canvas, 'image/jpeg', 0.95), 300);
  const target = maxKb * 1000;
  let lo = 0.3;
  let hi = 0.95;
  let best = null;
  let smallest = null;
  for (let i = 0; i < 9; i += 1) {
    const quality = i === 0 ? 0.9 : (lo + hi) / 2;
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    if (!smallest || blob.size < smallest.size) smallest = blob;
    if (blob.size <= target) { best = blob; lo = quality; } else { hi = quality; }
    if (hi - lo < 0.02) break;
  }
  const chosen = best || smallest;
  return { blob: await setJpegDpi(chosen, 300), overLimit: chosen.size > target };
}

async function download() {
  if (!state.image) return;
  setBusy(els.download, true, 'Preparing…');
  try {
    if (state.cleanBackground) await ensureMask();
    const canvas = await renderOutput(false);
    const settings = preset();
    const name = 'letitedit-' + state.preset + '-passport-' + settings.width + 'x' + settings.height + '.jpg';
    const maxKb = els.maxKb ? Number(els.maxKb.value) || 0 : 0;
    const encoded = await encodeJpeg(canvas, maxKb);
    const blob = encoded.blob || encoded;
    saveBlob(blob, name);
    const kb = Math.max(1, Math.round(blob.size / 1000));
    setStatus(els.status, 'Downloaded ' + name + ' (' + kb + ' KB' + (encoded.overLimit ? ', still over your ' + maxKb + ' KB limit — try a larger limit' : '') + '). Check the current rules of the receiving authority before submitting.', encoded.overLimit ? 'error' : 'success');
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.download, false);
  }
}

async function downloadSheet() {
  if (!state.image) return;
  setBusy(els.downloadSheet, true, 'Preparing…');
  try {
    if (state.cleanBackground) await ensureMask();
    const photo = await renderOutput(false);
    const settings = preset();
    // 4 × 6 inch sheet at 300 DPI.
    const sheetW = 1200;
    const sheetH = 1800;
    const sheet = createCanvas(sheetW, sheetH);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheetW, sheetH);
    const gap = 36;
    const cols = Math.max(1, Math.floor((sheetW + gap) / (settings.width + gap)));
    const rows = Math.max(1, Math.floor((sheetH + gap) / (settings.height + gap)));
    const usedW = cols * settings.width + (cols - 1) * gap;
    const usedH = rows * settings.height + (rows - 1) * gap;
    const startX = Math.round((sheetW - usedW) / 2);
    const startY = Math.round((sheetH - usedH) / 2);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = startX + c * (settings.width + gap);
        const y = startY + r * (settings.height + gap);
        ctx.drawImage(photo, x, y);
        ctx.strokeRect(x, y, settings.width, settings.height);
      }
    }
    const blob = await setJpegDpi(await canvasToBlob(sheet, 'image/jpeg', 0.95), 300);
    const name = 'letitedit-' + state.preset + '-passport-4x6-sheet.jpg';
    saveBlob(blob, name);
    setStatus(els.status, 'Downloaded ' + name + ' with ' + cols * rows + ' copies. Print at 4 × 6 inches (300 DPI) and cut along the guides.', 'success');
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.downloadSheet, false);
  }
}

function reset() {
  state.image = null;
  state.faces = [];
  state.face = null;
  state.mask = null;
  state.maskToken += 1;
  state.zoom = 1;
  state.offsetX = 0;
  state.offsetY = 0;
  state.cleanBackground = false;
  els.clean.checked = false;
  els.zoom.value = '1';
  els.offsetX.value = '0';
  els.offsetY.value = '0';
  els.zoomValue.textContent = '100%';
  els.offsetXValue.textContent = '0';
  els.offsetYValue.textContent = '0';
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  setStatus(els.status, '');
}

syncPreset();
