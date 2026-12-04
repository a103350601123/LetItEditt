import {
  createCanvas,
  detectFaces,
  downloadCanvas,
  drawCrop,
  faceCropRect,
  formatBytes,
  loadImageFile,
  renderPortrait,
  segmentPerson
} from './engine.js';
import { bindRange, initSegmented, initUpload, setBusy, setStatus, showError } from './ui.js';

const PRESETS = {
  facebook: { label: 'Facebook — 320 × 320', size: 320, note: 'Facebook recommends at least 320 × 320 px.' },
  linkedin: { label: 'LinkedIn — 400 × 400', size: 400, note: 'LinkedIn asks for at least 400 × 400 px.' },
  instagram: { label: 'Instagram — 1080 × 1080', size: 1080, note: 'Instagram displays 320 × 320 but keeps a 1080 px upload sharp.' },
  x: { label: 'X / Twitter — 400 × 400', size: 400, note: 'X recommends a 400 × 400 px profile photo.' },
  whatsapp: { label: 'WhatsApp — 500 × 500', size: 500, note: 'WhatsApp has no published size; 500 × 500 is a practical target.' },
  generic: { label: 'Generic — 1024 × 1024', size: 1024, note: 'A neutral square for directories, forums and other accounts.' }
};

const state = {
  image: null,
  face: null,
  mask: null,
  maskToken: 0,
  renderToken: 0,
  preset: 'linkedin',
  background: 'keep',
  color: '#f8fafc',
  shape: 'square',
  format: 'jpeg',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  brightness: 100,
  contrast: 100,
  saturation: 100,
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
  background: document.querySelector('[data-background]'),
  color: document.querySelector('[data-color]'),
  colorRow: document.querySelector('[data-color-row]'),
  shape: document.querySelector('[data-shape]'),
  format: document.querySelector('[data-format]'),
  zoom: document.querySelector('[data-zoom]'),
  zoomValue: document.querySelector('[data-zoom-value]'),
  offsetX: document.querySelector('[data-offset-x]'),
  offsetXValue: document.querySelector('[data-offset-x-value]'),
  offsetY: document.querySelector('[data-offset-y]'),
  offsetYValue: document.querySelector('[data-offset-y-value]'),
  brightness: document.querySelector('[data-brightness]'),
  brightnessValue: document.querySelector('[data-brightness-value]'),
  contrast: document.querySelector('[data-contrast]'),
  contrastValue: document.querySelector('[data-contrast-value]'),
  saturation: document.querySelector('[data-saturation]'),
  saturationValue: document.querySelector('[data-saturation-value]'),
  meta: document.querySelector('[data-meta]'),
  size: document.querySelector('[data-size]'),
  download: document.querySelector('[data-download]'),
  reset: document.querySelector('[data-reset]'),
  change: document.querySelector('[data-change]'),
  bottom: document.querySelector('[data-bottom]')
};

initUpload({
  zone: els.drop,
  input: els.file,
  browse: els.browse,
  onFile: handleFile,
  onError: (message) => showError(els.status, new Error(message))
});

initSegmented(els.background, (value) => {
  state.background = value;
  if (els.colorRow) els.colorRow.hidden = value !== 'color';
  syncOutput();
  if (value !== 'keep') {
    ensureMask().then(() => render());
  } else {
    render();
  }
});
initSegmented(els.shape, (value) => {
  state.shape = value;
  syncOutput();
  render();
});
initSegmented(els.format, (value) => {
  state.format = value;
  syncOutput();
});

bindRange(els.zoom, els.zoomValue, (value) => Math.round(value * 100) + '%');
bindRange(els.offsetX, els.offsetXValue, (value) => (value > 0 ? '+' : '') + value);
bindRange(els.offsetY, els.offsetYValue, (value) => (value > 0 ? '+' : '') + value);
bindRange(els.brightness, els.brightnessValue, (value) => value + '%');
bindRange(els.contrast, els.contrastValue, (value) => value + '%');
bindRange(els.saturation, els.saturationValue, (value) => value + '%');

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
els.brightness.addEventListener('input', () => {
  state.brightness = Number(els.brightness.value);
  render();
});
els.contrast.addEventListener('input', () => {
  state.contrast = Number(els.contrast.value);
  render();
});
els.saturation.addEventListener('input', () => {
  state.saturation = Number(els.saturation.value);
  render();
});
els.color.addEventListener('input', () => {
  state.color = els.color.value;
  render();
});

