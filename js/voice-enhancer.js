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
/* The duration check runs before the 48 kHz decode. A low-rate decode is used
 * only to learn the channel count and verify duration; it is not the render. */
const PREFLIGHT_RATE = 8000;
/* If the browser cannot expose media metadata, only small files are inspected
 * with the low-rate decoder. Larger files are rejected conservatively. */
const PREFLIGHT_FALLBACK_BYTES = 8 * 1024 * 1024;
/* Conservative working-set limit for one tab. It covers decoded PCM, the
 * render buffer, WAV bytes, the output blob, the source file and overhead. */
const MEMORY_BUDGET_BYTES = 768 * 1024 * 1024;
const MEMORY_OVERHEAD_BYTES = 64 * 1024 * 1024;
const METADATA_TIMEOUT_MS = 8000;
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
  strength: 1,
  normalize: false,
  normalizeTarget: -16,
  originalPeaks: null,
  enhancedPeaks: null,
  originalLevels: null,
  enhancedLevels: null,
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
  dom.strength = document.querySelector('[data-strength]');
  dom.strengthValue = document.querySelector('[data-strength-value]');
  dom.normalize = document.querySelector('[data-normalize]');
  dom.normalizeTarget = document.querySelector('[data-normalize-target]');
  dom.waveform = document.querySelector('[data-waveform]');
  dom.levels = document.querySelector('[data-levels]');
  dom.resultProcessing = document.querySelector('[data-result-processing]');
  dom.resultLevels = document.querySelector('[data-result-levels]');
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

/* Measured levels: RMS and peak in dBFS over every channel. The normalize
 * below is an approximate RMS-based gain with a -1 dBFS peak ceiling; it
 * is deliberately not presented as a broadcast LUFS measurement. */
const PEAK_CEILING = Math.pow(10, -1 / 20);

function measureChannels(channels) {
  let sum = 0;
  let count = 0;
  let peak = 0;
  for (const data of channels) {
    for (let index = 0; index < data.length; index += 1) {
      const value = data[index];
      sum += value * value;
      const abs = Math.abs(value);
      if (abs > peak) peak = abs;
    }
    count += data.length;
  }
  const rms = count ? Math.sqrt(sum / count) : 0;
  return {
    rms,
    peak,
    rmsDb: rms > 0 ? 20 * Math.log10(rms) : -Infinity,
    peakDb: peak > 0 ? 20 * Math.log10(peak) : -Infinity
  };
}

function formatDb(db) {
  return Number.isFinite(db) ? db.toFixed(1) + ' dBFS' : '-inf dBFS';
}

function levelsText(label, levels) {
  if (!levels) return '';
  return label + ': RMS ' + formatDb(levels.rmsDb) + ' \u00b7 peak ' + formatDb(levels.peakDb);
}

function computePeaks(channels, columns) {
  const frames = channels.length ? channels[0].length : 0;
  const peaks = new Float32Array(columns);
  if (!frames) return peaks;
  const perColumn = frames / columns;
  for (const data of channels) {
    for (let column = 0; column < columns; column += 1) {
      const start = Math.floor(column * perColumn);
      const end = Math.min(frames, Math.max(start + 1, Math.floor((column + 1) * perColumn)));
      let peak = peaks[column];
      for (let index = start; index < end; index += 1) {
        const abs = Math.abs(data[index]);
        if (abs > peak) peak = abs;
      }
      peaks[column] = peak;
    }
  }
  return peaks;
}

function drawWaveform() {
  const canvas = dom.waveform;
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  const middle = height / 2;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = '#cbd5e1';
  context.beginPath();
  context.moveTo(0, middle);
  context.lineTo(width, middle);
  context.stroke();
  const drawPeaks = (peaks, color, barWidth) => {
    if (!peaks) return;
    context.fillStyle = color;
    const step = width / peaks.length;
    for (let column = 0; column < peaks.length; column += 1) {
      const amplitude = Math.max(1, Math.min(1, peaks[column]) * (middle - 4));
      context.fillRect(column * step, middle - amplitude, Math.max(1, barWidth), amplitude * 2);
    }
  };
  drawPeaks(state.originalPeaks, '#94a3b8', Math.max(1, width / 480));
  drawPeaks(state.enhancedPeaks, 'rgba(37,99,235,.85)', Math.max(1, width / 720));
}

