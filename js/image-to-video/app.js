/* Image to Video Generator - local editor.
 *
 * Everything in this file runs in the page: photo decoding, timeline editing,
 * preview playback and project state. Export is handed to export-worker.js,
 * which renders the same timeline through renderer.js. No media is uploaded. */

import { PRESETS, DEFAULT_PRESET_ID, findPreset, ratioLabel } from './presets.js';
import {
  MOTION_OPTIONS,
  TRANSITION_OPTIONS,
  buildTimeline,
  clamp,
  locateFrame,
  renderFrame
} from './renderer.js';

const MAX_PHOTO_BYTES = 120 * 1024 * 1024;
const MAX_AUDIO_BYTES = 200 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 300;
const MAX_AUDIO_DECODED_BYTES = 120 * 1024 * 1024;
const MAX_AUDIO_UNKNOWN_BYTES = 8 * 1024 * 1024;
const AUDIO_RENDER_RATE = 48000;
const AUDIO_RENDER_CHANNELS = 2;
const PREVIEW_MAX_EDGE = 1280;
const LARGE_PROJECT_COUNT = 40;
const LARGE_PROJECT_BYTES = 600 * 1024 * 1024;

const state = {
  started: false,
  presetId: DEFAULT_PRESET_ID,
  width: 1080,
  height: 1920,
  photos: [],
  selectedId: null,
  defaultDuration: 3,
  defaultMotion: 'kenburns',
  defaultFit: 'cover',
  transition: { type: 'crossfade', duration: 0.6 },
  music: null,
  currentTime: 0,
  playing: false,
  muted: false,
  tab: 'photos',
  support: null,
  exporting: false,
  exportId: 0,
  probeId: 0,
  downloadUrl: '',
  worker: null
};

let photoSequence = 0;
let rafId = 0;
let lastTick = 0;
let dragState = null;
let lastFocused = null;

const el = (id) => document.getElementById(id);

const dom = {};

function collectDom() {
  Object.assign(dom, {
    app: el('itv-app'),
    start: el('itv-start'),
    startGrid: el('itv-start-grid'),
    startWidth: el('itv-start-width'),
    startHeight: el('itv-start-height'),
    startCustomApply: el('itv-start-custom-apply'),
    startCustomError: el('itv-start-custom-error'),
    shell: el('itv-shell'),
    projectName: el('itv-project-name'),
    sizeLabel: el('itv-size-label'),
    status: el('itv-status'),
    previewWrap: el('itv-preview-wrap'),
    canvas: el('itv-canvas'),
    previewEmpty: el('itv-preview-empty'),
    previewBadge: el('itv-preview-badge'),
    play: el('itv-play'),
    seek: el('itv-seek'),
    time: el('itv-time'),
    duration: el('itv-duration'),
    mute: el('itv-mute'),
    fullscreen: el('itv-fullscreen'),
    clips: el('itv-clips'),
    timelineEmpty: el('itv-timeline-empty'),
    photoCount: el('itv-photo-count'),
    totalDuration: el('itv-total-duration'),
    sidebar: el('itv-sidebar'),
    backdrop: el('itv-backdrop'),
    sideClose: el('itv-side-close'),
    photoDrop: el('itv-photo-drop'),
    clearPhotos: el('itv-clear-photos'),
    photoStatCount: el('itv-photo-stat-count'),
    photoStatTotal: el('itv-photo-stat-total'),
    photoStatMemory: el('itv-photo-stat-memory'),
    memoryNote: el('itv-memory-note'),
    photoGrid: el('itv-photo-grid'),
    selectedName: el('itv-selected-name'),
    selectedThumb: el('itv-selected-thumb'),
    noSelection: el('itv-no-selection'),
    selectedControls: el('itv-selected-controls'),
    durationNumber: el('itv-duration-number'),
    durationRange: el('itv-duration-range'),
    applyDuration: el('itv-apply-duration'),
    motionGrid: el('itv-motion-grid'),
    applyMotion: el('itv-apply-motion'),
    fitGroup: el('itv-fit-group'),
    fitNote: el('itv-fit-note'),
    moveLeft: el('itv-move-left'),
    moveRight: el('itv-move-right'),
    removePhoto: el('itv-remove-photo'),
    transitionGrid: el('itv-transition-grid'),
    transitionDuration: el('itv-transition-duration'),
    transitionRange: el('itv-transition-range'),
    transitionNote: el('itv-transition-note'),
    musicDrop: el('itv-music-drop'),
    musicEmpty: el('itv-music-empty'),
    musicCard: el('itv-music-card'),
    musicName: el('itv-music-name'),
    musicMeta: el('itv-music-meta'),
    musicVolume: el('itv-music-volume'),
    musicVolumeLabel: el('itv-music-volume-label'),
    musicFadeIn: el('itv-music-fade-in'),
    musicFadeOut: el('itv-music-fade-out'),
    musicLoop: el('itv-music-loop'),
    removeMusic: el('itv-remove-music'),
    replaceMusic: el('itv-replace-music'),
    audio: el('itv-audio'),
    sizeList: el('itv-size-list'),
    sizeCurrent: el('itv-size-current'),
    customWidth: el('itv-custom-width'),
    customHeight: el('itv-custom-height'),
    customApply: el('itv-custom-apply'),
    customError: el('itv-custom-error'),
    exportOpen: el('itv-export-open'),
    exportModal: el('itv-export-modal'),
    exportDialog: el('itv-export-dialog'),
    exportClose: el('itv-export-close'),
    exportSummary: el('itv-export-summary'),
    exportSupport: el('itv-export-support'),
    exportQuality: el('itv-export-quality'),
    exportFps: el('itv-export-fps'),
    exportStart: el('itv-export-start'),
    exportCancel: el('itv-export-cancel'),
    exportProgress: el('itv-export-progress'),
    progressBar: el('itv-progress-bar'),
    progressLabel: el('itv-progress-label'),
    exportError: el('itv-export-error'),
    exportResult: el('itv-export-result'),
    download: el('itv-download'),
    exportMeta: el('itv-export-meta'),
    exportWarning: el('itv-export-warning'),
    toasts: el('itv-toasts'),
    mobileTools: el('itv-mobile-tools'),
    photoInput: el('itv-photo-input'),
    musicInput: el('itv-music-input')
  });
}

/* -------------------------------------------------------------------------
   Startup and size presets
   ------------------------------------------------------------------------- */

function init() {
  collectDom();
  buildMotionGrid();
  buildTransitionGrid();
  buildSizeList();
  bindStart();
  bindTopbar();
  bindTransport();
  bindTimeline();
  bindTabs();
  bindPhotoPanel();
  bindMotionPanel();
  bindTransitionPanel();
  bindMusicPanel();
  bindSizePanel();
  bindExport();
  bindKeyboard();
  bindDropTargets();
  bindWindow();
  bindMobileToolsVisibility();

  updateCanvasSize();
  updateSizeUI();
  setTab('photos', { openMobile: false });
  renderTimeline();
  updateInspector();
  updateTransitionButtons();
  updateTransport();
  updateMusicUI();
  renderPreview();
  exposeDebugApi();
}

function bindStart() {
  dom.startGrid.addEventListener('click', (event) => {
    const card = event.target.closest('[data-preset]');
    if (!card) return;
    choosePreset(card.dataset.preset);
  });

  dom.startCustomApply.addEventListener('click', () => {
    const width = Number(dom.startWidth.value);
    const height = Number(dom.startHeight.value);
    const error = validateCustomSize(width, height);
    dom.startCustomError.hidden = !error;
    dom.startCustomError.textContent = error || '';
    if (error) return;
    applySize('custom', width, height);
  });

  [dom.startWidth, dom.startHeight].forEach((input) => {
    input.addEventListener('input', updateStartCustomShape);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') dom.startCustomApply.click();
    });
  });

  updateStartCustomShape();
}

function updateStartCustomShape() {
  const shape = dom.startGrid.querySelector('.itv-preset-custom .itv-preset-shape');
  if (!shape) return;
  const width = Number(dom.startWidth.value);
  const height = Number(dom.startHeight.value);
  if (!(width > 0 && height > 0)) return;
  shape.style.setProperty('--ratio', String(width / height));
  const label = shape.querySelector('span');
  if (label) label.textContent = ratioLabel(width, height);
}

function choosePreset(id) {
  const preset = findPreset(id);
  if (!preset) return;
  applySize(preset.id, preset.width, preset.height);
}

