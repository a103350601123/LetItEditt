/* Animated Text Generator — editor controller.
 *
 * The page is a real editing surface, not a demo: every panel writes into the
 * same serialisable project object that the renderer, autosave, JSON export and
 * animation exporter use. Canvas rendering stays in render.js; this module owns
 * selection, history, panels, dialogs, media and the export workflow.
 */

import { PRESETS, PRESET_GROUPS, PRESET_MAP } from './presets.js';
import { TEMPLATES, TEMPLATE_MAP } from './templates.js';
import { GOOGLE_FONTS, SYSTEM_FONTS, FONT_CATEGORIES } from './fonts-data.js';
import {
  allFonts,
  fontInfo,
  fontCategoryLabel,
  ensureFont,
  loadGoogleFont,
  fontStatus,
  registerCustomFont,
  recentFonts,
  rememberFont,
  closestWeight
} from './fonts.js';
import {
  createDefaultProject,
  createLayer,
  defaultStyle,
  defaultAnimation,
  renderFrame,
  layoutLayer,
  renderProject,
  bumpFontEpoch
} from './render.js';
import { EASINGS } from './anim.js';
import {
  sanitizeProject,
  cloneProject,
  parseProjectJson,
  projectToJson,
  saveAutosave,
  loadAutosave,
  clearAutosave,
  listProjects,
  getProject,
  saveProject,
  deleteProject
} from './projects.js';
import {
  exportGif,
  exportPng,
  exportSvg,
  exportPngSequence,
  exportVideo,
  prepareExportFrame,
  videoSupport,
  probeVideoSupport,
  downloadBlob,
  safeName,
  formatBytes,
  estimateBytes,
  ExportCancelled
} from './export.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const ANIMATION_KEYS = [
  'entrance',
  'exit',
  'unit',
  'duration',
  'delay',
  'stagger',
  'easing',
  'direction',
  'distance',
  'fromScale',
  'toScale',
  'rotate',
  'blur',
  'glow',
  'bounce',
  'loop',
  'repeat',
  'hold',
  'reverse',
  'axis',
  'scramble',
  'cursor'
];

const STYLE_KEYS = [
  'font',
  'weight',
  'size',
  'letterSpacing',
  'lineHeight',
  'align',
  'uppercase',
  'italic',
  'color',
  'gradient',
  'stroke',
  'shadow',
  'glow',
  'background',
  'strokeOnly'
];

const LAYER_KEYS = ['x', 'y', 'width', 'rotation', 'opacity', 'name'];

const SIZE_PRESETS = [
  { id: 'youtube', label: 'YouTube · 16:9', width: 1280, height: 720 },
  { id: 'shorts', label: 'YouTube Shorts · 9:16', width: 1080, height: 1920 },
  { id: 'instagram-square', label: 'Instagram Post · 1:1', width: 1080, height: 1080 },
  { id: 'instagram-portrait', label: 'Instagram Portrait · 4:5', width: 1080, height: 1350 },
  { id: 'story', label: 'Story / Reels / TikTok · 9:16', width: 1080, height: 1920 },
  { id: 'classic', label: 'Classic · 4:3', width: 1024, height: 768 },
  { id: 'presentation', label: 'Presentation · 16:9', width: 1920, height: 1080 },
  { id: 'facebook', label: 'Facebook Link · 1.91:1', width: 1200, height: 630 },
  { id: 'x-post', label: 'X / Twitter · 16:9', width: 1600, height: 900 },
  { id: 'linkedin', label: 'LinkedIn Link · 1.91:1', width: 1200, height: 627 },
  { id: 'custom', label: 'Custom size', width: 0, height: 0 }
];

const EFFECTS = [
  {
    id: 'neon',
    name: 'Neon Sign',
    note: 'Cyan glow, thin outline',
    preset: 'neon-glow',
    style: { color: '#ecfeff', glow: { blur: 30, color: '#22d3ee' }, stroke: { width: 1, color: '#a5f3fc' } },
    background: '#03131c',
    swatch: 'linear-gradient(135deg,#03131c,#22d3ee)'
  },
  {
    id: 'gold',
    name: 'Gold Foil',
    note: 'Warm metallic gradient',
    preset: 'golden-reveal',
    style: {
      gradient: { enabled: true, from: '#fff3c4', via: '#f5c542', to: '#a16207', angle: 100 },
      stroke: { width: 1, color: '#fde68a' }
    },
    background: '#0f0d08',
    swatch: 'linear-gradient(135deg,#0f0d08,#f5c542)'
  },
  {
    id: 'chrome',
    name: 'Chrome',
    note: 'Cool metal with shine',
    preset: 'chrome-reveal',
    style: {
      gradient: { enabled: true, from: '#f8fafc', via: '#94a3b8', to: '#e2e8f0', angle: 100 },
      stroke: { width: 1, color: '#e2e8f0' }
    },
    background: '#0b1220',
    swatch: 'linear-gradient(135deg,#0b1220,#e2e8f0)'
  },
  {
    id: 'outline',
    name: 'Outline Only',
    note: 'Hollow display type',
    preset: 'neon-outline',
    style: { color: '#f8fafc', stroke: { width: 4, color: '#f8fafc' }, strokeOnly: true },
    background: '#111827',
    swatch: 'linear-gradient(135deg,#111827,#f8fafc)'
  },
  {
    id: 'badge',
    name: 'Glass Badge',
    note: 'Padded text plate',
    preset: 'minimal-logo-reveal',
    style: {
      color: '#0f172a',
      background: { enabled: true, color: 'rgba(255,255,255,.9)', radius: 22, padding: 26 },
      shadow: { blur: 28, color: 'rgba(15,23,42,.35)', x: 0, y: 12 }
    },
    background: '#dbeafe',
    swatch: 'linear-gradient(135deg,#dbeafe,#ffffff)'
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    note: 'Wide tracking and shadow',
    preset: 'cinematic-title',
    style: {
      color: '#f5f5f4',
      letterSpacing: 8,
      shadow: { blur: 30, color: 'rgba(0,0,0,.8)', x: 0, y: 12 }
    },
    background: '#080808',
    swatch: 'linear-gradient(135deg,#080808,#57534e)'
  },
  {
    id: 'candy',
    name: 'Candy Gradient',
    note: 'Playful three-stop fill',
    preset: 'kinetic-pop',
    style: {
      gradient: { enabled: true, from: '#fef08a', via: '#fb7185', to: '#818cf8', angle: 90 },
      stroke: { width: 2, color: '#ffffff' }
    },
    background: '#170b2e',
    swatch: 'linear-gradient(135deg,#fef08a,#fb7185,#818cf8)'
  },
  {
    id: 'paper',
    name: 'Editorial Paper',
    note: 'Ink on warm stock',
    preset: 'quote-reveal',
    style: { color: '#1f2937', shadow: { blur: 0, color: 'rgba(31,41,55,.18)', x: 3, y: 4 } },
    background: '#f6efe4',
    swatch: 'linear-gradient(135deg,#f6efe4,#1f2937)'
  }
];

const EXPORT_FORMATS = [
  { id: 'gif', label: 'GIF', note: 'Animated, loops forever, 256 colours.', kind: 'animation' },
  { id: 'webm', label: 'WebM', note: 'VP9 video encoded frame by frame in this tab.', kind: 'animation' },
  { id: 'mp4', label: 'MP4', note: 'Only when this browser can encode H.264.', kind: 'animation' },
  { id: 'transparent-webm', label: 'Transparent WebM', note: 'Only offered when alpha can be guaranteed.', kind: 'animation' },
  { id: 'png', label: 'PNG', note: 'One frame at the playhead. Keeps transparency.', kind: 'still' },
  { id: 'svg', label: 'SVG', note: 'One frame with real vector text.', kind: 'still' },
  { id: 'zip', label: 'PNG sequence ZIP', note: 'Every frame as a numbered PNG.', kind: 'sequence' }
];

const PRIMITIVES = [...new Set(PRESETS.map((preset) => preset.entrance))]
  .filter((value) => typeof value === 'string')
  .sort();

const reducedMotionQuery =
  typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

const app = $('[data-app]');

const state = {
  project: null,
  playhead: 0,
  /* True while the canvas is showing the decorative poster frame instead of
     a playhead the user chose. The first Play starts at zero so the preview
     begins on the same frame as an exported animation. */
  posterFrame: false,
  playing: false,
  /* Preview looping is on by default. The Loop button can still turn it off
     for a single pass without changing any exported file. */
  loopPreview: true,
  zoom: 'fit',
  guides: true,
  leftTab: 'text',
  rightTab: 'style',
  mobilePanel: 'text',
  media: { bgImage: null, bgVideo: null, bgImageUrl: '', bgVideoUrl: '' },
  history: [],
  future: [],
  lastHistoryKey: '',
  lastHistoryAt: 0,
  autosaveTimer: 0,
  renderQueued: false,
  lastFrameTs: 0,
  lastRenderedAt: 0,
  fontQuery: '',
  fontCategory: 'all',
  fontSort: 'az',
  fontPreview: '',
  presetQuery: '',
  templateQuery: '',
  reducedMotion: reducedMotionQuery.matches,
  export: {
    format: 'gif',
    width: '480',
    fps: 12,
    duration: 4,
    transparent: false,
    busy: false,
    signal: null,
    lastBlob: null,
    lastName: '',
    lastUrl: '',
    error: ''
  },
  dialogs: { export: false, projects: false, shortcuts: false }
};

let dom = {};
let renderRaf = 0;
let playRaf = 0;
let fontObserver = null;
let presetObserver = null;
let templateObserver = null;
let resizeObserver = null;
let autosaveStatusTimer = 0;

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function boot() {
  if (!app) return;
  dom = collectDom();

  const restored = loadAutosave();
  state.project = restored ? sanitizeProject(restored) : createDefaultProject();
  if (!state.project.id) state.project.id = '';
  /* Open on a poster frame rather than the empty first frame, so the canvas
     shows the design immediately. Pressing Play still starts from zero. */
  state.playhead = Math.min(1.4, state.project.duration);
  state.posterFrame = true;
  ensureSelection();
  if (dom.reducedNote) dom.reducedNote.hidden = !state.reducedMotion;

  bindGlobalEvents();
  populateStaticSelects();
  renderLayerList();
  renderFonts();
  renderPresets();
  renderTemplates();
  renderEffects();
  renderTimeline();
  syncControls();
  fitCanvas();
  renderNow();
  ensureProjectFonts();
  updateAutosaveStatus(restored ? 'Restored your last local session' : 'Ready · autosave on');
  setStatus(
    restored
      ? 'Your last project was restored from this browser. Nothing was uploaded.'
      : 'Editor ready. Everything runs in this browser tab.'
  );
  updateMobilePanel();
  if (window.ResizeObserver && dom.stageViewport) {
    resizeObserver = new ResizeObserver(() => fitCanvas());
    resizeObserver.observe(dom.stageViewport);
  }
  window.addEventListener('resize', fitCanvas, { passive: true });
}

function collectDom() {
  return {
    canvas: $('[data-canvas]', app),
    shell: $('[data-canvas-shell]', app),
    stageViewport: $('[data-stage-viewport]', app),
    guides: $('[data-guides]', app),
    stageSize: $('[data-stage-size]', app),
    stageSelection: $('[data-stage-selection]', app),
    status: $('[data-status]', app),
    toast: $('[data-toast]', app),
    autosave: $('[data-autosave]', app),
    projectName: $('[data-project-name]', app),
    layerList: $('[data-layer-list]', app),
    layerText: $('[data-layer-text]', app),
    layerName: $('[data-layer-name]', app),
    fontSelect: $('[data-font-select]', app),
    weightSelect: $('[data-weight-select]', app),
    presetSelect: $('[data-preset-select]', app),
    entranceSelect: $('[data-entrance-select]', app),
    exitSelect: $('[data-exit-select]', app),
    easingSelect: $('[data-easing-select]', app),
    sizePreset: $('[data-size-preset]', app),
    fontList: $('[data-font-list]', app),
    fontCount: $('[data-font-count]', app),
    fontSearch: $('[data-font-search]', app),
    fontCategory: $('[data-font-category]', app),
    fontSort: $('[data-font-sort]', app),
    fontPreview: $('[data-font-preview]', app),
    presetList: $('[data-preset-list]', app),
    presetSearch: $('[data-preset-search]', app),
    presetCount: $('[data-preset-count]', app),
    templateList: $('[data-template-list]', app),
    templateSearch: $('[data-template-search]', app),
    templateCount: $('[data-template-count]', app),
    effectList: $('[data-effect-list]', app),
    timelineTracks: $('[data-timeline-tracks]', app),
    playhead: $('[data-playhead]', app),
    timeLabel: $('[data-time-label]', app),
    playButton: $('[data-play]', app),
    loopButton: $('[data-loop]', app),
    mobilePlay: $('[data-mobile-play]', app),
    mobileLoop: $('[data-mobile-loop]', app),
    mobileUndo: $('[data-mobile-undo]', app),
    mobileRedo: $('[data-mobile-redo]', app),
    undoButton: $('[data-undo]', app),
    redoButton: $('[data-redo]', app),
    mobileSwitcher: $('[data-mobile-switcher]', app),
    leftSidebar: $('[data-sidebar-left]', app),
    rightSidebar: $('[data-sidebar-right]', app),
    exportModal: $('[data-export-modal]'),
    projectModal: $('[data-project-modal]'),
    shortcutsModal: $('[data-shortcuts-modal]'),
    exportFormats: $('[data-export-formats]'),
    exportWidth: $('[data-export-width]'),
    exportFps: $('[data-export-fps]'),
    exportDuration: $('[data-export-duration]'),
    exportTransparent: $('[data-export-transparent]'),
    exportEstimate: $('[data-export-estimate]'),
    exportNote: $('[data-export-note]'),
    exportProgress: $('[data-export-progress]'),
    exportProgressBar: $('[data-export-progress-bar]'),
    exportProgressText: $('[data-export-progress-text]'),
    exportButton: $('[data-export-start]'),
    exportCancel: $('[data-export-cancel]'),
    exportDownload: $('[data-export-download]'),
    exportError: $('[data-export-error]'),
    exportTitle: $('[data-export-title]'),
    projectList: $('[data-project-list]'),
    projectImport: $('[data-project-import]'),
    bgImageInput: $('[data-bg-image-input]', app),
    bgVideoInput: $('[data-bg-video-input]', app),
    bgImageName: $('[data-bg-image-name]', app),
    bgVideoName: $('[data-bg-video-name]', app),
    customFontInput: $('[data-custom-font]', app),
    fontPreviewInput: $('[data-font-preview]', app),
    sizeLabel: $('[data-size-label]', app),
    mediaNote: $('[data-media-note]', app),
    reducedNote: $('[data-reduced-note]', app)
  };
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function currentLayer() {
  if (!state.project) return null;
  return (
    state.project.layers.find((layer) => layer.id === state.project.selectedId) ||
    state.project.layers[0] ||
    null
  );
}

function ensureSelection() {
  if (!state.project.layers.length) {
    const layer = createLayer('YOUR TEXT');
    state.project.layers.push(layer);
  }
  if (!state.project.layers.some((layer) => layer.id === state.project.selectedId)) {
    state.project.selectedId = state.project.layers[0].id;
  }
}

function getPath(object, path) {
  return path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), object);
}

