/* LetitEdit AI Audio Enhancer worker.
 *
 * Runs the GTCRN speech-enhancement model (MIT, see vendor/gtcrn) on mono
 * 48 kHz audio, applies peak normalisation, then encodes a real WAV (16-bit
 * PCM) or MP3 (LAME) file. Everything happens inside this worker: the audio
 * never leaves the browser and never touches the page's main thread.
 *
 * The page creates a fresh worker for every run and terminates it afterwards,
 * so model state, WASM memory and sample buffers are released between files.
 */

'use strict';

const SAMPLE_RATE = 48000;
const FRAME_SIZE = 768;                 /* GTCRN 48 kHz frame: 16 ms */
const CHUNK_FRAMES = FRAME_SIZE * 62;   /* ~0.99 s per macrotask; frames never straddle a chunk */
const TARGET_PEAK = 0.8414;             /* -1.5 dBFS, leaves headroom for playback and MP3 */
const MAX_BOOST = 10;                   /* peak normalisation never boosts more than +20 dB */
const MP3_FRAME = 1152;

let cancelled = false;
let running = false;
let processor = null;
let startedAt = 0;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function post(message, transfer) {
  self.postMessage(message, transfer || []);
}

function reportProgress(overall, stage, label, etaMs) {
  post({
    type: 'progress',
    overall: clamp(Number(overall) || 0, 0, 1),
    stage,
    label,
    etaMs: Number.isFinite(etaMs) ? Math.max(0, etaMs) : null
  });
}

function cancelledError() {
  const error = new Error('The enhancement was cancelled.');
  error.name = 'CancelledError';
  return error;
}

function friendlyError(error) {
  if (error && error.name === 'CancelledError') return 'The enhancement was cancelled.';
  if (error && error.name === 'RangeError') {
    return 'This file needs more memory than the browser could give the enhancer. Try a shorter recording.';
  }
  if (error && typeof error.message === 'string' && error.message) return error.message;
  return 'The speech enhancer stopped unexpectedly. Try again, or reload the page.';
}

function yieldToLoop() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function releaseProcessor() {
  if (!processor) return;
  try {
    processor.destroy();
  } catch (error) {
    /* state already released */
  }
  processor = null;
}

self.onmessage = (event) => {
  const message = event.data || {};
  if (message.type === 'cancel') {
    cancelled = true;
    return;
  }
  if (message.type === 'dispose') {
    releaseProcessor();
    running = false;
    return;
  }
  if (message.type === 'enhance') {
    run(message);
  }
};

async function run(message) {
  if (running) {
    post({ type: 'error', message: 'An enhancement is already running.' });
    return;
  }
  running = true;
  try {
    await enhance(message);
  } catch (error) {
    releaseProcessor();
    if (error && error.name === 'CancelledError') {
      post({ type: 'cancelled' });
    } else {
      post({ type: 'error', message: friendlyError(error) });
    }
  } finally {
    running = false;
  }
}

async function loadModel() {
  reportProgress(0.015, 'model', 'Loading the speech model…');
  if (cancelled) throw cancelledError();

  const { loadGtcrnModule, GtcrnProcessor } = await import('../vendor/gtcrn/gtcrn.js');
  if (cancelled) throw cancelledError();

  let response;
  try {
    response = await fetch(new URL('../vendor/gtcrn/gtcrn.wasm', import.meta.url));
  } catch {
    throw new Error('The speech model file could not be loaded. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error('The speech model file could not be loaded. Check your connection and try again.');
  }
  const wasmBinary = await response.arrayBuffer();
  if (cancelled) throw cancelledError();

  reportProgress(0.035, 'model', 'Starting the speech model…');
  const module = await loadGtcrnModule({ wasmBinary });
  if (cancelled) throw cancelledError();

  processor = new GtcrnProcessor(module, { sampleRate: SAMPLE_RATE });
  reportProgress(0.05, 'model', 'Speech model ready');
}

/* Enhance in place: every 768-sample frame is copied out, processed and
 * written back, so a long recording never needs a second full-size buffer. */
async function enhanceSignal(samples) {
  const total = samples.length;
  const frame = new Float32Array(FRAME_SIZE);
  let peak = 0;
  let silent = true;
  let lastReport = 0;

  for (let offset = 0; offset < total; offset += CHUNK_FRAMES) {
    if (cancelled) throw cancelledError();
    const chunkEnd = Math.min(total, offset + CHUNK_FRAMES);

    for (let position = offset; position < chunkEnd; position += FRAME_SIZE) {
      const count = Math.min(FRAME_SIZE, chunkEnd - position);
      frame.fill(0);
      for (let index = 0; index < count; index += 1) {
        const value = samples[position + index];
        frame[index] = Number.isFinite(value) ? value : 0;
      }

      const enhanced = processor.process(frame);
      for (let index = 0; index < count; index += 1) {
        let value = enhanced[index];
        if (!Number.isFinite(value)) value = 0;
        samples[position + index] = value;
        const magnitude = value < 0 ? -value : value;
        if (magnitude > peak) peak = magnitude;
        if (silent && magnitude > 0.0001) silent = false;
      }
    }

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastReport > 120 || chunkEnd === total) {
      lastReport = now;
      const fraction = chunkEnd / total;
      const eta = fraction > 0.02 ? (now - startedAt) * ((1 - fraction) / fraction) : null;
      reportProgress(
        0.05 + fraction * 0.88,
        'enhancing',
        `Reducing background noise… ${Math.round(fraction * 100)}%`,
        eta
      );
    }
    await yieldToLoop();
  }

  return { peak, silent };
}