function validateCustomSize(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return 'Enter both a width and a height.';
  }
  const w = Math.round(width);
  const h = Math.round(height);
  if (w < 64 || h < 64) return 'Use at least 64 pixels for each side.';
  if (w > 4096 || h > 4096) return 'The maximum is 4096 pixels on either side.';
  if (w % 2 !== 0 || h % 2 !== 0) return 'Use even numbers so the encoder can create the video.';
  return '';
}

function applySize(presetId, width, height) {
  const error = validateCustomSize(Number(width), Number(height));
  if (error) {
    toast(error, 'error');
    return false;
  }

  const w = Math.round(Number(width) / 2) * 2;
  const h = Math.round(Number(height) / 2) * 2;
  state.presetId = presetId || 'custom';
  state.width = w;
  state.height = h;

  if (!state.started) {
    state.started = true;
    dom.start.hidden = true;
    dom.shell.hidden = false;
    scrollWorkspaceIntoView();
  }

  updateCanvasSize();
  updateSizeUI();
  renderPreview();
  updateTransport();

  const preset = findPreset(state.presetId);
  const label = preset ? preset.name : 'Custom size';
  toast(`Canvas set to ${w} × ${h} (${label}).`, 'success');
  return true;
}

function scrollWorkspaceIntoView() {
  const topbar = document.querySelector('.topbar');
  const offset = (topbar ? topbar.getBoundingClientRect().height : 0) + 12;
  const top = dom.shell.getBoundingClientRect().top + window.scrollY - offset;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
}

function bindMobileToolsVisibility() {
  if (!dom.mobileTools || typeof IntersectionObserver !== 'function') return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      dom.mobileTools.classList.toggle('is-offscreen', !entry.isIntersecting);
    });
  });
  observer.observe(dom.shell);
}

function updateCanvasSize() {
  const maxEdge = 900;
  const scale = Math.min(1, maxEdge / Math.max(state.width, state.height));
  dom.canvas.width = Math.max(2, Math.round((state.width * scale) / 2) * 2);
  dom.canvas.height = Math.max(2, Math.round((state.height * scale) / 2) * 2);
  dom.canvas.style.aspectRatio = `${state.width} / ${state.height}`;
  dom.canvas.setAttribute('aria-label', `Video preview at ${state.width} by ${state.height} pixels`);
}

function updateSizeUI() {
  dom.sizeLabel.textContent = `${state.width} × ${state.height}`;
  dom.sizeCurrent.textContent = `${state.width} × ${state.height} · ${ratioLabel(state.width, state.height)}`;

  document.querySelectorAll('[data-size-preset]').forEach((button) => {
    const active = button.dataset.sizePreset === state.presetId;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  if (document.activeElement !== dom.customWidth) dom.customWidth.value = state.width;
  if (document.activeElement !== dom.customHeight) dom.customHeight.value = state.height;
}

function buildSizeList() {
  const fragment = document.createDocumentFragment();
  PRESETS.forEach((preset) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'itv-size-option';
    button.dataset.sizePreset = preset.id;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `
      <span class="itv-size-shape" style="--ratio:${(preset.width / preset.height).toFixed(4)}"></span>
      <span class="itv-size-copy"><strong>${preset.name}</strong><span>${preset.width} × ${preset.height}</span></span>
    `;
    button.addEventListener('click', () => applySize(preset.id, preset.width, preset.height));
    fragment.appendChild(button);
  });
  dom.sizeList.appendChild(fragment);
}

/* -------------------------------------------------------------------------
   Top bar, transport and preview
   ------------------------------------------------------------------------- */

function bindTopbar() {
  dom.projectName.addEventListener('input', () => {
    dom.projectName.value = dom.projectName.value.slice(0, 80);
  });
  dom.projectName.addEventListener('change', () => {
    updateStatus('Project name updated');
  });
  dom.sizeLabel.addEventListener('click', () => openPanel('size'));
}

function bindTransport() {
  dom.play.addEventListener('click', togglePlay);
  dom.seek.addEventListener('input', () => {
    seekTo(Number(dom.seek.value), { keepPlaying: true });
  });
  dom.mute.addEventListener('click', () => {
    state.muted = !state.muted;
    dom.mute.setAttribute('aria-pressed', String(state.muted));
    dom.mute.setAttribute('aria-label', state.muted ? 'Unmute preview music' : 'Mute preview music');
    updateAudioVolume();
  });
  dom.fullscreen.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      dom.previewWrap.requestFullscreen?.().catch(() => {
        toast('Full screen is not available in this browser.', 'error');
      });
    }
  });
}

function getTimeline() {
  return buildTimeline(state.photos, state.transition.duration, state.transition.type);
}

function renderPreview() {
  const context = dom.canvas.getContext('2d', { alpha: false });
  if (!context) return;
  const timeline = getTimeline();
  renderFrame(context, dom.canvas.width, dom.canvas.height, timeline, state.currentTime, (id) => {
    const photo = state.photos.find((entry) => entry.id === id);
    return photo ? photo.bitmap : null;
  });
}

function updateTransport() {
  const timeline = getTimeline();
  const total = timeline.total;
  if (state.currentTime > total) state.currentTime = total;
  dom.previewEmpty.hidden = state.photos.length > 0;

  dom.time.textContent = formatTime(state.currentTime);
  dom.duration.textContent = formatTime(total);
  dom.seek.max = total > 0 ? total.toFixed(2) : '0';
  dom.seek.value = state.currentTime.toFixed(2);
  dom.seek.disabled = state.photos.length === 0;
  dom.play.disabled = state.photos.length === 0;
  dom.play.classList.toggle('is-playing', state.playing);
  dom.play.setAttribute('aria-label', state.playing ? 'Pause preview' : 'Play preview');
  dom.play.setAttribute('title', state.playing ? 'Pause (Space)' : 'Play (Space)');

  const frame = locateFrame(timeline, state.currentTime);
  if (frame) {
    dom.previewBadge.textContent = `${state.width} × ${state.height} · Photo ${frame.index + 1} of ${state.photos.length}`;
    dom.previewBadge.hidden = false;
  } else {
    dom.previewBadge.hidden = true;
  }
}

function formatTime(value) {
  const seconds = Math.max(0, Number(value) || 0);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
}

/* -------------------------------------------------------------------------
   Playback
   ------------------------------------------------------------------------- */

function togglePlay() {
  if (state.playing) pausePlayback();
  else startPlayback();
}

function startPlayback() {
  if (!state.photos.length) return;
  const timeline = getTimeline();
  if (state.currentTime >= timeline.total - 0.02) state.currentTime = 0;
  state.playing = true;
  lastTick = performance.now();
  syncAudio(true);
  updateTransport();
  rafId = requestAnimationFrame(tick);
}

function tick(now) {
  if (!state.playing) return;
  const delta = Math.max(0, (now - lastTick) / 1000);
  lastTick = now;
  const timeline = getTimeline();
  state.currentTime = Math.min(timeline.total, state.currentTime + delta);

  renderPreview();
  updateTransport();
  updateAudioVolume();

  if (state.currentTime >= timeline.total) {
    pausePlayback();
    return;
  }
  rafId = requestAnimationFrame(tick);
}

function pausePlayback() {
  state.playing = false;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = 0;
  if (dom.audio) dom.audio.pause();
  updateTransport();
}

function seekTo(time, options = {}) {
  const total = getTimeline().total;
  state.currentTime = clamp(time, 0, total);
  if (state.playing) {
    lastTick = performance.now();
    if (options.keepPlaying) syncAudio(true);
  }
  renderPreview();
  updateTransport();
}

function syncAudio(force = false) {
  if (!state.music || !dom.audio) return;
  const audio = dom.audio;
  audio.loop = state.music.loop;
  if (!state.playing) {
    audio.pause();
    return;
  }

  const target = state.music.loop
    ? state.currentTime % Math.max(0.01, state.music.duration)
    : state.currentTime;

  if (force || Math.abs(audio.currentTime - target) > 0.35) {
    try {
      audio.currentTime = Math.max(0, target);
    } catch (error) {
      /* Metadata may not be ready yet. */
    }
  }
  audio.volume = previewGain();
  audio.play().catch(() => {
    /* A user gesture is required before audio can start. */
  });
}

