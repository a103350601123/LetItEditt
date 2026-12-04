/* LetitEdit face & portrait engine.
 *
 * Everything here runs in the browser. MediaPipe Tasks Vision (Apache-2.0) is
 * vendored under /vendor/mediapipe, together with two small models:
 *   - BlazeFace short-range face detector (Apache-2.0)
 *   - Selfie Segmenter (Apache-2.0)
 *
 * No photo, mask or result is uploaded. The only network requests are for the
 * local runtime, the local models and the page itself.
 */

const VISION_BASE = '/vendor/mediapipe/tasks-vision';
const WASM_BASE = VISION_BASE + '/wasm';
const FACE_MODEL = '/vendor/mediapipe/models/blaze_face_short_range.tflite';
const SEGMENT_MODEL = '/vendor/mediapipe/models/selfie_segmenter.tflite';

export const LIMITS = {
  maxBytes: 30 * 1024 * 1024,
  maxDimension: 6000,
  workDimension: 2000,
  detectDimension: 1280,
  maskDimension: 1024,
  exportDimension: 4096
};

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

export function support() {
  const missing = [];
  if (typeof WebAssembly !== 'object') missing.push('WebAssembly');
  if (typeof createImageBitmap !== 'function' && typeof document === 'undefined') {
    missing.push('browser image decoding');
  }
  if (typeof document === 'undefined') missing.push('canvas');
  return { ok: missing.length === 0, missing };
}

let visionPromise = null;
let facePromise = null;
let segmentPromise = null;

async function getVision() {
  if (!visionPromise) {
    visionPromise = (async () => {
      const mod = await import(VISION_BASE + '/vision_bundle.mjs');
      const fileset = await mod.FilesetResolver.forVisionTasks(WASM_BASE);
      return { mod, fileset };
    })().catch((error) => {
      visionPromise = null;
      throw new Error(
        'The local vision runtime could not start. Reload the page and try again. ' +
          (error && error.message ? error.message : '')
      );
    });
  }
  return visionPromise;
}

export async function getFaceDetector() {
  if (!facePromise) {
    facePromise = (async () => {
      const { mod, fileset } = await getVision();
      return mod.FaceDetector.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: FACE_MODEL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.4,
        minSuppressionThreshold: 0.3
      });
    })().catch((error) => {
      facePromise = null;
      throw new Error(
        'The local face detector could not load. Check that the model file is reachable, then reload. ' +
          (error && error.message ? error.message : '')
      );
    });
  }
  return facePromise;
}

export async function getSegmenter() {
  if (!segmentPromise) {
    segmentPromise = (async () => {
      const { mod, fileset } = await getVision();
      return mod.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: SEGMENT_MODEL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true
      });
    })().catch((error) => {
      segmentPromise = null;
      throw new Error(
        'The local portrait segmenter could not load. Check that the model file is reachable, then reload. ' +
          (error && error.message ? error.message : '')
      );
    });
  }
  return segmentPromise;
}

export function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

export function sourceSize(source) {
  return {
    width: source.width || source.naturalWidth || source.videoWidth || 0,
    height: source.height || source.naturalHeight || source.videoHeight || 0
  };
}

export function drawCover(ctx, source, x, y, width, height) {
  const { width: sw, height: sh } = sourceSize(source);
  if (!sw || !sh) return;
  const scale = Math.max(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, x + (width - dw) / 2, y + (height - dh) / 2, dw, dh);
}

export function drawContain(ctx, source, x, y, width, height) {
  const { width: sw, height: sh } = sourceSize(source);
  if (!sw || !sh) return;
  const scale = Math.min(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, x + (width - dw) / 2, y + (height - dh) / 2, dw, dh);
}

export function imageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The browser could not decode this image.'));
    image.src = url;
  });
}

