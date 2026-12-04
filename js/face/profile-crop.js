import {
  clamp,
  createCanvas,
  detectFaces,
  downloadCanvas,
  drawCrop,
  faceCropRect,
  loadImageFile
} from './engine.js';
import { bindRange, initUpload, setBusy, setStatus, showError } from './ui.js';

/* Profile-photo sizes. These are the square upload/display sizes recommended
 * by each platform, not thumbnail or banner sizes. WhatsApp has no published
 * pixel specification; 500 x 500 is a practical target, not an official rule. */
const PRESETS = {
  facebook: {
    label: 'Facebook profile',
    size: 320,
    note: 'Facebook recommends at least 320 × 320 px for a profile picture. The square is displayed as a circle.'
  },
  linkedin: {
    label: 'LinkedIn profile',
    size: 400,
    note: 'LinkedIn asks for at least 400 × 400 px. Larger square originals stay sharper on retina screens.'
  },
  instagram: {
    label: 'Instagram profile',
    size: 1080,
    note: 'Instagram displays profile photos at 320 × 320 px. A 1080 × 1080 upload keeps detail when the profile is opened.'
  },
  x: {
    label: 'X / Twitter profile',
    size: 400,
    note: 'X recommends a 400 × 400 px profile photo. The square is masked to a circle in most layouts.'
  },
  whatsapp: {
    label: 'WhatsApp profile',
    size: 500,
    note: 'WhatsApp does not publish an exact profile-photo size. 500 × 500 px is a practical target that avoids soft edges.'
  },
  generic: {
    label: 'Generic square — 1024 px',
    size: 1024,
    note: 'A neutral 1024 × 1024 px square that can be resized down for most accounts, directories and forums.'
  }
};

const state = {
  image: null,
  face: null,
  preset: 'facebook',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  guides: true,
  circle: false,
  renderToken: 0
};

const els = {
  drop: document.querySelector('[data-drop]'),
  file: document.querySelector('[data-file]'),
  browse: document.querySelector('[data-browse]'),
  editor: document.querySelector('[data-editor]'),
  preview: document.querySelector('[data-preview]'),
  status: document.querySelector('[data-status]'),
  preset: document.querySelector('[data-preset]'),
  presetNote: document.querySelector('[data-preset-note]'),
  zoom: document.querySelector('[data-zoom]'),
  zoomValue: document.querySelector('[data-zoom-value]'),
  offsetX: document.querySelector('[data-offset-x]'),
  offsetXValue: document.querySelector('[data-offset-x-value]'),
  offsetY: document.querySelector('[data-offset-y]'),
  offsetYValue: document.querySelector('[data-offset-y-value]'),
  guides: document.querySelector('[data-guides]'),
  circle: document.querySelector('[data-circle]'),
  meta: document.querySelector('[data-meta]'),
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

bindRange(els.zoom, els.zoomValue, (value) => Math.round(value * 100) + '%');
bindRange(els.offsetX, els.offsetXValue, (value) => (value > 0 ? '+' : '') + value);
bindRange(els.offsetY, els.offsetYValue, (value) => (value > 0 ? '+' : '') + value);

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
els.guides.addEventListener('change', () => {
  state.guides = els.guides.checked;
  render();
});
els.circle.addEventListener('change', () => {
  state.circle = els.circle.checked;
  els.preview.classList.toggle('is-circle', state.circle);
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
  state.offsetX = clamp(drag.offsetX + dx * 2, -1, 1);
  state.offsetY = clamp(drag.offsetY + dy * 2, -1, 1);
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
  return PRESETS[state.preset] || PRESETS.facebook;
}

function syncPreset() {
  const current = preset();
  els.presetNote.textContent = current.note;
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

async function handleFile(file) {
  setStatus(els.status, 'Reading the photo and finding the face…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.face = null;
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
    if (!state.face) {
      setStatus(
        els.status,
        'No face was detected. Use the zoom and position controls to centre the crop manually.',
        'error'
      );
    } else {
      setStatus(els.status, 'Face detected and centred. Adjust the crop if you want more headroom.', 'success');
    }
    syncPreset();
    render();
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.browse, false);
  }
}

function renderOutput(size, includeGuides) {
  const out = createCanvas(size, size);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const crop = cropRect();
  drawCrop(ctx, state.image.source, crop, size, size);
  if (includeGuides) {
    const unit = size / 100;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = Math.max(1, size * 0.004);
    ctx.shadowColor = 'rgba(15,23,42,.55)';
    ctx.shadowBlur = size * 0.012;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([unit * 2, unit * 2]);
    ctx.lineWidth = Math.max(1, size * 0.0025);
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.04);
    ctx.lineTo(size / 2, size * 0.96);
    ctx.moveTo(size * 0.04, size / 2);
    ctx.lineTo(size * 0.96, size / 2);
    ctx.stroke();
    ctx.restore();
  }
  return out;
}

function render() {
  if (!state.image) return;
  const current = preset();
  els.preview.width = current.size;
  els.preview.height = current.size;
  const token = ++state.renderToken;
  const canvas = renderOutput(current.size, state.guides);
  if (token !== state.renderToken) return;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, current.size, current.size);
  ctx.drawImage(canvas, 0, 0);
  if (els.meta) {
    els.meta.textContent =
      current.size + ' × ' + current.size + ' px · ' + (state.circle ? 'circular preview' : 'square output');
  }
}

async function download() {
  if (!state.image) return;
  setBusy(els.download, true, 'Preparing…');
  try {
    const current = preset();
    const canvas = renderOutput(current.size, false);
    const name = 'letitedit-' + state.preset + '-profile-' + current.size + 'x' + current.size + '.jpg';
    await downloadCanvas(canvas, name, 'image/jpeg', 0.95);
    setStatus(
      els.status,
      'Downloaded ' + name + '. Upload the square file; the platform applies its own circular mask.',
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
  els.preview.width = 1;
  els.preview.height = 1;
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  setStatus(els.status, '');
}

syncPreset();
