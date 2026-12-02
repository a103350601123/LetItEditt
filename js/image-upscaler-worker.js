/* AI Image Upscaler - local inference worker.
 *
 * The model and the ONNX Runtime Web WASM build are same-origin assets under
 * /vendor/ai/. The worker is only created when the visitor starts an upscale,
 * so opening the page does not download the model.
 *
 * Pipeline:
 *   1. fetch the model once (with byte progress) and create an ORT session
 *   2. split the image into 128 px core tiles with an 8 px real-image margin
 *   3. run each tile through the 4x model and blend overlapping outputs
 *   4. upscale the alpha channel separately and encode-ready RGBA is returned
 */

import * as ort from '../vendor/ai/onnxruntime-web/1.31.1/ort.wasm.min.mjs';
import {
  TILE,
  MARGIN,
  analyzeAlpha,
  planTiles
} from './image-upscaler-core.js';

const MODEL_URL = new URL(
  '../vendor/ai/realesr-general-x4v3/realesr-general-x4v3.onnx',
  import.meta.url
).href;
const RUNTIME_PATH = new URL(
  '../vendor/ai/onnxruntime-web/1.31.1/',
  import.meta.url
).href;

ort.env.wasm.wasmPaths = RUNTIME_PATH;
ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.logLevel = 'error';

let session = null;
let sessionPromise = null;
let activeId = null;
let cancelRequested = false;

class CancelledError extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'CancelledError';
  }
}

self.addEventListener('message', function (event) {
  const message = event.data || {};
  if (message.type === 'run') {
    run(message).catch(function (error) {
      if (error && error.name === 'CancelledError') {
        self.postMessage({ type: 'error', id: message.id, cancelled: true, message: 'Cancelled' });
        return;
      }
      self.postMessage({
        type: 'error',
        id: message.id,
        cancelled: false,
        message: friendlyError(error)
      });
    });
  } else if (message.type === 'cancel' && message.id === activeId) {
    cancelRequested = true;
  }
});

function friendlyError(error) {
  const message = String((error && error.message) || error || '');
  if (/memory|allocation|out of bounds|Array buffer/i.test(message)) {
    return 'The browser ran out of memory for this image. Try 2× or a smaller image.';
  }
  if (/fetch|network|wasm|webassembly|backend|session/i.test(message)) {
    return 'The AI runtime could not start. The first run downloads about 19 MB; check your connection, reload the page and try again.';
  }
  return 'The image could not be upscaled. Try a smaller image or reload the page.';
}

function postProgress(job, phase, done, total, percent, etaMs) {
  self.postMessage({
    type: 'progress',
    id: job.id,
    phase: phase,
    done: done,
    total: total,
    percent: percent,
    etaMs: etaMs
  });
}

async function getSession(job) {
  if (session) return session;
  if (!sessionPromise) {
    sessionPromise = (async function () {
      postProgress(job, 'model', 0, 1, 2, null);
      const response = await fetch(MODEL_URL, { cache: 'force-cache' });
      if (!response.ok) throw new Error('model fetch failed: ' + response.status);
      const total = Number(response.headers.get('content-length')) || 0;
      let buffer;
      if (response.body && response.body.getReader) {
        const reader = response.body.getReader();
        const chunks = [];
        let loaded = 0;
        while (true) {
          if (cancelRequested) throw new CancelledError();
          const step = await reader.read();
          if (step.done) break;
          chunks.push(step.value);
          loaded += step.value.length;
          const percent = total
            ? 2 + Math.round((loaded / total) * 6)
            : 5;
          postProgress(job, 'model', loaded, total || loaded, percent, null);
        }
        buffer = new Uint8Array(loaded);
        let offset = 0;
        for (let i = 0; i < chunks.length; i += 1) {
          buffer.set(chunks[i], offset);
          offset += chunks[i].length;
        }
      } else {
        buffer = new Uint8Array(await response.arrayBuffer());
      }
      if (cancelRequested) throw new CancelledError();
      postProgress(job, 'runtime', 0, 1, 8, null);
      return await ort.InferenceSession.create(buffer, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all'
      });
    })();
  }
  try {
    session = await sessionPromise;
    return session;
  } catch (error) {
    sessionPromise = null;
    throw error;
  }
}

