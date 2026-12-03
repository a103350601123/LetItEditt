/* LetitEdit AI Voice Enhancer — local speech denoising.
 *
 * The page decodes the recording in a 48 kHz OfflineAudioContext, runs the
 * RNNoise recurrent neural network through an AudioWorklet, trims the model's
 * measured 992-sample algorithmic delay, and writes a 16-bit PCM WAV. The binary
 * is served from this site; audio never leaves the browser tab.
 *
 * RNNoise is a genuine neural network (xiph/rnnoise), not an EQ or noise gate.
 * The worklet build is MIT/Apache-2.0/BSD-3-Clause licensed; the notices are in
 * vendor/rnnoise.
 */

import { encodeWav } from './audio-codecs.js';

const SAMPLE_RATE = 48000;
/* Measured by cross-correlating the worklet output against the input at four
 * points in a spoken sample. The value was stable at 992 samples (20.67 ms). */
const MODEL_DELAY = 992;
const MAX_BYTES = 200 * 1024 * 1024;
const MAX_SECONDS = 10 * 60;
const WORKLET_URL = '/vendor/rnnoise/rnnoise-worklet.js';
const WASM_URL = '/vendor/rnnoise/rnnoise.wasm';
const WASM_SIMD_URL = '/vendor/rnnoise/rnnoise_simd.wasm';
const AUDIO_EXTENSIONS = /\.(mp3|wav|wave|m4a|m4b|aac|ogg|oga|opus|flac|webm|aif|aiff)$/i;

const state = {
  file: null,
  originalBuffer: null,
  originalUrl: '',
  enhancedUrl: '',
  enhancedMeta: null,
  mode: 'original',
  processing: false,
  wasmPromise: null,
  supported: false
};

const dom = {};

function cacheDom() {
  dom.panel = document.querySelector('[data-panel]');
  dom.drop = document.querySelector('[data-dropzone]');
  dom.fileInput = document.querySelector('[data-file-input]');
  dom.browse = document.querySelector('[data-browse]');
  dom.support = document.querySelector('[data-support]');
  dom.supportText = document.querySelector('[data-support-text]');
  dom.error = document.querySelector('[data-error]');
  dom.loading = document.querySelector('[data-loading]');
  dom.loadingText = document.querySelector('[data-loading-text]');
  dom.editor = document.querySelector('[data-editor]');
  dom.fileName = document.querySelector('[data-file-name]');
  dom.fileMeta = document.querySelector('[data-file-meta]');
  dom.change = document.querySelector('[data-change]');
  dom.remove = document.querySelector('[data-remove]');
  dom.audio = document.querySelector('[data-audio]');
  dom.abOriginal = document.querySelector('[data-ab-original]');
  dom.abEnhanced = document.querySelector('[data-ab-enhanced]');
  dom.abStatus = document.querySelector('[data-ab-status]');
  dom.enhance = document.querySelector('[data-enhance]');
  dom.progress = document.querySelector('[data-progress]');
  dom.progressTrack = document.querySelector('[data-progress-track]');
  dom.progressBar = document.querySelector('[data-progress-bar]');
  dom.progressLabel = document.querySelector('[data-progress-label]');
  dom.result = document.querySelector('[data-result]');
  dom.resultName = document.querySelector('[data-result-name]');
  dom.resultFormat = document.querySelector('[data-result-format]');
  dom.resultDuration = document.querySelector('[data-result-duration]');
  dom.resultRate = document.querySelector('[data-result-rate]');
  dom.resultChannels = document.querySelector('[data-result-channels]');
  dom.resultSize = document.querySelector('[data-result-size]');
  dom.download = document.querySelector('[data-download]');
  dom.another = document.querySelector('[data-another]');
  dom.uploadAnother = document.querySelector('[data-upload-another]');
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                      */
/* ------------------------------------------------------------------ */

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const minutes = Math.floor(total / 60);
  const rest = total - minutes * 60;
  return String(minutes).padStart(2, '0') + ':' + rest.toFixed(1).padStart(4, '0');
}

function channelLabel(count) {
  if (count === 1) return 'Mono';
  if (count === 2) return 'Stereo';
  return count + ' channels';
}

function isAudioFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('audio/')) return true;
  return AUDIO_EXTENSIONS.test(file.name || '');
}

function outputName(name) {
  const base = (name || 'recording').replace(/\.[^.]+$/, '') || 'recording';
  return base + '-enhanced.wav';
}

function clearError() {
  dom.error.hidden = true;
  dom.error.textContent = '';
}

function showError(message) {
  dom.error.textContent = message;
  dom.error.hidden = false;
  dom.error.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function setLoading(visible, text) {
  dom.loading.hidden = !visible;
  if (text) dom.loadingText.textContent = text;
  if (visible) dom.drop.hidden = true;
}

function setStage(label, fraction, determinate) {
  if (!label) {
    dom.progress.hidden = true;
    return;
  }
  dom.progress.hidden = false;
  dom.progressLabel.textContent = label;
  if (determinate) {
    dom.progress.classList.remove('is-indeterminate');
    const value = Math.max(0, Math.min(1, fraction));
    dom.progressBar.style.width = (value * 100).toFixed(1) + '%';
    dom.progressTrack.setAttribute('aria-valuenow', String(Math.round(value * 100)));
  } else {
    dom.progress.classList.add('is-indeterminate');
    dom.progressBar.style.width = '';
    dom.progressTrack.removeAttribute('aria-valuenow');
  }
}

function releaseUrls() {
  if (state.originalUrl) {
    URL.revokeObjectURL(state.originalUrl);
    state.originalUrl = '';
  }
  if (state.enhancedUrl) {
    URL.revokeObjectURL(state.enhancedUrl);
    state.enhancedUrl = '';
  }
}

function supportsSimd() {
  try {
    return WebAssembly.validate(new Uint8Array([
      0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0,
      10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
    ]));
  } catch (error) {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Support                                                            */
/* ------------------------------------------------------------------ */

function detectSupport() {
  const offline = typeof OfflineAudioContext === 'function' || typeof webkitOfflineAudioContext === 'function';
  const worklet = typeof AudioWorkletNode === 'function';
  const wasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';
  return { offline, worklet, wasm, ok: offline && worklet && wasm };
}

function updateSupport() {
  const support = detectSupport();
  state.supported = support.ok;
  dom.support.hidden = false;

  if (!support.ok) {
    const missing = [];
    if (!support.offline) missing.push('OfflineAudioContext');
    if (!support.worklet) missing.push('AudioWorklet');
    if (!support.wasm) missing.push('WebAssembly');
    dom.support.dataset.tone = 'error';
    dom.supportText.textContent =
      'This browser cannot run the local speech model because it is missing ' +
      missing.join(', ') +
      '. Use a current version of Chrome, Edge or Firefox. Safari 14.1 or newer may work; try a short clip first.';
    dom.drop.classList.add('is-disabled');
    dom.browse.disabled = true;
    dom.fileInput.disabled = true;
    dom.enhance.disabled = true;
    return;
  }

  dom.support.dataset.tone = 'info';
  dom.supportText.textContent =
    'The RNNoise neural network runs inside this browser tab. The model is about 150 KB and is cached after the first use; your recording is never uploaded.';
  dom.drop.classList.remove('is-disabled');
  dom.browse.disabled = false;
  dom.fileInput.disabled = false;
  dom.enhance.disabled = !state.originalBuffer || state.processing;
}

/* ------------------------------------------------------------------ */
/* Decoding                                                           */
/* ------------------------------------------------------------------ */

function makeContext(channels, frames, rate) {
  const Ctor = typeof OfflineAudioContext === 'function' ? OfflineAudioContext : webkitOfflineAudioContext;
  return new Ctor(channels, frames, rate);
}

async function decodeFile(file) {
  const bytes = await file.arrayBuffer();
  const decodeContext = makeContext(1, SAMPLE_RATE, SAMPLE_RATE);
  const decoded = await decodeContext.decodeAudioData(bytes);

  if (decoded.sampleRate !== SAMPLE_RATE) {
    const resampled = await resampleBuffer(decoded);
    return resampled;
  }
  return decoded;
}

async function resampleBuffer(buffer) {
  const frames = Math.max(1, Math.ceil(buffer.duration * SAMPLE_RATE));
  const context = makeContext(buffer.numberOfChannels, frames, SAMPLE_RATE);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start(0);
  return context.startRendering();
}

function downmixToStereo(buffer) {
  if (buffer.numberOfChannels <= 2) return buffer;
  const frames = buffer.length;
  const context = makeContext(2, frames, buffer.sampleRate);
  const output = context.createBuffer(2, frames, buffer.sampleRate);
  const left = output.getChannelData(0);
  const right = output.getChannelData(1);
  const channels = [];
  for (let index = 0; index < buffer.numberOfChannels; index += 1) {
    channels.push(buffer.getChannelData(index));
  }
  for (let frame = 0; frame < frames; frame += 1) {
    let leftSum = 0;
    let rightSum = 0;
    let leftCount = 0;
    let rightCount = 0;
    for (let index = 0; index < channels.length; index += 1) {
      if (index % 2 === 0) {
        leftSum += channels[index][frame];
        leftCount += 1;
      } else {
        rightSum += channels[index][frame];
        rightCount += 1;
      }
    }
    left[frame] = leftSum / Math.max(1, leftCount);
    right[frame] = rightSum / Math.max(1, rightCount);
  }
  return output;
}

/* ------------------------------------------------------------------ */
/* File loading                                                       */
/* ------------------------------------------------------------------ */

async function loadFile(file) {
  if (state.processing) return;
  if (!isAudioFile(file)) {
    showError('Choose an audio file such as MP3, WAV, M4A, AAC, OGG, FLAC or WebM.');
    return;
  }
  if (file.size > MAX_BYTES) {
    showError('That file is over the 200 MB limit. Try a shorter recording or a smaller file.');
    return;
  }
  if (!state.supported) {
    showError('This browser cannot run the local speech model. Use a current browser with AudioWorklet and WebAssembly.');
    return;
  }

  clearError();
  const hadFile = Boolean(state.originalBuffer);
  dom.audio.pause();
  setLoading(true, 'Reading audio…');

  try {
    const decoded = await decodeFile(file);
    if (decoded.duration > MAX_SECONDS) {
      throw new Error('That recording is longer than 10 minutes. Try a shorter clip, or trim it with the Audio Trimmer first.');
    }
    const buffer = downmixToStereo(decoded);
    releaseUrls();
    state.file = file;
    state.originalBuffer = buffer;
    state.enhancedMeta = null;
    state.mode = 'original';
    state.originalUrl = URL.createObjectURL(file);

    dom.fileName.textContent = file.name || 'Recording';
    dom.fileMeta.textContent =
      formatDuration(buffer.duration) + ' · ' + buffer.sampleRate.toLocaleString('en-US') +
      ' Hz · ' + channelLabel(buffer.numberOfChannels) + ' · ' + formatBytes(file.size);

    dom.audio.src = state.originalUrl;
    dom.audio.load();
    dom.abOriginal.setAttribute('aria-pressed', 'true');
    dom.abEnhanced.setAttribute('aria-pressed', 'false');
    dom.abEnhanced.disabled = true;
    dom.abStatus.textContent = 'The original recording is ready. Press Enhance speech to run the model.';

    setLoading(false);
    dom.drop.hidden = true;
    dom.editor.hidden = false;
    dom.result.hidden = true;
    dom.progress.hidden = true;
    dom.enhance.disabled = false;
  } catch (error) {
    setLoading(false);
    /* Keep a previously loaded recording usable if a new decode fails. */
    dom.editor.hidden = !hadFile;
    dom.drop.hidden = hadFile;
    updateSupport();
    showError(
      error && error.message
        ? error.message
        : 'That audio could not be decoded. Try a WAV or MP3 file, or play it in this browser first.'
    );
  }
}

function resetPlayback() {
  dom.audio.pause();
  dom.audio.removeAttribute('src');
  dom.audio.load();
}

/* ------------------------------------------------------------------ */
/* Model loading                                                      */
/* ------------------------------------------------------------------ */

function loadWasmBinary() {
  if (!state.wasmPromise) {
    const url = supportsSimd() ? WASM_SIMD_URL : WASM_URL;
    state.wasmPromise = fetch(url, { cache: 'force-cache' })
      .then((response) => {
        if (!response.ok) throw new Error('The speech model could not be downloaded. Check your connection and try again.');
        return response.arrayBuffer();
      })
      .catch((error) => {
        state.wasmPromise = null;
        throw error;
      });
  }
  return state.wasmPromise;
}

function waitForReady(node) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      node.port.removeEventListener('message', onMessage);
      reject(new Error('The speech model did not start in time. Reload the page or try a shorter clip.'));
    }, 20000);

    function onMessage(event) {
      if (event.data !== 'ready') return;
      clearTimeout(timer);
      node.port.removeEventListener('message', onMessage);
      resolve();
    }

    node.port.addEventListener('message', onMessage);
    node.port.start();
  });
}