function setPath(object, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  let target = object;
  for (const key of keys) {
    if (target[key] == null || typeof target[key] !== 'object') target[key] = {};
    target = target[key];
  }
  target[last] = value;
}

function clamp(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
  });
}

function labelForPrimitive(id) {
  if (!id) return 'None';
  const special = {
    fade: 'Fade',
    slide: 'Slide',
    zoom: 'Zoom',
    smooth: 'Smooth',
    blur: 'Blur',
    float: 'Float',
    scale: 'Scale',
    rise: 'Rise',
    type: 'Type on',
    stagger: 'Stagger',
    reveal: 'Reveal',
    pop: 'Pop',
    bounce: 'Bounce',
    elastic: 'Elastic',
    roll: 'Roll',
    flip: 'Flip',
    wave: 'Wave',
    cascade: 'Cascade',
    glitch: 'Glitch',
    rgb: 'RGB split',
    pixel: 'Pixel',
    decode: 'Decode',
    scanline: 'Scanline',
    flicker: 'Flicker',
    distort: 'Distort',
    neon: 'Neon',
    sweep: 'Sweep',
    shine: 'Shine',
    gold: 'Gold',
    glowPulse: 'Glow pulse',
    laser: 'Laser',
    sparkle: 'Sparkle',
    flash: 'Flash',
    flip3d: '3D flip',
    perspective: 'Perspective',
    rotateZ: 'Rotate Z',
    depth: 'Depth',
    layered: 'Layered',
    extrude: 'Extrude',
    float3d: 'Float 3D',
    bounce3d: 'Bounce 3D',
    tilt: 'Tilt',
    slam: 'Slam',
    punch: 'Punch',
    shake: 'Shake',
    wiggle: 'Wiggle',
    swing: 'Swing',
    rubber: 'Rubber band',
    spin: 'Spin',
    spiral: 'Spiral',
    liquid: 'Liquid',
    path: 'Path',
    morph: 'Morph',
    ribbon: 'Ribbon',
    stretch: 'Stretch',
    floatLetters: 'Floating letters',
    cinematic: 'Cinematic',
    caption: 'Caption',
    lowerThird: 'Lower third',
    quote: 'Quote',
    logo: 'Logo',
    countdown: 'Countdown',
    subscribe: 'Subscribe',
    handwriting: 'Handwriting',
    brush: 'Brush',
    wipe: 'Wipe',
    circle: 'Circle',
    mask: 'Mask'
  };
  return special[id] || id.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

function unitCountFor(layer) {
  const text = layer.style.uppercase ? layer.text.toUpperCase() : layer.text;
  if (layer.animation.unit === 'char') return Math.max(1, text.replace(/\s/g, '').length);
  if (layer.animation.unit === 'word') return Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
  if (layer.animation.unit === 'line') return Math.max(1, text.split('\n').length);
  return 1;
}

function layerPreview(layer) {
  const text = String(layer.text || '').replace(/\s+/g, ' ').trim();
  return text.length > 34 ? text.slice(0, 34) + '…' : text || 'Empty text';
}

function setStatus(message, tone = 'info') {
  if (!dom.status) return;
  dom.status.textContent = message;
  dom.status.dataset.tone = tone;
}

function toast(message, tone = 'info') {
  if (!dom.toast) return;
  dom.toast.textContent = message;
  dom.toast.dataset.tone = tone;
  dom.toast.hidden = false;
  window.clearTimeout(toast._timer);
  toast._timer = window.setTimeout(() => {
    dom.toast.hidden = true;
  }, 4200);
}

/* ------------------------------------------------------------------ */
/* History and change pipeline                                         */
/* ------------------------------------------------------------------ */

function pushHistory(key, force = false) {
  const now = Date.now();
  if (!force && key === state.lastHistoryKey && now - state.lastHistoryAt < 900) return;
  state.history.push(JSON.stringify(state.project));
  if (state.history.length > 80) state.history.shift();
  state.future.length = 0;
  state.lastHistoryKey = key;
  state.lastHistoryAt = now;
  updateHistoryButtons();
}

function undo() {
  if (!state.history.length) {
    toast('Nothing left to undo.', 'info');
    return;
  }
  state.future.push(JSON.stringify(state.project));
  state.project = sanitizeProject(JSON.parse(state.history.pop()));
  ensureSelection();
  state.playhead = Math.min(state.playhead, state.project.duration);
  state.lastHistoryKey = '';
  afterChange({ structure: true, fit: true });
  updateHistoryButtons();
  toast('Undone.', 'info');
}

function redo() {
  if (!state.future.length) {
    toast('Nothing left to redo.', 'info');
    return;
  }
  state.history.push(JSON.stringify(state.project));
  state.project = sanitizeProject(JSON.parse(state.future.pop()));
  ensureSelection();
  state.playhead = Math.min(state.playhead, state.project.duration);
  state.lastHistoryKey = '';
  afterChange({ structure: true, fit: true });
  updateHistoryButtons();
  toast('Redone.', 'info');
}

function updateHistoryButtons() {
  if (dom.undoButton) dom.undoButton.disabled = state.history.length === 0;
  if (dom.redoButton) dom.redoButton.disabled = state.future.length === 0;
  if (dom.mobileUndo) dom.mobileUndo.disabled = state.history.length === 0;
  if (dom.mobileRedo) dom.mobileRedo.disabled = state.future.length === 0;
}

function afterChange(options = {}) {
  ensureSelection();
  if (options.structure) renderLayerList();
  syncControls();
  renderTimeline();
  if (options.fit) fitCanvas();
  scheduleRender();
  scheduleAutosave();
  updateMobilePanel();
}

function scheduleRender() {
  if (state.renderQueued) return;
  state.renderQueued = true;
  renderRaf = requestAnimationFrame(() => {
    state.renderQueued = false;
    renderNow();
  });
}

function scheduleAutosave() {
  window.clearTimeout(state.autosaveTimer);
  state.autosaveTimer = window.setTimeout(() => {
    const saved = saveAutosave(state.project);
    updateAutosaveStatus(saved ? 'Autosaved in this browser' : 'Autosave unavailable in this browser');
  }, 650);
}

function updateAutosaveStatus(message) {
  if (!dom.autosave) return;
  dom.autosave.textContent = message;
  dom.autosave.dataset.tone = /unavailable|full/i.test(message) ? 'warn' : 'ok';
  window.clearTimeout(autosaveStatusTimer);
  autosaveStatusTimer = window.setTimeout(() => {
    if (dom.autosave) dom.autosave.textContent = 'Autosave on · local only';
  }, 6000);
}

/* ------------------------------------------------------------------ */
/* Rendering the canvas and timeline                                   */
/* ------------------------------------------------------------------ */

function renderNow() {
  if (!dom.canvas || !state.project) return;
  const canvas = dom.canvas;
  if (canvas.width !== state.project.width || canvas.height !== state.project.height) {
    canvas.width = state.project.width;
    canvas.height = state.project.height;
    fitCanvas();
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  renderProject(ctx, state.project, state.playhead, { media: state.media });
  dom.canvas.dataset.transparent = state.project.background.type === 'transparent' ? 'true' : 'false';
  updateTimelineLabels();
  syncBackgroundVideo();
}

function fitCanvas() {
  if (!dom.stageViewport || !dom.shell || !state.project) return;
  const viewport = dom.stageViewport;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (!width || !height) return;
  const padding = width < 520 ? 12 : 28;
  const zoomFactor =
    state.zoom === 'fit' ? 1 : Math.max(0.3, Math.min(2, Number(state.zoom) / 100 || 1));
  const scale = Math.min(
    (width - padding * 2) / state.project.width,
    (height - padding * 2) / state.project.height
  );
  const finalScale = Math.max(0.04, scale * zoomFactor);
  dom.shell.style.width = Math.max(80, Math.round(state.project.width * finalScale)) + 'px';
  dom.shell.style.height = Math.max(60, Math.round(state.project.height * finalScale)) + 'px';
  if (dom.stageSize) {
    dom.stageSize.textContent =
      state.project.width + ' × ' + state.project.height + ' · ' + aspectLabel(state.project.width, state.project.height);
  }
  if (dom.sizeLabel) {
    dom.sizeLabel.textContent = state.project.width + ' × ' + state.project.height;
  }
  if (dom.guides) dom.guides.hidden = !state.guides;
}

function aspectLabel(width, height) {
  const ratio = width / height;
  const known = [
    [16 / 9, '16:9'],
    [9 / 16, '9:16'],
    [1, '1:1'],
    [4 / 5, '4:5'],
    [3 / 4, '3:4'],
    [4 / 3, '4:3'],
    [1.91, '1.91:1']
  ];
  const match = known.find(([value]) => Math.abs(value - ratio) < 0.02);
  return match ? match[1] : 'custom';
}

function updateTimelineLabels() {
  if (dom.timeLabel) {
    dom.timeLabel.textContent =
      state.playhead.toFixed(2) + 's / ' + state.project.duration.toFixed(2) + 's';
  }
  if (dom.playhead && document.activeElement !== dom.playhead) {
    dom.playhead.max = String(state.project.duration);
    dom.playhead.value = String(Math.min(state.playhead, state.project.duration));
    updateRangeFill(dom.playhead);
  }
  if (dom.playButton) {
    dom.playButton.setAttribute('aria-label', state.playing ? 'Pause preview' : 'Play preview');
    dom.playButton.dataset.playing = state.playing ? 'true' : 'false';
    const icon = dom.playButton.querySelector('[data-play-icon]');
    if (icon) icon.textContent = state.playing ? '❚❚' : '▶';
  }
  if (dom.loopButton) {
    dom.loopButton.setAttribute('aria-pressed', state.loopPreview ? 'true' : 'false');
  }
  if (dom.mobilePlay) {
    dom.mobilePlay.setAttribute(
      'aria-label',
      state.playing ? 'Pause preview' : 'Play preview'
    );
    dom.mobilePlay.dataset.playing = state.playing ? 'true' : 'false';
    const mobileIcon = dom.mobilePlay.querySelector('[data-mobile-play-icon]');
    if (mobileIcon) mobileIcon.textContent = state.playing ? '❚❚' : '▶';
    const mobileLabel = dom.mobilePlay.querySelector('[data-mobile-play-label]');
    if (mobileLabel) mobileLabel.textContent = state.playing ? 'Pause' : 'Play';
  }
  if (dom.mobileLoop) {
    dom.mobileLoop.setAttribute('aria-pressed', state.loopPreview ? 'true' : 'false');
  }
}

function renderTimeline() {
  if (!dom.timelineTracks || !state.project) return;
  const duration = Math.max(0.5, state.project.duration);
  dom.timelineTracks.innerHTML = state.project.layers
    .map((layer) => {
      const units = unitCountFor(layer);
      const animation = layer.animation;
      const start = Math.max(0, Number(animation.delay) || 0);
      const entrance = Math.max(0.05, Number(animation.duration) || 1);
      const stagger = Math.max(0, Number(animation.stagger) || 0);
      const hold = Math.max(0, Number(animation.hold) || 0);
      const end = start + entrance + hold + Math.max(0, units - 1) * stagger + entrance * 0.75;
      const left = Math.min(100, (start / duration) * 100);
      const width = Math.max(3, Math.min(100 - left, (end / duration) * 100));
      return (
        '<button type="button" class="ts-track' +
        (layer.id === state.project.selectedId ? ' is-selected' : '') +
        '" data-select-layer="' +
        escapeHtml(layer.id) +
        '" aria-label="Select layer ' +
        escapeHtml(layer.name) +
        '">' +
        '<span class="ts-track-name">' +
        escapeHtml(layer.name) +
        '</span>' +
        '<span class="ts-track-rail"><span class="ts-track-bar" style="left:' +
        left.toFixed(2) +
        '%;width:' +
        width.toFixed(2) +
        '%"></span></span>' +
        '</button>'
      );
    })
    .join('');
}

function playPreview() {
  if (!state.project) return;
  /* The canvas opens on a poster frame. The first Play starts at zero so the
     motion seen in the editor matches the first frame of an export; later
     Play presses resume from wherever the user paused or scrubbed. */
  if (state.posterFrame || state.playhead >= state.project.duration - 0.01) {
    state.playhead = 0;
  }
  state.posterFrame = false;
  state.playing = true;
  state.lastFrameTs = 0;
  ensureProjectFonts();
  updateTimelineLabels();
  if (state.media.bgVideo) {
    state.media.bgVideo.currentTime = state.playhead % (state.media.bgVideo.duration || 1);
    state.media.bgVideo.play().catch(() => {});
  }
  cancelAnimationFrame(playRaf);
  playRaf = requestAnimationFrame(tick);
}

function pausePreview() {
  state.playing = false;
  cancelAnimationFrame(playRaf);
  if (state.media.bgVideo) state.media.bgVideo.pause();
  updateTimelineLabels();
  renderNow();
}

function togglePlay() {
  if (state.playing) pausePreview();
  else playPreview();
}

function toggleLoopPreview() {
  state.loopPreview = !state.loopPreview;
  updateTimelineLabels();
  toast(state.loopPreview ? 'Preview will loop.' : 'Preview will stop at the end.', 'info');
}

function replayPreview() {
  state.playhead = 0;
  state.posterFrame = false;
  if (state.media.bgVideo) state.media.bgVideo.currentTime = 0;
  renderNow();
  playPreview();
}

function tick(timestamp) {
  if (!state.playing) return;
  if (!state.lastFrameTs) state.lastFrameTs = timestamp;
  const delta = Math.min(0.12, (timestamp - state.lastFrameTs) / 1000);
  state.lastFrameTs = timestamp;
  state.playhead += delta;

  if (state.playhead >= state.project.duration) {
    if (state.loopPreview) {
      state.playhead = state.playhead % state.project.duration;
      if (state.media.bgVideo) {
        state.media.bgVideo.currentTime = state.playhead % (state.media.bgVideo.duration || 1);
        state.media.bgVideo.play().catch(() => {});
      }
    } else {
      state.playhead = state.project.duration;
      state.playing = false;
      renderNow();
      updateTimelineLabels();
      return;
    }
  }

  const fps = Math.min(30, Math.max(12, Number(state.project.fps) || 30));
  if (timestamp - state.lastRenderedAt >= 1000 / fps - 1) {
    state.lastRenderedAt = timestamp;
    renderNow();
  }
  playRaf = requestAnimationFrame(tick);
}

function syncBackgroundVideo() {
  const video = state.media.bgVideo;
  if (!video || state.project.background.type !== 'video') return;
  const duration = video.duration || 1;
  const target = state.playhead % duration;
  if (state.playing) {
    if (Math.abs(video.currentTime - target) > 0.25) video.currentTime = target;
    if (video.paused) video.play().catch(() => {});
    return;
  }
  if (!video.paused) video.pause();
  if (video.readyState < 1 || Math.abs(video.currentTime - target) <= 0.05) return;
  /* Seeking is asynchronous. Ignore duplicate requests for the same position
     and redraw once the new frame is ready, so scrubbing shows the matching
     background frame instead of the one the video stopped on. */
  if (video.dataset.seekTarget && Math.abs(Number(video.dataset.seekTarget) - target) < 0.001) {
    return;
  }
  video.dataset.seekTarget = String(target);
  const handleSeeked = () => {
    video.removeEventListener('seeked', handleSeeked);
    delete video.dataset.seekTarget;
    if (!state.playing) scheduleRender();
  };
  video.addEventListener('seeked', handleSeeked);
  try {
    video.currentTime = target;
  } catch (error) {
    video.removeEventListener('seeked', handleSeeked);
    delete video.dataset.seekTarget;
  }
}

function updateRangeFill(input) {
  if (!input || input.type !== 'range') return;
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const value = Number(input.value) || 0;
  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
  input.style.setProperty('--fill', percent.toFixed(1) + '%');
}

/* ------------------------------------------------------------------ */
/* Project and layer actions                                           */
/* ------------------------------------------------------------------ */

function setProjectName(name) {
  const value = String(name || '').slice(0, 80);
  if (value === state.project.name) return;
  pushHistory('project-name', false);
  state.project.name = value || 'Untitled project';
  afterChange();
}

function renderLayerList() {
  if (!dom.layerList || !state.project) return;
  dom.layerList.innerHTML = state.project.layers
    .map((layer, index) => {
      const selected = layer.id === state.project.selectedId;
      const visible = layer.visible !== false;
      return (
        '<div class="ts-layer-item' +
        (selected ? ' is-selected' : '') +
        '" data-layer-id="' +
        escapeHtml(layer.id) +
        '" data-visible="' +
        (visible ? 'true' : 'false') +
        '">' +
        '<button type="button" class="ts-layer-select" data-select-layer="' +
        escapeHtml(layer.id) +
        '" aria-pressed="' +
        (selected ? 'true' : 'false') +
        '" aria-label="Select ' +
        escapeHtml(layer.name) +
        '">' +
        '<strong>' +
        escapeHtml(layer.name) +
        '</strong><span data-layer-preview>' +
        escapeHtml(layerPreview(layer)) +
        '</span></button>' +
        '<span class="ts-layer-tools">' +
        '<button type="button" data-toggle-visible="' +
        escapeHtml(layer.id) +
        '" aria-label="' +
        (visible ? 'Hide' : 'Show') +
        ' ' +
        escapeHtml(layer.name) +
        '" title="' +
        (visible ? 'Hide layer' : 'Show layer') +
        '">' +
        (visible ? '◉' : '○') +
        '</button>' +
        '<button type="button" data-move-layer="' +
        escapeHtml(layer.id) +
        '" data-direction="-1" aria-label="Move ' +
        escapeHtml(layer.name) +
        ' up" title="Move up"' +
        (index === 0 ? ' disabled' : '') +
        '>↑</button>' +
        '<button type="button" data-move-layer="' +
        escapeHtml(layer.id) +
        '" data-direction="1" aria-label="Move ' +
        escapeHtml(layer.name) +
        ' down" title="Move down"' +
        (index === state.project.layers.length - 1 ? ' disabled' : '') +
        '>↓</button>' +
        '<button type="button" data-duplicate-layer="' +
        escapeHtml(layer.id) +
        '" aria-label="Duplicate ' +
        escapeHtml(layer.name) +
        '" title="Duplicate layer">⧉</button>' +
        '<button type="button" data-delete-layer="' +
        escapeHtml(layer.id) +
        '" aria-label="Delete ' +
        escapeHtml(layer.name) +
        '" title="Delete layer">✕</button>' +
        '</span></div>'
      );
    })
    .join('');
}

function selectLayer(id) {
  if (!state.project.layers.some((layer) => layer.id === id)) return;
  state.project.selectedId = id;
  renderLayerList();
  syncControls();
  renderTimeline();
  scheduleRender();
}

function addLayer() {
  pushHistory('add-layer', true);
  const layer = createLayer('NEW TEXT');
  layer.name = 'Layer ' + (state.project.layers.length + 1);
  layer.y = Math.min(0.86, 0.5 + state.project.layers.length * 0.07);
  layer.style.font = currentLayer() ? currentLayer().style.font : layer.style.font;
  layer.style.weight = currentLayer() ? currentLayer().style.weight : layer.style.weight;
  state.project.layers.push(layer);
  state.project.selectedId = layer.id;
  /* Show the new layer immediately instead of leaving the canvas on the
     invisible first frame of its entrance animation. */
  if (state.playhead < 0.05) state.playhead = Math.min(1.4, state.project.duration);
  afterChange({ structure: true });
  announce('Layer added.');
  window.setTimeout(() => {
    if (dom.layerText) {
      dom.layerText.focus();
      dom.layerText.select();
    }
  }, 40);
}

function duplicateLayer(id = state.project.selectedId) {
  const index = state.project.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return;
  pushHistory('duplicate-layer', true);
  const copy = clone(state.project.layers[index]);
  copy.id = 'layer-' + Math.random().toString(36).slice(2, 9);
  copy.name = state.project.layers[index].name + ' copy';
  copy.y = Math.min(0.92, copy.y + 0.06);
  state.project.layers.splice(index + 1, 0, copy);
  state.project.selectedId = copy.id;
  afterChange({ structure: true });
  announce('Layer duplicated.');
}

function deleteLayer(id = state.project.selectedId) {
  if (state.project.layers.length <= 1) {
    toast('A project needs at least one text layer. Clear the text instead.', 'warn');
    return;
  }
  const index = state.project.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return;
  pushHistory('delete-layer', true);
  state.project.layers.splice(index, 1);
  const next = state.project.layers[Math.max(0, index - 1)];
  state.project.selectedId = next.id;
  afterChange({ structure: true });
  announce('Layer deleted. Undo is available.');
}

function moveLayer(id, direction) {
  const index = state.project.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return;
  const next = index + direction;
  if (next < 0 || next >= state.project.layers.length) return;
  pushHistory('move-layer', true);
  const [layer] = state.project.layers.splice(index, 1);
  state.project.layers.splice(next, 0, layer);
  afterChange({ structure: true });
}

function toggleLayerVisibility(id) {
  const layer = state.project.layers.find((item) => item.id === id);
  if (!layer) return;
  pushHistory('visibility', true);
  layer.visible = !layer.visible;
  afterChange({ structure: true });
}

function resetProject() {
  if (!window.confirm('Start a new blank project? The current project stays in autosave until you make a change.')) {
    return;
  }
  pushHistory('new-project', true);
  state.project = createDefaultProject();
  state.project.id = '';
  state.project.name = 'Untitled project';
  state.project.layers[0].text = 'YOUR TEXT';
  state.playhead = 0;
  state.playing = false;
  releaseMedia();
  afterChange({ structure: true, fit: true });
  announce('New blank project created.');
}

function clearProject() {
  if (!window.confirm('Clear the canvas and all layers? You can undo this.')) return;
  pushHistory('clear-project', true);
  state.project.layers = [createLayer('YOUR TEXT')];
  state.project.layers[0].name = 'Headline';
  state.project.selectedId = state.project.layers[0].id;
  state.project.background = {
    type: 'solid',
    color: '#0f172a',
    from: '#0f172a',
    to: '#1d4ed8',
    angle: 135
  };
  state.playhead = 0;
  releaseMedia();
  afterChange({ structure: true, fit: true });
  announce('Canvas cleared. Undo is available.');
}

/* ------------------------------------------------------------------ */
/* Style, preset and template application                              */
/* ------------------------------------------------------------------ */

function mergeObject(base, patch) {
  if (!patch || typeof patch !== 'object') return base;
  return { ...base, ...clone(patch) };
}

function applyStylePatch(style, patch) {
  if (!patch || typeof patch !== 'object') return style;
  for (const key of STYLE_KEYS) {
    if (!(key in patch)) continue;
    const value = patch[key];
    if (key === 'background' && typeof value === 'string') continue;
    if (value && typeof value === 'object' && !Array.isArray(value) && style[key] && typeof style[key] === 'object') {
      style[key] = mergeObject(style[key], value);
    } else {
      style[key] = clone(value);
    }
  }
  return style;
}

function presetToAnimation(preset) {
  const animation = defaultAnimation();
  for (const key of ANIMATION_KEYS) {
    if (key in preset) animation[key] = preset[key];
  }
  animation.presetId = preset.id;
  return animation;
}

function applyPreset(id, options = {}) {
  const preset = PRESET_MAP[id];
  if (!preset) return;
  const layer = currentLayer();
  if (!layer) return;
  pushHistory('preset', true);
  layer.animation = presetToAnimation(preset);
  applyStylePatch(layer.style, preset.style);
  layer.style.strokeOnly = Boolean(preset.strokeOnly);
  if (preset.style && typeof preset.style.background === 'string' && options.background !== false) {
    state.project.background = {
      ...state.project.background,
      type: 'solid',
      color: preset.style.background
    };
  }
  state.playhead = 0;
  state.playing = false;
  afterChange({ structure: false });
  updatePresetSelection();
  if (dom.presetSelect) dom.presetSelect.value = preset.id;
  if (!state.reducedMotion && options.autoplay !== false) {
    window.setTimeout(() => playPreview(), 80);
  }
  announce(preset.name + ' preset applied.');
}

function applyEffect(effect) {
  const layer = currentLayer();
  if (!layer) return;
  pushHistory('effect', true);
  const preset = PRESET_MAP[effect.preset];
  if (preset) {
    layer.animation = presetToAnimation(preset);
    layer.style.strokeOnly = Boolean(preset.strokeOnly);
    applyStylePatch(layer.style, preset.style);
  }
  applyStylePatch(layer.style, effect.style);
  if (effect.background) {
    state.project.background = { ...state.project.background, type: 'solid', color: effect.background };
  }
  state.playhead = 0;
  afterChange();
  updatePresetSelection();
  if (dom.presetSelect && preset) dom.presetSelect.value = preset.id;
  announce(effect.name + ' look applied.');
}

function projectFromTemplate(template, scale = 1) {
  const [sourceWidth, sourceHeight] = template.size;
  const width = Math.max(64, Math.round(sourceWidth * scale));
  const height = Math.max(64, Math.round(sourceHeight * scale));
  const project = createDefaultProject();
  project.name = template.name;
  project.width = width;
  project.height = height;
  project.fps = 30;
  project.duration = 4;
  project.background = {
    ...project.background,
    ...clone(template.background),
    type: template.background.type || 'solid'
  };
  const layer = createLayer(template.text);
  layer.name = template.name;
  const stylePatch = {};
  for (const [key, value] of Object.entries(template.layer || {})) {
    if (LAYER_KEYS.includes(key)) layer[key] = value;
    else stylePatch[key] = value;
  }
  applyStylePatch(layer.style, stylePatch);
  if (scale !== 1) {
    layer.style.size = Math.max(8, Math.round(layer.style.size * scale));
    layer.style.letterSpacing = Math.max(-4, layer.style.letterSpacing * scale);
  }
  const preset = PRESET_MAP[template.preset];
  if (preset) {
    layer.animation = presetToAnimation(preset);
    layer.style.strokeOnly = Boolean(preset.strokeOnly);
    applyStylePatch(layer.style, preset.style);
  }
  project.layers = [layer];
  project.selectedId = layer.id;
  return project;
}

function applyTemplate(id, options = {}) {
  const template = TEMPLATE_MAP[id];
  if (!template) return;
  pushHistory('template', true);
  const project = projectFromTemplate(template, 1);
  project.id = state.project.id || '';
  state.project = sanitizeProject(project);
  state.playhead = 0;
  state.playing = false;
  releaseMedia();
  afterChange({ structure: true, fit: true });
  announce(template.name + ' template loaded. Every layer is editable.');
  if (!state.reducedMotion && options.autoplay !== false) {
    window.setTimeout(() => playPreview(), 100);
  }
}

function applyFont(family, options = {}) {
  const layer = currentLayer();
  if (!layer) return;
  const info = fontInfo(family);
  if (!info) return;
  pushHistory('font', true);
  layer.style.font = family;
  layer.style.weight = closestWeight(family, layer.style.weight);
  rememberFont(family);
  afterChange();
  populateFontSelect();
  refreshWeightSelect();
  if (info.google) {
    loadGoogleFont(family, [layer.style.weight, 400]).then((available) => {
      if (available) {
        bumpFontEpoch();
        scheduleRender();
        renderFontsIfOpen();
        announce(family + ' loaded from Google Fonts.');
      } else {
        toast(family + ' could not be downloaded. The canvas is using a fallback font.', 'warn');
      }
    });
  } else {
    scheduleRender();
  }
  if (options.autoplay === true) playPreview();
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

function readControl(element) {
  if (element.type === 'checkbox') return element.checked;
  if (element.type === 'range' || element.type === 'number') {
    const value = Number(element.value);
    return Number.isFinite(value) ? value : 0;
  }
  return element.value;
}

function applyControl(element) {
  const path = element.dataset.bind;
  if (!path) return;
  const scope = element.dataset.scope === 'project' ? 'project' : 'layer';
  const target = scope === 'project' ? state.project : currentLayer();
  if (!target) return;
  let value = readControl(element);

  if (path === 'animation.presetId') {
    applyPreset(String(value));
    return;
  }
  if (path === 'style.font') {
    applyFont(String(value));
    return;
  }

  if (scope === 'project') {
    if (path === 'width' || path === 'height') value = Math.round(clamp(value, 64, 4096));
    if (path === 'fps') value = Math.round(clamp(value, 1, 60));
    if (path === 'duration') {
      value = Math.round(clamp(value, 0.5, 30) * 10) / 10;
      state.playhead = Math.min(state.playhead, value);
    }
    if (path === 'background.angle') value = Math.round(clamp(value, 0, 360));
    if (path === 'background.color' || path === 'background.from' || path === 'background.to') {
      value = String(value || '#000000');
    }
  } else {
    if (path === 'style.size') value = Math.round(clamp(value, 6, 600));
    if (path === 'style.weight') value = Math.round(clamp(value, 100, 900));
    if (path === 'style.letterSpacing') value = clamp(value, -40, 200);
    if (path === 'style.lineHeight') value = clamp(value, 0.6, 3);
    if (path === 'style.stroke.width') value = clamp(value, 0, 40);
    if (path === 'style.shadow.blur') value = clamp(value, 0, 120);
    if (path === 'style.shadow.x' || path === 'style.shadow.y') value = clamp(value, -60, 60);
    if (path === 'style.glow.blur') value = clamp(value, 0, 120);
    if (path === 'style.background.padding') value = clamp(value, 0, 200);
    if (path === 'style.background.radius') value = clamp(value, 0, 200);
    if (path === 'opacity') value = clamp(value, 0, 1);
    if (path === 'rotation') value = clamp(value, -360, 360);
    if (path === 'x' || path === 'y') value = clamp(value, -0.5, 1.5);
    if (path === 'width') value = clamp(value, 0.05, 1.6);
    if (path === 'animation.duration') value = clamp(value, 0.05, 8);
    if (path === 'animation.delay') value = clamp(value, 0, 8);
    if (path === 'animation.stagger') value = clamp(value, 0, 1);
    if (path === 'animation.distance') value = clamp(value, 0, 600);
    if (path === 'animation.fromScale' || path === 'animation.toScale') value = clamp(value, 0.01, 4);
    if (path === 'animation.rotate') value = clamp(value, -1080, 1080);
    if (path === 'animation.blur' || path === 'animation.glow') value = clamp(value, 0, 100);
    if (path === 'animation.bounce') value = clamp(value, 0, 4);
    if (path === 'animation.hold') value = clamp(value, 0, 20);
    if (path === 'animation.repeat') value = Math.round(clamp(value, 1, 30));
  }

  pushHistory(scope + ':' + path, false);
  setPath(target, path, value);

  if (path === 'background.type') {
    updateBackgroundGroups();
    if (value !== 'image' && value !== 'video') {
      /* Keep the loaded media available if the user switches back. */
    }
  }
  if (scope === 'project' && (path === 'width' || path === 'height')) {
    fitCanvas();
  }
  if (scope === 'project' && path === 'duration') {
    renderTimeline();
  }
  if (path === 'animation.unit') {
    renderTimeline();
  }
  if (path === 'style.gradient.enabled') {
    updateBackgroundGroups();
  }
  if (path === 'style.font') {
    refreshWeightSelect();
  }
  afterChange();
}

function syncControls() {
  if (!state.project) return;
  const layer = currentLayer();
  if (!layer) return;

  if (dom.projectName && document.activeElement !== dom.projectName) {
    dom.projectName.value = state.project.name;
  }
  if (dom.layerText && document.activeElement !== dom.layerText) {
    dom.layerText.value = layer.text;
  }
  if (dom.layerName && document.activeElement !== dom.layerName) {
    dom.layerName.value = layer.name;
  }
  if (dom.presetSelect && document.activeElement !== dom.presetSelect) {
    dom.presetSelect.value = layer.animation.presetId || '';
  }
  if (dom.entranceSelect && document.activeElement !== dom.entranceSelect) {
    dom.entranceSelect.value = layer.animation.entrance || 'fade';
  }
  if (dom.exitSelect && document.activeElement !== dom.exitSelect) {
    dom.exitSelect.value = layer.animation.exit || 'fade';
  }
  if (dom.easingSelect && document.activeElement !== dom.easingSelect) {
    dom.easingSelect.value = layer.animation.easing || 'easeOutCubic';
  }
  if (dom.fontSelect && document.activeElement !== dom.fontSelect) {
    dom.fontSelect.value = layer.style.font;
  }
  if (dom.fontPreviewInput && document.activeElement !== dom.fontPreviewInput) {
    dom.fontPreviewInput.value = state.fontPreview;
  }
  if (dom.sizePreset && document.activeElement !== dom.sizePreset) {
    const found = SIZE_PRESETS.find(
      (preset) => preset.width === state.project.width && preset.height === state.project.height
    );
    dom.sizePreset.value = found ? found.id : 'custom';
  }

  $$('[data-bind]', app).forEach((element) => {
    if (element === document.activeElement) return;
    const scope = element.dataset.scope === 'project' ? 'project' : 'layer';
    const target = scope === 'project' ? state.project : layer;
    const value = getPath(target, element.dataset.bind);
    if (element.type === 'checkbox') {
      element.checked = Boolean(value);
    } else if (value !== undefined && value !== null) {
      element.value = value;
    }
    if (element.type === 'range') updateRangeFill(element);
  });

  $$('[data-out]', app).forEach((output) => {
    const path = output.dataset.out;
    const scope = output.dataset.scope === 'project' ? 'project' : 'layer';
    const target = scope === 'project' ? state.project : layer;
    const value = getPath(target, path);
    if (value !== undefined) output.textContent = formatOutput(path, value);
  });

  const align = layer.style.align;
  $$('[data-align]', app).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.align === align ? 'true' : 'false');
  });
  const unit = layer.animation.unit;
  $$('[data-unit]', app).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.unit === unit ? 'true' : 'false');
  });
  $$('[data-bg-type]', app).forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.bgType === state.project.background.type ? 'true' : 'false');
  });
  if (dom.stageSelection) {
    dom.stageSelection.textContent = layer.name + ' · ' + layer.style.font + ' · ' + Math.round(layer.style.size) + 'px';
  }
  updateBackgroundGroups();
  refreshWeightSelect();
  updateRangeFills();
}

