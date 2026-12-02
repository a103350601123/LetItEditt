/* AI Image Upscaler - shared planning and formatting helpers.
 *
 * This file has no DOM or ONNX dependency. The worker imports it, and the
 * Vitest suite exercises it directly. Keeping the tiling maths here makes the
 * worker easier to audit and lets the limits be tested without a browser.
 */

/* TILE is the non-overlapping core; MARGIN is real image context given to the
 * model on each side. The model has a ~18 px receptive-field edge effect, so a
 * 24 px margin keeps the core clean and makes the crossfade between tiles
 * invisible on smooth backgrounds. */
export const TILE = 192;
export const MARGIN = 24;
export const MAX_INPUT_PIXELS = 1200000;
export const MAX_INPUT_DIMENSION = 2400;
export const MAX_OUTPUT_PIXELS = 20000000;
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export function computeOutputSize(width, height, scale) {
  return { width: width * scale, height: height * scale };
}

export function validateInput(input) {
  const width = Number(input && input.width);
  const height = Number(input && input.height);
  const bytes = Number(input && input.bytes) || 0;
  const type = String((input && input.type) || '').toLowerCase();

  if (SUPPORTED_TYPES.indexOf(type) === -1) {
    return { ok: false, code: 'type' };
  }
  if (bytes > MAX_FILE_BYTES) {
    return { ok: false, code: 'size', bytes, limit: MAX_FILE_BYTES };
  }
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
    return { ok: false, code: 'invalid' };
  }
  if (width > MAX_INPUT_DIMENSION || height > MAX_INPUT_DIMENSION) {
    return {
      ok: false,
      code: 'dimension',
      width,
      height,
      limit: MAX_INPUT_DIMENSION
    };
  }
  if (width * height > MAX_INPUT_PIXELS) {
    return {
      ok: false,
      code: 'pixels',
      width,
      height,
      pixels: width * height,
      limit: MAX_INPUT_PIXELS
    };
  }

  const two = computeOutputSize(width, height, 2);
  const four = computeOutputSize(width, height, 4);
  const fourPixels = four.width * four.height;

  return {
    ok: true,
    width,
    height,
    two,
    four,
    fourPixels,
    fourOk: fourPixels <= MAX_OUTPUT_PIXELS,
    megapixels: (width * height) / 1000000,
    outputMegapixels: fourPixels / 1000000
  };
}

/* Split an image into non-overlapping core tiles. Each tile also carries an
 * input rectangle expanded by `margin` pixels, clamped to the image. The model
 * sees real image context around the core, so the core is not affected by the
 * tile boundary. */
export function planTiles(width, height, tile, margin) {
  const core = tile || TILE;
  const pad = margin === undefined ? MARGIN : margin;
  const tiles = [];
  for (let cy = 0; cy < height; cy += core) {
    const cy1 = Math.min(cy + core, height);
    for (let cx = 0; cx < width; cx += core) {
      const cx1 = Math.min(cx + core, width);
      tiles.push({
        cx: cx,
        cy: cy,
        cx1: cx1,
        cy1: cy1,
        ix0: Math.max(0, cx - pad),
        iy0: Math.max(0, cy - pad),
        ix1: Math.min(width, cx1 + pad),
        iy1: Math.min(height, cy1 + pad)
      });
    }
  }
  return tiles;
}

/* Weight of a tile at an output pixel. The core is 1; the margin feathers to 0
 * at the tile's input edge. At the image edge there is no margin, so the weight
 * stays 1 and no dark border is introduced. */
export function tileWeight(x, y, tile, scale, margin) {
  const s = scale === 4 ? 4 : 2;
  const pad = margin === undefined ? MARGIN : margin;
  const m = pad * s;
  const ox0 = tile.ix0 * s;
  const oy0 = tile.iy0 * s;
  const ox1 = tile.ix1 * s;
  const oy1 = tile.iy1 * s;
  const cx0 = tile.cx * s;
  const cy0 = tile.cy * s;
  const cx1 = tile.cx1 * s;
  const cy1 = tile.cy1 * s;

  let wx = 1;
  let wy = 1;
  if (x < cx0) wx = Math.max(0, (x - ox0 + 0.5) / m);
  else if (x >= cx1) wx = Math.max(0, (ox1 - x - 0.5) / m);
  if (y < cy0) wy = Math.max(0, (y - oy0 + 0.5) / m);
  else if (y >= cy1) wy = Math.max(0, (oy1 - y - 0.5) / m);
  return wx * wy;
}

export function hasTransparency(rgba) {
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] < 255) return true;
  }
  return false;
}

/* One pass over the image: does it contain transparency, and what is the
 * average colour of its visible pixels? The average is used to fill fully
 * transparent pixels before inference, so the model does not see a black hole
 * around a cut-out subject. */
export function analyzeAlpha(rgba) {
  let hasAlpha = false;
  let count = 0;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a < 255) hasAlpha = true;
    if (a > 0) {
      count += 1;
      r += rgba[i];
      g += rgba[i + 1];
      b += rgba[i + 2];
    }
  }
  return {
    hasAlpha: hasAlpha,
    average: count ? [r / count, g / count, b / count] : [255, 255, 255]
  };
}

export function extensionForMime(mime) {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return 'png';
}

export function mimeLabel(mime) {
  if (mime === 'image/jpeg') return 'JPEG';
  if (mime === 'image/webp') return 'WebP';
  return 'PNG';
}

export function defaultFormatForType(type) {
  if (type === 'image/jpeg') return 'image/jpeg';
  if (type === 'image/webp') return 'image/webp';
  return 'image/png';
}

export function makeOutputName(name, scale, mime) {
  const base = String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
  return base + '-upscaled-' + scale + 'x.' + extensionForMime(mime);
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return value + ' B';
  if (value < 1024 * 1024) return (value / 1024).toFixed(value < 10240 ? 1 : 0) + ' KB';
  return (value / 1024 / 1024).toFixed(value < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  if (total < 60) return total + ' s';
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes < 60) return minutes + ' min ' + seconds + ' s';
  const hours = Math.floor(minutes / 60);
  return hours + ' hr ' + (minutes % 60) + ' min';
}
