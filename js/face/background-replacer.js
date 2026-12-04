import {
  downloadCanvas,
  loadImageFile,
  renderPortrait,
  segmentPerson
} from './engine.js';
import { bindRange, initSegmented, initUpload, setBusy, setStatus, showError } from './ui.js';

const GRADIENTS = {
  studio: { from: '#e8edf5', to: '#c9d5e5' },
  ocean: { from: '#0ea5e9', to: '#1e3a8a' },
  sunset: { from: '#fb923c', to: '#be185d' },
  forest: { from: '#86efac', to: '#14532d' },
  lilac: { from: '#e9d5ff', to: '#7e22ce' }
};

const state = {
  image: null,
  mask: null,
  maskToken: 0,
  renderToken: 0,
  type: 'color',
  color: '#ffffff',
  gradient: 'studio',
  gradientFrom: GRADIENTS.studio.from,
  gradientTo: GRADIENTS.studio.to,
  backgroundImage: null,
  bgScale: 100,
  bgX: 0,
  bgY: 0,
  feather: 35,
  brightness: 100,
  format: 'jpeg'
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
  type: document.querySelector('[data-type]'),
  panels: document.querySelectorAll('[data-panel]'),
  swatches: document.querySelector('[data-swatches]'),
  color: document.querySelector('[data-color]'),
  gradientFrom: document.querySelector('[data-gradient-from]'),
  gradientTo: document.querySelector('[data-gradient-to]'),
  gradientPresets: document.querySelector('[data-gradient-presets]'),
  bgFile: document.querySelector('[data-bg-file]'),
  bgBrowse: document.querySelector('[data-bg-browse]'),
  bgName: document.querySelector('[data-bg-name]'),
  bgScale: document.querySelector('[data-bg-scale]'),
  bgScaleValue: document.querySelector('[data-bg-scale-value]'),
  bgX: document.querySelector('[data-bg-x]'),
  bgXValue: document.querySelector('[data-bg-x-value]'),
  bgY: document.querySelector('[data-bg-y]'),
  bgYValue: document.querySelector('[data-bg-y-value]'),
  feather: document.querySelector('[data-feather]'),
  featherValue: document.querySelector('[data-feather-value]'),
  brightness: document.querySelector('[data-brightness]'),
  brightnessValue: document.querySelector('[data-brightness-value]'),
  format: document.querySelector('[data-format]'),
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

initSegmented(els.type, (value) => {
  state.type = value;
  syncPanels();
  scheduleRender();
});

initSegmented(els.format, (value) => {
  state.format = value;
});

bindRange(els.bgScale, els.bgScaleValue, (value) => value + '%');
bindRange(els.bgX, els.bgXValue, (value) => value + '');
bindRange(els.bgY, els.bgYValue, (value) => value + '');
bindRange(els.feather, els.featherValue, (value) => value + '%');
bindRange(els.brightness, els.brightnessValue, (value) => value + '%');

els.color.addEventListener('input', () => {
  state.color = els.color.value;
  syncSwatches();
  scheduleRender();
});

if (els.swatches) {
  els.swatches.addEventListener('click', (event) => {
    const button = event.target.closest('[data-swatch]');
    if (!button) return;
    state.color = button.dataset.swatch;
    state.type = 'color';
    setPressed(els.type, 'color');
    syncPanels();
    syncSwatches();
    scheduleRender();
  });
}

if (els.gradientPresets) {
  els.gradientPresets.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gradient]');
    if (!button) return;
    const preset = GRADIENTS[button.dataset.gradient] || GRADIENTS.studio;
    state.gradient = button.dataset.gradient;
    state.gradientFrom = preset.from;
    state.gradientTo = preset.to;
    els.gradientFrom.value = preset.from;
    els.gradientTo.value = preset.to;
    state.type = 'gradient';
    setPressed(els.type, 'gradient');
    syncPanels();
    syncGradients();
    scheduleRender();
  });
}

els.gradientFrom.addEventListener('input', () => {
  state.gradientFrom = els.gradientFrom.value;
  syncGradients();
  scheduleRender();
});
els.gradientTo.addEventListener('input', () => {
  state.gradientTo = els.gradientTo.value;
  syncGradients();
  scheduleRender();
});

els.bgScale.addEventListener('input', () => {
  state.bgScale = Number(els.bgScale.value);
  scheduleRender();
});
els.bgX.addEventListener('input', () => {
  state.bgX = Number(els.bgX.value) / 100;
  scheduleRender();
});
els.bgY.addEventListener('input', () => {
  state.bgY = Number(els.bgY.value) / 100;
  scheduleRender();
});
els.feather.addEventListener('input', () => {
  state.feather = Number(els.feather.value);
  scheduleRender();
});
els.brightness.addEventListener('input', () => {
  state.brightness = Number(els.brightness.value);
  scheduleRender();
});

if (els.bgBrowse) {
  els.bgBrowse.addEventListener('click', () => els.bgFile.click());
}
if (els.bgFile) {
  els.bgFile.addEventListener('change', async () => {
    const file = els.bgFile.files && els.bgFile.files[0];
    els.bgFile.value = '';
    if (!file) return;
    try {
      const background = await loadImageFile(file);
      state.backgroundImage = background.source;
      state.type = 'image';
      setPressed(els.type, 'image');
      syncPanels();
      if (els.bgName) els.bgName.textContent = file.name;
      scheduleRender();
    } catch (error) {
      showError(els.status, error);
    }
  });
}

els.download.addEventListener('click', download);
els.reset.addEventListener('click', reset);
if (els.change) els.change.addEventListener('click', () => els.file.click());