function previewGain() {
  if (!state.music || state.muted) return 0;
  const total = getTimeline().total;
  const time = state.currentTime;
  let gain = state.music.volume;
  if (state.music.fadeIn > 0 && time < state.music.fadeIn) {
    gain *= time / state.music.fadeIn;
  }
  if (state.music.fadeOut > 0 && time > total - state.music.fadeOut) {
    gain *= Math.max(0, (total - time) / state.music.fadeOut);
  }
  if (!state.music.loop && time >= state.music.duration) gain = 0;
  return clamp(gain, 0, 1);
}

function updateAudioVolume() {
  if (!dom.audio) return;
  dom.audio.volume = previewGain();
}

/* -------------------------------------------------------------------------
   Photos and timeline
   ------------------------------------------------------------------------- */

function bindPhotoPanel() {
  document.querySelectorAll('[data-add-photos]').forEach((button) => {
    button.addEventListener('click', () => dom.photoInput.click());
  });

  dom.photoInput.addEventListener('change', () => {
    const files = [...dom.photoInput.files];
    dom.photoInput.value = '';
    addPhotos(files);
  });

  dom.clearPhotos.addEventListener('click', clearPhotos);
}

function bindTimeline() {
  dom.clips.addEventListener('pointerdown', onClipPointerDown);
  dom.clips.addEventListener('pointermove', onClipPointerMove);
  dom.clips.addEventListener('pointerup', onClipPointerUp);
  dom.clips.addEventListener('pointercancel', onClipPointerUp);
  dom.clips.addEventListener('click', (event) => {
    const card = event.target.closest('.itv-clip');
    if (!card || card.dataset.dragged === '1') return;
    selectPhoto(card.dataset.photoId, true);
  });
}

function onClipPointerDown(event) {
  if (event.button !== 0) return;
  const card = event.target.closest('.itv-clip');
  if (!card) return;
  dragState = {
    card,
    id: card.dataset.photoId,
    index: Number(card.dataset.index),
    startX: event.clientX,
    startY: event.clientY,
    pointerId: event.pointerId,
    moved: false
  };
  try {
    card.setPointerCapture(event.pointerId);
  } catch (error) {
    /* Pointer capture is optional. */
  }
}

function onClipPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  const dx = event.clientX - dragState.startX;
  const dy = event.clientY - dragState.startY;
  if (!dragState.moved && Math.hypot(dx, dy) > 7) {
    dragState.moved = true;
    dragState.card.classList.add('is-dragging');
  }
  if (dragState.moved) {
    dragState.card.style.transform = `translateX(${dx}px)`;
    event.preventDefault();
  }
}

function onClipPointerUp(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  const { card, index, moved } = dragState;
  dragState = null;
  card.style.transform = '';
  card.classList.remove('is-dragging');

  if (!moved) {
    /* The click event selects the clip, including keyboard activation. */
    return;
  }

  card.dataset.dragged = '1';
  const target = dropIndexFor(event.clientX, index);
  if (target !== index) movePhoto(index, target);
  window.setTimeout(() => {
    delete card.dataset.dragged;
  }, 0);
}

function dropIndexFor(clientX, fromIndex) {
  const cards = [...dom.clips.querySelectorAll('.itv-clip')];
  if (!cards.length) return 0;

  let target = cards.length;
  for (let index = 0; index < cards.length; index += 1) {
    const rect = cards[index].getBoundingClientRect();
    if (clientX < rect.left + rect.width / 2) {
      target = index;
      break;
    }
  }
  if (target > fromIndex) target -= 1;
  return clamp(target, 0, cards.length - 1);
}

function renderTimeline() {
  const timeline = getTimeline();
  dom.clips.textContent = '';
  dom.timelineEmpty.hidden = state.photos.length > 0;

  const fragment = document.createDocumentFragment();
  state.photos.forEach((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'itv-clip';
    if (photo.id === state.selectedId) button.classList.add('is-selected');
    button.dataset.photoId = photo.id;
    button.dataset.index = String(index);
    button.style.setProperty('--dur', String(photo.duration));
    button.setAttribute('aria-pressed', String(photo.id === state.selectedId));
    button.setAttribute(
      'aria-label',
      `Photo ${index + 1}: ${photo.name}, ${photo.duration.toFixed(1)} seconds, ${motionLabel(photo.motion)}`
    );

    const transition = index > 0
      ? `<span class="itv-clip-transition">${transitionLabel(state.transition.type)}</span>`
      : '';

    button.innerHTML = `
      <span class="itv-clip-thumb"><img src="${photo.thumb}" alt="" draggable="false"></span>
      <span class="itv-clip-index">${index + 1}</span>
      <span class="itv-clip-duration">${photo.duration.toFixed(1)}s</span>
      <span class="itv-clip-motion">${motionLabel(photo.motion)}</span>
      ${transition}
    `;
    fragment.appendChild(button);
  });

  dom.clips.appendChild(fragment);
  renderPhotoGrid();
  updatePhotoStats(timeline);
}

function renderPhotoGrid() {
  if (!dom.photoGrid) return;
  dom.photoGrid.textContent = '';
  dom.photoGrid.hidden = state.photos.length === 0;

  const fragment = document.createDocumentFragment();
  state.photos.forEach((photo, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'itv-photo-tile';
    if (photo.id === state.selectedId) tile.classList.add('is-selected');
    tile.dataset.photoId = photo.id;
    tile.setAttribute('aria-pressed', String(photo.id === state.selectedId));
    tile.setAttribute('aria-label', `Photo ${index + 1}: ${photo.name}. Select to edit.`);
    tile.innerHTML = `<img src="${photo.thumb}" alt="" draggable="false"><span>${index + 1}</span>`;
    tile.addEventListener('click', () => selectPhoto(photo.id, true));
    fragment.appendChild(tile);
  });
  dom.photoGrid.appendChild(fragment);
}

function updatePhotoStats(timeline) {
  const count = state.photos.length;
  const total = timeline ? timeline.total : 0;
  const memory = state.photos.reduce(
    (sum, photo) => sum + photo.bitmap.width * photo.bitmap.height * 4,
    0
  );

  dom.photoCount.textContent = `${count} ${count === 1 ? 'photo' : 'photos'}`;
  dom.totalDuration.textContent = formatTime(total);
  dom.photoStatCount.textContent = String(count);
  dom.photoStatTotal.textContent = formatTime(total);
  dom.photoStatMemory.textContent = formatBytes(memory);

  const large = count > LARGE_PROJECT_COUNT || memory > LARGE_PROJECT_BYTES;
  dom.memoryNote.hidden = !large;
  if (large) {
    dom.memoryNote.textContent =
      'This is a large project. Preview and export are limited by this device’s memory. If export fails, split the photos into two shorter videos.';
  }
}