async function downscaleSource(source, maxDimension) {
  const { width, height } = sourceSize(source);
  const largest = Math.max(width, height);
  if (largest <= maxDimension) return source;
  const scale = maxDimension / largest;
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function loadImageFile(file) {
  if (!file) throw new Error('Choose an image first.');
  if (!/^image\//.test(file.type || '')) {
    throw new Error('That file is not an image. Use JPG, PNG, WebP, GIF or another browser-readable image.');
  }
  if (file.size > LIMITS.maxBytes) {
    throw new Error(
      'This image is ' + formatBytes(file.size) + '. The limit is ' + formatBytes(LIMITS.maxBytes) + '.'
    );
  }

  let source;
  let objectUrl = '';
  try {
    source = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (error) {
    objectUrl = URL.createObjectURL(file);
    try {
      source = await imageFromUrl(objectUrl);
    } catch (fallbackError) {
      URL.revokeObjectURL(objectUrl);
      throw new Error('This image could not be decoded. Try a JPG, PNG or WebP file.');
    }
  }

  const { width, height } = sourceSize(source);
  if (!width || !height) {
    if (source.close) source.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    throw new Error('This image has no readable dimensions.');
  }

  const working = await downscaleSource(source, LIMITS.maxDimension);
  if (working !== source && source.close) source.close();
  if (objectUrl) URL.revokeObjectURL(objectUrl);

  return {
    source: working,
    width: sourceSize(working).width,
    height: sourceSize(working).height,
    name: (file.name || 'portrait').replace(/\.[^.]+$/, '') || 'portrait',
    type: file.type || 'image/jpeg',
    bytes: file.size
  };
}

function detectionCanvas(source) {
  const { width, height } = sourceSize(source);
  const scale = Math.min(1, LIMITS.detectDimension / Math.max(width, height));
  if (scale >= 1) return { canvas: source, scale: 1, width, height };
  const canvas = createCanvas(width * scale, height * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return { canvas, scale, width: canvas.width, height: canvas.height };
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

/* Detect faces and return normalised boxes plus normalised keypoints. */
export async function detectFaces(source) {
  const detector = await getFaceDetector();
  const input = detectionCanvas(source);
  let result;
  try {
    result = detector.detect(input.canvas);
  } catch (error) {
    throw new Error('Face detection failed. Try a smaller image or reload the page.');
  }

  const faces = (result.detections || [])
    .map((detection) => {
      const box = detection.boundingBox;
      if (!box || !box.width || !box.height) return null;
      const x = clamp01(box.originX / input.width);
      const y = clamp01(box.originY / input.height);
      const w = clamp01(box.width / input.width);
      const h = clamp01(box.height / input.height);
      const score = detection.categories && detection.categories[0] ? detection.categories[0].score : 0;
      const keypoints = (detection.keypoints || []).map((point) => ({
        x: clamp01(point.x),
        y: clamp01(point.y),
        label: point.label || ''
      }));
      return {
        x,
        y,
        w: Math.min(w, 1 - x),
        h: Math.min(h, 1 - y),
        score,
        keypoints,
        source: 'auto'
      };
    })
    .filter(Boolean)
    .filter((face) => face.w > 0.02 && face.h > 0.02)
    .sort((a, b) => a.x - b.x);

  return faces;
}

function maskConfidence(result) {
  const masks = result.confidenceMasks || [];
  if (masks.length) {
    const mask = masks.length > 1 ? masks[1] : masks[0];
    let values;
    if (mask.hasFloat32Array()) values = mask.getAsFloat32Array();
    else if (mask.hasUint8Array()) values = mask.getAsUint8Array();
    const width = mask.width;
    const height = mask.height;
    for (const item of masks) item.close();
    if (values) return { values, width, height, bytes: values instanceof Uint8Array };
  }
  if (result.categoryMask) {
    const mask = result.categoryMask;
    const values = mask.getAsUint8Array();
    const width = mask.width;
    const height = mask.height;
    mask.close();
    return { values, width, height, bytes: true };
  }
  throw new Error('The segmenter returned no mask.');
}

/* Segment the foreground person. Returns a white-on-transparent mask canvas. */
export async function segmentPerson(source) {
  const segmenter = await getSegmenter();
  const { width, height } = sourceSize(source);
  const scale = Math.min(1, LIMITS.maskDimension / Math.max(width, height));
  const input = createCanvas(width * scale, height * scale);
  const inputCtx = input.getContext('2d');
  inputCtx.imageSmoothingQuality = 'high';
  inputCtx.drawImage(source, 0, 0, input.width, input.height);

  let result;
  try {
    result = segmenter.segment(input);
  } catch (error) {
    throw new Error('Portrait segmentation failed. Try a smaller image or reload the page.');
  }

  const { values, width: mw, height: mh, bytes } = maskConfidence(result);
  const maskCanvas = createCanvas(mw, mh);
  const ctx = maskCanvas.getContext('2d');
  const image = ctx.createImageData(mw, mh);
  const data = image.data;

  let byteScale = 1;
  if (bytes) {
    let max = 0;
    for (let i = 0; i < values.length; i += 1) {
      if (values[i] > max) max = values[i];
      if (max > 1) break;
    }
    byteScale = max > 1 ? 1 / 255 : 1;
  }

  for (let i = 0; i < mw * mh; i += 1) {
    const foreground = bytes ? values[i] * byteScale : values[i];
    const alpha = smoothstep(0.32, 0.68, foreground);
    const offset = i * 4;
    data[offset] = 255;
    data[offset + 1] = 255;
    data[offset + 2] = 255;
    data[offset + 3] = Math.round(alpha * 255);
  }

  ctx.putImageData(image, 0, 0);
  return { maskCanvas, width: mw, height: mh };
}

function smoothstep(edge0, edge1, value) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function backgroundLayer(ctx, source, background, width, height) {
  const options = background || { type: 'blur' };
  if (options.type === 'transparent') return;
  if (options.type === 'color') {
    ctx.fillStyle = options.color || '#ffffff';
    ctx.fillRect(0, 0, width, height);
    return;
  }
  if (options.type === 'gradient') {
    const angle = ((options.angle == null ? 135 : options.angle) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const length = Math.abs(width * Math.cos(angle)) + Math.abs(height * Math.sin(angle));
    const dx = (Math.cos(angle) * length) / 2;
    const dy = (Math.sin(angle) * length) / 2;
    const gradient = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    gradient.addColorStop(0, options.from || '#eff6ff');
    gradient.addColorStop(1, options.to || '#dbeafe');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  if (options.type === 'image' && options.image) {
    ctx.fillStyle = options.color || '#eff6ff';
    ctx.fillRect(0, 0, width, height);
    const { width: iw, height: ih } = sourceSize(options.image);
    const fit = options.fit === 'contain' ? 'contain' : 'cover';
    const baseScale = fit === 'contain' ? Math.min(width / iw, height / ih) : Math.max(width / iw, height / ih);
    const scale = baseScale * (options.scale == null ? 1 : options.scale);
    const dw = iw * scale;
    const dh = ih * scale;
    const ox = (width - dw) / 2 + (options.x || 0) * width;
    const oy = (height - dh) / 2 + (options.y || 0) * height;
    ctx.drawImage(options.image, ox, oy, dw, dh);
    return;
  }

  const amount = options.amount == null ? 0.55 : options.amount;
  const pad = 1.08;
  ctx.save();
  ctx.filter = 'blur(' + Math.max(1, width * 0.02 * amount).toFixed(2) + 'px)';
  ctx.drawImage(source, -width * 0.04, -height * 0.04, width * pad, height * pad);
  ctx.restore();

  if (options.dim) {
    ctx.fillStyle = 'rgba(15, 23, 42, ' + clamp01(options.dim) * 0.55 + ')';
    ctx.fillRect(0, 0, width, height);
  }
  if (options.bloom) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp01(options.bloom) * 0.28;
    ctx.filter = 'blur(' + Math.max(2, width * 0.035 * amount).toFixed(2) + 'px)';
    ctx.drawImage(source, -width * 0.05, -height * 0.05, width * 1.1, height * 1.1);
    ctx.restore();
  }
}

/* Composite a sharp subject over a generated background. */
export function renderPortrait(options) {
  const { source, mask, width, height } = options;
  const out = createCanvas(width, height);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  backgroundLayer(ctx, source, options.background, width, height);

  const cutout = createCanvas(width, height);
  const cutCtx = cutout.getContext('2d');
  cutCtx.imageSmoothingQuality = 'high';
  cutCtx.drawImage(source, 0, 0, width, height);
  cutCtx.globalCompositeOperation = 'destination-in';
  const feather = options.feather == null ? 0.35 : options.feather;
  if (feather > 0) {
    cutCtx.filter = 'blur(' + Math.max(0.5, feather * width * 0.004).toFixed(2) + 'px)';
  }
  cutCtx.drawImage(mask, 0, 0, width, height);
  cutCtx.filter = 'none';
  ctx.drawImage(cutout, 0, 0);

  if (options.subjectBrightness && options.subjectBrightness !== 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = Math.abs(1 - options.subjectBrightness) * 0.35;
    ctx.fillStyle = options.subjectBrightness > 1 ? '#ffffff' : '#0f172a';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
  return out;
}

/* Render selected face regions blurred or pixelated. */
export function renderFacePrivacy(options) {
  const { source, width, height, regions, mode, strength } = options;
  const out = createCanvas(width, height);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  if (!regions.length) return out;

  const mask = createCanvas(width, height);
  const maskCtx = mask.getContext('2d');
  maskCtx.fillStyle = '#ffffff';
  for (const region of regions) {
    const x = region.x * width;
    const y = region.y * height;
    const w = region.w * width;
    const h = region.h * height;
    roundRectPath(maskCtx, x, y, w, h, Math.min(w, h) * 0.16);
    maskCtx.fill();
  }

  const layer = createCanvas(width, height);
  const layerCtx = layer.getContext('2d');
  const amount = Math.max(0.05, Math.min(1, strength / 100));

  if (mode === 'pixelate') {
    const block = Math.max(6, Math.round(Math.min(width, height) * 0.035 * amount));
    const smallW = Math.max(2, Math.round(width / block));
    const smallH = Math.max(2, Math.round(height / block));
    const small = createCanvas(smallW, smallH);
    const smallCtx = small.getContext('2d');
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.drawImage(source, 0, 0, smallW, smallH);
    layerCtx.imageSmoothingEnabled = false;
    layerCtx.drawImage(small, 0, 0, width, height);
  } else {
    layerCtx.filter = 'blur(' + Math.max(2, width * 0.022 * amount).toFixed(2) + 'px)';
    layerCtx.drawImage(source, -width * 0.03, -height * 0.03, width * 1.06, height * 1.06);
    layerCtx.filter = 'none';
  }

  layerCtx.globalCompositeOperation = 'destination-in';
  layerCtx.filter = 'blur(' + Math.max(0.5, width * 0.0035).toFixed(2) + 'px)';
  layerCtx.drawImage(mask, 0, 0);
  layerCtx.filter = 'none';
  layerCtx.globalCompositeOperation = 'source-over';

  ctx.drawImage(layer, 0, 0);
  return out;
}

export function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The browser could not encode the result.'));
      },
      type || 'image/png',
      quality
    );
  });
}

export async function downloadCanvas(canvas, filename, type, quality) {
  const blob = await canvasToBlob(canvas, type, quality);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return blob;
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: clamp01((event.clientX - rect.left) / rect.width),
    y: clamp01((event.clientY - rect.top) / rect.height)
  };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/* Build a square/portrait crop centred on a face, then return the crop rect. */
export function faceCropRect(imageWidth, imageHeight, face, aspect, zoom, offsetX, offsetY) {
  const ratio = aspect || 1;
  let cropH;
  let cropW;
  if (ratio >= 1) {
    cropW = Math.min(imageWidth, imageHeight * ratio);
    cropH = cropW / ratio;
  } else {
    cropH = Math.min(imageHeight, imageWidth / ratio);
    cropW = cropH * ratio;
  }
  cropW /= Math.max(0.5, zoom || 1);
  cropH /= Math.max(0.5, zoom || 1);

  const faceCenterX = face ? (face.x + face.w / 2) * imageWidth : imageWidth / 2;
  const faceCenterY = face ? (face.y + face.h * 0.46) * imageHeight : imageHeight / 2;
  let left = faceCenterX - cropW / 2 + (offsetX || 0) * cropW * 0.5;
  let top = faceCenterY - cropH * 0.44 + (offsetY || 0) * cropH * 0.5;

  left = clamp(left, 0, Math.max(0, imageWidth - cropW));
  top = clamp(top, 0, Math.max(0, imageHeight - cropH));

  return { x: left, y: top, width: cropW, height: cropH };
}

export function drawCrop(ctx, source, crop, width, height, background) {
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
}
