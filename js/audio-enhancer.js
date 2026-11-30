/* LetitEdit AI Audio Enhancer - page controller.
 *
 * One WAV or MP3 file is decoded locally to mono 48 kHz audio, transferred to
 * a module worker that runs the GTCRN speech model, then downloaded as WAV or
 * MP3. Nothing is uploaded. The worker, model and every object URL are created
 * only when they are needed and released when the run ends or the file is
 * removed, so repeated runs do not accumulate memory.
 *
 * The pure helpers at the top are exported for the unit tests; the DOM wiring
 * only runs in a browser.
 */

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_DURATION_SECONDS = 10 * 60;
export const WARN_DURATION_SECONDS = 5 * 60;
export const OUTPUT_RATE = 48000;

export const INPUT_EXTENSIONS = Object.freeze(['wav', 'mp3']);
export const INPUT_MIME_TYPES = Object.freeze([
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
  'audio/mpeg',
  'audio/mp3'
]);

const MP3_BITRATES = Object.freeze([128, 192]);

/* A tiny module that uses one SIMD instruction. It validates as true only in
 * browsers whose WebAssembly engine enables the SIMD proposal, which is what
 * the GTCRN build needs. */
const SIMD_TEST_MODULE = Uint8Array.from([
  0, 97, 115, 109, 1, 0, 0, 0,
  1, 4, 1, 96, 0, 0,
  3, 2, 1, 0,
  10, 23, 1, 21, 0,
  253, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  26, 11
]);

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function inputExtension(name) {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || ''));
  return match ? match[1].toLowerCase() : '';
}

export function isSupportedInput(file) {
  if (!file) return false;
  const extension = inputExtension(file.name);
  if (INPUT_EXTENSIONS.includes(extension)) return true;
  const mime = String(file.type || '').toLowerCase().split(';')[0].trim();
  if (INPUT_MIME_TYPES.includes(mime)) {
    /* A misleading MIME type is not enough: the name has to look like WAV or
     * MP3 as well, otherwise an arbitrary audio file would slip through. */
    return extension === '' || INPUT_EXTENSIONS.includes(extension);
  }
  return false;
}

export function outputExtensionFor(format) {
  return format === 'mp3' ? 'mp3' : 'wav';
}