function updateLevels() {
  if (!dom.levels) return;
  const parts = [];
  if (state.originalLevels) parts.push(levelsText('Original', state.originalLevels));
  if (state.enhancedLevels) parts.push(levelsText('Enhanced', state.enhancedLevels));
  dom.levels.textContent = parts.join('  |  ');
}

function userError(message) {
  const error = new Error(message);
  error.userFacing = true;
  return error;
}

function durationError() {
  return userError(
    'That recording is longer than the 10-minute limit. Trim it to 10 minutes or less and try again.'
  );
}

function decodeError() {
  return userError(
    'This audio could not be decoded. It may be corrupted or use a codec this browser does not support. Try a WAV or MP3 file.'
  );
}

function modelDownloadError() {
  return userError(
    'The speech model could not be downloaded. Check your connection and try again.'
  );
}

function modelStartError() {
  return userError(
    'The speech model could not start in this browser. Reload the page and try again. If it keeps failing, use a current desktop browser.'
  );
}

function memoryError(estimate) {
  return userError(
    'This recording needs about ' +
      formatBytes(estimate.total) +
      ' of working memory, which is above the ' +
      formatBytes(MEMORY_BUDGET_BYTES) +
      ' safety budget. Try a shorter clip or a mono recording.'
  );
}

/* Estimate the largest simultaneous working set before the 48 kHz decode.
 * It intentionally assumes the source file is still resident and adds a fixed
 * allowance for browser/JS overhead. This is a guard, not a memory guarantee.
 * decodeAudioData resamples into the 48 kHz decode buffer, so no extra
 * resample buffer is assumed; the render term also covers the fallback
 * resample pass. */
