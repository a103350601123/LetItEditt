/* Pure logic for the LetitEdit image toolkit (Group 3).
 * No DOM, no libraries: unit-tested in Node, shared by the signature
 * resizer, image resizer, image converter and HEIC-to-JPG pages.
 * Sizes in KB mean 1 KB = 1,000 bytes, matching form upload limits. */

export const IMAGE_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxFiles: 50,
  maxPixels: 60 * 1000 * 1000,
  maxDimension: 12000
};

export const SIGNATURE_PRESETS = [
  { id: '140x60', label: '140 × 60 px (common form size)', width: 140, height: 60 },
  { id: '200x80', label: '200 × 80 px', width: 200, height: 80 },
  { id: '300x100', label: '300 × 100 px', width: 300, height: 100 },
  { id: '400x150', label: '400 × 150 px (documents)', width: 400, height: 150 },
  { id: '600x200', label: '600 × 200 px (large / print)', width: 600, height: 200 }
];

export const SIGNATURE_KB_TARGETS = [10, 20, 50];

export const RESIZE_PRESETS = [
  { group: 'Social media', items: [
    { id: 'ig-post', label: 'Instagram post — 1080 × 1080', width: 1080, height: 1080 },
    { id: 'ig-portrait', label: 'Instagram portrait — 1080 × 1350', width: 1080, height: 1350 },
    { id: 'ig-story', label: 'Instagram / TikTok story — 1080 × 1920', width: 1080, height: 1920 },
    { id: 'yt-thumb', label: 'YouTube thumbnail — 1280 × 720', width: 1280, height: 720 },
    { id: 'fb-cover', label: 'Facebook cover — 1640 × 924', width: 1640, height: 924 },
    { id: 'x-header', label: 'X (Twitter) header — 1500 × 500', width: 1500, height: 500 },
    { id: 'li-banner', label: 'LinkedIn banner — 1584 × 396', width: 1584, height: 396 },
    { id: 'wa-dp', label: 'WhatsApp profile photo — 640 × 640', width: 640, height: 640 }
  ] },
  { group: 'Forms and documents', items: [
    { id: 'photo-413x531', label: 'Passport-style photo — 413 × 531', width: 413, height: 531 },
    { id: 'photo-600x600', label: 'Square ID photo — 600 × 600', width: 600, height: 600 },
    { id: 'sig-140x60', label: 'Signature box — 140 × 60', width: 140, height: 60 },
    { id: 'a4-150', label: 'A4 page at 150 DPI — 1240 × 1754', width: 1240, height: 1754 }
  ] },
  { group: 'Common sizes', items: [
    { id: '1920x1080', label: 'Full HD — 1920 × 1080', width: 1920, height: 1080 },
    { id: '1280x720', label: 'HD — 1280 × 720', width: 1280, height: 720 },
    { id: '800x600', label: '800 × 600', width: 800, height: 600 },
    { id: '640x480', label: '640 × 480', width: 640, height: 480 }
  ] }
];