let renderTimer = 0;
function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 70);
}

function setPressed(container, value) {
  if (!container) return;
  Array.from(container.querySelectorAll('button[data-value]')).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.value === value));
  });
}

function syncPanels() {
  els.panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== state.type;
  });
}

function syncSwatches() {
  if (!els.swatches) return;
  Array.from(els.swatches.querySelectorAll('[data-swatch]')).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.swatch.toLowerCase() === state.color.toLowerCase()));
  });
  if (els.color && els.color.value.toLowerCase() !== state.color.toLowerCase()) {
    els.color.value = state.color;
  }
}

function syncGradients() {
  if (!els.gradientPresets) return;
  Array.from(els.gradientPresets.querySelectorAll('[data-gradient]')).forEach((button) => {
    const preset = GRADIENTS[button.dataset.gradient];
    button.setAttribute(
      'aria-pressed',
      String(
        button.dataset.gradient === state.gradient &&
          preset &&
          preset.from === state.gradientFrom &&
          preset.to === state.gradientTo
      )
    );
  });
}

function previewSize() {
  const max = 1400;
  const scale = Math.min(1, max / Math.max(state.image.width, state.image.height));
  return {
    width: Math.max(1, Math.round(state.image.width * scale)),
    height: Math.max(1, Math.round(state.image.height * scale))
  };
}

function backgroundOptions() {
  if (state.type === 'transparent') return { type: 'transparent' };
  if (state.type === 'gradient') {
    return { type: 'gradient', from: state.gradientFrom, to: state.gradientTo, angle: 135 };
  }
  if (state.type === 'image') {
    return {
      type: 'image',
      image: state.backgroundImage,
      color: state.color,
      fit: 'cover',
      scale: state.bgScale / 100,
      x: state.bgX,
      y: state.bgY
    };
  }
  return { type: 'color', color: state.color };
}

async function handleFile(file) {
  setStatus(els.status, 'Reading the photo…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.mask = null;
    state.maskToken += 1;
    const size = previewSize();
    els.preview.width = size.width;
    els.preview.height = size.height;
    els.editor.hidden = false;
    els.drop.hidden = true;
    if (els.bottom) els.bottom.hidden = false;
    if (els.loading) els.loading.hidden = false;
    if (els.loadingText) els.loadingText.textContent = 'Separating the portrait from the background on your device…';
    setStatus(els.status, 'Running local portrait segmentation…', 'working');
    await ensureMask();
    if (els.loading) els.loading.hidden = true;
    syncPanels();
    render();
  } catch (error) {
    if (els.loading) els.loading.hidden = true;
    showError(els.status, error);
  } finally {
    setBusy(els.browse, false);
  }
}

async function ensureMask() {
  if (state.mask || !state.image) return state.mask;
  const token = ++state.maskToken;
  try {
    const mask = await segmentPerson(state.image.source);
    if (token !== state.maskToken) return null;
    state.mask = mask;
    setStatus(
      els.status,
      'Portrait separated. Check hair, ears and shoulder edges before downloading.',
      'success'
    );
    return mask;
  } catch (error) {
    showError(els.status, error);
    throw error;
  }
}

function render() {
  if (!state.image || !state.mask) return;
  if (state.type === 'image' && !state.backgroundImage) {
    setStatus(els.status, 'Choose a background image to place behind the portrait.', 'info');
    return;
  }
  const size = previewSize();
  const token = ++state.renderToken;
  let canvas;
  try {
    canvas = renderPortrait({
      source: state.image.source,
      mask: state.mask.maskCanvas,
      width: size.width,
      height: size.height,
      background: backgroundOptions(),
      feather: state.feather / 100,
      subjectBrightness: state.brightness / 100
    });
  } catch (error) {
    showError(els.status, error);
    return;
  }
  if (token !== state.renderToken) return;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, els.preview.width, els.preview.height);
  ctx.drawImage(canvas, 0, 0);
  if (els.meta) {
    const label =
      state.type === 'transparent'
        ? 'Transparent PNG'
        : state.type === 'gradient'
          ? 'Gradient background'
          : state.type === 'image'
            ? 'Image background'
            : 'Colour background';
    els.meta.textContent = label + ' · feather ' + state.feather + '%';
  }
}

async function download() {
  if (!state.image) return;
  if (state.type === 'image' && !state.backgroundImage) {
    showError(els.status, new Error('Choose a background image first.'));
    return;
  }
  setBusy(els.download, true, 'Rendering…');
  try {
    await ensureMask();
    const max = 3000;
    const scale = Math.min(1, max / Math.max(state.image.width, state.image.height));
    const width = Math.max(1, Math.round(state.image.width * scale));
    const height = Math.max(1, Math.round(state.image.height * scale));
    const canvas = renderPortrait({
      source: state.image.source,
      mask: state.mask.maskCanvas,
      width,
      height,
      background: backgroundOptions(),
      feather: state.feather / 100,
      subjectBrightness: state.brightness / 100
    });
    const isPng = state.format === 'png' || state.type === 'transparent';
    const name = 'letitedit-background-' + width + 'x' + height + (isPng ? '.png' : '.jpg');
    await downloadCanvas(canvas, name, isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.93);
    setStatus(els.status, 'Downloaded ' + name + '. The original photo was not changed.', 'success');
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.download, false);
  }
}

function reset() {
  state.image = null;
  state.mask = null;
  state.maskToken += 1;
  els.preview.width = 1;
  els.preview.height = 1;
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  setStatus(els.status, '');
}

syncPanels();
syncSwatches();
syncGradients();