/* ------------------------------------------------------------------ */
/* Enhancement                                                        */
/* ------------------------------------------------------------------ */

async function enhance() {
  if (!state.originalBuffer || state.processing || !state.supported) return;
  state.processing = true;
  dom.enhance.disabled = true;
  dom.change.disabled = true;
  dom.remove.disabled = true;
  dom.abOriginal.disabled = true;
  dom.abEnhanced.disabled = true;
  clearError();

  try {
    setStage('Loading the speech model…', 0.08, false);
    const wasmBinary = await loadWasmBinary();

    const channels = state.originalBuffer.numberOfChannels;
    const frames = state.originalBuffer.length;
    const context = makeContext(channels, frames + MODEL_DELAY, SAMPLE_RATE);

    setStage('Starting the speech model…', 0.16, false);
    await context.audioWorklet.addModule(WORKLET_URL);

    const source = context.createBufferSource();
    source.buffer = state.originalBuffer;
    const node = new AudioWorkletNode(context, '@sapphi-red/web-noise-suppressor/rnnoise', {
      processorOptions: { maxChannels: channels, wasmBinary }
    });
    source.connect(node).connect(context.destination);
    source.start(0);

    await waitForReady(node);
    setStage('Enhancing speech…', 0.28, false);
    const rendered = await context.startRendering();
    node.port.postMessage('destroy');

    setStage('Writing the enhanced WAV…', 0.82, true);
    const outputChannels = [];
    for (let index = 0; index < channels; index += 1) {
      outputChannels.push(rendered.getChannelData(index).subarray(MODEL_DELAY, MODEL_DELAY + frames));
    }
    const wav = await encodeWav(outputChannels, SAMPLE_RATE, (progress, label) => {
      setStage(label || 'Writing the enhanced WAV…', 0.82 + progress * 0.16, true);
    });

    if (state.enhancedUrl) URL.revokeObjectURL(state.enhancedUrl);
    state.enhancedUrl = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    state.enhancedMeta = {
      duration: frames / SAMPLE_RATE,
      sampleRate: SAMPLE_RATE,
      channels,
      size: wav.byteLength
    };

    showResult();
    setMode('enhanced');
    setStage('', 0, false);
  } catch (error) {
    setStage('', 0, false);
    showError(
      error && error.message
        ? error.message
        : 'The speech enhancement failed. Try a shorter clip or reload the page.'
    );
  } finally {
    state.processing = false;
    dom.enhance.disabled = !state.originalBuffer;
    dom.change.disabled = false;
    dom.remove.disabled = false;
    dom.abOriginal.disabled = false;
    dom.abEnhanced.disabled = !state.enhancedUrl;
  }
}

