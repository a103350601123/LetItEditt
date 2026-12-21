/* LetitEdit media toolkit app (Group 4): MP4 to MP3 and Video to GIF.
 * Everything runs locally in this tab:
 * - MP4 to MP3 inspects the container with the vendored mediabunny
 *   library, decodes audio with the browser (falling back to
 *   mediabunny's AudioBufferSink), and encodes MP3 with vendored
 *   lamejs, WAV with the site's own encoder, M4A via mediabunny +
 *   WebCodecs AAC where the browser supports it.
 * - Video to GIF captures frames by seeking a <video> element and
 *   encodes with the site's own GIF encoder (js/text-studio/gif.js).
 * Files are never uploaded. Where a browser cannot decode or encode
 * something, the tool says so plainly instead of faking a result. */

import { $, escapeHtml, formatBytes, downloadBlob } from '../doc-tools/common.js';
import {
  MEDIA_LIMITS, MP3_BITRATE_OPTIONS, GIF_FPS_OPTIONS, GIF_WIDTH_OPTIONS,
  AUDIO_EXTRACT_EXTENSIONS, gifPlan, validateTrimRange, formatPairNote,
  estimateMp3Bytes, extensionOf, outputBaseName, formatClock
} from './media-core.js';
import { GifEncoder } from '../text-studio/gif.js';
import { encodeWav } from '../audio-codecs.js';

const app = $('#media-tool-app');
if (app) init(app.dataset.mediaTool);

function init(tool) {
  if (tool === 'mp4-to-mp3') initMp4ToMp3(app);
  else if (tool === 'video-to-gif') initVideoToGif(app);
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

class CancelledError extends Error {
  constructor() { super('Cancelled.'); this.name = 'CancelledError'; }
}

function checkCancel(token) {
  if (token && token.cancelled) throw new CancelledError();
}

function yieldToUi() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

let mediabunnyPromise = null;
function loadMediabunny() {
  if (!mediabunnyPromise) {
    mediabunnyPromise = import('../../vendor/mediabunny/mediabunny.min.mjs')
      .catch((error) => { mediabunnyPromise = null; throw error; });
  }
  return mediabunnyPromise;
}

function dropzoneHtml(id, accept, title, hint) {
  return `
    <div class="med-drop" data-drop role="button" tabindex="0"
         aria-label="${escapeHtml(title)}">
      <strong>${escapeHtml(title)}</strong>
      <span>${escapeHtml(hint)}</span>
    </div>
    <input type="file" id="${id}" accept="${accept}" hidden>`;
}

function wireDropzone(root, onFile) {
  const drop = $('[data-drop]', root);
  const input = $('input[type="file"]', root);
  drop.addEventListener('click', () => input.click());
  drop.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input.click();
    }
  });
  for (const name of ['dragenter', 'dragover']) {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.add('is-dragover');
    });
  }
  for (const name of ['dragleave', 'drop']) {
    drop.addEventListener(name, (event) => {
      event.preventDefault();
      drop.classList.remove('is-dragover');
    });
  }
  drop.addEventListener('drop', (event) => {
    const file = event.dataTransfer && event.dataTransfer.files[0];
    if (file) onFile(file);
  });
  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    input.value = '';
    if (file) onFile(file);
  });
  return { drop, input };
}

function progressHtml() {
  return `
    <div class="med-progress" data-progress hidden>
      <div class="med-progress-track" role="progressbar" aria-label="Progress"
           aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-progress-bar>
        <div class="med-progress-fill" data-progress-fill></div>
      </div>
      <span class="med-progress-label" data-progress-label></span>
    </div>`;
}

function setProgress(root, ratio, label) {
  const wrap = $('[data-progress]', root);
  if (!wrap) return;
  if (ratio === null) { wrap.hidden = true; return; }
  wrap.hidden = false;
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  $('[data-progress-fill]', root).style.width = `${pct}%`;
  $('[data-progress-bar]', root).setAttribute('aria-valuenow', String(pct));
  $('[data-progress-label]', root).textContent = label || `${pct}%`;
}

function setStatus(root, message, isError = false) {
  const status = $('[data-status]', root);
  if (!status) return;
  status.textContent = message || '';
  status.classList.toggle('is-error', Boolean(isError));
}