function formatOutput(path, value) {
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (path === 'opacity') return Math.round(Number(value) * 100) + '%';
  if (path === 'x' || path === 'y') return Math.round(Number(value) * 100) + '%';
  if (path === 'width' && !path.startsWith('background')) return Math.round(Number(value) * 100) + '%';
  if (path === 'animation.stagger' || path === 'animation.duration' || path === 'animation.delay' || path === 'animation.hold') {
    return Number(value).toFixed(2).replace(/\.00$/, '') + 's';
  }
  if (path === 'animation.repeat') return String(value) + '×';
  return String(value);
}

function updateRangeFills() {
  $$('input[type="range"]', app).forEach(updateRangeFill);
}

function updateBackgroundGroups() {
  const type = state.project.background.type;
  $$('[data-bg-group]', app).forEach((group) => {
    const values = group.dataset.bgGroup.split(/\s+/);
    group.hidden = !values.includes(type);
  });
  const gradient = currentLayer() ? currentLayer().style.gradient : null;
  $$('[data-gradient-group]', app).forEach((group) => {
    group.hidden = !gradient || !gradient.enabled;
  });
  if (dom.bgImageName) {
    dom.bgImageName.textContent = state.project.background.imageName || (state.media.bgImage ? 'Image loaded' : 'No image');
  }
  if (dom.bgVideoName) {
    dom.bgVideoName.textContent = state.project.background.videoName || (state.media.bgVideo ? 'Video loaded' : 'No video');
  }
  if (dom.mediaNote) {
    const missing =
      (type === 'image' && !state.media.bgImage) || (type === 'video' && !state.media.bgVideo);
    dom.mediaNote.hidden = !missing;
    if (missing) {
      dom.mediaNote.textContent =
        'This project refers to a local background file. Re-add it after reopening because browsers do not let a page reopen local files automatically.';
    }
  }
}