function showResult() {
  if (!state.enhancedMeta) return;
  const meta = state.enhancedMeta;
  const name = outputName(state.file ? state.file.name : 'recording');
  dom.result.hidden = false;
  dom.resultName.textContent = name;
  dom.resultFormat.textContent = 'WAV · 16-bit PCM';
  dom.resultDuration.textContent = formatDuration(meta.duration);
  dom.resultRate.textContent = meta.sampleRate.toLocaleString('en-US') + ' Hz';
  dom.resultChannels.textContent = channelLabel(meta.channels);
  dom.resultSize.textContent = formatBytes(meta.size);
  dom.download.href = state.enhancedUrl;
  dom.download.download = name;
  dom.download.setAttribute('aria-disabled', 'false');
}

/* ------------------------------------------------------------------ */
/* A/B comparison                                                     */
/* ------------------------------------------------------------------ */

function setMode(mode) {
  if (mode === 'enhanced' && !state.enhancedUrl) return;
  if (mode === 'original' && !state.originalUrl) return;

  const audio = dom.audio;
  const time = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
  const wasPlaying = !audio.paused && !audio.ended;
  const url = mode === 'enhanced' ? state.enhancedUrl : state.originalUrl;

  state.mode = mode;
  audio.src = url;
  audio.load();

  const restore = () => {
    try {
      const limit = Number.isFinite(audio.duration) ? audio.duration : time;
      audio.currentTime = Math.min(time, limit);
    } catch (error) {
      /* Seeking before metadata is ready is harmless. */
    }
    if (wasPlaying) audio.play().catch(() => {});
  };

  if (audio.readyState >= 1) restore();
  else audio.addEventListener('loadedmetadata', restore, { once: true });

  dom.abOriginal.setAttribute('aria-pressed', String(mode === 'original'));
  dom.abEnhanced.setAttribute('aria-pressed', String(mode === 'enhanced'));
  dom.abStatus.textContent =
    mode === 'enhanced'
      ? 'Playing the enhanced speech. Switch to Original to compare the same moment.'
      : 'Playing the original recording. Switch to Enhanced to compare the same moment.';
}