async function addPhotos(files) {
  const list = [...(files || [])];
  if (!list.length) return;

  pausePlayback();
  updateStatus(`Adding ${list.length} ${list.length === 1 ? 'photo' : 'photos'}…`);
  let added = 0;
  let skipped = 0;
  let tooLarge = 0;

  for (let index = 0; index < list.length; index += 1) {
    const file = list[index];
    if (!isImageFile(file)) {
      skipped += 1;
      continue;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      tooLarge += 1;
      continue;
    }

    try {
      const bitmap = await decodePreview(file);
      const thumb = makeThumbnail(bitmap);
      const photo = {
        id: `photo-${++photoSequence}`,
        file,
        name: file.name || `Photo ${photoSequence}`,
        size: file.size,
        width: bitmap.width,
        height: bitmap.height,
        duration: state.defaultDuration,
        motion: state.defaultMotion,
        fit: state.defaultFit,
        bitmap,
        thumb
      };
      state.photos.push(photo);
      if (!state.selectedId) state.selectedId = photo.id;
      added += 1;
    } catch (error) {
      skipped += 1;
    }

    if (index % 4 === 3) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  if (added) {
    const timeline = getTimeline();
    if (state.currentTime > timeline.total) state.currentTime = timeline.total;
    renderTimeline();
    updateInspector();
    updateTransport();
    renderPreview();
    updateStatus('Local project');
    toast(`${added} ${added === 1 ? 'photo' : 'photos'} added.`, 'success');
    if (state.photos.length > LARGE_PROJECT_COUNT) {
      toast(
        `${state.photos.length} photos is a large project. Export may be limited by device memory.`,
        'warning'
      );
    }
  } else {
    updateStatus('Local project');
  }

  if (skipped) {
    toast(
      `${skipped} ${skipped === 1 ? 'file was' : 'files were'} skipped because the browser could not decode ${skipped === 1 ? 'it' : 'them'} as an image.`,
      'error'
    );
  }
  if (tooLarge) {
    toast(
      `${tooLarge} ${tooLarge === 1 ? 'file is' : 'files are'} over the 120 MB per-photo limit.`,
      'error'
    );
  }
}

async function decodePreview(file) {
  let bitmap = await createImageBitmap(file);
  const longest = Math.max(bitmap.width, bitmap.height);
  if (longest > PREVIEW_MAX_EDGE) {
    const scale = PREVIEW_MAX_EDGE / longest;
    try {
      const resized = await createImageBitmap(bitmap, {
        resizeWidth: Math.max(1, Math.round(bitmap.width * scale)),
        resizeHeight: Math.max(1, Math.round(bitmap.height * scale)),
        resizeQuality: 'high'
      });
      bitmap.close();
      bitmap = resized;
    } catch (error) {
      /* The full bitmap still works if the browser cannot resize it. */
    }
  }
  return bitmap;
}

function makeThumbnail(bitmap) {
  const width = 240;
  const height = Math.max(1, Math.round((width * bitmap.height) / bitmap.width));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  context.fillStyle = '#0f172a';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

function isImageFile(file) {
  return Boolean(
    file &&
      (String(file.type || '').startsWith('image/') ||
        /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(file.name || ''))
  );
}

function isAudioFile(file) {
  return Boolean(
    file &&
      (String(file.type || '').startsWith('audio/') ||
        /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|aiff?)$/i.test(file.name || ''))
  );
}

function selectPhoto(id, seek = true) {
  const photo = state.photos.find((entry) => entry.id === id);
  if (!photo) return;
  state.selectedId = id;
  if (seek) {
    pausePlayback();
    const timeline = getTimeline();
    const segment = timeline.segments.find((entry) => entry.photo.id === id);
    state.currentTime = segment ? segment.start : 0;
  }
  renderTimeline();
  updateInspector();
  updateTransport();
  renderPreview();
  const card = dom.clips.querySelector(`[data-photo-id="${id}"]`);
  card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function removePhoto(id) {
  const index = state.photos.findIndex((photo) => photo.id === id);
  if (index === -1) return;
  const [photo] = state.photos.splice(index, 1);
  try {
    photo.bitmap.close();
  } catch (error) {
    /* Already closed. */
  }
  if (state.selectedId === id) {
    const next = state.photos[index] || state.photos[index - 1] || null;
    state.selectedId = next ? next.id : null;
  }
  if (!state.photos.length) {
    pausePlayback();
    state.currentTime = 0;
  }
  const timeline = getTimeline();
  if (state.currentTime > timeline.total) state.currentTime = timeline.total;
  renderTimeline();
  updateInspector();
  updateTransport();
  renderPreview();
  toast('Photo removed.');
}

function clearPhotos() {
  if (!state.photos.length) return;
  pausePlayback();
  state.photos.forEach((photo) => {
    try {
      photo.bitmap.close();
    } catch (error) {
      /* Already closed. */
    }
  });
  state.photos = [];
  state.selectedId = null;
  state.currentTime = 0;
  renderTimeline();
  updateInspector();
  updateTransport();
  renderPreview();
  toast('All photos cleared.');
}

function movePhoto(from, to) {
  if (from === to || from < 0 || from >= state.photos.length) return;
  const target = clamp(to, 0, state.photos.length - 1);
  const [photo] = state.photos.splice(from, 1);
  state.photos.splice(target, 0, photo);
  renderTimeline();
  updateInspector();
  updateTransport();
  renderPreview();
}

function moveSelected(delta) {
  const index = state.photos.findIndex((photo) => photo.id === state.selectedId);
  if (index === -1) return;
  movePhoto(index, index + delta);
}

/* -------------------------------------------------------------------------
   Inspector: motion, duration and fit
   ------------------------------------------------------------------------- */

function bindMotionPanel() {
  dom.durationRange.addEventListener('input', () => {
    dom.durationNumber.value = Number(dom.durationRange.value).toFixed(1);
    setSelectedDuration(Number(dom.durationRange.value));
  });
  dom.durationNumber.addEventListener('change', () => {
    setSelectedDuration(Number(dom.durationNumber.value));
  });
  dom.applyDuration.addEventListener('click', applyDurationToAll);
  dom.applyMotion.addEventListener('click', applyMotionToAll);
  dom.moveLeft.addEventListener('click', () => moveSelected(-1));
  dom.moveRight.addEventListener('click', () => moveSelected(1));
  dom.removePhoto.addEventListener('click', () => {
    if (state.selectedId) removePhoto(state.selectedId);
  });

  dom.fitGroup.addEventListener('click', (event) => {
    const button = event.target.closest('[data-fit]');
    if (!button) return;
    setSelectedFit(button.dataset.fit);
  });
}

function buildMotionGrid() {
  const fragment = document.createDocumentFragment();
  MOTION_OPTIONS.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'itv-motion-option';
    button.dataset.motion = option.id;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<strong>${option.label}</strong><span>${option.hint}</span>`;
    button.addEventListener('click', () => setSelectedMotion(option.id));
    fragment.appendChild(button);
  });
  dom.motionGrid.appendChild(fragment);
}

function updateInspector() {
  const photo = state.photos.find((entry) => entry.id === state.selectedId) || null;
  const hasPhoto = Boolean(photo);

  dom.noSelection.hidden = hasPhoto;
  dom.selectedControls.hidden = !hasPhoto;
  dom.applyDuration.disabled = !hasPhoto;
  dom.applyMotion.disabled = !hasPhoto;
  dom.moveLeft.disabled = !hasPhoto;
  dom.moveRight.disabled = !hasPhoto;
  dom.removePhoto.disabled = !hasPhoto;

  if (!photo) {
    dom.selectedName.textContent = 'No photo selected';
    dom.selectedThumb.removeAttribute('src');
    dom.fitNote.hidden = true;
    return;
  }

  const index = state.photos.findIndex((entry) => entry.id === photo.id);
  dom.selectedName.textContent = `${index + 1}. ${photo.name}`;
  dom.selectedThumb.src = photo.thumb;
  dom.durationNumber.value = photo.duration.toFixed(1);
  dom.durationRange.value = String(photo.duration);
  dom.moveLeft.disabled = index === 0;
  dom.moveRight.disabled = index === state.photos.length - 1;

  dom.motionGrid.querySelectorAll('[data-motion]').forEach((button) => {
    const active = button.dataset.motion === photo.motion;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  dom.fitGroup.querySelectorAll('[data-fit]').forEach((button) => {
    const active = button.dataset.fit === photo.fit;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  dom.fitNote.hidden = photo.fit !== 'contain';
}

function setSelectedDuration(value) {
  const photo = state.photos.find((entry) => entry.id === state.selectedId);
  if (!photo) return;
  photo.duration = clamp(value, 0.5, 20);
  state.defaultDuration = photo.duration;
  dom.durationNumber.value = photo.duration.toFixed(1);
  dom.durationRange.value = String(photo.duration);
  updateClipDuration(photo);
  const timeline = getTimeline();
  if (state.currentTime > timeline.total) state.currentTime = timeline.total;
  updatePhotoStats(timeline);
  updateTransitionNote();
  updateTransport();
  renderPreview();
}

function updateClipDuration(photo) {
  const card = dom.clips.querySelector(`[data-photo-id="${photo.id}"]`);
  if (!card) return;
  const index = state.photos.findIndex((entry) => entry.id === photo.id);
  card.style.setProperty('--dur', String(photo.duration));
  const duration = card.querySelector('.itv-clip-duration');
  if (duration) duration.textContent = `${photo.duration.toFixed(1)}s`;
  card.setAttribute(
    'aria-label',
    `Photo ${index + 1}: ${photo.name}, ${photo.duration.toFixed(1)} seconds, ${motionLabel(photo.motion)}`
  );
}

function applyDurationToAll() {
  const photo = state.photos.find((entry) => entry.id === state.selectedId);
  if (!photo) return;
  state.photos.forEach((entry) => {
    entry.duration = photo.duration;
  });
  state.defaultDuration = photo.duration;
  const timeline = getTimeline();
  if (state.currentTime > timeline.total) state.currentTime = timeline.total;
  renderTimeline();
  updateTransport();
  renderPreview();
  toast(`Every photo is now ${photo.duration.toFixed(1)} seconds.`, 'success');
}

function setSelectedMotion(motion) {
  const photo = state.photos.find((entry) => entry.id === state.selectedId);
  if (!photo) return;
  photo.motion = motion;
  state.defaultMotion = motion;
  updateInspector();
  renderTimeline();
  renderPreview();
}

function applyMotionToAll() {
  const photo = state.photos.find((entry) => entry.id === state.selectedId);
  if (!photo) return;
  state.photos.forEach((entry) => {
    entry.motion = photo.motion;
    entry.fit = photo.fit;
  });
  state.defaultMotion = photo.motion;
  state.defaultFit = photo.fit;
  renderTimeline();
  renderPreview();
  toast('Motion and framing applied to every photo.', 'success');
}

function setSelectedFit(fit) {
  const photo = state.photos.find((entry) => entry.id === state.selectedId);
  if (!photo) return;
  photo.fit = fit === 'contain' ? 'contain' : 'cover';
  state.defaultFit = photo.fit;
  updateInspector();
  renderPreview();
}

/* -------------------------------------------------------------------------
   Transitions
   ------------------------------------------------------------------------- */

function bindTransitionPanel() {
  dom.transitionRange.addEventListener('input', () => {
    dom.transitionDuration.value = Number(dom.transitionRange.value).toFixed(1);
    setTransitionDuration(Number(dom.transitionRange.value));
  });
  dom.transitionDuration.addEventListener('change', () => {
    setTransitionDuration(Number(dom.transitionDuration.value));
  });
}

function buildTransitionGrid() {
  const fragment = document.createDocumentFragment();
  TRANSITION_OPTIONS.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'itv-transition-option';
    button.dataset.transition = option.id;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<strong>${option.label}</strong><span>${option.hint}</span>`;
    button.addEventListener('click', () => setTransitionType(option.id));
    fragment.appendChild(button);
  });
  dom.transitionGrid.appendChild(fragment);
}