function refreshWeightSelect() {
  if (!dom.weightSelect) return;
  const layer = currentLayer();
  if (!layer) return;
  const info = fontInfo(layer.style.font);
  const weights = info && info.weights && info.weights.length ? info.weights : [400, 500, 600, 700, 800, 900];
  const current = String(layer.style.weight || 400);
  const options = weights.map(
    (weight) =>
      '<option value="' +
      weight +
      '"' +
      (String(weight) === current ? ' selected' : '') +
      '>' +
      weight +
      '</option>'
  );
  if (!weights.map(String).includes(current)) {
    options.push('<option value="' + current + '" selected>' + current + '</option>');
  }
  if (dom.weightSelect.innerHTML !== options.join('')) {
    dom.weightSelect.innerHTML = options.join('');
  }
  if (document.activeElement !== dom.weightSelect) dom.weightSelect.value = current;
}

function populateFontSelect() {
  if (!dom.fontSelect) return;
  const groups = FONT_CATEGORIES.map((category) => {
    const fonts = allFonts().filter((font) => font.category === category.id);
    if (!fonts.length) return '';
    return (
      '<optgroup label="' +
      escapeHtml(category.label) +
      '">' +
      fonts
        .sort((a, b) => a.family.localeCompare(b.family))
        .map((font) => '<option value="' + escapeHtml(font.family) + '">' + escapeHtml(font.family) + '</option>')
        .join('') +
      '</optgroup>'
    );
  });
  const custom = allFonts().filter((font) => font.category === 'custom');
  if (custom.length) {
    groups.push(
      '<optgroup label="Uploaded fonts">' +
        custom
          .map((font) => '<option value="' + escapeHtml(font.family) + '">' + escapeHtml(font.family) + '</option>')
          .join('') +
        '</optgroup>'
    );
  }
  dom.fontSelect.innerHTML = groups.join('');
  if (currentLayer()) dom.fontSelect.value = currentLayer().style.font;
}