function estimateMemory(duration, channels, fileSize) {
  const frames = Math.max(1, Math.ceil(duration * SAMPLE_RATE));
  const sourceChannels = Math.max(1, Math.round(Number(channels) || 2));
  const outputChannels = Math.min(2, sourceChannels);
  const decoded = frames * sourceChannels * 4;
  const downmix = sourceChannels > 2 ? frames * 2 * 4 : 0;
  const render = (frames + MODEL_DELAY) * outputChannels * 4;
  const wav = frames * outputChannels * 2 + 44;
  const blob = wav;
  const source = Math.max(0, Number(fileSize) || 0);
  const total = decoded + downmix + render + wav + blob + source + MEMORY_OVERHEAD_BYTES;
  return {
    frames,
    sourceChannels,
    outputChannels,
    decoded,
    downmix,
    render,
    wav,
    blob,
    source,
    overhead: MEMORY_OVERHEAD_BYTES,
    total
  };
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

function getOfflineCtor() {
  if (typeof OfflineAudioContext === 'function') return OfflineAudioContext;
  if (typeof webkitOfflineAudioContext === 'function') return webkitOfflineAudioContext;
  return null;
}

function detectSupport() {
  const Ctor = getOfflineCtor();
  const offline = Boolean(Ctor);
  let audioWorklet = false;
  let addModule = false;
  let decode = false;

  if (Ctor) {
    let context = null;
    try {
      context = new Ctor(1, 1, SAMPLE_RATE);
      audioWorklet = Boolean(context.audioWorklet);
      addModule = Boolean(
        context.audioWorklet && typeof context.audioWorklet.addModule === 'function'
      );
      decode = typeof context.decodeAudioData === 'function';
    } catch (error) {
      /* A context that cannot be constructed is not usable. */
    } finally {
      if (context && typeof context.close === 'function') {
        try {
          context.close();
        } catch (error) {
          /* Offline contexts may not expose close(). */
        }
      }
    }
  }

  const workletNode = typeof AudioWorkletNode === 'function';
  const wasm =
    typeof WebAssembly === 'object' &&
    typeof WebAssembly.instantiate === 'function' &&
    typeof WebAssembly.validate === 'function';
  const blobs =
    typeof Blob === 'function' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function' &&
    typeof URL.revokeObjectURL === 'function' &&
    typeof Blob.prototype.arrayBuffer === 'function';
  const buffers = typeof ArrayBuffer === 'function' && typeof DataView === 'function';

  return {
    offline,
    audioWorklet,
    addModule,
    workletNode,
    wasm,
    blobs,
    buffers,
    decode,
    ok: offline && audioWorklet && addModule && workletNode && wasm && blobs && buffers && decode
  };
}

function updateSupport() {
  const support = detectSupport();
  state.supported = support.ok;
  dom.support.hidden = false;

  if (!support.ok) {
    const missing = [];
    if (!support.offline) missing.push('OfflineAudioContext');
    if (support.offline && !support.audioWorklet) missing.push('offline AudioWorklet');
    if (support.audioWorklet && !support.addModule) missing.push('audioWorklet.addModule');
    if (!support.workletNode) missing.push('AudioWorkletNode');
    if (!support.wasm) missing.push('WebAssembly');
    if (support.offline && !support.decode) missing.push('decodeAudioData');
    if (!support.blobs) missing.push('Blob URL or Blob.arrayBuffer');
    if (!support.buffers) missing.push('ArrayBuffer/DataView');
    dom.support.dataset.tone = 'error';
    dom.supportText.textContent =
      'This browser cannot run the local speech model because it is missing: ' +
      missing.join(', ') +
      '. Use a browser with offline AudioWorklet, WebAssembly and Blob URL support. This release has only been verified in current desktop Chrome.';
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
  const Ctor = getOfflineCtor();
  if (!Ctor) throw userError('OfflineAudioContext is not available in this browser.');
  return new Ctor(channels, frames, rate);
}

async function decodeFile(file) {
  let bytes;
  try {
    bytes = await file.arrayBuffer();
  } catch (error) {
    throw userError('This file could not be read. Try choosing it again.');
  }

  let decoded;
  try {
    const decodeContext = makeContext(1, 1, SAMPLE_RATE);
    decoded = await decodeContext.decodeAudioData(bytes);
  } catch (error) {
    throw decodeError();
  }

  if (!decoded || !decoded.length) throw decodeError();
  if (decoded.sampleRate !== SAMPLE_RATE) {
    try {
      return await resampleBuffer(decoded);
    } catch (error) {
      throw decodeError();
    }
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
/* Preflight                                                          */
/* ------------------------------------------------------------------ */

function readMediaDuration(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    let settled = false;
    let timer = 0;

    const cleanup = () => {
      clearTimeout(timer);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('error', onError);
      audio.removeAttribute('src');
      try {
        audio.load();
      } catch (error) {
        /* The temporary element is being discarded. */
      }
      URL.revokeObjectURL(url);
    };

    const finish = (ok, value) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (ok) resolve(value);
      else reject(value);
    };

    const onLoaded = () => {
      const duration = Number(audio.duration);
      if (Number.isFinite(duration) && duration > 0) finish(true, duration);
      else finish(false, new Error('Duration is unavailable.'));
    };

    const onError = () => finish(false, new Error('Duration is unavailable.'));

    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', onLoaded, { once: true });
    audio.addEventListener('error', onError, { once: true });
    timer = setTimeout(() => finish(false, new Error('Duration timed out.')), METADATA_TIMEOUT_MS);
    audio.src = url;
  });
}

async function inspectFile(file) {
  let metadataDuration = null;
  try {
    metadataDuration = await readMediaDuration(file);
  } catch (error) {
    metadataDuration = null;
  }

  if (metadataDuration !== null) {
    if (metadataDuration > MAX_SECONDS) throw durationError();
  } else if (file.size > PREFLIGHT_FALLBACK_BYTES) {
    throw userError(
      'The duration of this file could not be checked safely before processing. Try a shorter MP3, WAV or M4A file, or a smaller file.'
    );
  }

  let bytes;
  try {
    bytes = await file.arrayBuffer();
  } catch (error) {
    throw userError('This file could not be read. Try choosing it again.');
  }

  let buffer;
  try {
    const context = makeContext(1, 1, PREFLIGHT_RATE);
    buffer = await context.decodeAudioData(bytes);
  } catch (error) {
    throw decodeError();
  }

  if (!buffer || !Number.isFinite(buffer.duration) || buffer.duration <= 0) {
    throw decodeError();
  }

  const duration = buffer.duration;
  const channels = buffer.numberOfChannels;
  if (duration > MAX_SECONDS) throw durationError();

  const estimate = estimateMemory(duration, channels, file.size);
  if (estimate.total > MEMORY_BUDGET_BYTES) throw memoryError(estimate);

  /* Drop the low-rate copy before the 48 kHz decode. */
  buffer = null;
  bytes = null;

  return { duration, channels, estimate };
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
  setLoading(true, 'Checking the recording…');

  try {
    /* Read metadata and a low-rate decode before the 48 kHz decode. This
     * rejects over-length or over-budget files before the expensive pass. */
    await inspectFile(file);
    setLoading(true, 'Reading audio…');
    const decoded = await decodeFile(file);
    if (decoded.duration > MAX_SECONDS) throw durationError();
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

    state.enhancedPeaks = null;
    state.enhancedLevels = null;
    const originalChannels = [];
    for (let index = 0; index < buffer.numberOfChannels; index += 1) {
      originalChannels.push(buffer.getChannelData(index));
    }
    state.originalLevels = measureChannels(originalChannels);
    state.originalPeaks = computePeaks(originalChannels, 480);
    drawWaveform();
    updateLevels();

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
    /* Keep a previously loaded recording usable if a new file is rejected. */
    dom.editor.hidden = !hadFile;
    dom.drop.hidden = hadFile;
    updateSupport();
    showError(
      error && error.userFacing
        ? error.message
        : 'That audio could not be processed. Try a WAV or MP3 file, or reload the page.'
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
        if (!response.ok) throw modelDownloadError();
        return response.arrayBuffer();
      })
      .catch((error) => {
        state.wasmPromise = null;
        throw error && error.userFacing ? error : modelDownloadError();
      });
  }
  return state.wasmPromise;
}