function fillInput(inputBuffer, rgba, width, tile, hasAlpha, average) {
  const tw = tile.ix1 - tile.ix0;
  const th = tile.iy1 - tile.iy0;
  const plane = tw * th;
  const useFill = hasAlpha;
  const fr = average[0];
  const fg = average[1];
  const fb = average[2];

  for (let y = 0; y < th; y += 1) {
    const srcRow = ((tile.iy0 + y) * width + tile.ix0) * 4;
    const dstRow = y * tw;
    for (let x = 0; x < tw; x += 1) {
      const p = srcRow + x * 4;
      const a = rgba[p + 3];
      const idx = dstRow + x;
      if (useFill && a === 0) {
        inputBuffer[idx] = fr / 255;
        inputBuffer[plane + idx] = fg / 255;
        inputBuffer[2 * plane + idx] = fb / 255;
      } else {
        inputBuffer[idx] = rgba[p] / 255;
        inputBuffer[plane + idx] = rgba[p + 1] / 255;
        inputBuffer[2 * plane + idx] = rgba[p + 2] / 255;
      }
    }
  }
}

function toByte(value) {
  if (value <= 0) return 0;
  if (value >= 1) return 255;
  return (value * 255 + 0.5) | 0;
}

function blendTile(out, weights, modelOut, tile, scale, outW) {
  const modelW = (tile.ix1 - tile.ix0) * 4;
  const modelH = (tile.iy1 - tile.iy0) * 4;
  const modelPlane = modelW * modelH;
  const ox0 = tile.ix0 * scale;
  const oy0 = tile.iy0 * scale;
  const ox1 = tile.ix1 * scale;
  const oy1 = tile.iy1 * scale;
  const cx0 = tile.cx * scale;
  const cy0 = tile.cy * scale;
  const cx1 = tile.cx1 * scale;
  const cy1 = tile.cy1 * scale;
  const pad = MARGIN * scale;

  for (let y = oy0; y < oy1; y += 1) {
    let wy = 1;
    if (y < cy0) wy = Math.max(0, (y - oy0 + 0.5) / pad);
    else if (y >= cy1) wy = Math.max(0, (oy1 - y - 0.5) / pad);
    const my = y - oy0;
    const row = y * outW;

    for (let x = ox0; x < ox1; x += 1) {
      let wx = 1;
      if (x < cx0) wx = Math.max(0, (x - ox0 + 0.5) / pad);
      else if (x >= cx1) wx = Math.max(0, (ox1 - x - 0.5) / pad);
      const w = Math.round(wx * wy * 255);
      if (w <= 0) continue;

      const idx = row + x;
      const previous = weights[idx];
      const sum = previous + w;
      let r;
      let g;
      let b;

      if (scale === 4) {
        const mi = my * modelW + (x - ox0);
        r = modelOut[mi];
        g = modelOut[modelPlane + mi];
        b = modelOut[2 * modelPlane + mi];
      } else {
        const mx = (x - ox0) * 2;
        const my2 = my * 2;
        const i0 = my2 * modelW + mx;
        const i1 = i0 + 1;
        const i2 = i0 + modelW;
        const i3 = i2 + 1;
        r = (modelOut[i0] + modelOut[i1] + modelOut[i2] + modelOut[i3]) * 0.25;
        g = (modelOut[modelPlane + i0] + modelOut[modelPlane + i1] +
          modelOut[modelPlane + i2] + modelOut[modelPlane + i3]) * 0.25;
        b = (modelOut[2 * modelPlane + i0] + modelOut[2 * modelPlane + i1] +
          modelOut[2 * modelPlane + i2] + modelOut[2 * modelPlane + i3]) * 0.25;
      }

      const nr = toByte(r);
      const ng = toByte(g);
      const nb = toByte(b);
      const p = idx * 4;
      if (previous === 0) {
        out[p] = nr;
        out[p + 1] = ng;
        out[p + 2] = nb;
      } else {
        out[p] = (out[p] * previous + nr * w) / sum;
        out[p + 1] = (out[p + 1] * previous + ng * w) / sum;
        out[p + 2] = (out[p + 2] * previous + nb * w) / sum;
      }
      weights[idx] = sum;
    }
  }
}

function alphaMap(rgba, width, height, outW, outH, scale, out) {
  const alpha = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 3; i < alpha.length; i += 1, p += 4) {
    alpha[i] = rgba[p];
  }

  const x0s = new Int32Array(outW);
  const x1s = new Int32Array(outW);
  const fxs = new Float32Array(outW);
  const y0s = new Int32Array(outH);
  const y1s = new Int32Array(outH);
  const fys = new Float32Array(outH);

  for (let x = 0; x < outW; x += 1) {
    let sx = (x + 0.5) / scale - 0.5;
    if (sx < 0) sx = 0;
    if (sx > width - 1) sx = width - 1;
    const x0 = Math.floor(sx);
    x0s[x] = x0;
    x1s[x] = Math.min(width - 1, x0 + 1);
    fxs[x] = sx - x0;
  }
  for (let y = 0; y < outH; y += 1) {
    let sy = (y + 0.5) / scale - 0.5;
    if (sy < 0) sy = 0;
    if (sy > height - 1) sy = height - 1;
    const y0 = Math.floor(sy);
    y0s[y] = y0;
    y1s[y] = Math.min(height - 1, y0 + 1);
    fys[y] = sy - y0;
  }

  for (let y = 0; y < outH; y += 1) {
    const row0 = y0s[y] * width;
    const row1 = y1s[y] * width;
    const fy = fys[y];
    const outRow = y * outW;
    for (let x = 0; x < outW; x += 1) {
      const x0 = x0s[x];
      const x1 = x1s[x];
      const fx = fxs[x];
      const top = alpha[row0 + x0] * (1 - fx) + alpha[row0 + x1] * fx;
      const bottom = alpha[row1 + x0] * (1 - fx) + alpha[row1 + x1] * fx;
      out[(outRow + x) * 4 + 3] = top * (1 - fy) + bottom * fy;
    }
  }
}