function setTransitionType(type) {
  state.transition.type = TRANSITION_OPTIONS.some((option) => option.id === type) ? type : 'crossfade';
  updateTransitionButtons();
  renderTimeline();
  renderPreview();
}

function setTransitionDuration(value) {
  state.transition.duration = clamp(value, 0, 2.5);
  dom.transitionDuration.value = state.transition.duration.toFixed(1);
  dom.transitionRange.value = String(state.transition.duration);
  const timeline = getTimeline();
  if (state.currentTime > timeline.total) state.currentTime = timeline.total;
  updatePhotoStats(timeline);
  updateTransitionNote();
  updateTransport();
  renderPreview();
}

function updateTransitionButtons() {
  dom.transitionGrid.querySelectorAll('[data-transition]').forEach((button) => {
    const active = button.dataset.transition === state.transition.type;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  dom.transitionDuration.value = state.transition.duration.toFixed(1);
  dom.transitionRange.value = String(state.transition.duration);
  updateTransitionNote();
}

function updateTransitionNote() {
  if (state.photos.length < 2) {
    dom.transitionNote.textContent = 'Add at least two photos to see a transition.';
    return;
  }
  const shortest = Math.min(...state.photos.map((photo) => photo.duration));
  const actual = Math.min(state.transition.duration, shortest / 2);
  dom.transitionNote.textContent = actual <= 0
    ? 'Set a duration above zero to blend the photos.'
    : `Each boundary uses up to ${actual.toFixed(1)} seconds of overlap. Very short photos get a shorter transition automatically.`;
}

/* -------------------------------------------------------------------------
   Music
   ------------------------------------------------------------------------- */

function bindMusicPanel() {
  document.querySelectorAll('[data-add-music]').forEach((button) => {
    button.addEventListener('click', () => dom.musicInput.click());
  });
  dom.musicInput.addEventListener('change', () => {
    const file = dom.musicInput.files && dom.musicInput.files[0];
    dom.musicInput.value = '';
    if (file) loadMusic(file);
  });

  dom.musicVolume.addEventListener('input', () => {
    if (!state.music) return;
    state.music.volume = clamp(Number(dom.musicVolume.value) / 100, 0, 1);
    dom.musicVolumeLabel.textContent = `${Math.round(state.music.volume * 100)}%`;
    updateAudioVolume();
  });
  dom.musicFadeIn.addEventListener('input', () => {
    if (!state.music) return;
    state.music.fadeIn = clamp(Number(dom.musicFadeIn.value), 0, 10);
  });
  dom.musicFadeOut.addEventListener('input', () => {
    if (!state.music) return;
    state.music.fadeOut = clamp(Number(dom.musicFadeOut.value), 0, 10);
  });
  dom.musicLoop.addEventListener('change', () => {
    if (!state.music) return;
    state.music.loop = dom.musicLoop.checked;
    dom.audio.loop = state.music.loop;
    if (state.playing) syncAudio(true);
  });
  dom.removeMusic.addEventListener('click', removeMusic);
  dom.replaceMusic.addEventListener('click', () => dom.musicInput.click());
}

async function loadMusic(file) {
  if (!isAudioFile(file)) {
    toast('Choose an audio file such as MP3, WAV, M4A, AAC, OGG or FLAC.', 'error');
    return;
  }
  if (file.size > MAX_AUDIO_BYTES) {
    toast('That audio file is over the 200 MB limit.', 'error');
    return;
  }

  updateStatus('Checking music…');
  const duration = await probeAudioDuration(file);
  const limitMessage = audioLimitMessage(file, duration);
  if (limitMessage) {
    updateStatus('Local project');
    toast(limitMessage, 'error');
    return;
  }

  updateStatus('Reading music…');
  try {
    const pcm = await decodeMusic(file);
    if (state.music && state.music.url) URL.revokeObjectURL(state.music.url);
    const url = URL.createObjectURL(file);
    state.music = {
      file,
      url,
      name: file.name || 'Music',
      duration: pcm.duration,
      volume: 0.8,
      fadeIn: 0.5,
      fadeOut: 1,
      loop: true,
      pcm
    };
    dom.audio.src = url;
    dom.audio.loop = true;
    dom.audio.load();
    updateMusicUI();
    updateStatus('Local project');
    toast(`Music added: ${state.music.name}.`, 'success');
  } catch (error) {
    updateStatus('Local project');
    toast('That audio file could not be decoded in this browser. Try MP3, WAV, M4A or OGG.', 'error');
  }
}

/* Read the track length without decoding it, so an over-long file can be
   rejected before it allocates a large PCM buffer. */
function probeAudioDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    let settled = false;
    let timer = 0;

    const finish = (value) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };

    timer = window.setTimeout(() => finish(null), 5000);
    audio.preload = 'metadata';
    audio.addEventListener(
      'loadedmetadata',
      () => {
        const value = Number(audio.duration);
        finish(Number.isFinite(value) && value > 0 ? value : null);
      },
      { once: true }
    );
    audio.addEventListener('error', () => finish(null), { once: true });
    audio.src = url;
    audio.load();
  });
}

function audioLimitMessage(file, duration) {
  if (duration && duration > MAX_AUDIO_SECONDS) {
    return `That track is ${formatTime(duration)} long. To keep music decoding within phone memory, keep tracks under ${formatTime(MAX_AUDIO_SECONDS)}. Trim it and try again.`;
  }

  if (!duration) {
    if (file.size > MAX_AUDIO_UNKNOWN_BYTES) {
      return `This browser could not read the track length, and the file is over ${formatBytes(MAX_AUDIO_UNKNOWN_BYTES)}. Choose a shorter track or convert it to MP3 or WAV first.`;
    }
    return '';
  }

  const decodedBytes = duration * AUDIO_RENDER_RATE * AUDIO_RENDER_CHANNELS * 4;
  if (decodedBytes > MAX_AUDIO_DECODED_BYTES) {
    return `That track would need about ${formatBytes(decodedBytes)} of decoded audio memory, which is too much for a phone. Trim it to about ${formatTime(MAX_AUDIO_SECONDS)} or less and try again.`;
  }

  return '';
}