export function findResizePreset(id) {
  for (const group of RESIZE_PRESETS) {
    const found = group.items.find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

const clampInt = (value, min, max) =>
  Math.min(max, Math.max(min, Math.round(Number(value) || min)));

/* Resolve the output pixel size for one image.
 * mode 'exact': width+height as given (both required).
 * mode 'width' / 'height': scale proportionally.
 * mode 'percent': scale both sides.
 * Returns { width, height } or { error }. */
export function computeResize(srcW, srcH, options = {}) {
  const { mode = 'exact', width, height, percent } = options;
  if (!(srcW > 0) || !(srcH > 0)) return { error: 'Open an image first so its size is known.' };
  let outW;
  let outH;
  if (mode === 'percent') {
    const pct = Number(percent);
    if (!(pct > 0) || pct > 1000) return { error: 'Enter a percentage between 1 and 1000.' };
    outW = srcW * pct / 100;
    outH = srcH * pct / 100;
  } else if (mode === 'width') {
    if (!(Number(width) > 0)) return { error: 'Enter a width in pixels.' };
    outW = Number(width);
    outH = srcH * outW / srcW;
  } else if (mode === 'height') {
    if (!(Number(height) > 0)) return { error: 'Enter a height in pixels.' };
    outH = Number(height);
    outW = srcW * outH / srcH;
  } else {
    if (!(Number(width) > 0) || !(Number(height) > 0)) {
      return { error: 'Enter both a width and a height in pixels.' };
    }
    outW = Number(width);
    outH = Number(height);
  }
  outW = clampInt(outW, 1, IMAGE_LIMITS.maxDimension);
  outH = clampInt(outH, 1, IMAGE_LIMITS.maxDimension);
  if (outW * outH > IMAGE_LIMITS.maxPixels) {
    return { error: `That size is over the ${IMAGE_LIMITS.maxPixels / 1000000} megapixel safety limit for browser memory.` };
  }
  return { width: outW, height: outH };
}

/* How to draw a source image into a dstW x dstH canvas.
 * fit: whole image visible, letterboxed (background shows at edges).
 * fill: canvas fully covered, centre-cropped.
 * stretch: distorted to exact size.
 * Returns { dx, dy, dw, dh } draw rectangle (may overflow for fill). */
export function fitFillRect(srcW, srcH, dstW, dstH, mode = 'fit') {
  if (mode === 'stretch') return { dx: 0, dy: 0, dw: dstW, dh: dstH };
  const scale = mode === 'fill'
    ? Math.max(dstW / srcW, dstH / srcH)
    : Math.min(dstW / srcW, dstH / srcH);
  const dw = Math.round(srcW * scale);
  const dh = Math.round(srcH * scale);
  return { dx: Math.round((dstW - dw) / 2), dy: Math.round((dstH - dh) / 2), dw, dh };
}

/* Alpha for one pixel when removing a light paper background.
 * luminance >= threshold -> fully transparent; luminance <= threshold -
 * softness -> fully opaque ink; linear ramp between, so anti-aliased
 * pen edges stay smooth instead of jagged. */
export function alphaFromLuminance(r, g, b, threshold = 200, softness = 60) {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const soft = Math.max(1, softness);
  if (lum >= threshold) return 0;
  if (lum <= threshold - soft) return 255;
  return Math.round(255 * (threshold - lum) / soft);
}

/* Apply paper removal in place to RGBA data. Ink colour is kept; only
 * alpha changes, multiplied by any alpha already present. Returns the
 * number of pixels that became fully transparent. */
export function applySignatureThreshold(data, threshold = 200, softness = 60) {
  let transparent = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = alphaFromLuminance(data[i], data[i + 1], data[i + 2], threshold, softness);
    data[i + 3] = Math.round(data[i + 3] * a / 255);
    if (data[i + 3] === 0) transparent += 1;
  }
  return transparent;
}

/* Bounding box of pixels with alpha above `minAlpha`, padded and clamped.
 * Returns null when nothing is visible. */
export function trimBounds(data, width, height, pad = 8, minAlpha = 10) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > minAlpha) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  return {
    x,
    y,
    width: Math.min(width, maxX + pad + 1) - x,
    height: Math.min(height, maxY + pad + 1) - y
  };
}

/* Binary-search encoder quality to fit a byte target.
 * encode(quality) must return a Promise of { size, ... } (a Blob works).
 * Returns the best result at-or-under target, or the smallest result
 * found with over:true when even minimum quality is too large. */
export async function fitToTargetBytes(encode, targetBytes, options = {}) {
  const minQ = options.minQuality ?? 0.05;
  const maxQ = options.maxQuality ?? 0.95;
  const steps = options.steps ?? 8;
  let lo = minQ;
  let hi = maxQ;
  let best = null;
  let smallest = null;
  for (let i = 0; i < steps; i += 1) {
    const quality = i === 0 ? maxQ : (lo + hi) / 2;
    const result = await encode(quality);
    const entry = { result, quality, size: result.size };
    if (!smallest || entry.size < smallest.size) smallest = entry;
    if (entry.size <= targetBytes) {
      if (!best || entry.quality > best.quality) best = entry;
      lo = quality;
    } else {
      hi = quality;
    }
    if (hi - lo < 0.01) break;
  }
  if (best) return { ...best, over: false };
  /* One last try at minimum quality if the search never sampled it. */
  if (smallest.quality > minQ + 0.001) {
    const result = await encode(minQ);
    if (result.size < smallest.size) smallest = { result, quality: minQ, size: result.size };
    if (smallest.size <= targetBytes) return { ...smallest, over: false };
  }
  return { ...smallest, over: true };
}