/* ------------------------------------------------------------------ */
/* Reset                                                              */
/* ------------------------------------------------------------------ */

function reset() {
  if (state.processing) return;
  releaseUrls();
  state.file = null;
  state.originalBuffer = null;
  state.enhancedMeta = null;
  state.mode = 'original';
  resetPlayback();

  dom.fileInput.value = '';
  dom.editor.hidden = true;
  dom.result.hidden = true;
  dom.progress.hidden = true;
  dom.drop.hidden = false;
  dom.abOriginal.setAttribute('aria-pressed', 'true');
  dom.abEnhanced.setAttribute('aria-pressed', 'false');
  dom.abEnhanced.disabled = true;
  dom.abOriginal.disabled = false;
  dom.abStatus.textContent = 'The original recording is ready.';
  dom.download.removeAttribute('href');
  dom.download.setAttribute('aria-disabled', 'true');
  dom.enhance.disabled = true;
  clearError();
  updateSupport();
}

/* ------------------------------------------------------------------ */
/* Events                                                             */
/* ------------------------------------------------------------------ */

function bindEvents() {
  dom.browse.addEventListener('click', () => dom.fileInput.click());
  dom.fileInput.addEventListener('change', () => {
    const file = dom.fileInput.files && dom.fileInput.files[0];
    if (file) loadFile(file);
  });

  ['dragenter', 'dragover'].forEach((name) => {
    dom.drop.addEventListener(name, (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!state.supported) return;
      dom.drop.classList.add('is-dragover');
      dom.panel.classList.add('is-dragover');
    });
  });
  ['dragleave', 'dragend'].forEach((name) => {
    dom.drop.addEventListener(name, (event) => {
      event.preventDefault();
      dom.drop.classList.remove('is-dragover');
      dom.panel.classList.remove('is-dragover');
    });
  });
  dom.drop.addEventListener('drop', (event) => {
    event.preventDefault();
    event.stopPropagation();
    dom.drop.classList.remove('is-dragover');
    dom.panel.classList.remove('is-dragover');
    const files = event.dataTransfer && event.dataTransfer.files;
    if (!files || !files.length) return;
    const file = Array.from(files).find(isAudioFile) || files[0];
    loadFile(file);
  });

  dom.change.addEventListener('click', () => dom.fileInput.click());
  dom.remove.addEventListener('click', reset);
  dom.enhance.addEventListener('click', enhance);
  dom.abOriginal.addEventListener('click', () => setMode('original'));
  dom.abEnhanced.addEventListener('click', () => setMode('enhanced'));
  dom.another.addEventListener('click', () => {
    dom.audio.currentTime = 0;
    setMode('original');
    dom.abOriginal.focus();
  });
  dom.uploadAnother.addEventListener('click', reset);
  window.addEventListener('pagehide', releaseUrls);
}

function init() {
  cacheDom();
  bindEvents();
  updateSupport();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