async function encodeWavFile(samples) {
  const { encodeWav } = await import('../js/audio-codecs.js');
  return encodeWav([samples], SAMPLE_RATE, async (fraction) => {
    if (cancelled) throw cancelledError();
    reportProgress(
      0.93 + clamp(fraction, 0, 1) * 0.07,
      'encoding',
      `Writing WAV… ${Math.round(fraction * 100)}%`
    );
    await yieldToLoop();
  });
}

async function encodeMp3File(samples, kbps) {
  const { Mp3Encoder } = await import('../vendor/lamejs/lamejs.mjs');
  const encoder = new Mp3Encoder(1, SAMPLE_RATE, kbps);
  const block = new Int16Array(MP3_FRAME);
  const parts = [];
  const total = samples.length;
  let lastReport = 0;

  for (let offset = 0; offset < total; offset += MP3_FRAME) {
    if (cancelled) throw cancelledError();
    const count = Math.min(MP3_FRAME, total - offset);
    for (let index = 0; index < count; index += 1) {
      const value = clamp(samples[offset + index], -1, 1);
      block[index] = value < 0 ? Math.round(value * 0x8000) : Math.round(value * 0x7fff);
    }
    const encoded = encoder.encodeBuffer(block.subarray(0, count));
    if (encoded && encoded.length) parts.push(new Uint8Array(encoded));

    const fraction = (offset + count) / total;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastReport > 120 || fraction >= 1) {
      lastReport = now;
      reportProgress(0.93 + fraction * 0.07, 'encoding', `Writing MP3… ${Math.round(fraction * 100)}%`);
      await yieldToLoop();
    }
  }

  const tail = encoder.flush();
  if (tail && tail.length) parts.push(new Uint8Array(tail));

  let totalBytes = 0;
  for (const part of parts) totalBytes += part.length;
  const buffer = new ArrayBuffer(totalBytes);
  const bytes = new Uint8Array(buffer);
  let position = 0;
  for (const part of parts) {
    bytes.set(part, position);
    position += part.length;
  }
  return buffer;
}

async function enhance(message) {
  const samples = message.samples;
  if (!(samples instanceof Float32Array) || samples.length === 0) {
    throw new Error('No audio samples were received.');
  }
  const format = message.format === 'mp3' ? 'mp3' : 'wav';
  const bitrate = Math.round(clamp(Number(message.bitrate) || 192, 96, 320));

  await loadModel();

  startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const { peak, silent } = await enhanceSignal(samples);
  releaseProcessor();

  /* Peak normalisation: one gain applied to the whole file, so nothing clips
   * and quiet recordings become audible. The boost is capped so near-silent
   * files are not turned into amplified noise. */
  let gain = 1;
  if (peak > 0.00001) {
    gain = Math.min(TARGET_PEAK / peak, MAX_BOOST);
    if (!Number.isFinite(gain) || gain <= 0) gain = 1;
    if (Math.abs(gain - 1) < 0.001) gain = 1;
    if (gain !== 1) {
      for (let index = 0; index < samples.length; index += 1) samples[index] *= gain;
    }
  }
  const gainDb = 20 * Math.log10(gain);

  reportProgress(0.93, 'encoding', format === 'mp3' ? 'Writing MP3…' : 'Writing WAV…');
  let buffer;
  if (format === 'mp3') {
    buffer = await encodeMp3File(samples, bitrate);
  } else {
    buffer = await encodeWavFile(samples);
  }
  if (cancelled) throw cancelledError();

  post(
    {
      type: 'done',
      buffer,
      format,
      mime: format === 'mp3' ? 'audio/mpeg' : 'audio/wav',
      extension: format === 'mp3' ? 'mp3' : 'wav',
      sampleRate: SAMPLE_RATE,
      duration: samples.length / SAMPLE_RATE,
      inputPeak: peak,
      gainDb,
      normalizedTo: 20 * Math.log10(TARGET_PEAK),
      silent,
      formatLabel: format === 'mp3' ? `MP3 · ${bitrate} kbps` : 'WAV · 16-bit PCM'
    },
    [buffer]
  );
}