export function outputFileName(name, extension) {
  const raw = String(name || 'recording');
  const leaf = raw.split(/[\\/]/).pop() || '';
  const base = leaf
    .replace(/\.[^.\\/]+$/, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s-]+|[.\s-]+$/g, '')
    .slice(0, 120);
  const safeBase = base || 'recording';
  const ext = extension === 'mp3' ? 'mp3' : 'wav';
  return `${safeBase}-enhanced.${ext}`;
}

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  if (value < 1024) return `${Math.round(value)} B`;
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(value < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export function formatDuration(seconds) {
  const value = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const total = Math.floor(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (part) => String(part).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
}

export function formatEta(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return '';
  const seconds = Math.round(milliseconds / 1000);
  if (seconds < 60) return `about ${Math.max(1, seconds)}s left`;
  const minutes = Math.round(seconds / 60);
  return `about ${minutes} min left`;
}

export function estimateEtaMs(elapsedMs, fraction) {
  const elapsed = Number(elapsedMs);
  const ratio = Number(fraction);
  if (!Number.isFinite(elapsed) || elapsed <= 0) return null;
  if (!Number.isFinite(ratio) || ratio <= 0.02 || ratio >= 1) return null;
  return Math.max(0, elapsed * ((1 - ratio) / ratio));
}

export function durationBucket(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return 'unknown';
  if (value < 30) return 'under-30s';
  if (value < 120) return '30s-2m';
  if (value < 300) return '2m-5m';
  if (value < 600) return '5m-10m';
  return 'over-10m';
}

export function downmixToMono(channels) {
  if (!Array.isArray(channels) || channels.length === 0) {
    return new Float32Array(0);
  }
  if (channels.length === 1) return channels[0];
  const frames = channels[0].length;
  const mono = new Float32Array(frames);
  for (let index = 0; index < frames; index += 1) {
    let sum = 0;
    for (let channel = 0; channel < channels.length; channel += 1) {
      const value = channels[channel][index];
      sum += Number.isFinite(value) ? value : 0;
    }
    mono[index] = sum / channels.length;
  }
  return mono;
}

export function isSimdSupported() {
  try {
    return typeof WebAssembly === 'object' && WebAssembly.validate(SIMD_TEST_MODULE);
  } catch (error) {
    return false;
  }
}

export function browserSupport() {
  const hasWindow = typeof window !== 'undefined';
  const hasWorker = hasWindow && typeof window.Worker === 'function';
  const Offline = hasWindow && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
  const hasOffline = typeof Offline === 'function';
  const hasDecode = !hasOffline || typeof Offline.prototype.decodeAudioData === 'function';
  const hasUrl = hasWindow && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
  const simd = isSimdSupported();
  return {
    simd,
    worker: hasWorker,
    offline: hasOffline,
    decode: hasDecode,
    objectUrl: hasUrl,
    ok: simd && hasWorker && hasOffline && hasDecode && hasUrl
  };
}

/* ------------------------------------------------------------------ */
/* Browser controller                                                 */
/* ------------------------------------------------------------------ */

function init() {
  const els = {
    app: document.querySelector('[data-app]'),
    dropzone: document.querySelector('[data-dropzone]'),
    fileInput: document.querySelector('[data-file-input]'),
    browse: document.querySelector('[data-browse]'),
    empty: document.querySelector('[data-empty]'),
    loading: document.querySelector('[data-loading]'),
    loadingText: document.querySelector('[data-loading-text]'),
    support: document.querySelector('[data-support]'),
    supportText: document.querySelector('[data-support-text]'),
    error: document.querySelector('[data-global-error]'),
    status: document.querySelector('[data-status]'),
    editor: document.querySelector('[data-editor]'),
    fileName: document.querySelector('[data-file-name]'),
    fileMeta: document.querySelector('[data-file-meta]'),
    fileWarning: document.querySelector('[data-file-warning]'),
    format: document.querySelector('[data-format]'),
    bitrateField: document.querySelector('[data-bitrate-field]'),
    bitrate: document.querySelector('[data-bitrate]'),
    formatNote: document.querySelector('[data-format-note]'),
    enhance: document.querySelector('[data-enhance]'),
    cancel: document.querySelector('[data-cancel]'),
    reset: document.querySelector('[data-reset]'),
    progress: document.querySelector('[data-progress]'),
    progressBar: document.querySelector('[data-progress-bar]'),
    progressLabel: document.querySelector('[data-progress-label]'),
    progressTrack: document.querySelector('[data-progress-track]'),
    cancelled: document.querySelector('[data-cancelled]'),
    result: document.querySelector('[data-result]'),
    resultTitle: document.querySelector('[data-result-title]'),
    resultMeta: document.querySelector('[data-result-meta]'),
    download: document.querySelector('[data-download]'),
    enhanceAgain: document.querySelector('[data-enhance-again]'),
    player: document.querySelector('[data-player]'),
    trackOriginal: document.querySelector('[data-track-original]'),
    trackEnhanced: document.querySelector('[data-track-enhanced]'),
    playerNote: document.querySelector('[data-player-note]'),
    badge: document.querySelector('[data-state-badge]')
  };

  const state = {
    file: null,
    sourceUrl: '',
    enhancedUrl: '',
    decoded: null,
    result: null,
    worker: null,
    jobId: 0,
    running: false,
    cancelled: false,
    track: 'original',
    duration: 0,
    sourceRate: 0,
    sourceChannels: 0,
    selectToken: 0
  };

  const support = browserSupport();

  function setState(name, label) {
    els.app.dataset.state = name;
    if (els.badge) els.badge.textContent = label;
  }

  function setStatus(message) {
    els.status.textContent = message;
  }

  function setBusy(busy) {
    els.app.setAttribute('aria-busy', busy ? 'true' : 'false');
  }

  function showSupport(message) {
    els.supportText.textContent = message;
    els.support.hidden = false;
  }

  function clearSupport() {
    els.support.hidden = true;
    els.supportText.textContent = '';
  }

  function showError(message) {
    els.error.textContent = message;
    els.error.hidden = false;
  }

  function clearError() {
    els.error.hidden = true;
    els.error.textContent = '';
  }

  function showCancelled(message) {
    els.cancelled.textContent = message;
    els.cancelled.hidden = false;
  }

  function clearCancelled() {
    els.cancelled.hidden = true;
    els.cancelled.textContent = '';
  }

  function revoke(url) {
    if (url) URL.revokeObjectURL(url);
  }

  function releaseResult() {
    revoke(state.enhancedUrl);
    state.enhancedUrl = '';
    state.result = null;
    els.result.hidden = true;
    els.download.disabled = true;
    els.playerNote.textContent = 'Play the original now. The enhanced version becomes available when processing finishes.';
    els.playerNote.hidden = false;
  }

  function terminateWorker() {
    if (state.worker) {
      try {
        state.worker.terminate();
      } catch (error) {
        /* already gone */
      }
      state.worker = null;
    }
  }

  function updateTrackButtons() {
    const enhanced = Boolean(state.enhancedUrl);
    els.trackOriginal.setAttribute('aria-pressed', state.track === 'original' ? 'true' : 'false');
    els.trackEnhanced.setAttribute('aria-pressed', state.track === 'enhanced' ? 'true' : 'false');
    els.trackEnhanced.disabled = !enhanced;
  }

  function setTrack(track) {
    if (track === 'enhanced' && !state.enhancedUrl) return;
    if (track === state.track && els.player.getAttribute('src')) {
      updateTrackButtons();
      return;
    }
    const audio = els.player;
    const position = audio.currentTime;
    const wasPlaying = !audio.paused && !audio.ended;
    const source = track === 'enhanced' ? state.enhancedUrl : state.sourceUrl;
    if (!source) return;
    state.track = track;
    audio.src = source;
    audio.load();
    const restore = () => {
      if (Number.isFinite(position) && position > 0 && position < (audio.duration || Infinity)) {
        try {
          audio.currentTime = position;
        } catch (error) {
          /* seeking not ready; start from the beginning */
        }
      }
      if (wasPlaying) audio.play().catch(() => {});
      audio.removeEventListener('loadedmetadata', restore);
    };
    audio.addEventListener('loadedmetadata', restore);
    updateTrackButtons();
  }

  function resetPlayerSource() {
    state.track = 'original';
    if (state.sourceUrl) {
      els.player.src = state.sourceUrl;
      els.player.load();
    } else {
      els.player.removeAttribute('src');
      els.player.load();
    }
    updateTrackButtons();
  }

  function updateFormatFields() {
    const format = els.format.value === 'mp3' ? 'mp3' : 'wav';
    els.bitrateField.hidden = format !== 'mp3';
    if (format === 'mp3') {
      els.formatNote.textContent = 'MP3 at 48 kHz mono keeps files small. 128 kbps is enough for speech; 192 kbps keeps a little more detail.';
    } else {
      els.formatNote.textContent = 'WAV writes uncompressed 16-bit PCM at 48 kHz mono. It is larger, but nothing else is discarded after enhancement.';
    }
  }

  function setProgress(fraction, label) {
    const percent = Math.round(clamp(Number(fraction) || 0, 0, 1) * 100);
    els.progress.hidden = false;
    els.progressBar.style.width = `${percent}%`;
    els.progressTrack.setAttribute('aria-valuenow', String(percent));
    els.progressLabel.textContent = label;
    els.progressTrack.setAttribute('aria-valuetext', `${percent}% — ${label}`);
  }

  function hideProgress() {
    els.progress.hidden = true;
    els.progressBar.style.width = '0%';
    els.progressTrack.setAttribute('aria-valuenow', '0');
    els.progressLabel.textContent = '';
  }

  function updateRunControls(running) {
    state.running = running;
    els.enhance.disabled = running;
    els.cancel.hidden = !running;
    els.reset.disabled = running;
    els.format.disabled = running;
    els.bitrate.disabled = running;
    els.fileInput.disabled = running;
    els.browse.disabled = running;
    els.app.classList.toggle('is-running', running);
  }

  async function decodeMono(file, token) {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const probe = new Offline(1, 1, OUTPUT_RATE);
    const data = await file.arrayBuffer();
    let sourceBuffer;
    try {
      sourceBuffer = await probe.decodeAudioData(data);
    } finally {
      if (typeof probe.close === 'function') {
        try {
          await probe.close();
        } catch (error) {
          /* already closed */
        }
      }
    }
    if (token !== state.selectToken) return null;
    if (!sourceBuffer || !sourceBuffer.length) {
      throw new Error('The file contains no decodable audio.');
    }
    if (sourceBuffer.duration > MAX_DURATION_SECONDS + 0.5) {
      const error = new Error(
        `This recording is ${formatDuration(sourceBuffer.duration)} long. The enhancer accepts up to 10 minutes per file, so please choose a shorter clip.`
      );
      error.code = 'TOO_LONG';
      throw error;
    }

    const frames = Math.max(1, Math.ceil(sourceBuffer.duration * OUTPUT_RATE));
    const render = new Offline(1, frames, OUTPUT_RATE);
    const source = render.createBufferSource();
    source.buffer = sourceBuffer;
    source.channelCount = 1;
    source.channelCountMode = 'explicit';
    source.channelInterpretation = 'speakers';
    source.connect(render.destination);
    source.start(0);
    const rendered = await render.startRendering();
    if (typeof render.close === 'function') {
      try {
        await render.close();
      } catch (error) {
        /* already closed */
      }
    }
    if (token !== state.selectToken) return null;

    const result = {
      samples: rendered.getChannelData(0).slice(),
      duration: sourceBuffer.duration,
      sourceRate: sourceBuffer.sampleRate,
      sourceChannels: sourceBuffer.numberOfChannels
    };
    /* Drop the decoded AudioBuffers as soon as the mono copy exists. */
    sourceBuffer = null;
    return result;
  }

  function resetAll() {
    state.selectToken += 1;
    state.jobId += 1;
    terminateWorker();
    releaseResult();
    revoke(state.sourceUrl);
    state.sourceUrl = '';
    state.decoded = null;
    state.file = null;
    state.duration = 0;
    state.sourceRate = 0;
    state.sourceChannels = 0;
    els.player.removeAttribute('src');
    els.player.load();
    els.fileInput.value = '';
    els.editor.hidden = true;
    els.empty.hidden = false;
    els.loading.hidden = true;
    els.fileName.textContent = '';
    els.fileMeta.textContent = '';
    els.fileWarning.hidden = true;
    clearError();
    clearSupport();
    clearCancelled();
    hideProgress();
    updateRunControls(false);
    updateTrackButtons();
    setState('empty', 'Ready');
    setStatus('Choose a WAV or MP3 file to begin.');
  }

  async function selectFile(file) {
    if (!file) return;
    clearError();
    clearSupport();
    clearCancelled();
    releaseResult();
    hideProgress();

    if (!isSupportedInput(file)) {
      setState('unsupported', 'Unsupported file');
      showSupport(
        `“${file.name}” is not a WAV or MP3 file. This tool accepts WAV and MP3 input only. Convert other formats first, then try again.`
      );
      setStatus('Unsupported file type. Choose a WAV or MP3 recording.');
      els.browse.focus();
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setState('error', 'File too large');
      showError(
        `This file is ${formatBytes(file.size)}. The enhancer accepts up to 50 MB per file. Split the recording or export a smaller WAV or MP3 first.`
      );
      setStatus('The file is too large to enhance in the browser.');
      els.error.focus();
      return;
    }

    const token = (state.selectToken += 1);
    revoke(state.sourceUrl);
    state.sourceUrl = '';
    state.decoded = null;
    state.file = null;
    state.duration = 0;

    els.empty.hidden = false;
    els.editor.hidden = true;
    els.loading.hidden = false;
    els.loadingText.textContent = `Reading ${file.name}…`;
    setState('loading', 'Reading file');
    setStatus('Reading and preparing the recording in your browser.');
    setBusy(true);

    try {
      const decoded = await decodeMono(file, token);
      if (!decoded || token !== state.selectToken) return;

      state.decoded = decoded.samples;
      state.file = file;
      state.duration = decoded.duration;
      state.sourceRate = decoded.sourceRate;
      state.sourceChannels = decoded.sourceChannels;
      state.sourceUrl = URL.createObjectURL(file);

      els.fileName.textContent = file.name;
      const channelLabel = decoded.sourceChannels === 1 ? 'mono' : `${decoded.sourceChannels} channels`;
      els.fileMeta.textContent = `${formatDuration(decoded.duration)} · ${formatBytes(file.size)} · ${channelLabel} ${Math.round(decoded.sourceRate / 100) / 10} kHz source · processed in mono at 48 kHz`;
      els.fileWarning.hidden = decoded.duration <= WARN_DURATION_SECONDS;
      if (!els.fileWarning.hidden) {
        els.fileWarning.textContent =
          'Long recording: a clip this length can take a few minutes on phones. Keep this tab open and in the foreground, or cancel and try a shorter section.';
      }
      els.loading.hidden = true;
      els.empty.hidden = true;
      els.editor.hidden = false;
      resetPlayerSource();
      els.playerNote.textContent = 'Play the original recording now. The enhanced version becomes available when processing finishes.';
      updateFormatFields();
      updateRunControls(false);
      updateTrackButtons();
      setState('selected', 'File ready');
      setStatus('File ready. Choose an output format, then start enhancement.');
      els.enhance.focus();
    } catch (error) {
      if (token !== state.selectToken) return;
      els.loading.hidden = true;
      els.empty.hidden = false;
      updateRunControls(false);
      if (error && error.code === 'TOO_LONG') {
        setState('error', 'Too long');
        showError(error.message);
        setStatus('The recording is longer than the 10 minute limit.');
      } else {
        setState('error', 'Could not read file');
        showError(
          'This file could not be decoded. It may be corrupt, or the browser may not support its audio encoding. Try a standard WAV or MP3 file.'
        );
        setStatus('The file could not be read.');
      }
      els.error.focus();
    } finally {
      setBusy(false);
    }
  }

  function startEnhance() {
    if (state.running || !state.file) return;
    clearError();
    clearSupport();
    clearCancelled();
    releaseResult();

    const samples = state.decoded;
    if (!samples || samples.length === 0) {
      /* A previous cancelled run transferred the buffer to the worker. Decode
       * the file again from the local copy. */
      const file = state.file;
      selectFile(file).then(() => {
        if (state.file === file && state.decoded && !state.running) startEnhance();
      });
      return;
    }

    const format = els.format.value === 'mp3' ? 'mp3' : 'wav';
    const bitrate = MP3_BITRATES.includes(Number(els.bitrate.value)) ? Number(els.bitrate.value) : 192;

    updateRunControls(true);
    hideProgress();
    setProgress(0, 'Starting the speech model…');
    setState('processing', 'Enhancing');
    setStatus('Enhancing speech locally. Keep this tab open.');
    setBusy(true);

    const jobId = (state.jobId += 1);
    state.cancelled = false;

    let worker;
    try {
      worker = new Worker(new URL('./audio-enhancer-worker.js', import.meta.url), { type: 'module' });
    } catch (error) {
      updateRunControls(false);
      setBusy(false);
      setState('error', 'Could not start');
      showError('The local speech enhancer could not start in this browser. Reload the page and try again.');
      setStatus('The enhancer could not start.');
      return;
    }
    state.worker = worker;

    worker.onmessage = (event) => {
      if (jobId !== state.jobId) return;
      const message = event.data || {};
      if (message.type === 'progress') {
        const eta = message.stage === 'enhancing' ? formatEta(message.etaMs) : '';
        const label = `${message.label || 'Working…'}${eta ? ` · ${eta}` : ''}`;
        setProgress(message.overall, label);
        return;
      }
      if (message.type === 'cancelled') {
        finishCancelled(jobId);
        return;
      }
      if (message.type === 'error') {
        finishError(message.message || 'The speech enhancer stopped unexpectedly.', jobId);
        return;
      }
      if (message.type === 'done') {
        finishSuccess(message, jobId);
      }
    };

    worker.onerror = (event) => {
      if (jobId !== state.jobId) return;
      finishError(event.message || 'The speech enhancer worker stopped unexpectedly.', jobId);
    };

    const transfer = samples.buffer;
    /* The array is detached after transfer; clear the reference so a cancelled
     * retry decodes the file again instead of reusing an empty buffer. */
    state.decoded = null;
    worker.postMessage(
      { type: 'enhance', samples, format, bitrate },
      [transfer]
    );
  }

  function finishCancelled(jobId) {
    if (jobId !== state.jobId) return;
    state.jobId += 1;
    terminateWorker();
    state.decoded = null;
    setBusy(false);
    updateRunControls(false);
    hideProgress();
    setState('cancelled', 'Cancelled');
    showCancelled('Enhancement cancelled. Your original recording was not changed and no download was created.');
    setStatus('Enhancement cancelled. The original file is still ready.');
    els.enhance.focus();
  }

  function cancelRun() {
    if (!state.running) return;
    state.jobId += 1;
    terminateWorker();
    state.decoded = null;
    setBusy(false);
    updateRunControls(false);
    hideProgress();
    setState('cancelled', 'Cancelled');
    showCancelled('Enhancement cancelled. Your original recording was not changed and no download was created.');
    setStatus('Enhancement cancelled. The original file is still ready.');
    els.enhance.focus();
  }

  function finishError(message, jobId) {
    if (jobId !== state.jobId) return;
    state.jobId += 1;
    terminateWorker();
    state.decoded = null;
    setBusy(false);
    updateRunControls(false);
    hideProgress();
    setState('error', 'Enhancement failed');
    showError(message);
    setStatus('The enhancement did not finish. Your original file is still ready.');
    els.error.focus();
  }

  function finishSuccess(message, jobId) {
    if (jobId !== state.jobId) return;
    state.jobId += 1;
    terminateWorker();
    setBusy(false);
    updateRunControls(false);

    try {
      const blob = new Blob([message.buffer], { type: message.mime || 'audio/wav' });
      const extension = message.extension === 'mp3' ? 'mp3' : 'wav';
      const name = outputFileName(state.file ? state.file.name : 'recording', extension);
      state.enhancedUrl = URL.createObjectURL(blob);
      state.result = {
        url: state.enhancedUrl,
        blob,
        name,
        extension,
        formatLabel: message.formatLabel || (extension === 'mp3' ? 'MP3' : 'WAV · 16-bit PCM'),
        duration: Number(message.duration) || state.duration,
        gainDb: Number(message.gainDb) || 0
      };

      els.download.disabled = false;
      els.download.textContent = `Download ${state.result.formatLabel}`;

      const gainText = Number.isFinite(state.result.gainDb) && Math.abs(state.result.gainDb) >= 0.1
        ? `${state.result.gainDb > 0 ? '+' : ''}${state.result.gainDb.toFixed(1)} dB peak gain`
        : 'No extra gain needed';
      els.resultMeta.textContent = `${name} · ${formatBytes(blob.size)} · ${formatDuration(state.result.duration)} · ${state.result.formatLabel} · ${gainText}`;

      els.result.hidden = false;
      els.playerNote.hidden = true;
      setProgress(1, 'Finished');
      setState('completed', 'Completed');
      setStatus('Enhancement complete. The enhanced file is ready to download.');
      setTrack('enhanced');
      els.resultTitle.focus();
    } catch (error) {
      setState('error', 'Download failed');
      showError('The enhanced audio was produced but the download could not be prepared. Try again.');
      setStatus('The enhanced file could not be prepared for download.');
      els.error.focus();
    }
  }

  function wire() {
    els.browse.addEventListener('click', () => els.fileInput.click());
    els.dropzone.addEventListener('click', (event) => {
      if (event.target.closest('[data-browse]')) return;
      if (state.running) return;
      els.fileInput.click();
    });
    els.fileInput.addEventListener('change', () => {
      const files = Array.from(els.fileInput.files || []);
      els.fileInput.value = '';
      if (files.length) {
        if (files.length > 1) {
          setStatus('One file at a time: using the first file you selected.');
        }
        selectFile(files[0]);
      }
    });

    for (const target of [els.dropzone, els.app]) {
      target.addEventListener('dragover', (event) => {
        if (state.running) return;
        event.preventDefault();
        els.dropzone.classList.add('is-dragover');
      });
      target.addEventListener('dragleave', (event) => {
        if (event.target === target) els.dropzone.classList.remove('is-dragover');
      });
      target.addEventListener('drop', (event) => {
        if (state.running) return;
        event.preventDefault();
        els.dropzone.classList.remove('is-dragover');
        const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        if (file) selectFile(file);
      });
    }

    els.enhance.addEventListener('click', startEnhance);
    els.cancel.addEventListener('click', cancelRun);
    els.reset.addEventListener('click', resetAll);
    els.download.addEventListener('click', () => {
      if (!state.result) return;
      const link = document.createElement('a');
      link.href = state.result.url;
      link.download = state.result.name;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
    });
    els.enhanceAgain.addEventListener('click', () => {
      releaseResult();
      resetPlayerSource();
      hideProgress();
      clearCancelled();
      clearError();
      setState('selected', 'File ready');
      setStatus('Ready to enhance again. The original file is unchanged.');
      els.enhance.focus();
    });

    els.format.addEventListener('change', updateFormatFields);
    els.trackOriginal.addEventListener('click', () => setTrack('original'));
    els.trackEnhanced.addEventListener('click', () => setTrack('enhanced'));

    window.addEventListener('pagehide', () => {
      state.jobId += 1;
      terminateWorker();
      releaseResult();
      revoke(state.sourceUrl);
      state.sourceUrl = '';
      state.decoded = null;
    });
  }

  updateFormatFields();
  updateTrackButtons();
  setState('empty', 'Ready');
  setStatus('Choose a WAV or MP3 file to begin.');

  if (!support.ok) {
    const missing = [];
    if (!support.simd) missing.push('WebAssembly SIMD');
    if (!support.worker) missing.push('Web Workers');
    if (!support.offline || !support.decode) missing.push('the Web Audio API decoder');
    const detail = missing.length ? ` Missing: ${missing.join(', ')}.` : '';
    setState('unsupported', 'Browser unsupported');
    showSupport(
      `This browser cannot run the local speech model reliably.${detail} Try a current Chrome, Edge, Firefox or Safari release on a desktop or a recent phone.`
    );
    els.fileInput.disabled = true;
    els.browse.disabled = true;
    els.browse.textContent = 'Browser not supported';
    setStatus('The local enhancer is not available in this browser.');
    return;
  }

  wire();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