async function decodeMusic(file) {
  let buffer = await file.arrayBuffer();
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error('Audio decoding is unavailable.');
  const probe = new AudioContextClass();
  let decoded;
  try {
    decoded = await probe.decodeAudioData(buffer);
  } finally {
    buffer = null;
    await probe.close?.();
  }

  const duration = Math.max(0.05, decoded.duration);
  const frames = Math.max(1, Math.ceil(duration * AUDIO_RENDER_RATE));
  const OfflineClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineClass) throw new Error('Offline audio rendering is unavailable.');

  const offline = new OfflineClass(AUDIO_RENDER_CHANNELS, frames, AUDIO_RENDER_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start(0);
  const rendered = await offline.startRendering();
  source.disconnect();
  source.buffer = null;

  /* Use the rendered channels directly. Copying them here doubles the peak
     memory needed for long tracks on phones. */
  const left = rendered.getChannelData(0);
  const right = rendered.numberOfChannels > 1
    ? rendered.getChannelData(1)
    : new Float32Array(left);

  return {
    left,
    right,
    sampleRate: AUDIO_RENDER_RATE,
    duration: rendered.duration || duration
  };
}

function removeMusic() {
  if (!state.music) return;
  dom.audio.pause();
  dom.audio.removeAttribute('src');
  dom.audio.load();
  if (state.music.url) URL.revokeObjectURL(state.music.url);
  state.music = null;
  updateMusicUI();
  toast('Music removed.');
}

function updateMusicUI() {
  const hasMusic = Boolean(state.music);
  dom.musicEmpty.hidden = hasMusic;
  dom.musicCard.hidden = !hasMusic;
  if (!hasMusic) return;

  dom.musicName.textContent = state.music.name;
  dom.musicMeta.textContent = `${formatTime(state.music.duration)} · ${state.music.loop ? 'loops to fit' : 'plays once'}`;
  dom.musicVolume.value = String(Math.round(state.music.volume * 100));
  dom.musicVolumeLabel.textContent = `${Math.round(state.music.volume * 100)}%`;
  dom.musicFadeIn.value = String(state.music.fadeIn);
  dom.musicFadeOut.value = String(state.music.fadeOut);
  dom.musicLoop.checked = state.music.loop;
}

/* -------------------------------------------------------------------------
   Panels and tabs
   ------------------------------------------------------------------------- */

function bindTabs() {
  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.addEventListener('click', () => openPanel(button.dataset.tab));
  });
  dom.sideClose.addEventListener('click', closePanel);
  dom.backdrop.addEventListener('click', closePanel);
}

function setTab(tab, options = {}) {
  state.tab = tab;
  document.querySelectorAll('[data-tab]').forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    if (button.getAttribute('role') === 'tab') {
      button.setAttribute('aria-selected', String(active));
    } else {
      button.setAttribute('aria-pressed', String(active));
    }
  });
  document.querySelectorAll('[data-panel-view]').forEach((view) => {
    view.hidden = view.dataset.panelView !== tab;
  });

  if (options.openMobile && isMobile()) {
    const alreadyOpen = dom.app.dataset.panelOpen === 'true';
    if (!alreadyOpen) {
      lastFocused = document.activeElement;
    }
    dom.app.dataset.panelOpen = 'true';
    dom.backdrop.hidden = false;
    document.body.classList.add('itv-sheet-open');
    if (!alreadyOpen) dom.sideClose.focus({ preventScroll: true });
  }
}

function openPanel(tab) {
  setTab(tab, { openMobile: true });
  if (tab === 'size') updateSizeUI();
  if (tab === 'motion') updateInspector();
}

function closePanel() {
  dom.app.dataset.panelOpen = 'false';
  dom.backdrop.hidden = true;
  document.body.classList.remove('itv-sheet-open');
  if (lastFocused && typeof lastFocused.focus === 'function') {
    lastFocused.focus({ preventScroll: true });
  }
}

function isMobile() {
  return window.matchMedia('(max-width: 900px)').matches;
}

/* -------------------------------------------------------------------------
   Size panel
   ------------------------------------------------------------------------- */

function bindSizePanel() {
  dom.customApply.addEventListener('click', () => {
    const width = Number(dom.customWidth.value);
    const height = Number(dom.customHeight.value);
    const error = validateCustomSize(width, height);
    dom.customError.hidden = !error;
    dom.customError.textContent = error || '';
    if (error) return;
    applySize('custom', width, height);
  });
}

/* -------------------------------------------------------------------------
   Drop targets
   ------------------------------------------------------------------------- */

function bindDropTargets() {
  const mark = (target, on) => target.classList.toggle('is-dragover', on);

  [dom.previewWrap, dom.photoDrop].forEach((target) => {
    ['dragenter', 'dragover'].forEach((type) => {
      target.addEventListener(type, (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        mark(target, true);
      });
    });
    ['dragleave', 'drop'].forEach((type) => {
      target.addEventListener(type, (event) => {
        if (type === 'dragleave' && target.contains(event.relatedTarget)) return;
        mark(target, false);
      });
    });
    target.addEventListener('drop', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      const files = [...event.dataTransfer.files];
      const images = files.filter(isImageFile);
      const audio = files.filter(isAudioFile);
      if (images.length) addPhotos(images);
      if (audio.length) loadMusic(audio[0]);
      if (!images.length && !audio.length) {
        toast('Drop photos or an audio file here.', 'error');
      }
    });
  });

  dom.musicDrop.addEventListener('dragover', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dom.musicDrop.classList.add('is-dragover');
  });
  dom.musicDrop.addEventListener('dragleave', () => dom.musicDrop.classList.remove('is-dragover'));
  dom.musicDrop.addEventListener('drop', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dom.musicDrop.classList.remove('is-dragover');
    const file = [...event.dataTransfer.files].find(isAudioFile);
    if (file) loadMusic(file);
    else toast('Drop an audio file here.', 'error');
  });

  window.addEventListener('dragover', (event) => {
    if (hasFiles(event)) event.preventDefault();
  });
  window.addEventListener('drop', (event) => {
    if (hasFiles(event)) event.preventDefault();
  });
}

function hasFiles(event) {
  return Boolean(event.dataTransfer && [...event.dataTransfer.types].includes('Files'));
}

/* -------------------------------------------------------------------------
   Export dialog
   ------------------------------------------------------------------------- */

function bindExport() {
  dom.exportOpen.addEventListener('click', openExport);
  dom.exportClose.addEventListener('click', closeExport);
  dom.exportModal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-export]')) closeExport();
  });
  dom.exportStart.addEventListener('click', startExport);
  dom.exportCancel.addEventListener('click', cancelExport);

  document.querySelectorAll('input[name="itv-format"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      updateExportStartState();
      refreshExportMessaging();
    });
  });
  dom.exportFps.addEventListener('change', updateExportWarning);
}

function openExport() {
  if (!state.photos.length) {
    toast('Add at least one photo before exporting.', 'error');
    return;
  }
  pausePlayback();
  lastFocused = document.activeElement;
  resetExportUI();
  dom.exportModal.hidden = false;
  document.body.classList.add('itv-modal-open');
  dom.exportClose.focus({ preventScroll: true });
  probeSupport();
}

function resetExportUI() {
  state.support = null;
  dom.exportError.hidden = true;
  dom.exportError.textContent = '';
  dom.exportResult.hidden = true;
  dom.exportProgress.hidden = true;
  dom.progressBar.style.width = '0%';
  dom.progressLabel.textContent = 'Preparing…';
  dom.exportCancel.hidden = true;
  dom.exportCancel.disabled = false;
  dom.exportClose.disabled = false;
  dom.exportStart.disabled = true;
  dom.exportStart.textContent = 'Checking browser…';
  dom.exportQuality.disabled = false;
  dom.exportFps.disabled = false;
  dom.exportWarning.hidden = true;

  refreshExportMessaging();

  document.querySelectorAll('input[name="itv-format"]').forEach((radio) => {
    radio.disabled = false;
    const label = radio.closest('.itv-format-option');
    label?.classList.remove('is-unsupported');
    const status = label?.querySelector('.itv-format-status');
    if (status) status.textContent = 'Checking…';
  });
  dom.exportSupport.textContent = 'Checking which encoders this browser provides…';
}

function probeSupport() {
  ensureWorker();
  if (!state.worker) {
    dom.exportSupport.textContent = 'This browser could not start the local encoder.';
    dom.exportStart.disabled = true;
    return;
  }
  state.probeId += 1;
  state.worker.postMessage({
    type: 'probe',
    id: state.probeId,
    width: state.width,
    height: state.height
  });
}