els.download.addEventListener('click', download);
els.reset.addEventListener('click', reset);
if (els.change) els.change.addEventListener('click', () => els.file.click());

let drag = null;
els.preview.addEventListener('pointerdown', (event) => {
  if (!state.image) return;
  drag = {
    x: event.clientX,
    y: event.clientY,
    offsetX: state.offsetX,
    offsetY: state.offsetY
  };
  els.preview.setPointerCapture(event.pointerId);
  els.preview.classList.add('is-interactive');
});
els.preview.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const rect = els.preview.getBoundingClientRect();
  const dx = (event.clientX - drag.x) / Math.max(1, rect.width);
  const dy = (event.clientY - drag.y) / Math.max(1, rect.height);
  state.offsetX = Math.max(-1, Math.min(1, drag.offsetX + dx * 2));
  state.offsetY = Math.max(-1, Math.min(1, drag.offsetY + dy * 2));
  els.offsetX.value = String(Math.round(state.offsetX * 100));
  els.offsetY.value = String(Math.round(state.offsetY * 100));
  els.offsetXValue.textContent = (state.offsetX > 0 ? '+' : '') + Math.round(state.offsetX * 100);
  els.offsetYValue.textContent = (state.offsetY > 0 ? '+' : '') + Math.round(state.offsetY * 100);
  render();
});
['pointerup', 'pointercancel'].forEach((name) => {
  els.preview.addEventListener(name, () => {
    drag = null;
    els.preview.classList.remove('is-interactive');
  });
});

function preset() {
  return PRESETS[state.preset] || PRESETS.linkedin;
}

function syncPreset() {
  els.presetNote.textContent = preset().note;
}

function syncOutput() {
  if (state.shape === 'circle') {
    state.format = 'png';
    Array.from(els.format.querySelectorAll('button[data-value]')).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === 'png'));
    });
  }
  if (els.meta) {
    els.meta.textContent =
      preset().size +
      ' × ' +
      preset().size +
      ' px · ' +
      (state.shape === 'circle' ? 'circle' : 'square') +
      ' · ' +
      (state.background === 'transparent' || state.shape === 'circle' ? 'PNG' : state.format.toUpperCase());
  }
}

function cropRect() {
  return faceCropRect(
    state.image.width,
    state.image.height,
    state.face,
    1,
    state.zoom,
    state.offsetX,
    state.offsetY
  );
}

function filterString() {
  return (
    'brightness(' +
    state.brightness / 100 +
    ') contrast(' +
    state.contrast / 100 +
    ') saturate(' +
    state.saturation / 100 +
    ')'
  );
}

function enhancedCrop(size) {
  const out = createCanvas(size, size);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = filterString();
  drawCrop(ctx, state.image.source, cropRect(), size, size);
  ctx.filter = 'none';
  return out;
}

function croppedMask(size) {
  const crop = cropRect();
  const out = createCanvas(size, size);
  const ctx = out.getContext('2d');
  const mw = state.mask.width;
  const mh = state.mask.height;
  ctx.drawImage(
    state.mask.maskCanvas,
    (crop.x / state.image.width) * mw,
    (crop.y / state.image.height) * mh,
    (crop.width / state.image.width) * mw,
    (crop.height / state.image.height) * mh,
    0,
    0,
    size,
    size
  );
  return out;
}

function composite(size) {
  const source = enhancedCrop(size);
  let canvas;
  if (state.background === 'keep') {
    canvas = source;
  } else {
    if (!state.mask) throw new Error('The background is still being separated. Try again in a moment.');
    const background =
      state.background === 'transparent'
        ? { type: 'transparent' }
        : { type: 'color', color: state.color };
    canvas = renderPortrait({
      source,
      mask: croppedMask(size),
      width: size,
      height: size,
      background,
      feather: 0.32
    });
  }

  if (state.shape === 'circle') {
    const round = createCanvas(size, size);
    const ctx = round.getContext('2d');
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
    return round;
  }
  return canvas;
}