function populateStaticSelects() {
  if (dom.sizePreset) {
    dom.sizePreset.innerHTML = SIZE_PRESETS.map(
      (preset) => '<option value="' + preset.id + '">' + escapeHtml(preset.label) + '</option>'
    ).join('');
  }
  if (dom.easingSelect) {
    dom.easingSelect.innerHTML = EASINGS.map(
      (easing) => '<option value="' + easing.id + '">' + escapeHtml(easing.label) + '</option>'
    ).join('');
  }
  const primitiveOptions = PRIMITIVES.map(
    (primitive) => '<option value="' + primitive + '">' + escapeHtml(labelForPrimitive(primitive)) + '</option>'
  ).join('');
  if (dom.entranceSelect) dom.entranceSelect.innerHTML = primitiveOptions;
  if (dom.exitSelect) {
    dom.exitSelect.innerHTML =
      '<option value="none">None</option>' + primitiveOptions;
  }
  if (dom.presetSelect) {
    dom.presetSelect.innerHTML =
      '<option value="">Custom animation</option>' +
      PRESET_GROUPS.map((group) => {
        const presets = PRESETS.filter((preset) => preset.group === group.id);
        if (!presets.length) return '';
        return (
          '<optgroup label="' +
          escapeHtml(group.label) +
          '">' +
          presets
            .map((preset) => '<option value="' + preset.id + '">' + escapeHtml(preset.name) + '</option>')
            .join('') +
          '</optgroup>'
        );
      }).join('');
  }
  if (dom.fontCategory) {
    dom.fontCategory.innerHTML =
      '<option value="all">All categories</option>' +
      FONT_CATEGORIES.map(
        (category) => '<option value="' + category.id + '">' + escapeHtml(category.label) + '</option>'
      ).join('') +
      '<option value="custom">Uploaded</option>';
  }
  populateFontSelect();
  updateHistoryButtons();
}

function announce(message) {
  setStatus(message, 'ok');
}

/* ------------------------------------------------------------------ */
/* Fonts panel                                                         */
/* ------------------------------------------------------------------ */

function renderFontsIfOpen() {
  if (state.leftTab === 'fonts') renderFonts();
}

function filteredFonts() {
  const query = state.fontQuery.trim().toLowerCase();
  let fonts = allFonts();
  if (state.fontCategory !== 'all') {
    fonts = fonts.filter((font) => font.category === state.fontCategory);
  }
  if (query) {
    fonts = fonts.filter(
      (font) =>
        font.family.toLowerCase().includes(query) ||
        (font.label || fontCategoryLabel(font.category)).toLowerCase().includes(query)
    );
  }
  if (state.fontSort === 'za') {
    fonts.sort((a, b) => b.family.localeCompare(a.family));
  } else if (state.fontSort === 'weights') {
    fonts.sort((a, b) => (b.weights ? b.weights.length : 0) - (a.weights ? a.weights.length : 0));
  } else if (state.fontSort === 'category') {
    fonts.sort((a, b) => a.category.localeCompare(b.category) || a.family.localeCompare(b.family));
  } else if (state.fontSort === 'recent') {
    const recent = recentFonts();
    fonts.sort((a, b) => {
      const ai = recent.indexOf(a.family);
      const bi = recent.indexOf(b.family);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return a.family.localeCompare(b.family);
    });
  } else {
    fonts.sort((a, b) => a.family.localeCompare(b.family));
  }
  return fonts;
}

function renderFonts() {
  if (!dom.fontList) return;
  const fonts = filteredFonts();
  const sample = state.fontPreview.trim() || (currentLayer() ? layerPreview(currentLayer()) : 'The quick brown fox');
  if (dom.fontCount) dom.fontCount.textContent = fonts.length + ' of ' + allFonts().length + ' families';
  if (!fonts.length) {
    dom.fontList.innerHTML =
      '<div class="ts-empty"><strong>No fonts match that filter.</strong><span>Try another category, clear the search, or upload a TTF, OTF, WOFF or WOFF2 file.</span></div>';
    return;
  }
  dom.fontList.innerHTML = fonts
    .map((font) => {
      const selected = currentLayer() && currentLayer().style.font === font.family;
      const weights = font.weights ? font.weights.length : 1;
      return (
        '<button type="button" class="ts-font-card' +
        (selected ? ' is-selected' : '') +
        '" data-font-card="' +
        escapeHtml(font.family) +
        '" aria-pressed="' +
        (selected ? 'true' : 'false') +
        '" title="Use ' +
        escapeHtml(font.family) +
        '">' +
        '<span class="ts-font-sample" data-font-sample>' +
        escapeHtml(sample) +
        '</span>' +
        '<span class="ts-font-meta"><span>' +
        escapeHtml(font.family) +
        '</span><small>' +
        escapeHtml(fontCategoryLabel(font.category)) +
        ' · ' +
        weights +
        (weights === 1 ? ' weight' : ' weights') +
        '</small></span>' +
        '<span class="ts-font-status" data-font-status>' +
        (font.google ? 'Loads on scroll' : 'Ready') +
        '</span>' +
        '</button>'
      );
    })
    .join('');
  observeFontCards();
}

function observeFontCards() {
  if (fontObserver) fontObserver.disconnect();
  if (!dom.fontList) return;
  const cards = $$('[data-font-card]', dom.fontList);
  const apply = (card) => {
    const family = card.dataset.fontCard;
    const sample = $('[data-font-sample]', card);
    const status = $('[data-font-status]', card);
    const info = fontInfo(family);
    if (!info) return;
    if (!info.google) {
      if (sample) sample.style.fontFamily = '"' + family + '", sans-serif';
      if (status) status.textContent = info.custom ? 'Uploaded' : 'System';
      return;
    }
    if (fontStatus(family) === 'ready') {
      if (sample) sample.style.fontFamily = '"' + family + '", sans-serif';
      if (status) status.textContent = 'Ready';
      return;
    }
    if (card.dataset.loading === 'true') return;
    card.dataset.loading = 'true';
    if (status) status.textContent = 'Loading…';
    loadGoogleFont(family, [400, 700]).then((available) => {
      card.dataset.loading = 'false';
      if (sample) sample.style.fontFamily = '"' + family + '", sans-serif';
      if (status) status.textContent = available ? 'Ready' : 'Fallback';
      card.dataset.loaded = available ? 'true' : 'false';
    });
  };

  if (typeof IntersectionObserver !== 'function') {
    cards.forEach(apply);
    return;
  }
  fontObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          apply(entry.target);
          fontObserver.unobserve(entry.target);
        }
      }
    },
    { root: dom.fontList, rootMargin: '220px 0px' }
  );
  cards.forEach((card) => fontObserver.observe(card));
}

/* ------------------------------------------------------------------ */
/* Presets panel                                                       */
/* ------------------------------------------------------------------ */

function renderPresets() {
  if (!dom.presetList) return;
  const query = state.presetQuery.trim().toLowerCase();
  const groups = PRESET_GROUPS.map((group) => {
    const presets = PRESETS.filter((preset) => {
      if (preset.group !== group.id) return false;
      if (!query) return true;
      return preset.name.toLowerCase().includes(query) || preset.id.toLowerCase().includes(query);
    });
    if (!presets.length) return '';
    return (
      '<section class="ts-preset-group" aria-labelledby="preset-group-' +
      group.id +
      '">' +
      '<h3 id="preset-group-' +
      group.id +
      '">' +
      escapeHtml(group.label) +
      ' <span>' +
      presets.length +
      '</span></h3>' +
      '<div class="ts-preset-grid">' +
      presets
        .map((preset) => {
          const selected = currentLayer() && currentLayer().animation.presetId === preset.id;
          return (
            '<button type="button" class="ts-preset-card' +
            (selected ? ' is-selected' : '') +
            '" data-preset-card="' +
            escapeHtml(preset.id) +
            '" aria-pressed="' +
            (selected ? 'true' : 'false') +
            '" title="Apply ' +
            escapeHtml(preset.name) +
            '">' +
            '<canvas class="ts-preset-thumb" width="160" height="90" data-preset-thumb="' +
            escapeHtml(preset.id) +
            '" aria-hidden="true"></canvas>' +
            '<span class="ts-preset-name">' +
            escapeHtml(preset.name) +
            '</span>' +
            '<span class="ts-preset-group-label">' +
            escapeHtml(group.label) +
            '</span>' +
            '</button>'
          );
        })
        .join('') +
      '</div></section>'
    );
  }).join('');
  const count = PRESETS.filter((preset) => {
    if (!query) return true;
    return preset.name.toLowerCase().includes(query) || preset.id.toLowerCase().includes(query);
  }).length;
  if (dom.presetCount) dom.presetCount.textContent = count + ' of ' + PRESETS.length + ' presets';
  dom.presetList.innerHTML =
    groups ||
    '<div class="ts-empty"><strong>No presets match that search.</strong><span>Try “glitch”, “neon”, “typing” or clear the search.</span></div>';
  observePresetThumbs();
}

function updatePresetSelection() {
  const layer = currentLayer();
  if (!layer || !dom.presetList) return;
  $$('[data-preset-card]', dom.presetList).forEach((card) => {
    const selected = card.dataset.presetCard === layer.animation.presetId;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

function observePresetThumbs() {
  if (presetObserver) presetObserver.disconnect();
  if (!dom.presetList) return;
  const canvases = $$('[data-preset-thumb]', dom.presetList);
  const draw = (canvas) => {
    if (canvas.dataset.drawn === 'true') return;
    canvas.dataset.drawn = 'true';
    drawPresetThumb(canvas, PRESET_MAP[canvas.dataset.presetThumb]);
  };
  if (typeof IntersectionObserver !== 'function') {
    canvases.forEach(draw);
    return;
  }
  presetObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          draw(entry.target);
          presetObserver.unobserve(entry.target);
        }
      }
    },
    { root: dom.presetList, rootMargin: '180px 0px' }
  );
  canvases.forEach((canvas) => presetObserver.observe(canvas));
}

function drawPresetThumb(canvas, preset) {
  if (!canvas || !preset) return;
  const context = canvas.getContext('2d');
  const width = 480;
  const height = 270;
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  const sourceContext = source.getContext('2d', { alpha: true });
  const project = createDefaultProject();
  project.width = width;
  project.height = height;
  project.background = {
    ...project.background,
    type: 'solid',
    color: preset.style && typeof preset.style.background === 'string' ? preset.style.background : '#0b1220'
  };
  const layer = createLayer('Aa Bb');
  layer.name = preset.name;
  layer.style.size = 76;
  layer.style.letterSpacing = 2;
  layer.style.uppercase = false;
  layer.style.font = 'Anton';
  layer.animation = presetToAnimation(preset);
  applyStylePatch(layer.style, preset.style);
  layer.style.strokeOnly = Boolean(preset.strokeOnly);
  project.layers = [layer];
  project.selectedId = layer.id;
  const layout = layoutLayer(layer, project, sourceContext);
  const units = Math.max(1, layout.unitCount);
  const animation = layer.animation;
  const time =
    Math.max(0, Number(animation.delay) || 0) +
    Math.max(0.05, Number(animation.duration) || 1) * 0.86 +
    Math.max(0, units - 1) * Math.max(0, Number(animation.stagger) || 0) * 0.7;
  renderProject(sourceContext, project, time, {});
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
}

/* ------------------------------------------------------------------ */
/* Templates panel                                                     */
/* ------------------------------------------------------------------ */

function renderTemplates() {
  if (!dom.templateList) return;
  const query = state.templateQuery.trim().toLowerCase();
  const templates = TEMPLATES.filter((template) => {
    if (!query) return true;
    return (
      template.name.toLowerCase().includes(query) ||
      template.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });
  if (dom.templateCount) dom.templateCount.textContent = templates.length + ' of ' + TEMPLATES.length + ' templates';
  if (!templates.length) {
    dom.templateList.innerHTML =
      '<div class="ts-empty"><strong>No templates match that search.</strong><span>Try “YouTube”, “quote”, “sale” or “story”.</span></div>';
    return;
  }
  dom.templateList.innerHTML = templates
    .map(
      (template) =>
        '<button type="button" class="ts-template-card" data-template-card="' +
        escapeHtml(template.id) +
        '" title="Load ' +
        escapeHtml(template.name) +
        '">' +
        '<canvas class="ts-template-thumb" data-template-thumb="' +
        escapeHtml(template.id) +
        '" aria-hidden="true"></canvas>' +
        '<span class="ts-template-name">' +
        escapeHtml(template.name) +
        '</span>' +
        '<span class="ts-template-tags">' +
        template.tags
          .slice(0, 3)
          .map((tag) => '<span>' + escapeHtml(tag) + '</span>')
          .join('') +
        '</span></button>'
    )
    .join('');
  observeTemplateThumbs();
}

function observeTemplateThumbs() {
  if (templateObserver) templateObserver.disconnect();
  if (!dom.templateList) return;
  const canvases = $$('[data-template-thumb]', dom.templateList);
  const draw = (canvas) => {
    if (canvas.dataset.drawn === 'true') return;
    canvas.dataset.drawn = 'true';
    drawTemplateThumb(canvas, TEMPLATE_MAP[canvas.dataset.templateThumb]);
  };
  if (typeof IntersectionObserver !== 'function') {
    canvases.forEach(draw);
    return;
  }
  templateObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          draw(entry.target);
          templateObserver.unobserve(entry.target);
        }
      }
    },
    { root: dom.templateList, rootMargin: '200px 0px' }
  );
  canvases.forEach((canvas) => templateObserver.observe(canvas));
}

function drawTemplateThumb(canvas, template) {
  if (!canvas || !template) return;
  const project = projectFromTemplate(template, 0.18);
  canvas.width = project.width;
  canvas.height = project.height;
  const context = canvas.getContext('2d', { alpha: true });
  const time = Math.min(project.duration, 1.5);
  renderProject(context, project, time, {});
}

/* ------------------------------------------------------------------ */
/* Effects panel                                                       */
/* ------------------------------------------------------------------ */

function renderEffects() {
  if (!dom.effectList) return;
  dom.effectList.innerHTML = EFFECTS.map(
    (effect) =>
      '<button type="button" class="ts-effect-card" data-effect="' +
      escapeHtml(effect.id) +
      '" title="Apply ' +
      escapeHtml(effect.name) +
      '">' +
      '<span class="ts-effect-swatch" style="background:' +
      escapeHtml(effect.swatch) +
      '"><span>Aa</span></span>' +
      '<span><strong>' +
      escapeHtml(effect.name) +
      '</strong><small>' +
      escapeHtml(effect.note) +
      '</small></span>' +
      '</button>'
  ).join('');
}