function parseColour(value) {
  const match = /^#?([0-9a-f]{6})$/i.exec(String(value || ''));
  if (!match) return [255, 255, 255];
  const number = parseInt(match[1], 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function finalise(out, width, height, hasAlpha, alphaOut, format, background) {
  const bg = parseColour(background);
  const pixels = width * height;
  for (let i = 0; i < pixels; i += 1) {
    const p = i * 4;
    let a = hasAlpha ? alphaOut[i] : 255;
    if (format === 'image/jpeg') {
      const af = a / 255;
      out[p] = out[p] * af + bg[0] * (1 - af);
      out[p + 1] = out[p + 1] * af + bg[1] * (1 - af);
      out[p + 2] = out[p + 2] * af + bg[2] * (1 - af);
      a = 255;
    }
    out[p + 3] = a;
  }
}

async function run(job) {
  activeId = job.id;
  cancelRequested = false;
  const started = performance.now();
  const width = job.width;
  const height = job.height;
  const scale = job.scale === 4 ? 4 : 2;
  const format = job.format === 'image/jpeg' || job.format === 'image/webp'
    ? job.format
    : 'image/png';
  const rgba = new Uint8ClampedArray(job.buffer);
  const analysis = analyzeAlpha(rgba);
  const hasAlpha = analysis.hasAlpha;
  const outW = width * scale;
  const outH = height * scale;

  postProgress(job, 'prepare', 0, 1, 1, null);
  const model = await getSession(job);
  if (cancelRequested || job.id !== activeId) throw new CancelledError();

  const tiles = planTiles(width, height);
  const total = tiles.length;
  const out = new Uint8ClampedArray(outW * outH * 4);
  const weights = new Uint16Array(outW * outH);
  const maxTileW = Math.min(TILE + 2 * MARGIN, width);
  const maxTileH = Math.min(TILE + 2 * MARGIN, height);
  const inputBuffer = new Float32Array(3 * maxTileW * maxTileH);
  const inputName = model.inputNames[0];
  const outputName = model.outputNames[0];
  const tileStart = performance.now();
  let done = 0;

  for (let i = 0; i < tiles.length; i += 1) {
    if (cancelRequested || job.id !== activeId) throw new CancelledError();
    const tile = tiles[i];
    const tw = tile.ix1 - tile.ix0;
    const th = tile.iy1 - tile.iy0;
    fillInput(inputBuffer, rgba, width, tile, hasAlpha, analysis.average);
    const tensor = new ort.Tensor(
      'float32',
      inputBuffer.subarray(0, 3 * tw * th),
      [1, 3, th, tw]
    );
    const result = await model.run({ [inputName]: tensor });
    blendTile(out, weights, result[outputName].data, tile, scale, outW);
    done += 1;
    const elapsed = performance.now() - tileStart;
    const eta = done > 0 ? Math.round((elapsed / done) * (total - done)) : null;
    postProgress(
      job,
      'tiles',
      done,
      total,
      10 + Math.round((done / total) * 80),
      eta
    );
    // Let cancellation messages reach the worker between tiles.
    await new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  if (cancelRequested) throw new CancelledError();
  postProgress(job, 'alpha', 0, 1, 92, null);
  let alphaOut = null;
  if (hasAlpha) {
    alphaOut = new Uint8ClampedArray(outW * outH);
    alphaMap(rgba, width, height, outW, outH, scale, alphaOut);
  }
  if (cancelRequested) throw new CancelledError();
  postProgress(job, 'encode', 0, 1, 96, null);
  finalise(out, outW, outH, hasAlpha, alphaOut, format, job.background);

  const elapsedMs = Math.round(performance.now() - started);
  self.postMessage(
    {
      type: 'done',
      id: job.id,
      buffer: out.buffer,
      outWidth: outW,
      outHeight: outH,
      transparent: hasAlpha,
      elapsedMs: elapsedMs
    },
    [out.buffer]
  );
}
