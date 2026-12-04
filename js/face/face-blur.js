import {
  canvasPoint,
  clamp,
  createCanvas,
  detectFaces,
  downloadCanvas,
  loadImageFile,
  renderFacePrivacy
} from './engine.js';
import { bindRange, initSegmented, initUpload, setBusy, setStatus, showError } from './ui.js';

const state = {
  image: null,
  faces: [],
  manual: [],
  mode: 'blur',
  strength: 65,
  coverage: 115,
  drawMode: false,
  draft: null,
  previewScale: 1,
  renderToken: 0
};

const els = {
  drop: document.querySelector('[data-drop]'),
  file: document.querySelector('[data-file]'),
  browse: document.querySelector('[data-browse]'),
  editor: document.querySelector('[data-editor]'),
  preview: document.querySelector('[data-preview]'),
  status: document.querySelector('[data-status]'),
  mode: document.querySelector('[data-mode]'),
  strength: document.querySelector('[data-strength]'),
  strengthValue: document.querySelector('[data-strength-value]'),
  coverage: document.querySelector('[data-coverage]'),
  coverageValue: document.querySelector('[data-coverage-value]'),
  faces: document.querySelector('[data-faces]'),
  faceCount: document.querySelector('[data-face-count]'),
  draw: document.querySelector('[data-draw]'),
  clear: document.querySelector('[data-clear]'),
  download: document.querySelector('[data-download]'),
  reset: document.querySelector('[data-reset]'),
  change: document.querySelector('[data-change]'),
  bottom: document.querySelector('[data-bottom]'),
  meta: document.querySelector('[data-meta]'),
  hint: document.querySelector('[data-hint]')
};

initUpload({
  zone: els.drop,
  input: els.file,
  browse: els.browse,
  onFile: handleFile,
  onError: (message) => showError(els.status, new Error(message))
});

initSegmented(els.mode, (value) => {
  state.mode = value;
  render();
});

bindRange(els.strength, els.strengthValue, (value) => value + '%');
bindRange(els.coverage, els.coverageValue, (value) => value + '%');

els.strength.addEventListener('input', () => {
  state.strength = Number(els.strength.value);
  render();
});
els.coverage.addEventListener('input', () => {
  state.coverage = Number(els.coverage.value);
  render();
});

els.draw.addEventListener('click', () => {
  state.drawMode = !state.drawMode;
  els.draw.setAttribute('aria-pressed', String(state.drawMode));
  els.preview.classList.toggle('is-drawing', state.drawMode);
  setStatus(
    els.status,
    state.drawMode
      ? 'Draw a box around any face the detector missed. Release to add it.'
      : 'Click a face box to include or exclude it.',
    'info'
  );
});

els.clear.addEventListener('click', () => {
  state.manual = [];
  render();
  renderFaceList();
});

els.download.addEventListener('click', download);
els.reset.addEventListener('click', reset);
if (els.change) els.change.addEventListener('click', () => els.file.click());

let drag = null;
els.preview.addEventListener('pointerdown', (event) => {
  if (!state.image) return;
  if (!state.drawMode) {
    const point = canvasPoint(els.preview, event);
    const index = state.faces.findIndex(
      (face) => point.x >= face.x && point.x <= face.x + face.w && point.y >= face.y && point.y <= face.y + face.h
    );
    if (index !== -1) {
      state.faces[index].enabled = !state.faces[index].enabled;
      renderFaceList();
      render();
    }
    return;
  }
  drag = { x: event.clientX, y: event.clientY, start: canvasPoint(els.preview, event) };
  state.draft = { x: drag.start.x, y: drag.start.y, w: 0, h: 0 };
  els.preview.setPointerCapture(event.pointerId);
});
els.preview.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const point = canvasPoint(els.preview, event);
  state.draft = {
    x: Math.min(drag.start.x, point.x),
    y: Math.min(drag.start.y, point.y),
    w: Math.abs(point.x - drag.start.x),
    h: Math.abs(point.y - drag.start.y)
  };
  render();
});
els.preview.addEventListener('pointerup', () => {
  if (!drag) return;
  drag = null;
  if (state.draft && state.draft.w > 0.015 && state.draft.h > 0.015) {
    state.manual.push({ ...state.draft });
    state.manual = state.manual.slice(-12);
  }
  state.draft = null;
  render();
});
els.preview.addEventListener('pointercancel', () => {
  drag = null;
  state.draft = null;
  render();
});

async function handleFile(file) {
  setStatus(els.status, 'Reading the photo and looking for faces…', 'working');
  setBusy(els.browse, true, 'Reading…');
  try {
    const image = await loadImageFile(file);
    state.image = image;
    state.manual = [];
    state.drawMode = false;
    els.draw.setAttribute('aria-pressed', 'false');
    els.preview.classList.remove('is-drawing');
    els.editor.hidden = false;
    els.drop.hidden = true;
    if (els.bottom) els.bottom.hidden = false;
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    state.previewScale = scale;
    els.preview.width = Math.max(1, Math.round(image.width * scale));
    els.preview.height = Math.max(1, Math.round(image.height * scale));

    try {
      state.faces = await detectFaces(image.source);
    } catch (error) {
      state.faces = [];
    }
    state.faces = state.faces.map((face) => ({ ...face, enabled: true }));
    renderFaceList();
    render();

    if (state.faces.length) {
      setStatus(
        els.status,
        state.faces.length + ' face' + (state.faces.length === 1 ? '' : 's') + ' detected. Every face is selected by default.',
        'success'
      );
    } else {
      state.drawMode = true;
      els.draw.setAttribute('aria-pressed', 'true');
      els.preview.classList.add('is-drawing');
      setStatus(
        els.status,
        'No faces were detected. Use “Draw a missed face” and drag a box over each face, or try a clearer photo.',
        'error'
      );
    }
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.browse, false);
  }
}