/* ------------------------------------------------------------------ */
/* Direct manipulation                                                 */
/* ------------------------------------------------------------------ */

let dragState = null;

function beginCanvasDrag(event) {
  if (event.button !== 0 || !state.project || !dom.shell) return;
  const layer = currentLayer();
  if (!layer || !layer.visible) return;
  const rect = dom.shell.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  event.preventDefault();
  /* A tap should not pause playback or write an undo entry. Both only happen
     once the pointer actually moves past the drag threshold. */
  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    layerX: layer.x,
    layerY: layer.y,
    width: rect.width,
    height: rect.height,
    moved: false
  };
  try {
    dom.shell.setPointerCapture(event.pointerId);
  } catch (error) {
    /* Pointer capture is a convenience; window listeners still work. */
  }
  window.addEventListener('pointermove', moveCanvasDrag);
  window.addEventListener('pointerup', endCanvasDrag);
  window.addEventListener('pointercancel', endCanvasDrag);
}

function moveCanvasDrag(event) {
  if (!dragState) return;
  if (dragState.pointerId !== undefined && event.pointerId !== dragState.pointerId) return;
  const layer = currentLayer();
  if (!layer) return;
  const pixelX = event.clientX - dragState.startX;
  const pixelY = event.clientY - dragState.startY;

  if (!dragState.moved) {
    if (Math.hypot(pixelX, pixelY) < 4) return;
    dragState.moved = true;
    if (state.playing) pausePreview();
    pushHistory('drag-layer', true);
    dom.shell.dataset.dragging = 'true';
  }

  layer.x = clamp(dragState.layerX + pixelX / dragState.width, 0, 1);
  layer.y = clamp(dragState.layerY + pixelY / dragState.height, 0, 1);
  afterChange();
}

function endCanvasDrag(event) {
  if (!dragState) return;
  if (event && dragState.pointerId !== undefined && event.pointerId !== dragState.pointerId) return;
  const moved = dragState.moved;
  if (dom.shell) {
    dom.shell.dataset.dragging = 'false';
    try {
      dom.shell.releasePointerCapture(dragState.pointerId);
    } catch (error) {
      /* Already released. */
    }
  }
  dragState = null;
  window.removeEventListener('pointermove', moveCanvasDrag);
  window.removeEventListener('pointerup', endCanvasDrag);
  window.removeEventListener('pointercancel', endCanvasDrag);
  if (moved) scheduleAutosave();
}

/* ------------------------------------------------------------------ */
/* Event wiring                                                        */
/* ------------------------------------------------------------------ */

const FOCUSABLE_FIELD =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]), textarea, select';

function handleEditorFocus(event) {
  const element = event.target instanceof Element ? event.target : null;
  if (!element || !element.matches(FOCUSABLE_FIELD)) return;
  if (!window.matchMedia('(max-width: 1099px)').matches) return;
  /* Wait for the keyboard/viewport to settle, then centre the field. */
  window.setTimeout(() => {
    if (document.activeElement !== element) return;
    element.scrollIntoView({
      block: 'center',
      behavior: state.reducedMotion ? 'auto' : 'smooth'
    });
  }, 250);
}

function bindGlobalEvents() {
  /* Dialogs live outside the editor shell, so delegation is document-wide. */
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);

  if (dom.projectName) {
    dom.projectName.addEventListener('change', () => setProjectName(dom.projectName.value));
  }
  if (dom.shell) {
    dom.shell.addEventListener('pointerdown', beginCanvasDrag);
  }
  /* On narrow layouts the editor panel sits below the preview. When a field
     receives focus (including when the on-screen keyboard opens) bring it into
     view instead of leaving it hidden behind the keyboard. */
  app.addEventListener('focusin', handleEditorFocus);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(fitCanvas, 180);
  });
  if (dom.customFontInput) {
    dom.customFontInput.addEventListener('change', handleCustomFont);
  }
  if (dom.bgImageInput) {
    dom.bgImageInput.addEventListener('change', () => {
      handleBackgroundImage(dom.bgImageInput.files && dom.bgImageInput.files[0]);
      dom.bgImageInput.value = '';
    });
  }
  if (dom.bgVideoInput) {
    dom.bgVideoInput.addEventListener('change', () => {
      handleBackgroundVideo(dom.bgVideoInput.files && dom.bgVideoInput.files[0]);
      dom.bgVideoInput.value = '';
    });
  }
  if (dom.projectImport) {
    dom.projectImport.addEventListener('change', () => {
      handleProjectImport(dom.projectImport.files && dom.projectImport.files[0]);
      dom.projectImport.value = '';
    });
  }
  if (dom.exportDuration) {
    dom.exportDuration.addEventListener('input', () => {
      state.export.duration = clamp(Number(dom.exportDuration.value), 0.5, 30);
      updateExportUI();
    });
  }
  if (dom.exportWidth) {
    dom.exportWidth.addEventListener('change', () => {
      state.export.width = dom.exportWidth.value;
      updateExportUI();
    });
  }
  if (dom.exportFps) {
    dom.exportFps.addEventListener('change', () => {
      state.export.fps = Number(dom.exportFps.value) || 12;
      updateExportUI();
    });
  }
  if (dom.exportTransparent) {
    dom.exportTransparent.addEventListener('change', () => {
      state.export.transparent = dom.exportTransparent.checked;
      updateExportUI();
    });
  }
  document.addEventListener('keydown', handleKeydown);
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', (event) => {
      state.reducedMotion = event.matches;
      if (event.matches && state.playing) pausePreview();
    });
  }
  window.addEventListener('beforeunload', () => {
    saveAutosave(state.project);
  });
}

function handleClick(event) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const close = target.closest('[data-close-modal]');
  if (close) {
    closeModal(close.dataset.closeModal || undefined);
    return;
  }

  const tab = target.closest('[data-tab]');
  if (tab) {
    const group = tab.dataset.tabGroup;
    if (group === 'left') setLeftTab(tab.dataset.tab);
    else setRightTab(tab.dataset.tab);
    return;
  }

  const mobileTab = target.closest('[data-mobile-tab]');
  if (mobileTab) {
    const value = mobileTab.dataset.mobileTab;
    state.mobilePanel = value;
    if (['text', 'templates', 'fonts', 'presets', 'effects'].includes(value)) setLeftTab(value);
    else setRightTab(value);
    updateMobilePanel();
    return;
  }

  const action = target.closest('[data-action]');
  if (action) {
    runAction(action.dataset.action, action);
    return;
  }

  const layerSelect = target.closest('[data-select-layer]');
  if (layerSelect) {
    selectLayer(layerSelect.dataset.selectLayer);
    return;
  }
  const visible = target.closest('[data-toggle-visible]');
  if (visible) {
    toggleLayerVisibility(visible.dataset.toggleVisible);
    return;
  }
  const move = target.closest('[data-move-layer]');
  if (move) {
    moveLayer(move.dataset.moveLayer, Number(move.dataset.direction));
    return;
  }
  const duplicate = target.closest('[data-duplicate-layer]');
  if (duplicate) {
    duplicateLayer(duplicate.dataset.duplicateLayer);
    return;
  }
  const remove = target.closest('[data-delete-layer]');
  if (remove) {
    deleteLayer(remove.dataset.deleteLayer);
    return;
  }

  const align = target.closest('[data-align]');
  if (align) {
    const layer = currentLayer();
    if (!layer) return;
    pushHistory('align', true);
    layer.style.align = align.dataset.align;
    afterChange();
    return;
  }
  const unit = target.closest('[data-unit]');
  if (unit) {
    const layer = currentLayer();
    if (!layer) return;
    pushHistory('unit', true);
    layer.animation.unit = unit.dataset.unit;
    afterChange();
    return;
  }
  const bgType = target.closest('[data-bg-type]');
  if (bgType) {
    pushHistory('background-type', true);
    state.project.background.type = bgType.dataset.bgType;
    afterChange();
    updateBackgroundGroups();
    return;
  }

  const fontCard = target.closest('[data-font-card]');
  if (fontCard) {
    applyFont(fontCard.dataset.fontCard);
    renderFonts();
    return;
  }
  const presetCard = target.closest('[data-preset-card]');
  if (presetCard) {
    applyPreset(presetCard.dataset.presetCard);
    return;
  }
  const templateCard = target.closest('[data-template-card]');
  if (templateCard) {
    applyTemplate(templateCard.dataset.templateCard);
    return;
  }
  const effectCard = target.closest('[data-effect]');
  if (effectCard) {
    const effect = EFFECTS.find((item) => item.id === effectCard.dataset.effect);
    if (effect) applyEffect(effect);
    return;
  }

  const format = target.closest('[data-format]');
  if (format) {
    if (format.disabled) return;
    selectExportFormat(format.dataset.format);
    return;
  }
  const projectOpen = target.closest('[data-project-open]');
  if (projectOpen) {
    loadSavedProject(projectOpen.dataset.projectOpen);
    return;
  }
  const projectDelete = target.closest('[data-project-delete]');
  if (projectDelete) {
    if (window.confirm('Delete this saved project? The autosave copy is not affected.')) {
      deleteProject(projectDelete.dataset.projectDelete);
      renderProjectList();
      toast('Saved project deleted.', 'info');
    }
    return;
  }
}

function runAction(action, element) {
  switch (action) {
    case 'new':
      resetProject();
      break;
    case 'save':
      saveCurrentProject();
      break;
    case 'open':
      openProjectDialog();
      break;
    case 'export':
      openExportDialog();
      break;
    case 'undo':
      undo();
      break;
    case 'redo':
      redo();
      break;
    case 'play':
      togglePlay();
      break;
    case 'mobile-play':
      togglePlay();
      break;
    case 'replay':
      replayPreview();
      break;
    case 'mobile-replay':
      replayPreview();
      break;
    case 'add-layer':
      addLayer();
      break;
    case 'mobile-add-layer':
      addLayer();
      break;
    case 'duplicate':
      duplicateLayer();
      break;
    case 'delete-layer':
      deleteLayer();
      break;
    case 'mobile-delete-layer':
      deleteLayer();
      break;
    case 'mobile-undo':
      undo();
      break;
    case 'mobile-redo':
      redo();
      break;
    case 'mobile-export':
      openExportDialog();
      break;
    case 'toggle-loop':
    case 'mobile-loop':
      toggleLoopPreview();
      break;
    case 'clear':
      clearProject();
      break;
    case 'shortcuts':
      openModal('shortcuts');
      break;
    case 'export-start':
      startExport();
      break;
    case 'export-cancel':
      cancelExport();
      break;
    case 'export-download':
      if (state.export.lastBlob) {
        downloadBlob(state.export.lastBlob, state.export.lastName || 'animated-text');
      }
      break;
    case 'save-project':
      saveCurrentProject();
      renderProjectList();
      break;
    case 'export-json':
      downloadBlob(
        new Blob([projectToJson(state.project)], { type: 'application/json' }),
        safeName(state.project.name) + '.json'
      );
      toast('Project JSON downloaded.', 'ok');
      break;
    case 'import-json':
      if (dom.projectImport) dom.projectImport.click();
      break;
    case 'choose-image':
      if (dom.bgImageInput) dom.bgImageInput.click();
      break;
    case 'choose-video':
      if (dom.bgVideoInput) dom.bgVideoInput.click();
      break;
    case 'remove-image':
      removeBackgroundImage();
      break;
    case 'remove-video':
      removeBackgroundVideo();
      break;
    case 'toggle-guides':
      state.guides = !state.guides;
      if (element) element.setAttribute('aria-pressed', state.guides ? 'true' : 'false');
      fitCanvas();
      break;
    case 'close-export':
      if (state.export.busy) {
        toast('Cancel the export before closing this dialog.', 'warn');
      } else {
        closeModal('export');
      }
      break;
    case 'focus-export':
      if (dom.exportButton) dom.exportButton.focus();
      break;
    default:
      break;
  }
}

function handleInput(event) {
  const element = event.target instanceof Element ? event.target : null;
  if (!element) return;

  if (element.matches('[data-bind]') && element.tagName !== 'SELECT' && element.type !== 'checkbox') {
    applyControl(element);
    if (element.type === 'range') updateRangeFill(element);
    return;
  }
  if (element.matches('[data-project-name]')) {
    setProjectName(element.value);
    return;
  }
  if (element.matches('[data-layer-text]')) {
    const layer = currentLayer();
    if (!layer) return;
    pushHistory('layer-text', false);
    layer.text = element.value.slice(0, 2000);
    afterChange();
    const item = $('[data-layer-id="' + layer.id + '"] [data-layer-preview]', dom.layerList);
    if (item) item.textContent = layerPreview(layer);
    return;
  }
  if (element.matches('[data-layer-name]')) {
    const layer = currentLayer();
    if (!layer) return;
    pushHistory('layer-name', false);
    layer.name = element.value.slice(0, 80) || 'Layer';
    afterChange({ structure: true });
    return;
  }
  if (element.matches('[data-font-search]')) {
    state.fontQuery = element.value;
    renderFonts();
    return;
  }
  if (element.matches('[data-font-preview]')) {
    state.fontPreview = element.value;
    const sample = state.fontPreview.trim() || 'The quick brown fox';
    $$('[data-font-sample]', dom.fontList).forEach((node) => {
      node.textContent = sample;
    });
    return;
  }
  if (element.matches('[data-preset-search]')) {
    state.presetQuery = element.value;
    renderPresets();
    return;
  }
  if (element.matches('[data-template-search]')) {
    state.templateQuery = element.value;
    renderTemplates();
    return;
  }
  if (element.matches('[data-playhead]')) {
    /* Read the value before pausing: pausePreview refreshes the slider and
       would otherwise overwrite the position the user just chose. */
    const next = clamp(Number(element.value), 0, state.project.duration);
    state.playhead = next;
    state.posterFrame = false;
    pausePreview();
    updateRangeFill(element);
    renderNow();
  }
}

