import {
  detectFaces,
  downloadCanvas,
  loadImageFile,
  segmentPerson
} from './engine.js';
import { avatarDefaultBackground, renderAvatar } from './avatar-styles.js';
import { bindRange, initSegmented, initUpload, setBusy, setStatus, showError } from './ui.js';

const state = {
  image: null,
  face: null,
  mask: null,
  style: 'paper',
  outline: 100,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  transparent: false,
  color: avatarDefaultBackground('paper'),
  renderToken: 0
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
  style: document.querySelector('[data-style]'),
  outline: document.querySelector('[data-outline]'),
  outlineValue: document.querySelector('[data-outline-value]'),
  zoom: document.querySelector('[data-zoom]'),
  zoomValue: document.querySelector('[data-zoom-value]'),
  offsetX: document.querySelector('[data-offset-x]'),
  offsetXValue: document.querySelector('[data-offset-x-value]'),
  offsetY: document.querySelector('[data-offset-y]'),
  offsetYValue: document.querySelector('[data-offset-y-value]'),
  color: document.querySelector('[data-color]'),
  swatches: document.querySelector('[data-swatches]'),
  transparent: document.querySelector('[data-transparent]'),
  palette: document.querySelector('[data-palette]'),
  download: document.querySelector('[data-download]'),
  reset: document.querySelector('[data-reset]'),
  change: document.querySelector('[data-change]'),
  bottom: document.querySelector('[data-bottom]'),
  meta: document.querySelector('[data-meta]')
};

initUpload({
  zone: els.drop,
  input: els.file,
  browse: els.browse,
  onFile: handleFile,
  onError: (message) => showError(els.status, new Error(message))
});

initSegmented(els.style, (value) => {
  state.style = value;
  if (!state.transparent) {
    state.color = avatarDefaultBackground(value);
    if (els.color) els.color.value = state.color;
    syncSwatches();
  }
  render();
});

bindRange(els.outline, els.outlineValue, (value) => value + '%');
bindRange(els.zoom, els.zoomValue, (value) => Math.round(value * 100) + '%');
bindRange(els.offsetX, els.offsetXValue, (value) => (value > 0 ? '+' : '') + value);
bindRange(els.offsetY, els.offsetYValue, (value) => (value > 0 ? '+' : '') + value);

els.outline.addEventListener('input', () => {
  state.outline = Number(els.outline.value);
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

if (els.color) {
  els.color.addEventListener('input', () => {
    state.color = els.color.value;
    state.transparent = false;
    if (els.transparent) els.transparent.checked = false;
    syncSwatches();
    render();
  });
}

if (els.swatches) {
  els.swatches.addEventListener('click', (event) => {
    const button = event.target.closest('[data-swatch]');
    if (!button) return;
    state.color = button.dataset.swatch;
    state.transparent = false;
    if (els.transparent) els.transparent.checked = false;
    if (els.color) els.color.value = state.color;
    syncSwatches();
    render();
  });
}

if (els.transparent) {
  els.transparent.addEventListener('change', () => {
    state.transparent = els.transparent.checked;
    render();
  });
}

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

function syncSwatches() {
  if (!els.swatches) return;
  Array.from(els.swatches.querySelectorAll('[data-swatch]')).forEach((button) => {
    button.setAttribute(
      'aria-pressed',
      String(!state.transparent && button.dataset.swatch.toLowerCase() === state.color.toLowerCase())
    );
  });
}

function backgroundOptions() {
  if (state.transparent) return { type: 'transparent' };
  return { type: 'color', color: state.color };
}

async function handleFile(file) {
  setStatus(els.status, 'Reading the photo and finding the face…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.mask = null;
    state.face = null;
    els.editor.hidden = false;
    els.drop.hidden = true;
    if (els.bottom) els.bottom.hidden = false;
    if (els.loading) els.loading.hidden = false;
    if (els.loadingText) els.loadingText.textContent = 'Finding the face and cutting out the portrait on your device…';
    setStatus(els.status, 'Running local face detection and segmentation…', 'working');

    try {
      const faces = await detectFaces(image.source);
      state.face = faces[0] || null;
    } catch (error) {
      state.face = null;
    }
    try {
      state.mask = await segmentPerson(image.source);
    } catch (error) {
      state.mask = null;
      throw new Error(
        'The portrait could not be separated. The avatar needs a clear person against a visible background. ' +
          (error && error.message ? error.message : '')
      );
    }
    if (els.loading) els.loading.hidden = true;
    setStatus(
      els.status,
      state.face
        ? 'Avatar ready. Try the styles, then download the PNG.'
        : 'No face was detected, so the whole photo is illustrated. Try a clearer, front-facing portrait.',
      state.face ? 'success' : 'error'
    );
    render();
  } catch (error) {
    if (els.loading) els.loading.hidden = true;
    showError(els.status, error);
  } finally {
    setBusy(els.browse, false);
  }
}

let renderTimer = 0;
function render() {
  if (!state.image || !state.mask) return;
  clearTimeout(renderTimer);
  renderTimer = setTimeout(doRender, 60);
}

function doRender() {
  if (!state.image || !state.mask) return;
  const token = ++state.renderToken;
  let result;
  try {
    result = renderAvatar({
      image: state.image.source,
      mask: state.mask.maskCanvas,
      face: state.face,
      style: state.style,
      background: backgroundOptions(),
      outline: state.outline,
      zoom: state.zoom,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
      size: 1024
    });
  } catch (error) {
    showError(els.status, error);
    return;
  }
  if (token !== state.renderToken) return;
  els.preview.width = result.canvas.width;
  els.preview.height = result.canvas.height;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, els.preview.width, els.preview.height);
  ctx.drawImage(result.canvas, 0, 0);
  if (els.palette) {
    els.palette.innerHTML = result.palette
      .map((colour) => `<span class="fx-palette-chip" style="--chip: rgb(${colour.join(',')})"></span>`)
      .join('');
  }
  if (els.meta) {
    els.meta.textContent = '1024 × 1024 PNG · ' + state.style + ' style · ' + (state.transparent ? 'transparent' : state.color);
  }
}

async function download() {
  if (!state.image) return;
  setBusy(els.download, true, 'Rendering…');
  try {
    if (!state.mask) throw new Error('The portrait is still being prepared. Try again in a moment.');
    const result = renderAvatar({
      image: state.image.source,
      mask: state.mask.maskCanvas,
      face: state.face,
      style: state.style,
      background: backgroundOptions(),
      outline: state.outline,
      zoom: state.zoom,
      offsetX: state.offsetX,
      offsetY: state.offsetY,
      size: 1024
    });
    const name = 'letitedit-avatar-' + state.style + '-1024.png';
    await downloadCanvas(result.canvas, name, 'image/png');
    setStatus(
      els.status,
      'Downloaded ' + name + '. This is a locally illustrated avatar, not a generated AI likeness.',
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
  els.preview.width = 1;
  els.preview.height = 1;
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  setStatus(els.status, '');
}

syncSwatches();