function updateSupport(message) {
  state.support = message;
  const formats = [
    { id: 'mp4', supported: message.mp4, codec: 'H.264 + AAC' },
    { id: 'webm', supported: message.webm, codec: 'VP9 + Opus' }
  ];

  formats.forEach((format) => {
    const radio = document.querySelector(`input[name="itv-format"][value="${format.id}"]`);
    if (!radio) return;
    const label = radio.closest('.itv-format-option');
    const status = label?.querySelector('.itv-format-status');
    const audioAvailable = Boolean(format.id === 'webm' ? message.webmAudio : message.mp4Audio);
    const audioCodec = format.id === 'webm' ? 'Opus' : 'AAC';
    radio.disabled = !format.supported;
    label?.classList.toggle('is-unsupported', !format.supported);
    if (status) {
      status.textContent = !format.supported
        ? 'Not available in this browser'
        : state.music && !audioAvailable
          ? `Video only · ${audioCodec} audio unavailable`
          : `Available · ${format.codec}`;
    }
  });

  const selected = document.querySelector('input[name="itv-format"]:checked');
  if ((!selected || selected.disabled) && message.mp4) {
    document.querySelector('input[name="itv-format"][value="mp4"]').checked = true;
  } else if ((!selected || selected.disabled) && message.webm) {
    document.querySelector('input[name="itv-format"][value="webm"]').checked = true;
  }

  if (!message.mp4 && !message.webm) {
    dom.exportSupport.textContent = 'This browser cannot encode either format at this size. Try a smaller canvas or a current Chrome or Edge build.';
    dom.exportError.hidden = false;
    dom.exportError.textContent = 'Video export is unavailable in this browser at this size.';
    dom.exportStart.disabled = true;
    dom.exportStart.textContent = 'Export unavailable';
    return;
  }

  refreshExportMessaging();
  updateExportStartState();
}

function formatAudioSupported(format = selectedFormat()) {
  if (!state.support) return null;
  return Boolean(format === 'webm' ? state.support.webmAudio : state.support.mp4Audio);
}

function exportSummaryText() {
  const timeline = getTimeline();
  let musicNote = ' · no music';
  if (state.music) {
    const audio = formatAudioSupported();
    musicNote = audio === null
      ? ' · music (checking this browser)'
      : audio ? ' · music will be included' : ' · music will be omitted';
  }
  return `${state.photos.length} ${state.photos.length === 1 ? 'photo' : 'photos'} · ` +
    `${state.width} × ${state.height} · ${formatTime(timeline.total)}${musicNote}`;
}

function updateExportSupportText() {
  if (!state.support) {
    dom.exportSupport.textContent = 'Checking which encoders this browser provides…';
    return;
  }
  const format = selectedFormat();
  const videoSupported = Boolean(format === 'webm' ? state.support.webm : state.support.mp4);
  const audioSupported = formatAudioSupported(format);
  const label = format === 'webm' ? 'WebM (VP9 + Opus)' : 'MP4 (H.264 + AAC)';
  let text = `${state.support.width} × ${state.support.height} · ${label} ${videoSupported ? 'available' : 'unavailable'}`;
  if (!state.music) {
    text += ' · no music track selected';
  } else if (audioSupported) {
    text += ' · music will be included';
  } else {
    text += ` · music will be omitted because this browser cannot encode ${format === 'webm' ? 'Opus' : 'AAC'} audio`;
  }
  dom.exportSupport.textContent = `${text}.`;
  if (state.music && audioSupported === false) {
    dom.exportSupport.textContent += ' Use current Chrome or Edge, or Safari 26 and later, to export music.';
  }
}

function updateExportWarning() {
  const timeline = getTimeline();
  const totalFrames = timeline.total * Number(dom.exportFps.value || 30);
  const messages = [];
  if (timeline.total > 180 || totalFrames > 9000) {
    messages.push('This is a long or high-frame-rate export. It can take several minutes and is limited by this device’s memory. Keep the tab open.');
  }
  if (state.music && state.support && formatAudioSupported(selectedFormat()) === false) {
    messages.push(`This browser can encode the video but not ${selectedFormat() === 'webm' ? 'Opus' : 'AAC'} audio, so the export will have no music track.`);
  }
  dom.exportWarning.hidden = messages.length === 0;
  dom.exportWarning.textContent = messages.join(' ');
}

function refreshExportMessaging() {
  dom.exportSummary.textContent = exportSummaryText();
  updateExportSupportText();
  updateExportWarning();
}

function updateExportStartState() {
  const selected = document.querySelector('input[name="itv-format"]:checked');
  const supported = state.support && selected
    ? Boolean(selected.value === 'webm' ? state.support.webm : state.support.mp4)
    : false;
  dom.exportStart.disabled = state.exporting || !supported;
  if (!state.exporting) {
    dom.exportStart.textContent = supported ? 'Export video' : 'Checking browser…';
  }
}

function selectedFormat() {
  const selected = document.querySelector('input[name="itv-format"]:checked');
  return selected ? selected.value : 'mp4';
}

function startExport() {
  if (state.exporting) return;
  const format = selectedFormat();
  if (state.support && !(format === 'webm' ? state.support.webm : state.support.mp4)) {
    dom.exportError.hidden = false;
    dom.exportError.textContent = 'That format is not available at this size in this browser. Choose the other format.';
    return;
  }

  const payload = buildExportPayload(format);
  ensureWorker();
  if (!state.worker) {
    dom.exportError.hidden = false;
    dom.exportError.textContent = 'The local export worker could not start. Try reloading the page.';
    return;
  }

  state.exporting = true;
  state.exportId += 1;
  const id = state.exportId;

  dom.exportError.hidden = true;
  dom.exportResult.hidden = true;
  dom.exportProgress.hidden = false;
  dom.progressBar.style.width = '0%';
  dom.progressLabel.textContent = 'Preparing photos…';
  dom.exportStart.disabled = true;
  dom.exportStart.textContent = 'Exporting…';
  dom.exportCancel.hidden = false;
  dom.exportCancel.disabled = false;
  dom.exportClose.disabled = true;
  dom.exportQuality.disabled = true;
  dom.exportFps.disabled = true;
  document.querySelectorAll('input[name="itv-format"]').forEach((radio) => {
    radio.disabled = true;
  });

  state.worker.postMessage(
    {
      type: 'export',
      id,
      project: payload.project,
      media: payload.media,
      music: payload.music,
      options: payload.options
    },
    payload.transfer
  );
}

function buildExportPayload(format) {
  const project = {
    width: state.width,
    height: state.height,
    photos: state.photos.map((photo) => ({
      id: photo.id,
      duration: photo.duration,
      motion: photo.motion,
      fit: photo.fit
    })),
    transition: { ...state.transition }
  };

  const media = state.photos.map((photo) => ({ id: photo.id, file: photo.file }));
  let music = null;
  const transfer = [];

  if (state.music && state.music.pcm) {
    const left = state.music.pcm.left.slice();
    const right = state.music.pcm.right.slice();
    music = {
      left,
      right,
      sampleRate: state.music.pcm.sampleRate || AUDIO_RENDER_RATE,
      duration: state.music.duration,
      volume: state.music.volume,
      fadeIn: state.music.fadeIn,
      fadeOut: state.music.fadeOut,
      loop: state.music.loop
    };
    transfer.push(left.buffer, right.buffer);
  }

  return {
    project,
    media,
    music,
    transfer,
    options: {
      format,
      quality: dom.exportQuality.value,
      fps: Number(dom.exportFps.value) || 30,
      width: state.width,
      height: state.height
    }
  };
}

function ensureWorker() {
  if (state.worker) return;
  try {
    state.worker = new Worker(new URL('./export-worker.js', import.meta.url), { type: 'module' });
    state.worker.onmessage = onWorkerMessage;
    state.worker.onerror = (event) => {
      state.worker = null;
      if (state.exporting) {
        finishExportError({
          message: event.message || 'The local export worker stopped unexpectedly.',
          canceled: false
        });
      }
    };
  } catch (error) {
    state.worker = null;
  }
}