function handleChange(event) {
  const element = event.target instanceof Element ? event.target : null;
  if (!element) return;

  if (element.matches('[data-bind]') && (element.tagName === 'SELECT' || element.type === 'checkbox')) {
    applyControl(element);
    return;
  }
  if (element.matches('[data-size-preset]')) {
    const preset = SIZE_PRESETS.find((item) => item.id === element.value);
    if (preset && preset.id !== 'custom') {
      pushHistory('canvas-size', true);
      state.project.width = preset.width;
      state.project.height = preset.height;
      state.playhead = Math.min(state.playhead, state.project.duration);
      afterChange({ fit: true });
      announce('Canvas changed to ' + preset.width + ' × ' + preset.height + '.');
    }
    return;
  }
  if (element.matches('[data-zoom]')) {
    state.zoom = element.value;
    fitCanvas();
    return;
  }
  if (element.matches('[data-guides-toggle]')) {
    state.guides = element.checked;
    fitCanvas();
    return;
  }
  if (element.matches('[data-font-category]')) {
    state.fontCategory = element.value;
    renderFonts();
    return;
  }
  if (element.matches('[data-font-sort]')) {
    state.fontSort = element.value;
    renderFonts();
  }
}

function setLeftTab(tab) {
  state.leftTab = tab;
  if (['text', 'templates', 'fonts', 'presets', 'effects'].includes(tab)) state.mobilePanel = tab;
  $$('[data-tab-group="left"]', app).forEach((button) => {
    const selected = button.dataset.tab === tab;
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.tabIndex = selected ? 0 : -1;
  });
  $$('[data-left-pane]', app).forEach((pane) => {
    pane.hidden = pane.dataset.leftPane !== tab;
  });
  updateMobilePanel();
  requestAnimationFrame(() => {
    if (tab === 'fonts') {
      renderFonts();
    } else if (tab === 'presets' || tab === 'templates') {
      if (tab === 'templates') renderTemplates();
      else renderPresets();
    }
  });
}

function setRightTab(tab) {
  state.rightTab = tab;
  if (['style', 'animation', 'canvas'].includes(tab)) state.mobilePanel = tab;
  $$('[data-tab-group="right"]', app).forEach((button) => {
    const selected = button.dataset.tab === tab;
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.tabIndex = selected ? 0 : -1;
  });
  $$('[data-right-pane]', app).forEach((pane) => {
    pane.hidden = pane.dataset.rightPane !== tab;
  });
  updateMobilePanel();
}

function updateMobilePanel() {
  if (!app) return;
  app.dataset.mobilePanel = state.mobilePanel;
  $$('[data-mobile-tab]', app).forEach((button) => {
    const selected = button.dataset.mobileTab === state.mobilePanel;
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
}

/* ------------------------------------------------------------------ */
/* Fonts, media and project files                                      */
/* ------------------------------------------------------------------ */

async function ensureProjectFonts() {
  const families = [...new Set(state.project.layers.map((layer) => layer.style.font))];
  await Promise.all(
    families.map((family) => ensureFont(family, [400, 700, 900]).catch(() => false))
  );
  bumpFontEpoch();
  scheduleRender();
}

async function handleCustomFont(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    const entry = await registerCustomFont(file);
    populateFontSelect();
    applyFont(entry.family);
    renderFonts();
    toast(entry.fileName + ' uploaded and applied. It stays in this tab only.', 'ok');
  } catch (error) {
    toast(error.message || 'That font could not be loaded.', 'error');
  }
}

function releaseMedia() {
  if (state.media.bgImageUrl) URL.revokeObjectURL(state.media.bgImageUrl);
  if (state.media.bgVideoUrl) URL.revokeObjectURL(state.media.bgVideoUrl);
  state.media.bgImage = null;
  state.media.bgVideo = null;
  state.media.bgImageUrl = '';
  state.media.bgVideoUrl = '';
  if (dom.bgImageName) dom.bgImageName.textContent = 'No image';
  if (dom.bgVideoName) dom.bgVideoName.textContent = 'No video';
}

async function handleBackgroundImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    toast('Choose an image file (JPG, PNG, WebP or GIF).', 'error');
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    toast('That image is larger than 25 MB. Use a smaller background.', 'error');
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    await image.decode();
    if (state.media.bgImageUrl) URL.revokeObjectURL(state.media.bgImageUrl);
    if (state.media.bgVideoUrl) {
      URL.revokeObjectURL(state.media.bgVideoUrl);
      state.media.bgVideo = null;
      state.media.bgVideoUrl = '';
    }
    state.media.bgImage = image;
    state.media.bgImageUrl = url;
    pushHistory('background-image', true);
    state.project.background.type = 'image';
    state.project.background.imageName = file.name;
    afterChange();
    updateBackgroundGroups();
    announce('Background image loaded locally.');
  } catch (error) {
    URL.revokeObjectURL(url);
    toast('That image could not be decoded in this browser.', 'error');
  }
}

async function handleBackgroundVideo(file) {
  if (!file) return;
  if (!file.type.startsWith('video/')) {
    toast('Choose a video file (MP4, WebM or MOV).', 'error');
    return;
  }
  if (file.size > 80 * 1024 * 1024) {
    toast('That video is larger than 80 MB. Use a shorter or smaller background clip.', 'error');
    return;
  }
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url;
  try {
    await new Promise((resolve, reject) => {
      video.addEventListener('loadeddata', resolve, { once: true });
      video.addEventListener('error', () => reject(new Error('Video decode failed')), { once: true });
      video.load();
    });
    if (state.media.bgVideoUrl) URL.revokeObjectURL(state.media.bgVideoUrl);
    if (state.media.bgImageUrl) {
      URL.revokeObjectURL(state.media.bgImageUrl);
      state.media.bgImage = null;
      state.media.bgImageUrl = '';
    }
    state.media.bgVideo = video;
    state.media.bgVideoUrl = url;
    pushHistory('background-video', true);
    state.project.background.type = 'video';
    state.project.background.videoName = file.name;
    afterChange();
    updateBackgroundGroups();
    announce('Background video loaded locally. Playback is muted and loops with the preview.');
  } catch (error) {
    URL.revokeObjectURL(url);
    toast('That video could not be decoded in this browser.', 'error');
  }
}

function removeBackgroundImage() {
  if (state.media.bgImageUrl) URL.revokeObjectURL(state.media.bgImageUrl);
  state.media.bgImage = null;
  state.media.bgImageUrl = '';
  state.project.background.imageName = '';
  if (state.project.background.type === 'image') state.project.background.type = 'solid';
  afterChange();
  updateBackgroundGroups();
}

function removeBackgroundVideo() {
  if (state.media.bgVideo) state.media.bgVideo.pause();
  if (state.media.bgVideoUrl) URL.revokeObjectURL(state.media.bgVideoUrl);
  state.media.bgVideo = null;
  state.media.bgVideoUrl = '';
  state.project.background.videoName = '';
  if (state.project.background.type === 'video') state.project.background.type = 'solid';
  afterChange();
  updateBackgroundGroups();
}

function saveCurrentProject() {
  try {
    const id = saveProject(state.project);
    state.project.id = id;
    updateAutosaveStatus('Saved to this browser');
    toast('Project saved in this browser.', 'ok');
  } catch (error) {
    toast(error.message || 'The project could not be saved.', 'error');
  }
}

function openProjectDialog() {
  renderProjectList();
  openModal('projects');
}

function renderProjectList() {
  if (!dom.projectList) return;
  const projects = listProjects();
  if (!projects.length) {
    dom.projectList.innerHTML =
      '<div class="ts-empty"><strong>No saved projects yet.</strong><span>Use Save project to keep a copy in this browser, or download the project JSON.</span></div>';
    return;
  }
  dom.projectList.innerHTML = projects
    .map(
      (project) =>
        '<div class="ts-project-row">' +
        '<div><strong>' +
        escapeHtml(project.name) +
        '</strong><small>' +
        (project.updatedAt ? new Date(project.updatedAt).toLocaleString() : 'Saved locally') +
        '</small></div>' +
        '<div class="ts-project-actions">' +
        '<button class="ts-btn ts-btn-small ts-btn-primary" type="button" data-project-open="' +
        escapeHtml(project.id) +
        '">Open</button>' +
        '<button class="ts-btn ts-btn-small ts-btn-ghost" type="button" data-project-delete="' +
        escapeHtml(project.id) +
        '">Delete</button>' +
        '</div></div>'
    )
    .join('');
}

function loadSavedProject(id) {
  const project = getProject(id);
  if (!project) {
    toast('That saved project could not be found.', 'error');
    return;
  }
  state.project = sanitizeProject(project);
  state.project.id = id;
  state.playhead = Math.min(1.4, state.project.duration);
  state.posterFrame = true;
  state.playing = false;
  releaseMedia();
  afterChange({ structure: true, fit: true });
  closeModal('projects');
  toast('Project opened from this browser.', 'ok');
}

async function handleProjectImport(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const project = parseProjectJson(text);
    state.project = project;
    state.playhead = Math.min(1.4, state.project.duration);
    state.posterFrame = true;
    state.playing = false;
    releaseMedia();
    afterChange({ structure: true, fit: true });
    closeModal('projects');
    toast('Project JSON imported.', 'ok');
  } catch (error) {
    toast(error.message || 'That project JSON could not be read.', 'error');
  }
}

/* ------------------------------------------------------------------ */
/* Dialogs                                                             */
/* ------------------------------------------------------------------ */