export const OUTPUT_FORMATS = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG', lossy: true, transparency: false },
  png: { mime: 'image/png', ext: 'png', label: 'PNG', lossy: false, transparency: true },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP', lossy: true, transparency: true }
};

export function formatFromName(name = '') {
  const ext = String(name).toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if (ext === 'jpg' || ext === 'jpeg') return 'jpeg';
  if (ext === 'png') return 'png';
  if (ext === 'webp') return 'webp';
  if (ext === 'heic' || ext === 'heif') return 'heic';
  if (ext === 'gif') return 'gif';
  if (ext === 'bmp') return 'bmp';
  if (ext === 'avif') return 'avif';
  return null;
}

export function isHeicFile(file) {
  if (!file) return false;
  return /image\/hei[cf]/i.test(file.type || '') || /\.(heic|heif)$/i.test(file.name || '');
}

/* What a conversion does to transparency/quality — shown to the user so
 * PNG-to-JPG flattening is never a surprise. */
export function conversionNote(inputFormat, outputFormat) {
  const out = OUTPUT_FORMATS[outputFormat];
  if (!out) return '';
  if (inputFormat === outputFormat) {
    return `Already ${out.label}: the file is re-encoded, which can still change its size.`;
  }
  if (!out.transparency && (inputFormat === 'png' || inputFormat === 'webp' || inputFormat === 'gif')) {
    return `${out.label} cannot store transparency, so transparent areas are flattened onto the background colour you choose.`;
  }
  if (outputFormat === 'png') return 'PNG is lossless and keeps transparency, but photo files are usually much larger.';
  if (outputFormat === 'webp') return 'WebP keeps transparency and is usually smaller than JPG at the same quality.';
  return '';
}

export function outputName(name, format, suffix = '') {
  const ext = OUTPUT_FORMATS[format]?.ext || 'jpg';
  const base = String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
  return `${base}${suffix}.${ext}`;
}

/* Validate one picked file. Returns an error string or null.
 * HEIC is accepted here; decoding is attempted natively by the caller
 * and reported honestly when the browser cannot do it. */
export function validateImageFile(file, options = {}) {
  const limits = options.limits || IMAGE_LIMITS;
  if (!file) return 'Choose an image first.';
  const name = file.name || 'That file';
  const known = formatFromName(name) ||
    ({ 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp',
       'image/gif': 'gif', 'image/bmp': 'bmp', 'image/avif': 'avif' })[file.type] ||
    (isHeicFile(file) ? 'heic' : null);
  if (!known) return `"${name}" is not a supported image (JPG, PNG, WebP, GIF, BMP, AVIF or HEIC).`;
  if (options.heicOnly && known !== 'heic') {
    return `"${name}" is not a HEIC/HEIF file. Use the Image Converter for JPG, PNG and WebP files.`;
  }
  if (file.size === 0) return `"${name}" is empty (0 bytes).`;
  if (file.size > limits.maxFileBytes) {
    return `"${name}" is larger than the ${Math.round(limits.maxFileBytes / 1024 / 1024)} MB per-file limit.`;
  }
  return null;
}

export function heicUnsupportedMessage(name = 'This HEIC file') {
  return `${name} could not be decoded by this browser. HEIC decoding is built into Safari on Apple devices, but most Chrome, Edge and Firefox installs on Windows and Android cannot open HEIC natively. ` +
    'Options: open this page in Safari on an iPhone, iPad or Mac; or on the iPhone use Share → Save to Files with "Most Compatible", or Settings → Camera → Formats → Most Compatible so new photos are JPG. ' +
    'Your file was not uploaded anywhere.';
}

export function formatKB(bytes) {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1000 * 1000) return `${(bytes / 1000).toFixed(bytes < 10000 ? 1 : 0)} KB`;
  return `${(bytes / 1000000).toFixed(2)} MB`;
}