function waitForReady(node) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      node.port.removeEventListener('message', onMessage);
      reject(
        userError(
          'The speech model did not start in time. Reload the page and try again, or use a shorter clip.'
        )
      );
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
  if (dom.strength) dom.strength.disabled = true;
  if (dom.normalize) dom.normalize.disabled = true;
  if (dom.normalizeTarget) dom.normalizeTarget.disabled = true;
  clearError();

  let context = null;
  let node = null;
  let source = null;

  try {
    setStage('Loading the speech model…', 0.08, false);
    const wasmBinary = await loadWasmBinary();

    const channels = state.originalBuffer.numberOfChannels;
    const frames = state.originalBuffer.length;
    context = makeContext(channels, frames + MODEL_DELAY, SAMPLE_RATE);

    setStage('Starting the speech model…', 0.16, false);
    try {
      await context.audioWorklet.addModule(WORKLET_URL);
    } catch (error) {
      throw modelStartError();
    }

    source = context.createBufferSource();
    source.buffer = state.originalBuffer;
    try {
      node = new AudioWorkletNode(context, '@sapphi-red/web-noise-suppressor/rnnoise', {
        processorOptions: { maxChannels: channels, wasmBinary }
      });
    } catch (error) {
      throw modelStartError();
    }
    source.connect(node).connect(context.destination);
    source.start(0);

    await waitForReady(node);
    setStage('Enhancing speech…', 0.28, false);
    let rendered;
    try {
      rendered = await context.startRendering();
    } catch (error) {
      throw userError(
        'The speech enhancement did not finish. Try a shorter clip or reload the page.'
      );
    }

    setStage('Blending and measuring levels…', 0.8, true);
    const outputChannels = [];
    for (let index = 0; index < channels; index += 1) {
      outputChannels.push(rendered.getChannelData(index).subarray(MODEL_DELAY, MODEL_DELAY + frames));
    }

    /* Dry/wet strength blend, in place on the rendered buffer so no extra
     * full-length copy is allocated. The original buffer is only read. */
    const strength = Math.max(0, Math.min(1, state.strength));
    if (strength < 1) {
      for (let index = 0; index < channels; index += 1) {
        const dry = state.originalBuffer.getChannelData(index);
        const wet = outputChannels[index];
        const dryGain = 1 - strength;
        for (let frame = 0; frame < frames; frame += 1) {
          wet[frame] = dry[frame] * dryGain + wet[frame] * strength;
        }
      }
    }

    const beforeLevels = state.originalLevels || measureChannels(
      Array.from({ length: channels }, (_, index) => state.originalBuffer.getChannelData(index))
    );
    let afterLevels = measureChannels(outputChannels);
    let normalizeGainDb = 0;
    if (state.normalize && afterLevels.rms > 0) {
      const wanted = Math.pow(10, (state.normalizeTarget - afterLevels.rmsDb) / 20);
      const ceilingGain = afterLevels.peak > 0 ? PEAK_CEILING / afterLevels.peak : wanted;
      const gain = Math.min(wanted, ceilingGain);
      if (Number.isFinite(gain) && gain > 0 && Math.abs(gain - 1) > 1e-6) {
        for (const data of outputChannels) {
          for (let frame = 0; frame < data.length; frame += 1) data[frame] *= gain;
        }
        normalizeGainDb = 20 * Math.log10(gain);
        afterLevels = {
          rms: afterLevels.rms * gain,
          peak: afterLevels.peak * gain,
          rmsDb: afterLevels.rmsDb + normalizeGainDb,
          peakDb: afterLevels.peakDb + normalizeGainDb
        };
      }
    }
    state.enhancedLevels = afterLevels;
    state.enhancedPeaks = computePeaks(outputChannels, 480);
    drawWaveform();
    updateLevels();

    setStage('Writing the enhanced WAV…', 0.82, true);
    const wav = await encodeWav(outputChannels, SAMPLE_RATE, (progress, label) => {
      setStage(label || 'Writing the enhanced WAV…', 0.82 + progress * 0.16, true);
    });

    if (state.enhancedUrl) URL.revokeObjectURL(state.enhancedUrl);
    state.enhancedUrl = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    state.enhancedMeta = {
      duration: frames / SAMPLE_RATE,
      sampleRate: SAMPLE_RATE,
      channels,
      size: wav.byteLength,
      strength,
      normalize: state.normalize,
      normalizeTarget: state.normalizeTarget,
      normalizeGainDb,
      beforeLevels,
      afterLevels
    };

    showResult();
    setMode('enhanced');
    setStage('', 0, false);
  } catch (error) {
    setStage('', 0, false);
    showError(
      error && error.userFacing
        ? error.message
        : 'The speech enhancement failed. Try a shorter clip or reload the page.'
    );
  } finally {
    if (node) {
      try {
        node.port.postMessage('destroy');
      } catch (error) {
        /* The worklet may already be gone. */
      }
      try {
        node.disconnect();
      } catch (error) {
        /* Already disconnected. */
      }
    }
    if (source) {
      try {
        source.disconnect();
      } catch (error) {
        /* Already disconnected. */
      }
    }
    if (context && typeof context.close === 'function') {
      try {
        context.close();
      } catch (error) {
        /* Offline contexts may not expose close(). */
      }
    }

    state.processing = false;
    if (dom.strength) dom.strength.disabled = false;
    if (dom.normalize) dom.normalize.disabled = false;
    if (dom.normalizeTarget) dom.normalizeTarget.disabled = !state.normalize;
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
  if (dom.resultProcessing) {
    dom.resultProcessing.textContent =
      'Strength ' + Math.round((meta.strength ?? 1) * 100) + '%' +
      (meta.normalize
        ? ' \u00b7 RMS normalize to about ' + meta.normalizeTarget + ' dBFS (' +
          (meta.normalizeGainDb >= 0 ? '+' : '') + meta.normalizeGainDb.toFixed(1) +
          ' dB, peak ceiling -1 dBFS; not LUFS)'
        : ' \u00b7 no loudness normalize');
  }
  if (dom.resultLevels) {
    dom.resultLevels.textContent =
      levelsText('Before', meta.beforeLevels) + '  |  ' + levelsText('After', meta.afterLevels);
  }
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
  state.originalPeaks = null;
  state.enhancedPeaks = null;
  state.originalLevels = null;
  state.enhancedLevels = null;
  drawWaveform();
  updateLevels();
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

  const settingsChanged = () => {
    if (state.enhancedUrl) {
      dom.abStatus.textContent =
        'Settings changed. Press Enhance speech again to apply them; the current download is unchanged.';
    }
  };
  if (dom.strength) {
    dom.strength.addEventListener('input', () => {
      state.strength = Math.max(0, Math.min(100, Number(dom.strength.value) || 0)) / 100;
      if (dom.strengthValue) dom.strengthValue.textContent = Math.round(state.strength * 100) + '%';
      settingsChanged();
    });
  }
  if (dom.normalize) {
    dom.normalize.addEventListener('change', () => {
      state.normalize = dom.normalize.checked;
      if (dom.normalizeTarget) dom.normalizeTarget.disabled = !state.normalize;
      settingsChanged();
    });
  }
  if (dom.normalizeTarget) {
    dom.normalizeTarget.addEventListener('change', () => {
      const value = Number(dom.normalizeTarget.value);
      state.normalizeTarget = value === -14 ? -14 : -16;
      settingsChanged();
    });
  }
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