function openModal(name) {
  const modal =
    name === 'export'
      ? dom.exportModal
      : name === 'projects'
        ? dom.projectModal
        : dom.shortcutsModal;
  if (!modal) return;
  state.dialogs[name] = true;
  modal.hidden = false;
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('ts-modal-open');
  const focusable = modal.querySelector(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (focusable) {
    window.setTimeout(() => focusable.focus(), 30);
  }
}

function closeModal(name) {
  const resolved =
    name ||
    (state.dialogs.export ? 'export' : state.dialogs.projects ? 'projects' : state.dialogs.shortcuts ? 'shortcuts' : '');
  if (!resolved) return;
  if (resolved === 'export' && state.export.busy) {
    toast('Cancel the export before closing this dialog.', 'warn');
    return;
  }
  state.dialogs[resolved] = false;
  const modal =
    resolved === 'export'
      ? dom.exportModal
      : resolved === 'projects'
        ? dom.projectModal
        : dom.shortcutsModal;
  if (modal) {
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
  }
  if (!state.dialogs.export && !state.dialogs.projects && !state.dialogs.shortcuts) {
    document.body.classList.remove('ts-modal-open');
  }
  const trigger = $('[data-action="' + (resolved === 'export' ? 'export' : resolved === 'projects' ? 'open' : 'shortcuts') + '"]', app);
  if (trigger) trigger.focus();
}

function openExportDialog() {
  state.export.busy = false;
  state.export.error = '';
  state.export.lastBlob = null;
  state.export.lastName = '';
  state.export.format = 'gif';
  state.export.width = '480';
  state.export.fps = 12;
  state.export.duration = Math.min(state.project.duration, 30);
  state.export.transparent = state.project.background.type === 'transparent';
  renderExportFormats(formatSupport());
  updateExportUI();
  openModal('export');
  /* Confirm the real encoder for the current canvas before the user commits. */
  const dimensions = exportDimensions();
  probeVideoSupport(dimensions.width, dimensions.height).then(() => {
    if (!state.export.busy) {
      renderExportFormats(formatSupport());
      updateExportUI();
    }
  });
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

function formatSupport() {
  const support = videoSupport();
  return {
    gif: { available: true, reason: '' },
    webm: {
      available: Boolean(support.webm),
      reason: support.webm ? '' : 'This browser cannot encode VP9 WebM. Use GIF, PNG or a PNG sequence.'
    },
    mp4: {
      available: Boolean(support.mp4),
      reason: support.mp4 ? '' : 'This browser cannot encode H.264 MP4. Use WebM, GIF or PNG frames.'
    },
    'transparent-webm': {
      available: false,
      reason: 'Alpha WebM is not verified in this browser, so transparent WebM is not offered. Use transparent GIF, PNG or PNG frames.'
    },
    png: { available: true, reason: '' },
    svg: { available: true, reason: '' },
    zip: { available: true, reason: '' }
  };
}

function renderExportFormats(support = formatSupport()) {
  if (!dom.exportFormats) return;
  dom.exportFormats.innerHTML = EXPORT_FORMATS.map((format) => {
    const capability = support[format.id] || { available: false, reason: 'Unavailable.' };
    const selected = state.export.format === format.id;
    return (
      '<button type="button" class="ts-format-card' +
      (selected ? ' is-selected' : '') +
      '" data-format="' +
      format.id +
      '" aria-pressed="' +
      (selected ? 'true' : 'false') +
      '"' +
      (capability.available ? '' : ' disabled') +
      ' title="' +
      escapeHtml(capability.available ? format.note : capability.reason) +
      '">' +
      '<span class="ts-format-name">' +
      format.label +
      '</span>' +
      '<span class="ts-format-note">' +
      escapeHtml(capability.available ? format.note : capability.reason) +
      '</span>' +
      '<span class="ts-format-badge">' +
      (capability.available ? (format.kind === 'still' ? 'Still' : 'Animated') : 'Unavailable') +
      '</span>' +
      '</button>'
    );
  }).join('');
}

function selectExportFormat(id) {
  const support = formatSupport();
  if (!support[id] || !support[id].available) return;
  state.export.format = id;
  const format = EXPORT_FORMATS.find((item) => item.id === id);
  if (id === 'png' || id === 'svg') {
    state.export.width = 'original';
    state.export.duration = Math.min(state.project.duration, 30);
  } else if (id === 'gif') {
    state.export.width = '480';
    state.export.fps = 12;
    state.export.duration = Math.min(state.project.duration, 30);
    state.export.transparent = state.project.background.type === 'transparent';
  } else if (id === 'zip') {
    state.export.width = '720';
    state.export.fps = 15;
    state.export.duration = Math.min(state.project.duration, 30);
  } else {
    state.export.width = '720';
    state.export.fps = 30;
    state.export.duration = Math.min(state.project.duration, 30);
  }
  if (format && format.kind === 'still') state.export.transparent = state.project.background.type === 'transparent';
  renderExportFormats(support);
  updateExportUI();
}

function exportDimensions() {
  if (state.export.width === 'original') {
    return { width: state.project.width, height: state.project.height };
  }
  const width = Math.max(64, Number(state.export.width) || 480);
  const height = Math.max(1, Math.round((width / state.project.width) * state.project.height));
  return { width, height };
}

function updateExportUI() {
  if (!dom.exportFormats) return;
  const format = EXPORT_FORMATS.find((item) => item.id === state.export.format) || EXPORT_FORMATS[0];
  const support = formatSupport();
  if (!support[format.id].available) {
    state.export.format = 'gif';
    return updateExportUI();
  }
  const dimensions = exportDimensions();
  const isStill = format.kind === 'still';
  const frames = Math.round(state.export.fps * state.export.duration);
  const tooManyFrames = (state.export.format === 'gif' || state.export.format === 'zip') && frames > 300;
  const transparentSupported = ['gif', 'png', 'zip'].includes(state.export.format);

  $$('[data-format]', dom.exportFormats).forEach((card) => {
    const selected = card.dataset.format === state.export.format;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });

  if (dom.exportWidth) {
    dom.exportWidth.value = state.export.width;
    dom.exportWidth.disabled = state.export.busy;
  }
  if (dom.exportFps) {
    dom.exportFps.value = String(state.export.fps);
    dom.exportFps.disabled = state.export.busy || isStill;
  }
  if (dom.exportDuration) {
    dom.exportDuration.value = String(state.export.duration);
    dom.exportDuration.disabled = state.export.busy || isStill;
    dom.exportDuration.max = String(Math.min(30, state.project.duration));
  }
  if (dom.exportTransparent) {
    dom.exportTransparent.checked = state.export.transparent && transparentSupported;
    dom.exportTransparent.disabled = state.export.busy || !transparentSupported;
    const label = dom.exportTransparent.closest('.ts-check');
    if (label) label.hidden = !transparentSupported;
  }
  if (dom.exportTitle) {
    dom.exportTitle.textContent = 'Export ' + format.label;
  }

  const estimated = estimateBytes(
    state.export.format,
    dimensions.width,
    dimensions.height,
    state.export.fps,
    state.export.duration,
    state.project.layers.map((layer) => layer.text).join(' ').length
  );
  if (dom.exportEstimate) {
    dom.exportEstimate.textContent =
      dimensions.width +
      ' × ' +
      dimensions.height +
      ' · ' +
      (isStill ? '1 frame' : frames + ' frames') +
      ' · ~' +
      formatBytes(estimated);
  }

  let note = '';
  if (tooManyFrames) {
    note = 'This would create ' + frames + ' frames. GIF and ZIP exports are capped at 300 frames; reduce duration or frame rate.';
  } else if (state.export.format === 'gif') {
    note = 'GIF uses a 256-colour palette, so subtle gradients may band. The file loops forever in browsers and most viewers.';
  } else if (state.export.format === 'svg') {
    note = 'SVG is a single frame with real vector text. Per-character motion is frozen at the playhead.';
  } else if (state.export.format === 'png') {
    note = 'PNG is a single frame at the playhead. Transparent backgrounds stay transparent.';
  } else if (state.export.format === 'zip') {
    note = 'Every frame is a numbered PNG inside a standard ZIP. Large sequences can take a while on a phone.';
  } else if (state.export.format === 'mp4') {
    note = 'MP4 contains exactly ' + state.export.duration + 's, encoded frame by frame with this browser’s H.264 encoder. Whether it repeats depends on the player; use its loop setting. Closing the tab cancels the export.';
  } else if (state.export.format === 'webm') {
    note = 'WebM contains exactly ' + state.export.duration + 's, encoded frame by frame with VP9 in this tab. Looping is player-dependent; the file itself does not auto-loop. No alpha channel.';
  }
  if (dom.exportNote) dom.exportNote.textContent = note;

  const canExport = !state.export.busy && !tooManyFrames;
  if (dom.exportButton) {
    dom.exportButton.disabled = !canExport;
    dom.exportButton.textContent = state.export.busy ? 'Exporting…' : 'Export ' + format.label;
  }
  if (dom.exportCancel) dom.exportCancel.disabled = !state.export.busy;
  if (dom.exportDownload) {
    dom.exportDownload.hidden = !state.export.lastBlob;
  }
  if (dom.exportError) {
    dom.exportError.hidden = !state.export.error;
    dom.exportError.textContent = state.export.error;
  }
  if (!state.export.busy) {
    setExportProgress(0, state.export.error ? 'Ready to try again.' : 'Ready.');
  }
}

function setExportProgress(ratio, text) {
  if (dom.exportProgressBar) {
    dom.exportProgressBar.style.width = Math.round(clamp(ratio, 0, 1) * 100) + '%';
  }
  if (dom.exportProgressText) dom.exportProgressText.textContent = text || '';
}

async function startExport() {
  if (state.export.busy) return;
  const format = state.export.format;
  const support = formatSupport();
  if (!support[format].available) {
    state.export.error = support[format].reason;
    updateExportUI();
    return;
  }
  const dimensions = exportDimensions();
  const frames = Math.round(state.export.fps * state.export.duration);
  if ((format === 'gif' || format === 'zip') && frames > 300) {
    state.export.error = 'Reduce the duration or frame rate to 300 frames or fewer.';
    updateExportUI();
    return;
  }

  state.export.busy = true;
  state.export.error = '';
  state.export.lastBlob = null;
  state.export.signal = { cancelled: false };
  updateExportUI();
  setExportProgress(0, 'Preparing fonts and canvas…');
  pausePreview();
  await ensureProjectFonts();

  const transparent = state.export.transparent && ['gif', 'png', 'zip', 'svg'].includes(format);
  const project = clone(state.project);
  if (transparent) project.background = { ...project.background, type: 'transparent' };
  const signal = state.export.signal;
  const onProgress = (ratio, text) => setExportProgress(ratio, text);

  try {
    let blob;
    let extension;
    if (format === 'png') {
      await prepareExportFrame(project, state.media, state.playhead);
      blob = await exportPng(project, state.playhead, state.media);
      extension = 'png';
      setExportProgress(1, 'PNG ready.');
    } else if (format === 'svg') {
      await prepareExportFrame(project, state.media, state.playhead);
      blob = exportSvg(project, state.playhead, state.media);
      extension = 'svg';
      setExportProgress(1, 'SVG ready.');
    } else if (format === 'gif') {
      blob = await exportGif(project, {
        width: dimensions.width,
        fps: state.export.fps,
        duration: state.export.duration,
        transparent,
        media: state.media,
        onProgress,
        signal
      });
      extension = 'gif';
    } else if (format === 'zip') {
      blob = await exportPngSequence(project, {
        width: dimensions.width,
        fps: state.export.fps,
        duration: state.export.duration,
        media: state.media,
        onProgress,
        signal
      });
      extension = 'zip';
    } else if (format === 'webm' || format === 'mp4') {
      blob = await exportVideo(project, {
        format,
        width: dimensions.width,
        fps: state.export.fps,
        duration: state.export.duration,
        media: state.media,
        onProgress,
        signal
      });
      extension = format;
    } else {
      throw new Error('That format is not available.');
    }

    const name = safeName(state.project.name) + '-text.' + extension;
    state.export.lastBlob = blob;
    state.export.lastName = name;
    downloadBlob(blob, name);
    setExportProgress(1, 'Downloaded ' + name + ' · ' + formatBytes(blob.size));
    toast('Export complete: ' + formatBytes(blob.size) + '.', 'ok');
  } catch (error) {
    if (error instanceof ExportCancelled || (signal && signal.cancelled)) {
      state.export.error = 'Export cancelled. Nothing was downloaded.';
      setExportProgress(0, 'Cancelled.');
    } else {
      state.export.error = error && error.message ? error.message : 'The export failed. Try a different format.';
      setExportProgress(0, 'Export failed.');
    }
  } finally {
    state.export.busy = false;
    state.export.signal = null;
    /* Export walks the background video through the timeline. Put it back on
       the frame the editor is showing so the preview does not appear to jump. */
    if (state.media.bgVideo) {
      state.media.bgVideo.pause();
      const videoDuration = state.media.bgVideo.duration || 1;
      state.media.bgVideo.currentTime = state.playhead % videoDuration;
    }
    updateExportUI();
    renderNow();
  }
}

function cancelExport() {
  if (state.export.signal) {
    state.export.signal.cancelled = true;
    setExportProgress(0, 'Cancelling…');
    if (dom.exportCancel) dom.exportCancel.disabled = true;
  }
}

/* ------------------------------------------------------------------ */
/* Keyboard shortcuts                                                  */
/* ------------------------------------------------------------------ */

function handleKeydown(event) {
  if (event.key === 'Escape') {
    if (state.dialogs.export || state.dialogs.projects || state.dialogs.shortcuts) {
      event.preventDefault();
      closeModal();
    }
    return;
  }
  if (event.key === 'Tab' && (state.dialogs.export || state.dialogs.projects || state.dialogs.shortcuts)) {
    trapModalFocus(event);
    return;
  }

  const element = event.target instanceof Element ? event.target : null;
  const typing =
    element &&
    (element.matches('input, textarea, select, [contenteditable="true"]') ||
      element.closest('[contenteditable="true"]'));
  if (typing) return;

  /* Roving tab focus for the two tablists. */
  const focusedTab = element && element.closest('[role="tab"]');
  if (focusedTab && event.key.startsWith('Arrow')) {
    const list = focusedTab.closest('[role="tablist"]');
    const tabs = list ? Array.from(list.querySelectorAll('[role="tab"]')) : [];
    const index = tabs.indexOf(focusedTab);
    if (tabs.length > 1 && index !== -1) {
      const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
      const next = tabs[(index + (forward ? 1 : -1) + tabs.length) % tabs.length];
      event.preventDefault();
      next.focus();
      next.click();
      return;
    }
  }

  const mod = event.ctrlKey || event.metaKey;
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    if (event.shiftKey) redo();
    else undo();
    return;
  }
  if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    redo();
    return;
  }
  if (mod && event.key.toLowerCase() === 's') {
    event.preventDefault();
    saveCurrentProject();
    return;
  }
  if (mod && event.key.toLowerCase() === 'e') {
    event.preventDefault();
    openExportDialog();
    return;
  }
  if (mod && event.key.toLowerCase() === 'd') {
    event.preventDefault();
    duplicateLayer();
    return;
  }
  /* Leave normal activation keys alone when a button or link has focus. */
  const control =
    element &&
    element.closest('button, a, [role="button"], summary, [role="tab"]');
  if (
    control &&
    (event.key === ' ' ||
      event.key === 'Enter' ||
      event.key === 'Delete' ||
      event.key === 'Backspace' ||
      event.key === 'r' ||
      event.key === 'R' ||
      event.key.startsWith('Arrow'))
  ) {
    return;
  }
  if (event.key === ' ' && !state.dialogs.export && !state.dialogs.projects) {
    event.preventDefault();
    togglePlay();
    return;
  }
  if (event.key.toLowerCase() === 'r' && !mod) {
    event.preventDefault();
    replayPreview();
    return;
  }
  if (event.key === '?' || (event.shiftKey && event.key === '/')) {
    event.preventDefault();
    openModal('shortcuts');
    return;
  }
  if ((event.key === 'Delete' || event.key === 'Backspace') && !mod) {
    event.preventDefault();
    deleteLayer();
    return;
  }
  if (event.key.startsWith('Arrow') && !mod) {
    const layer = currentLayer();
    if (!layer) return;
    const step = event.shiftKey ? 0.02 : 0.005;
    let changed = false;
    if (event.key === 'ArrowLeft') {
      layer.x = clamp(layer.x - step, -0.5, 1.5);
      changed = true;
    } else if (event.key === 'ArrowRight') {
      layer.x = clamp(layer.x + step, -0.5, 1.5);
      changed = true;
    } else if (event.key === 'ArrowUp') {
      layer.y = clamp(layer.y - step, -0.5, 1.5);
      changed = true;
    } else if (event.key === 'ArrowDown') {
      layer.y = clamp(layer.y + step, -0.5, 1.5);
      changed = true;
    }
    if (changed) {
      event.preventDefault();
      pushHistory('nudge', false);
      afterChange();
    }
  }
}

function trapModalFocus(event) {
  const modal = state.dialogs.export
    ? dom.exportModal
    : state.dialogs.projects
      ? dom.projectModal
      : dom.shortcutsModal;
  if (!modal) return;
  const focusable = $$(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    modal
  ).filter((node) => !node.hidden && node.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}