async function handleFile(file) {
  setStatus(els.status, 'Reading the photo and finding the face…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.face = null;
    state.mask = null;
    state.maskToken += 1;
    state.zoom = 1;
    state.offsetX = 0;
    state.offsetY = 0;
    els.zoom.value = '1';
    els.offsetX.value = '0';
    els.offsetY.value = '0';
    els.zoomValue.textContent = '100%';
    els.offsetXValue.textContent = '0';
    els.offsetYValue.textContent = '0';
    els.editor.hidden = false;
    els.drop.hidden = true;
    if (els.bottom) els.bottom.hidden = false;
    try {
      const faces = await detectFaces(image.source);
      state.face = faces[0] || null;
    } catch (error) {
      state.face = null;
    }
    state.format = 'jpeg';
    state.shape = 'square';
    Array.from(els.shape.querySelectorAll('button[data-value]')).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === 'square'));
    });
    Array.from(els.format.querySelectorAll('button[data-value]')).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === 'jpeg'));
    });
    setStatus(
      els.status,
      state.face
        ? 'Face detected. Choose a background and shape, then download.'
        : 'No face was detected. Centre the crop manually, then download.',
      state.face ? 'success' : 'error'
    );
    syncPreset();
    syncOutput();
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
  if (els.loading) {
    els.loading.hidden = false;
    if (els.loadingText) els.loadingText.textContent = 'Separating the portrait from the background on your device…';
  }
  setStatus(els.status, 'Running local portrait segmentation…', 'working');
  try {
    const mask = await segmentPerson(state.image.source);
    if (token !== state.maskToken) return null;
    state.mask = mask;
    setStatus(els.status, 'Background separated. Check hair and shoulder edges before downloading.', 'success');
    return mask;
  } catch (error) {
    state.background = 'keep';
    Array.from(els.background.querySelectorAll('button[data-value]')).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.value === 'keep'));
    });
    showError(els.status, error);
    return null;
  } finally {
    if (els.loading) els.loading.hidden = true;
  }
}

function render() {
  if (!state.image) return;
  if (state.background !== 'keep' && !state.mask) {
    if (!state.busy) {
      state.busy = true;
      ensureMask().then(() => {
        state.busy = false;
        render();
      });
    }
    return;
  }
  const size = preset().size;
  const token = ++state.renderToken;
  let canvas;
  try {
    canvas = composite(size);
  } catch (error) {
    showError(els.status, error);
    return;
  }
  if (token !== state.renderToken) return;
  els.preview.width = size;
  els.preview.height = size;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(canvas, 0, 0);
  syncOutput();
}

async function download() {
  if (!state.image) return;
  setBusy(els.download, true, 'Preparing…');
  try {
    if (state.background !== 'keep') await ensureMask();
    const size = preset().size;
    const canvas = composite(size);
    const isPng = state.shape === 'circle' || state.background === 'transparent' || state.format === 'png';
    const type = isPng ? 'image/png' : 'image/jpeg';
    const name =
      'letitedit-profile-' + state.preset + '-' + size + 'x' + size + (isPng ? '.png' : '.jpg');
    const blob = await downloadCanvas(canvas, name, type, isPng ? undefined : 0.94);
    if (els.size) els.size.textContent = formatBytes(blob.size);
    setStatus(
      els.status,
      'Downloaded ' + name + ' (' + formatBytes(blob.size) + '). Upload the square/circle file to the platform.',
      'success'
    );
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.download, false);
  }
}

function reset() {
  state.image = null;
  state.face = null;
  state.mask = null;
  state.maskToken += 1;
  els.preview.width = 1;
  els.preview.height = 1;
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  if (els.size) els.size.textContent = '—';
  setStatus(els.status, '');
}

syncPreset();
syncOutput();