function optionsHtml(values, selected, suffix) {
  return values.map((value) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${value}${suffix}</option>`
  ).join('');
}

/* ------------------------------------------------------------------ */
/* Tool 1: MP4 to MP3                                                  */
/* ------------------------------------------------------------------ */

const MP3_SAMPLE_RATES = [48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];

function initMp4ToMp3(root) {
  root.innerHTML = `
    ${dropzoneHtml('med-audio-file',
      '.mp4,.m4v,.mov,.webm,.mkv,video/mp4,video/quicktime,video/webm,video/x-matroska',
      'Drop a video file here, or click to choose',
      'MP4, M4V, MOV, WebM or MKV · up to 500 MB and 2 hours · stays on your device')}
    <div class="med-file" data-file-info hidden></div>
    <div class="med-controls">
      <div class="med-field">
        <label for="med-format">Output format</label>
        <select id="med-format" data-format>
          <option value="mp3" selected>MP3 — plays everywhere</option>
          <option value="m4a">M4A (AAC) — Apple devices</option>
          <option value="wav">WAV — uncompressed, for editors</option>
        </select>
      </div>
      <div class="med-field" data-bitrate-field>
        <label for="med-bitrate">Bitrate</label>
        <select id="med-bitrate" data-bitrate>${optionsHtml(MP3_BITRATE_OPTIONS, 192, ' kbps')}</select>
      </div>
      <div class="med-field">
        <label for="med-trim-start">Trim start (seconds, optional)</label>
        <input type="number" id="med-trim-start" data-trim-start min="0" step="0.1" placeholder="0">
      </div>
      <div class="med-field">
        <label for="med-trim-end">Trim end (seconds, optional)</label>
        <input type="number" id="med-trim-end" data-trim-end min="0" step="0.1" placeholder="End">
      </div>
    </div>
    <p class="med-note" data-estimate></p>
    ${progressHtml()}
    <div class="med-actions">
      <button type="button" class="doc-btn doc-btn-primary" data-extract disabled>Extract audio</button>
      <button type="button" class="doc-btn doc-btn-ghost" data-cancel hidden>Cancel</button>
      <button type="button" class="doc-btn doc-btn-soft" data-download hidden>Download</button>
    </div>
    <p class="med-status" data-status role="status" aria-live="polite"></p>
    <div class="med-result" data-result hidden></div>
    <p class="med-note">Need a different video format first, or the browser cannot decode this file?
      Try the <a href="/media-and-motion/video-converter/">Video Converter</a> or the
      <a href="/media-and-motion/audio-converter/">Audio Converter</a> for batch audio jobs.</p>`;

  const els = {
    fileInfo: $('[data-file-info]', root),
    format: $('[data-format]', root),
    bitrateField: $('[data-bitrate-field]', root),
    bitrate: $('[data-bitrate]', root),
    trimStart: $('[data-trim-start]', root),
    trimEnd: $('[data-trim-end]', root),
    estimate: $('[data-estimate]', root),
    extract: $('[data-extract]', root),
    cancel: $('[data-cancel]', root),
    download: $('[data-download]', root),
    result: $('[data-result]', root)
  };

  const state = {
    file: null,
    duration: 0,
    sampleRate: 0,
    channels: 0,
    hasAudio: null, /* null = inspection unavailable */
    busy: false,
    token: null,
    resultBlob: null,
    resultName: ''
  };

  wireDropzone(root, (file) => { void acceptFile(file); });
  for (const el of [els.format, els.bitrate, els.trimStart, els.trimEnd]) {
    el.addEventListener('input', updateEstimate);
    el.addEventListener('change', updateEstimate);
  }
  els.extract.addEventListener('click', () => { void extract(); });
  els.cancel.addEventListener('click', () => {
    if (state.token) state.token.cancelled = true;
  });
  els.download.addEventListener('click', () => {
    if (state.resultBlob) downloadBlob(state.resultBlob, state.resultName);
  });
  updateEstimate();

  async function acceptFile(file) {
    if (state.busy) return;
    state.file = null;
    state.duration = 0;
    state.hasAudio = null;
    state.resultBlob = null;
    els.download.hidden = true;
    els.result.hidden = true;
    els.extract.disabled = true;

    const ext = extensionOf(file.name);
    if (!AUDIO_EXTRACT_EXTENSIONS.includes(ext)) {
      els.fileInfo.hidden = true;
      setStatus(root,
        `"${file.name}" is not an MP4, M4V, MOV, WebM or MKV file. ` +
        'For other formats, convert the video first with the Video Converter.', true);
      return;
    }
    if (file.size > MEDIA_LIMITS.maxFileBytes) {
      els.fileInfo.hidden = true;
      setStatus(root,
        `"${file.name}" is ${formatBytes(file.size)}, over the 500 MB limit for in-browser extraction. ` +
        'Trim or compress the video first, then extract the audio.', true);
      return;
    }

    state.file = file;
    els.fileInfo.hidden = false;
    els.fileInfo.innerHTML =
      `<strong>${escapeHtml(file.name)}</strong>` +
      `<span>${formatBytes(file.size)} · inspecting audio track locally…</span>`;
    setStatus(root, 'Inspecting the file in this tab — nothing is uploaded.');

    const info = await inspectAudio(file);
    if (state.file !== file) return; /* a newer file replaced this one */

    if (info && !info.hasAudio) {
      state.hasAudio = false;
      els.fileInfo.innerHTML =
        `<strong>${escapeHtml(file.name)}</strong>` +
        `<span>${formatBytes(file.size)} · no audio track found</span>`;
      setStatus(root,
        'This file has no audio track, so there is nothing to extract. ' +
        'Check whether the original recording was made while muted.', true);
      updateEstimate();
      return;
    }
    if (info) {
      state.hasAudio = true;
      state.duration = info.duration || 0;
      state.sampleRate = info.sampleRate || 0;
      state.channels = info.channels || 0;
      if (state.duration > MEDIA_LIMITS.maxDurationSec) {
        els.fileInfo.innerHTML =
          `<strong>${escapeHtml(file.name)}</strong>` +
          `<span>${formatBytes(file.size)} · ${formatClock(state.duration)} long</span>`;
        setStatus(root,
          `This video is ${formatClock(state.duration)} long, over the 2-hour limit for in-browser extraction. ` +
          'Trim it into shorter parts first (for example with the Video Trimmer), then extract each part.', true);
        updateEstimate();
        return;
      }
      const details = [
        formatBytes(file.size),
        state.duration ? `${formatClock(state.duration)} (${state.duration.toFixed(1)}s)` : null,
        info.codec ? `${String(info.codec).toUpperCase()} audio` : 'audio track found',
        state.channels ? `${state.channels} channel${state.channels === 1 ? '' : 's'}` : null,
        state.sampleRate ? `${state.sampleRate} Hz` : null
      ].filter(Boolean).join(' · ');
      els.fileInfo.innerHTML =
        `<strong>${escapeHtml(file.name)}</strong><span>${escapeHtml(details)}</span>`;
      setStatus(root, 'Audio track found. Choose format and bitrate, then extract.');
    } else {
      /* Inspection library unavailable: still attempt a decode, which
       * will fail honestly if there is no decodable audio. */
      els.fileInfo.innerHTML =
        `<strong>${escapeHtml(file.name)}</strong>` +
        `<span>${formatBytes(file.size)} · container inspection unavailable in this browser</span>`;
      setStatus(root,
        'Container inspection is unavailable here, so the tool will try decoding directly. ' +
        'If the file has no decodable audio, you will get a clear error.');
    }
    els.extract.disabled = false;
    updateEstimate();
  }

  function currentTrim() {
    if (!state.duration) return null;
    return validateTrimRange(els.trimStart.value, els.trimEnd.value, state.duration);
  }

  function updateEstimate() {
    const format = els.format.value;
    els.bitrateField.style.display = format === 'wav' ? 'none' : '';
    const note = state.file ? formatPairNote(extensionOf(state.file.name), format) : '';
    let estimate = '';
    const trim = currentTrim();
    if (state.file && trim && !trim.valid) {
      estimate = trim.error;
    } else if (state.file && state.duration) {
      const seconds = trim ? trim.durationSec : state.duration;
      if (format === 'wav') {
        const rate = state.sampleRate || 44100;
        const channels = Math.min(2, state.channels || 2);
        estimate = `Estimated WAV size about ${formatBytes(seconds * rate * channels * 2)} ` +
          `for ${formatClock(seconds)} of audio.`;
      } else {
        const kbps = Number(els.bitrate.value);
        estimate = `Estimated ${format.toUpperCase()} size about ` +
          `${formatBytes(estimateMp3Bytes(seconds, kbps))} at ${kbps} kbps ` +
          `for ${formatClock(seconds)} of audio.`;
      }
    }
    els.estimate.textContent = [note, estimate].filter(Boolean).join(' ');
  }

  async function extract() {
    if (!state.file || state.busy) return;
    const format = els.format.value;
    const kbps = Number(els.bitrate.value);
    const trim = state.duration
      ? validateTrimRange(els.trimStart.value, els.trimEnd.value, state.duration)
      : null;
    if (trim && !trim.valid) {
      setStatus(root, trim.error, true);
      return;
    }

    state.busy = true;
    state.token = { cancelled: false };
    const token = state.token;
    els.extract.disabled = true;
    els.cancel.hidden = false;
    els.download.hidden = true;
    els.result.hidden = true;
    setStatus(root, '');

    try {
      setProgress(root, 0.02, 'Decoding audio locally…');
      const decoded = await decodeAudio(state.file, trim, token,
        (ratio, label) => setProgress(root, 0.02 + ratio * 0.38, label));
      checkCancel(token);

      if (decoded.duration > MEDIA_LIMITS.maxDurationSec) {
        throw new Error(
          `The audio is ${formatClock(decoded.duration)} long, over the 2-hour limit. ` +
          'Trim the video into shorter parts first, then extract each part.');
      }

      const range = trim || validateTrimRange('', '', decoded.duration);
      if (!range.valid) throw new Error(range.error);
      for (const warning of range.warnings) setStatus(root, warning);

      const sliced = sliceChannels(decoded, range);
      const prepared = await prepareChannels(sliced, format);
      checkCancel(token);

      let blob;
      if (format === 'mp3') {
        blob = await encodeMp3(prepared, kbps, token,
          (ratio, label) => setProgress(root, 0.45 + ratio * 0.53, label));
      } else if (format === 'wav') {
        const buffer = await encodeWav(prepared.channels, prepared.sampleRate,
          async (ratio, label) => {
            checkCancel(token);
            setProgress(root, 0.45 + ratio * 0.53, label || 'Writing WAV…');
            await yieldToUi();
          });
        blob = new Blob([buffer], { type: 'audio/wav' });
      } else {
        blob = await encodeM4a(prepared, kbps, token,
          (ratio, label) => setProgress(root, 0.45 + ratio * 0.53, label));
      }
      checkCancel(token);

      const name = `${outputBaseName(state.file.name)}.${format}`;
      state.resultBlob = blob;
      state.resultName = name;
      setProgress(root, 1, 'Done');
      els.download.hidden = false;
      els.download.textContent = `Download ${name}`;
      els.result.hidden = false;
      els.result.innerHTML =
        `<strong>${escapeHtml(name)}</strong> — ${formatBytes(blob.size)}, ` +
        `${formatClock(range.durationSec)} of audio` +
        (format === 'wav' ? '' : ` at ${kbps} kbps`) +
        `, extracted from ${formatBytes(state.file.size)}` +
        (state.duration ? ` / ${formatClock(state.duration)}` : '') +
        ` of video. Processed locally; nothing was uploaded.`;
      setStatus(root, 'Extraction complete. Download your audio file below.');
    } catch (error) {
      setProgress(root, null);
      if (error && error.name === 'CancelledError') {
        setStatus(root, 'Extraction cancelled. No file was produced.');
      } else {
        setStatus(root, error && error.message
          ? error.message
          : 'Extraction failed in this browser. Try the Video Converter to re-wrap the file as MP4 first.', true);
      }
    } finally {
      state.busy = false;
      state.token = null;
      els.cancel.hidden = true;
      els.extract.disabled = !state.file || state.hasAudio === false;
      if (state.resultBlob) setTimeout(() => setProgress(root, null), 1200);
    }
  }
}

/* Inspect the container with mediabunny: does an audio track exist,
 * and what are its duration / rate / channels / codec?
 * Returns null when inspection itself is unavailable. */
async function inspectAudio(file) {
  let input = null;
  try {
    const MB = await loadMediabunny();
    input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
    const track = await input.getPrimaryAudioTrack();
    if (!track) return { hasAudio: false };
    let duration = 0;
    let sampleRate = 0;
    let channels = 0;
    let codec = '';
    try { duration = await input.computeDuration(); } catch (_) { /* optional */ }
    try { sampleRate = await track.getSampleRate(); } catch (_) { /* optional */ }
    try { channels = await track.getNumberOfChannels(); } catch (_) { /* optional */ }
    try { codec = await track.getCodec(); } catch (_) { /* optional */ }
    return {
      hasAudio: true,
      duration: Number.isFinite(duration) ? duration : 0,
      sampleRate: Number.isFinite(sampleRate) ? Math.round(sampleRate) : 0,
      channels: Number.isFinite(channels) ? channels : 0,
      codec: codec || ''
    };
  } catch (_) {
    return null;
  } finally {
    if (input) { try { input.dispose(); } catch (_) { /* already released */ } }
  }
}

/* Decode the soundtrack to Float32 channels.
 * First try: OfflineAudioContext.decodeAudioData on the file bytes
 * (fast, uses the browser decoder; works for most MP4/MOV/WebM).
 * Fallback: mediabunny AudioBufferSink over the primary audio track,
 * which can reach codecs/containers decodeAudioData refuses, as long
 * as WebCodecs can decode the codec. If both fail, say so honestly. */
async function decodeAudio(file, trim, token, onProgress) {
  let firstError = null;
  try {
    const bytes = await file.arrayBuffer();
    checkCancel(token);
    const buffer = await decodeWithWebAudio(bytes);
    onProgress(1, 'Audio decoded');
    return {
      channels: channelArrays(buffer),
      sampleRate: buffer.sampleRate,
      duration: buffer.duration,
      offsetSec: 0
    };
  } catch (error) {
    if (error && error.name === 'CancelledError') throw error;
    firstError = error;
  }

  try {
    return await decodeWithSink(file, trim, token, onProgress);
  } catch (error) {
    if (error && error.name === 'CancelledError') throw error;
    const ext = extensionOf(file.name).toUpperCase() || 'video';
    throw new Error(
      `This browser could not decode the audio inside this ${ext} file` +
      (firstError && firstError.message ? ` (${firstError.message})` : '') +
      '. The audio codec may be unsupported here. Convert the video to MP4 with the ' +
      'Video Converter first, or try a different browser — your file was not uploaded.');
  }
}

async function decodeWithWebAudio(bytes) {
  const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtor) throw new Error('Web Audio is not available in this browser');
  let context;
  try {
    context = new OfflineCtor(1, 1, 44100);
  } catch (_) {
    throw new Error('Web Audio is not available in this browser');
  }
  return context.decodeAudioData(bytes);
}

async function decodeWithSink(file, trim, token, onProgress) {
  const MB = await loadMediabunny();
  const input = new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new Error('no audio track');
    let canDecode = true;
    try { canDecode = await track.canDecode(); } catch (_) { canDecode = false; }
    if (!canDecode) {
      let codec = '';
      try { codec = await track.getCodec(); } catch (_) { /* optional */ }
      throw new Error(
        `the ${codec ? String(codec).toUpperCase() + ' ' : ''}audio codec cannot be decoded by this browser`);
    }
    let totalDuration = 0;
    try { totalDuration = await input.computeDuration(); } catch (_) { /* optional */ }
    const start = trim ? trim.startSec : 0;
    const end = trim ? trim.endSec : (totalDuration || undefined);
    const sink = new MB.AudioBufferSink(track);
    const chunks = [];
    let sampleRate = 0;
    let channelCount = 0;
    let frames = 0;
    let lastTimestamp = start;
    for await (const wrapped of sink.buffers(start, end)) {
      checkCancel(token);
      const buffer = wrapped.buffer;
      if (!sampleRate) {
        sampleRate = buffer.sampleRate;
        channelCount = buffer.numberOfChannels;
      }
      if (buffer.sampleRate !== sampleRate || buffer.numberOfChannels !== channelCount) {
        throw new Error('audio format changes mid-file, which this tool cannot join');
      }
      const arrays = [];
      for (let c = 0; c < channelCount; c += 1) {
        arrays.push(new Float32Array(buffer.getChannelData(c)));
      }
      chunks.push(arrays);
      frames += buffer.length;
      lastTimestamp = wrapped.timestamp + wrapped.duration;
      if (totalDuration > 0) {
        const span = (end || totalDuration) - start;
        onProgress(Math.min(0.99, (lastTimestamp - start) / Math.max(0.001, span)),
          'Decoding audio locally…');
      }
      if (frames / sampleRate > MEDIA_LIMITS.maxDurationSec + 60) {
        throw new Error('audio is over the 2-hour limit');
      }
    }
    if (!frames || !sampleRate) throw new Error('no audio samples could be decoded');
    const channels = [];
    for (let c = 0; c < channelCount; c += 1) {
      const joined = new Float32Array(frames);
      let offset = 0;
      for (const chunk of chunks) {
        joined.set(chunk[c], offset);
        offset += chunk[c].length;
      }
      channels.push(joined);
    }
    onProgress(1, 'Audio decoded');
    return {
      channels,
      sampleRate,
      duration: totalDuration || (start + frames / sampleRate),
      offsetSec: start
    };
  } finally {
    try { input.dispose(); } catch (_) { /* already released */ }
  }
}

function channelArrays(buffer) {
  const arrays = [];
  for (let c = 0; c < buffer.numberOfChannels; c += 1) {
    arrays.push(buffer.getChannelData(c));
  }
  return arrays;
}

/* Cut the validated trim range out of decoded channels. offsetSec is
 * where decoding started (non-zero when the sink decoded only the
 * trimmed range), so the slice is relative to it. */
function sliceChannels(decoded, range) {
  const rate = decoded.sampleRate;
  const startFrame = Math.max(0, Math.floor((range.startSec - decoded.offsetSec) * rate));
  const endFrame = Math.min(
    decoded.channels[0].length,
    Math.ceil((range.endSec - decoded.offsetSec) * rate));
  if (endFrame <= startFrame) {
    throw new Error('The trim range contains no audio samples.');
  }
  return {
    channels: decoded.channels.map((channel) => channel.subarray(startFrame, endFrame)),
    sampleRate: rate
  };
}

/* Normalise to mono/stereo at an encoder-friendly sample rate.
 * MP3 needs a standard rate; WAV/M4A keep the source rate when sane. */
async function prepareChannels(sliced, format) {
  let channels = sliced.channels;
  if (channels.length > 2) {
    const frames = channels[0].length;
    const left = new Float32Array(frames);
    const right = new Float32Array(frames);
    for (let i = 0; i < frames; i += 1) {
      let extra = 0;
      for (let c = 2; c < channels.length; c += 1) extra += channels[c][i];
      left[i] = channels[0][i] + extra * 0.5;
      right[i] = channels[1][i] + extra * 0.5;
    }
    channels = [left, right];
  }
  let targetRate = sliced.sampleRate;
  if (format === 'mp3' && !MP3_SAMPLE_RATES.includes(targetRate)) {
    targetRate = MP3_SAMPLE_RATES.reduce((best, rate) =>
      Math.abs(rate - sliced.sampleRate) < Math.abs(best - sliced.sampleRate) ? rate : best);
  }
  if (targetRate !== sliced.sampleRate) {
    channels = await resampleChannels(channels, sliced.sampleRate, targetRate);
  }
  return { channels, sampleRate: targetRate };
}

async function resampleChannels(channels, fromRate, toRate) {
  const frames = channels[0].length;
  const outFrames = Math.max(1, Math.round(frames * toRate / fromRate));
  const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (OfflineCtor) {
    try {
      const context = new OfflineCtor(channels.length, outFrames, toRate);
      const buffer = new AudioBuffer({
        length: frames,
        numberOfChannels: channels.length,
        sampleRate: fromRate
      });
      channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.start();
      const rendered = await context.startRendering();
      return channelArrays(rendered);
    } catch (_) { /* fall through to linear resampling */ }
  }
  return channels.map((channel) => {
    const out = new Float32Array(outFrames);
    const ratio = fromRate / toRate;
    for (let i = 0; i < outFrames; i += 1) {
      const position = i * ratio;
      const index = Math.floor(position);
      const fraction = position - index;
      const a = channel[Math.min(index, frames - 1)];
      const b = channel[Math.min(index + 1, frames - 1)];
      out[i] = a + (b - a) * fraction;
    }
    return out;
  });
}

async function encodeMp3(prepared, kbps, token, onProgress) {
  const { Mp3Encoder } = await import('../../vendor/lamejs/lamejs.mjs');
  const { channels, sampleRate } = prepared;
  const frames = channels[0].length;
  const encoder = new Mp3Encoder(channels.length, sampleRate, kbps);
  const FRAME = 1152;
  const left = new Int16Array(FRAME);
  const right = new Int16Array(FRAME);
  const parts = [];
  let processed = 0;
  let lastPercent = -1;
  while (processed < frames) {
    checkCancel(token);
    const count = Math.min(FRAME, frames - processed);
    for (let i = 0; i < count; i += 1) {
      const l = Math.max(-1, Math.min(1, channels[0][processed + i]));
      left[i] = l < 0 ? l * 0x8000 : l * 0x7fff;
      if (channels.length > 1) {
        const r = Math.max(-1, Math.min(1, channels[1][processed + i]));
        right[i] = r < 0 ? r * 0x8000 : r * 0x7fff;
      }
    }
    const encoded = channels.length > 1
      ? encoder.encodeBuffer(left.subarray(0, count), right.subarray(0, count))
      : encoder.encodeBuffer(left.subarray(0, count));
    if (encoded && encoded.length) parts.push(new Uint8Array(encoded));
    processed += count;
    const percent = Math.round((processed / frames) * 100);
    if (percent !== lastPercent && percent % 2 === 0) {
      lastPercent = percent;
      onProgress(processed / frames, `Encoding MP3 · ${percent}%`);
      await yieldToUi();
    }
  }
  const tail = encoder.flush();
  if (tail && tail.length) parts.push(new Uint8Array(tail));
  return new Blob(parts, { type: 'audio/mpeg' });
}

/* M4A (AAC) via mediabunny AudioBufferSource + Mp4OutputFormat,
 * the same pattern as the Audio Converter. AAC encoding is a
 * WebCodecs capability: where unsupported, fail honestly. */
async function encodeM4a(prepared, kbps, token, onProgress) {
  const MB = await loadMediabunny();
  const { channels, sampleRate } = prepared;
  const frames = channels[0].length;

  let supported = false;
  try {
    supported = await MB.canEncodeAudio('aac', {
      numberOfChannels: channels.length,
      sampleRate,
      bitrate: kbps * 1000
    });
  } catch (_) { supported = false; }
  if (!supported) {
    throw new Error(
      'This browser cannot encode AAC, so M4A output is unavailable here. ' +
      'Choose MP3 (plays everywhere) or WAV instead.');
  }

  const buffer = new AudioBuffer({
    length: frames,
    numberOfChannels: channels.length,
    sampleRate
  });
  channels.forEach((channel, index) => buffer.copyToChannel(channel, index));

  const output = new MB.Output({
    format: new MB.Mp4OutputFormat(),
    target: new MB.BufferTarget()
  });
  let encodedSeconds = 0;
  const source = new MB.AudioBufferSource({
    codec: 'aac',
    quality: new MB.Quality({ bitrate: kbps * 1000 }),
    onEncodedPacket: (packet) => {
      if (typeof packet.duration === 'number') encodedSeconds += packet.duration;
      const ratio = buffer.duration ? Math.min(0.99, encodedSeconds / buffer.duration) : 0;
      onProgress(ratio, `Encoding M4A · ${Math.round(ratio * 100)}%`);
    }
  });
  output.addAudioTrack(source);
  await output.start();
  try {
    checkCancel(token);
    await source.add(buffer);
    source.close();
    await output.finalize();
  } catch (error) {
    try { await output.cancel(); } catch (_) { /* already closed */ }
    throw error;
  }
  checkCancel(token);
  return new Blob([output.target.buffer], { type: 'audio/mp4' });
}

/* ------------------------------------------------------------------ */
/* Tool 2: Video to GIF                                                */
/* ------------------------------------------------------------------ */

function initVideoToGif(root) {
  root.innerHTML = `
    ${dropzoneHtml('med-gif-file',
      '.mp4,.m4v,.mov,.webm,.mkv,video/mp4,video/quicktime,video/webm,video/x-matroska',
      'Drop a video file here, or click to choose',
      'Any video your browser can play (MP4/WebM in most browsers) · up to 500 MB · stays on your device')}
    <div class="med-file" data-file-info hidden></div>
    <div class="med-stage" data-stage hidden>
      <video data-video controls playsinline preload="metadata"></video>
    </div>
    <div class="med-controls">
      <div class="med-field">
        <label for="med-gif-start">Start time (seconds)</label>
        <input type="number" id="med-gif-start" data-start min="0" step="0.1" value="0">
      </div>
      <div class="med-field">
        <label for="med-gif-duration">Duration (seconds, max 15)</label>
        <input type="number" id="med-gif-duration" data-duration min="0.1" max="15" step="0.1" value="3">
      </div>
      <div class="med-field">
        <label for="med-gif-fps">Frame rate</label>
        <select id="med-gif-fps" data-fps>${optionsHtml(GIF_FPS_OPTIONS, 12, ' fps')}</select>
      </div>
      <div class="med-field">
        <label for="med-gif-width">Width</label>
        <select id="med-gif-width" data-width>${optionsHtml(GIF_WIDTH_OPTIONS, 480, 'px')}</select>
      </div>
    </div>
    <div class="med-actions">
      <button type="button" class="doc-btn doc-btn-ghost" data-use-current disabled>Use current playhead as start</button>
    </div>
    <p class="med-note" data-estimate></p>
    ${progressHtml()}
    <div class="med-actions">
      <button type="button" class="doc-btn doc-btn-primary" data-create disabled>Create GIF</button>
      <button type="button" class="doc-btn doc-btn-ghost" data-cancel hidden>Cancel</button>
      <button type="button" class="doc-btn doc-btn-soft" data-download hidden>Download GIF</button>
    </div>
    <p class="med-status" data-status role="status" aria-live="polite"></p>
    <div class="med-stage is-light" data-result-stage hidden>
      <img data-result-img alt="Your animated GIF preview">
      <p class="med-preview-meta" data-result hidden></p>
    </div>
    <p class="med-note">GIF holds at most 256 colours per frame, so gradients can band.
      For full colour or longer clips, a short MP4/WebM from the
      <a href="/media-and-motion/video-converter/">Video Converter</a> is far smaller.
      Want animated text instead? Try the
      <a href="/media-and-motion/animated-text-generator/">Animated Text Generator</a>.</p>`;

  const els = {
    fileInfo: $('[data-file-info]', root),
    stage: $('[data-stage]', root),
    video: $('[data-video]', root),
    start: $('[data-start]', root),
    duration: $('[data-duration]', root),
    fps: $('[data-fps]', root),
    width: $('[data-width]', root),
    useCurrent: $('[data-use-current]', root),
    estimate: $('[data-estimate]', root),
    create: $('[data-create]', root),
    cancel: $('[data-cancel]', root),
    download: $('[data-download]', root),
    resultStage: $('[data-result-stage]', root),
    resultImg: $('[data-result-img]', root),
    result: $('[data-result]', root)
  };

  const state = {
    file: null,
    url: null,
    duration: 0,
    srcWidth: 0,
    srcHeight: 0,
    playable: false,
    busy: false,
    token: null,
    resultBlob: null,
    resultUrl: null,
    resultName: ''
  };

  wireDropzone(root, acceptFile);
  for (const el of [els.start, els.duration, els.fps, els.width]) {
    el.addEventListener('input', updateEstimate);
    el.addEventListener('change', updateEstimate);
  }
  els.useCurrent.addEventListener('click', () => {
    if (state.playable) {
      els.start.value = String(Math.round(els.video.currentTime * 10) / 10);
      updateEstimate();
    }
  });
  els.create.addEventListener('click', () => { void createGif(); });
  els.cancel.addEventListener('click', () => {
    if (state.token) state.token.cancelled = true;
  });
  els.download.addEventListener('click', () => {
    if (state.resultBlob) downloadBlob(state.resultBlob, state.resultName);
  });

  els.video.addEventListener('loadedmetadata', () => {
    if (!state.file) return;
    state.duration = Number.isFinite(els.video.duration) ? els.video.duration : 0;
    state.srcWidth = els.video.videoWidth || 0;
    state.srcHeight = els.video.videoHeight || 0;
    if (!state.duration || !state.srcWidth) {
      markUnplayable();
      return;
    }
    state.playable = true;
    els.create.disabled = false;
    els.useCurrent.disabled = false;
    els.fileInfo.innerHTML =
      `<strong>${escapeHtml(state.file.name)}</strong>` +
      `<span>${formatBytes(state.file.size)} · ${formatClock(state.duration)} · ` +
      `${state.srcWidth} × ${state.srcHeight}px</span>`;
    setStatus(root, 'Video loaded locally. Scrub to the moment, set start and length, then create the GIF.');
    updateEstimate();
  });
  els.video.addEventListener('error', () => {
    if (state.file && !state.playable) markUnplayable();
  }, true);

  updateEstimate();

  function markUnplayable() {
    state.playable = false;
    els.create.disabled = true;
    els.useCurrent.disabled = true;
    setStatus(root,
      `This browser cannot play "${state.file ? state.file.name : 'that file'}", so frames cannot be captured from it. ` +
      'Convert it to MP4 first with the Video Converter, then make the GIF here. ' +
      'Your file was not uploaded.', true);
    updateEstimate();
  }

  function acceptFile(file) {
    if (state.busy) return;
    const ext = extensionOf(file.name);
    if (!AUDIO_EXTRACT_EXTENSIONS.includes(ext)) {
      setStatus(root,
        `"${file.name}" is not an MP4, M4V, MOV, WebM or MKV file. ` +
        'Convert it to MP4 first with the Video Converter, then make the GIF here.', true);
      return;
    }
    if (file.size > MEDIA_LIMITS.maxFileBytes) {
      setStatus(root,
        `"${file.name}" is ${formatBytes(file.size)}, over the 500 MB limit for in-browser GIF making. ` +
        'Trim or compress the video first.', true);
      return;
    }
    if (state.url) URL.revokeObjectURL(state.url);
    if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    state.file = file;
    state.playable = false;
    state.duration = 0;
    state.srcWidth = 0;
    state.srcHeight = 0;
    state.resultBlob = null;
    state.resultUrl = null;
    els.download.hidden = true;
    els.resultStage.hidden = true;
    els.create.disabled = true;
    els.useCurrent.disabled = true;
    els.fileInfo.hidden = false;
    els.fileInfo.innerHTML =
      `<strong>${escapeHtml(file.name)}</strong>` +
      `<span>${formatBytes(file.size)} · loading preview locally…</span>`;
    state.url = URL.createObjectURL(file);
    els.stage.hidden = false;
    els.video.src = state.url;
    els.video.load();
    setStatus(root, 'Loading the video in this tab — nothing is uploaded.');
    updateEstimate();
  }

  function currentPlan() {
    return gifPlan({
      startSec: Number(els.start.value),
      durationSec: Number(els.duration.value),
      fps: Number(els.fps.value),
      width: Number(els.width.value),
      srcWidth: state.srcWidth,
      srcHeight: state.srcHeight
    });
  }

  function updateEstimate() {
    const plan = currentPlan();
    const parts = [];
    if (state.playable && plan.startSec >= state.duration) {
      parts.push(`Start time is past the end of the video (${formatClock(state.duration)}).`);
    } else if (plan.valid) {
      parts.push(
        `${plan.frameCount} frames at ${plan.width} × ${plan.height}px, ` +
        `${plan.fps} fps for ${plan.durationSec.toFixed(1)}s. ` +
        `Rough size estimate about ${formatBytes(plan.estimatedBytes)} — ` +
        'actual size depends on motion and detail.');
    }
    for (const warning of plan.warnings) {
      if (!state.playable && /Source dimensions/.test(warning)) continue;
      parts.push(warning);
    }
    els.estimate.textContent = parts.join(' ');
  }

  function seekTo(time) {
    const video = els.video;
    return new Promise((resolve, reject) => {
      if (Math.abs(video.currentTime - time) < 0.01 && video.readyState >= 2) {
        resolve();
        return;
      }
      let timer = 0;
      const done = (error) => {
        clearTimeout(timer);
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', onError);
        if (error) reject(error); else resolve();
      };
      const onSeeked = () => done(null);
      const onError = () => done(new Error(
        'The browser could not seek through this video, so frames cannot be captured reliably. ' +
        'Convert it to MP4 with the Video Converter first, then try again.'));
      timer = setTimeout(() => done(new Error(
        'Seeking timed out while capturing frames. The file may use a codec this browser ' +
        'only partially supports — convert it to MP4 with the Video Converter first.')), 8000);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onError);
      video.currentTime = time;
    });
  }

  async function createGif() {
    if (!state.file || !state.playable || state.busy) return;
    const plan = currentPlan();
    if (!plan.valid) {
      setStatus(root, plan.warnings[0] || 'Choose a GIF duration greater than zero.', true);
      return;
    }
    if (plan.startSec >= state.duration) {
      setStatus(root,
        `Start time (${plan.startSec}s) is past the end of the video (${formatClock(state.duration)}).`, true);
      return;
    }
    const available = state.duration - plan.startSec;
    const durationSec = Math.min(plan.durationSec, available);
    const frameCount = Math.max(1, Math.round(durationSec * plan.fps));

    state.busy = true;
    state.token = { cancelled: false };
    const token = state.token;
    els.create.disabled = true;
    els.cancel.hidden = false;
    els.download.hidden = true;
    setStatus(root, '');

    try {
      els.video.pause();
      const canvas = document.createElement('canvas');
      canvas.width = plan.width;
      canvas.height = plan.height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('Canvas is not available in this browser, so GIF frames cannot be captured.');
      const encoder = new GifEncoder({ width: plan.width, height: plan.height });

      for (let frame = 0; frame < frameCount; frame += 1) {
        checkCancel(token);
        const time = Math.min(state.duration - 0.001, plan.startSec + frame / plan.fps);
        await seekTo(Math.max(0, time));
        checkCancel(token);
        context.drawImage(els.video, 0, 0, plan.width, plan.height);
        const imageData = context.getImageData(0, 0, plan.width, plan.height);
        encoder.addFrame(imageData, plan.delayCs);
        setProgress(root, (frame + 1) / frameCount,
          `Capturing frame ${frame + 1} of ${frameCount}…`);
        await yieldToUi();
      }

      checkCancel(token);
      setProgress(root, 1, 'Encoding GIF…');
      await yieldToUi();
      const blob = encoder.finish();

      if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
      state.resultBlob = blob;
      state.resultName = `${outputBaseName(state.file.name, 'video')}.gif`;
      state.resultUrl = URL.createObjectURL(blob);
      els.resultImg.src = state.resultUrl;
      els.resultStage.hidden = false;
      els.result.hidden = false;
      els.result.innerHTML =
        `<strong>${escapeHtml(state.resultName)}</strong> — ${formatBytes(blob.size)}, ` +
        `${plan.width} × ${plan.height}px, ${frameCount} frames at ${plan.fps} fps ` +
        `(${durationSec.toFixed(1)}s, loops). Made locally; nothing was uploaded.`;
      els.download.hidden = false;
      els.download.textContent = `Download ${state.resultName}`;
      setStatus(root, 'GIF ready. Preview it above and download when happy.');
    } catch (error) {
      setProgress(root, null);
      if (error && error.name === 'CancelledError') {
        setStatus(root, 'GIF creation cancelled. No file was produced.');
      } else {
        setStatus(root, error && error.message
          ? error.message
          : 'GIF creation failed in this browser. Try a shorter clip or smaller width.', true);
      }
    } finally {
      state.busy = false;
      state.token = null;
      els.cancel.hidden = true;
      els.create.disabled = !state.playable;
      if (state.resultBlob) setTimeout(() => setProgress(root, null), 1200);
    }
  }
}
