import {
  downloadCanvas,
  loadImageFile,
  renderPortrait,
  segmentPerson
} from './engine.js';
import { bindRange, initSegmented, initUpload, setBusy, setStatus, showError } from './ui.js';

const state = {
  image: null,
  mask: null,
  maskToken: 0,
  renderToken: 0,
  amount: 55,
  dim: 12,
  bloom: 25,
  feather: 35,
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
  amount: document.querySelector('[data-amount]'),
  amountValue: document.querySelector('[data-amount-value]'),
  dim: document.querySelector('[data-dim]'),
  dimValue: document.querySelector('[data-dim-value]'),
  bloom: document.querySelector('[data-bloom]'),
  bloomValue: document.querySelector('[data-bloom-value]'),
  feather: document.querySelector('[data-feather]'),
  featherValue: document.querySelector('[data-feather-value]'),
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

initSegmented(els.format, (value) => {
  state.format = value;
});

bindRange(els.amount, els.amountValue, (value) => value + '%');
bindRange(els.dim, els.dimValue, (value) => value + '');
bindRange(els.bloom, els.bloomValue, (value) => value + '%');
bindRange(els.feather, els.featherValue, (value) => value + '%');

els.amount.addEventListener('input', () => {
  state.amount = Number(els.amount.value);
  scheduleRender();
});
els.dim.addEventListener('input', () => {
  state.dim = Number(els.dim.value);
  scheduleRender();
});
els.bloom.addEventListener('input', () => {
  state.bloom = Number(els.bloom.value);
  scheduleRender();
});
els.feather.addEventListener('input', () => {
  state.feather = Number(els.feather.value);
  scheduleRender();
});

els.download.addEventListener('click', download);
els.reset.addEventListener('click', reset);
if (els.change) els.change.addEventListener('click', () => els.file.click());

let renderTimer = 0;
function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(render, 80);
}

function previewSize() {
  const max = 1400;
  const scale = Math.min(1, max / Math.max(state.image.width, state.image.height));
  return {
    width: Math.max(1, Math.round(state.image.width * scale)),
    height: Math.max(1, Math.round(state.image.height * scale))
  };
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
  const size = previewSize();
  const token = ++state.renderToken;
  const canvas = renderPortrait({
    source: state.image.source,
    mask: state.mask.maskCanvas,
    width: size.width,
    height: size.height,
    background: {
      type: 'blur',
      amount: state.amount / 100,
      dim: state.dim / 100,
      bloom: state.bloom / 100
    },
    feather: state.feather / 100
  });
  if (token !== state.renderToken) return;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, els.preview.width, els.preview.height);
  ctx.drawImage(canvas, 0, 0);
  if (els.meta) {
    els.meta.textContent =
      'Blur ' + state.amount + '% · dim ' + state.dim + '% · feather ' + state.feather + '%';
  }
}

async function download() {
  if (!state.image) return;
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
      background: {
        type: 'blur',
        amount: state.amount / 100,
        dim: state.dim / 100,
        bloom: state.bloom / 100
      },
      feather: state.feather / 100
    });
    const isPng = state.format === 'png';
    const name =
      'letitedit-portrait-blur-' + width + 'x' + height + (isPng ? '.png' : '.jpg');
    await downloadCanvas(canvas, name, isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.93);
    setStatus(els.status, 'Downloaded ' + name + '. The subject stays sharp; the background is generated.', 'success');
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

/* Re-render when the tab becomes visible again; some mobile browsers throttle
 * timers while a file picker is open. */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.image && state.mask) render();
});