function onWorkerMessage(event) {
  const message = event.data || {};

  if (message.type === 'support' && message.id === state.probeId) {
    updateSupport(message);
    return;
  }
  if (message.type === 'probe-error') {
    dom.exportSupport.textContent = 'The encoder check failed.';
    dom.exportError.hidden = false;
    dom.exportError.textContent = message.message || 'The browser could not check encoder support.';
    dom.exportStart.disabled = false;
    dom.exportStart.textContent = 'Try export';
    return;
  }
  if (message.type === 'progress' && message.id === state.exportId) {
    const percent = Math.round(clamp(message.progress, 0, 1) * 100);
    dom.progressBar.style.width = `${percent}%`;
    dom.progressLabel.textContent = `${phaseLabel(message.phase)} · ${percent}%`;
    return;
  }
  if (message.type === 'done' && message.id === state.exportId) {
    finishExportSuccess(message);
    return;
  }
  if (message.type === 'error' && message.id === state.exportId) {
    finishExportError(message);
  }
}

function phaseLabel(phase) {
  switch (phase) {
    case 'prepare': return 'Preparing photos';
    case 'video': return 'Rendering frames';
    case 'audio': return 'Mixing music';
    case 'finalize': return 'Finishing file';
    default: return 'Exporting';
  }
}

function finishExportSuccess(message) {
  state.exporting = false;
  dom.exportStart.disabled = false;
  dom.exportStart.textContent = 'Export again';
  dom.exportCancel.hidden = true;
  dom.exportClose.disabled = false;
  dom.exportQuality.disabled = false;
  dom.exportFps.disabled = false;
  document.querySelectorAll('input[name="itv-format"]').forEach((radio) => {
    radio.disabled = false;
  });
  dom.exportProgress.hidden = true;

  if (state.downloadUrl) URL.revokeObjectURL(state.downloadUrl);
  const blob = new Blob([message.buffer], {
    type: message.meta.format === 'webm' ? 'video/webm' : 'video/mp4'
  });
  state.downloadUrl = URL.createObjectURL(blob);
  const extension = message.meta.format === 'webm' ? 'webm' : 'mp4';
  dom.download.href = state.downloadUrl;
  dom.download.download = `${slugify(dom.projectName.value || 'photo-video')}.${extension}`;
  dom.download.textContent = `Download ${extension.toUpperCase()} video`;
  dom.exportMeta.textContent =
    `${message.meta.width} × ${message.meta.height} · ` +
    `${formatTime(message.meta.duration)} · ${formatBytes(message.meta.size)}` +
    (message.meta.audioIncluded
      ? ' · music included'
      : state.music ? ' · music omitted (no audio track)' : ' · no audio track');
  dom.exportResult.hidden = false;

  if (message.meta.warning) {
    dom.exportWarning.hidden = false;
    dom.exportWarning.textContent = message.meta.warning;
  }
  toast(`Your ${extension.toUpperCase()} video is ready to download.`, 'success');
}

function finishExportError(message) {
  state.exporting = false;
  dom.exportStart.disabled = false;
  dom.exportStart.textContent = 'Try again';
  dom.exportCancel.hidden = true;
  dom.exportClose.disabled = false;
  dom.exportQuality.disabled = false;
  dom.exportFps.disabled = false;
  dom.exportProgress.hidden = true;
  document.querySelectorAll('input[name="itv-format"]').forEach((radio) => {
    radio.disabled = false;
  });
  dom.exportError.hidden = false;
  dom.exportError.textContent = message.canceled
    ? 'Export canceled. Your photos and settings are unchanged.'
    : message.message || 'The export failed. Try a smaller size or the other format.';
}

function cancelExport() {
  if (!state.exporting || !state.worker) return;
  dom.exportCancel.disabled = true;
  dom.progressLabel.textContent = 'Canceling…';
  state.worker.postMessage({ type: 'cancel', id: state.exportId });
}

function closeExport() {
  if (state.exporting) return;
  dom.exportModal.hidden = true;
  document.body.classList.remove('itv-modal-open');
  if (state.downloadUrl) {
    URL.revokeObjectURL(state.downloadUrl);
    state.downloadUrl = '';
  }
  if (lastFocused && typeof lastFocused.focus === 'function') {
    lastFocused.focus({ preventScroll: true });
  }
}

/* -------------------------------------------------------------------------
   Keyboard, status, helpers and debug API
   ------------------------------------------------------------------------- */

function bindKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!dom.exportModal.hidden) {
        closeExport();
        return;
      }
      if (dom.app.dataset.panelOpen === 'true') {
        closePanel();
        return;
      }
    }

    const target = event.target;
    if (target && target.matches('input, textarea, select, [contenteditable="true"]')) return;
    if (!state.started) return;

    if (event.code === 'Space') {
      event.preventDefault();
      togglePlay();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      seekTo(state.currentTime - (event.shiftKey ? 5 : 1), { keepPlaying: true });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      seekTo(state.currentTime + (event.shiftKey ? 5 : 1), { keepPlaying: true });
    }
  });
}

function bindWindow() {
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    if (state.downloadUrl) URL.revokeObjectURL(state.downloadUrl);
    if (state.music && state.music.url) URL.revokeObjectURL(state.music.url);
    state.photos.forEach((photo) => {
      try {
        photo.bitmap.close();
      } catch (error) {
        /* Already closed. */
      }
    });
    state.worker?.terminate();
  });

  window.addEventListener('resize', () => {
    if (!isMobile() && dom.app.dataset.panelOpen === 'true') closePanel();
  });
}

function updateStatus(text) {
  dom.status.textContent = text;
  if (text !== 'Local project') {
    window.clearTimeout(updateStatus.timer);
    updateStatus.timer = window.setTimeout(() => {
      dom.status.textContent = 'Local project';
    }, 2600);
  }
}

function toast(message, type = 'info') {
  if (!dom.toasts) return;
  const visible = dom.toasts.querySelector(`.itv-toast[data-message="${CSS.escape(message)}"][data-type="${type}"]`);
  if (visible) {
    window.clearTimeout(Number(visible.dataset.timer));
    visible.dataset.timer = String(scheduleToastHide(visible, type));
    return;
  }
  while (dom.toasts.children.length >= 3) dom.toasts.firstElementChild.remove();

  const item = document.createElement('div');
  item.className = `itv-toast itv-toast-${type}`;
  item.dataset.message = message;
  item.dataset.type = type;
  item.textContent = message;
  dom.toasts.appendChild(item);
  window.setTimeout(() => item.classList.add('is-visible'), 20);
  item.dataset.timer = String(scheduleToastHide(item, type));
}

function scheduleToastHide(item, type) {
  return window.setTimeout(() => {
    item.classList.remove('is-visible');
    window.setTimeout(() => item.remove(), 240);
  }, type === 'error' ? 6200 : 4200);
}

function motionLabel(id) {
  return MOTION_OPTIONS.find((option) => option.id === id)?.label || 'Still';
}

function transitionLabel(id) {
  return TRANSITION_OPTIONS.find((option) => option.id === id)?.label || 'Crossfade';
}

function formatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value <= 0) return '0 KB';
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function slugify(value) {
  return String(value || 'photo-video')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'photo-video';
}

function exposeDebugApi() {
  window.__imageToVideo = {
    getState() {
      const timeline = getTimeline();
      return {
        started: state.started,
        presetId: state.presetId,
        width: state.width,
        height: state.height,
        photoCount: state.photos.length,
        photos: state.photos.map((photo, index) => ({
          index,
          id: photo.id,
          name: photo.name,
          width: photo.width,
          height: photo.height,
          duration: photo.duration,
          motion: photo.motion,
          fit: photo.fit
        })),
        selectedId: state.selectedId,
        totalDuration: timeline.total,
        segments: timeline.segments.map((segment) => ({
          index: segment.index,
          id: segment.photo.id,
          start: segment.start,
          duration: segment.duration,
          transition: segment.transition
        })),
        transition: { ...state.transition },
        music: state.music
          ? {
              name: state.music.name,
              duration: state.music.duration,
              volume: state.music.volume,
              fadeIn: state.music.fadeIn,
              fadeOut: state.music.fadeOut,
              loop: state.music.loop
            }
          : null,
        currentTime: state.currentTime,
        playing: state.playing,
        tab: state.tab,
        support: state.support,
        exporting: state.exporting
      };
    },
    selectPreset: choosePreset,
    setSize: (width, height) => applySize('custom', width, height),
    seek: (time) => seekTo(time),
    play: startPlayback,
    pause: pausePlayback,
    selectPhoto: (id) => selectPhoto(id),
    movePhoto: (from, to) => movePhoto(from, to),
    openPanel,
    openExport
  };
}

init();