function expanded(face) {
  const factor = state.coverage / 100;
  const growW = face.w * (factor - 1);
  const growH = face.h * (factor - 1);
  return {
    x: clamp(face.x - growW / 2, 0, 1),
    y: clamp(face.y - growH / 2, 0, 1),
    w: Math.min(face.w + growW, 1),
    h: Math.min(face.h + growH, 1)
  };
}

function activeRegions() {
  const regions = state.faces.filter((face) => face.enabled).map(expanded);
  return regions.concat(state.manual);
}

function renderFaceList() {
  if (!els.faces) return;
  if (!state.faces.length) {
    els.faces.innerHTML = '<p class="fx-help">No automatic faces. Draw a box over each face in the preview.</p>';
    if (els.faceCount) els.faceCount.textContent = '0 selected';
    return;
  }
  els.faces.innerHTML = state.faces
    .map(
      (face, index) =>
        `<label class="fx-face-item"><input type="checkbox" data-face="${index}" ${face.enabled ? 'checked' : ''}><span>Face ${index + 1}</span><small>${Math.round(face.score * 100)}%</small></label>`
    )
    .join('');
  els.faces.querySelectorAll('input[data-face]').forEach((input) => {
    input.addEventListener('change', () => {
      const index = Number(input.dataset.face);
      state.faces[index].enabled = input.checked;
      render();
      updateCount();
    });
  });
  updateCount();
}

function updateCount() {
  const selected = state.faces.filter((face) => face.enabled).length + state.manual.length;
  if (els.faceCount) els.faceCount.textContent = selected + ' selected';
}

function render() {
  if (!state.image) return;
  const width = els.preview.width;
  const height = els.preview.height;
  const regions = activeRegions();
  const token = ++state.renderToken;
  const canvas = renderFacePrivacy({
    source: state.image.source,
    width,
    height,
    regions,
    mode: state.mode,
    strength: state.strength
  });
  if (token !== state.renderToken) return;
  const ctx = els.preview.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(canvas, 0, 0);
  drawOverlay(ctx, width, height);

  if (els.meta) {
    els.meta.textContent =
      width +
      ' × ' +
      height +
      ' preview · ' +
      (state.mode === 'blur' ? 'blur' : 'pixelate') +
      ' ' +
      state.strength +
      '%';
  }
  if (els.hint) {
    els.hint.textContent = state.faces.length
      ? 'Click a box to include or exclude a face. Added boxes are not saved after you leave.'
      : 'Use the draw button to cover every face in the photo.';
  }
  updateCount();
}

function drawOverlay(ctx, width, height) {
  ctx.save();
  ctx.lineWidth = Math.max(2, width * 0.002);
  ctx.font = '700 ' + Math.max(11, width * 0.018) + 'px system-ui, sans-serif';

  state.faces.forEach((face, index) => {
    const x = face.x * width;
    const y = face.y * height;
    const w = face.w * width;
    const h = face.h * height;
    ctx.strokeStyle = face.enabled ? '#ffffff' : 'rgba(255,255,255,.45)';
    ctx.fillStyle = face.enabled ? '#2563eb' : 'rgba(100,116,139,.7)';
    ctx.setLineDash(face.enabled ? [] : [6, 5]);
    ctx.strokeRect(x, y, w, h);
    const label = String(index + 1);
    const size = Math.max(18, width * 0.026);
    ctx.setLineDash([]);
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x + size * 0.3, y + size * 0.72);
  });

  ctx.strokeStyle = '#f59e0b';
  ctx.setLineDash([7, 5]);
  state.manual.forEach((region) => {
    ctx.strokeRect(region.x * width, region.y * height, region.w * width, region.h * height);
  });
  if (state.draft) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = Math.max(2, width * 0.003);
    ctx.strokeRect(state.draft.x * width, state.draft.y * height, state.draft.w * width, state.draft.h * height);
  }
  ctx.restore();
}

async function download() {
  if (!state.image) return;
  setBusy(els.download, true, 'Preparing…');
  try {
    const scale = Math.min(1, 3000 / Math.max(state.image.width, state.image.height));
    const width = Math.round(state.image.width * scale);
    const height = Math.round(state.image.height * scale);
    const canvas = renderFacePrivacy({
      source: state.image.source,
      width,
      height,
      regions: activeRegions(),
      mode: state.mode,
      strength: state.strength
    });
    const name = 'letitedit-face-' + state.mode + '-' + width + 'x' + height + '.png';
    await downloadCanvas(canvas, name, 'image/png');
    setStatus(els.status, 'Downloaded ' + name + '. The original file was not changed.', 'success');
  } catch (error) {
    showError(els.status, error);
  } finally {
    setBusy(els.download, false);
  }
}

function reset() {
  state.image = null;
  state.faces = [];
  state.manual = [];
  state.draft = null;
  state.drawMode = false;
  els.preview.width = 1;
  els.preview.height = 1;
  els.editor.hidden = true;
  els.drop.hidden = false;
  if (els.bottom) els.bottom.hidden = true;
  els.draw.setAttribute('aria-pressed', 'false');
  els.preview.classList.remove('is-drawing');
  setStatus(els.status, '');
}

renderFaceList();
