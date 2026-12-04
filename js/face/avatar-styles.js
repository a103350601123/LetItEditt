/* Local illustrated-avatar renderer.
 *
 * This is not a generative model. It is a deterministic, on-device pipeline:
 *   1. crop around the detected face
 *   2. reduce the photo to a small palette (k-means)
 *   3. posterise the pixels
 *   4. detect edges and draw an outline
 *
 * The result is an illustration derived from the photo. It is disclosed as
 * non-generative so nobody mistakes it for a diffusion model or an AI avatar
 * service.
 */

import { clamp, createCanvas, sourceSize } from './engine.js';

const STYLES = {
  paper: {
    label: 'Paper',
    colours: 6,
    saturation: 0.82,
    lightness: 1.08,
    lineRgb: [38, 50, 56],
    lineAlpha: 0.62,
    threshold: 54,
    paper: '#f6efe4'
  },
  pop: {
    label: 'Pop',
    colours: 8,
    saturation: 1.42,
    lightness: 1.02,
    lineRgb: [17, 24, 39],
    lineAlpha: 0.78,
    threshold: 48,
    paper: '#fff3d6'
  },
  ink: {
    label: 'Ink',
    colours: 4,
    saturation: 0,
    lightness: 1,
    lineRgb: [15, 23, 42],
    lineAlpha: 0.86,
    threshold: 38,
    paper: '#f8fafc'
  },
  duotone: {
    label: 'Duotone',
    colours: 5,
    saturation: 1,
    lightness: 1,
    lineRgb: [15, 23, 42],
    lineAlpha: 0.55,
    threshold: 58,
    paper: '#eef2ff',
    duo: ['#13294b', '#f97316']
  }
};

export function avatarStyleNames() {
  return Object.keys(STYLES);
}

export function avatarStyleLabel(name) {
  return (STYLES[name] || STYLES.paper).label;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const value = Math.round(l * 255);
    return [value, value, value];
  }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  ];
}

function adjustColour(rgb, saturation, lightness) {
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  return hslToRgb(h, clamp(s * saturation, 0, 1), clamp(l * lightness, 0.02, 0.98));
}

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* Deterministic k-means over sampled pixels. Initial centroids come from
 * luminance quantiles, so the same photo always produces the same palette. */
function buildPalette(samples, count, saturation, lightness) {
  const sorted = samples.slice().sort((a, b) => luminance(a[0], a[1], a[2]) - luminance(b[0], b[1], b[2]));
  const centroids = [];
  for (let i = 0; i < count; i += 1) {
    const index = Math.min(sorted.length - 1, Math.floor(((i + 0.5) / count) * sorted.length));
    centroids.push(sorted[index].slice());
  }

  for (let iteration = 0; iteration < 7; iteration += 1) {
    const sums = centroids.map(() => [0, 0, 0, 0]);
    for (const sample of samples) {
      let best = 0;
      let bestDistance = Infinity;
      for (let c = 0; c < centroids.length; c += 1) {
        const dr = sample[0] - centroids[c][0];
        const dg = sample[1] - centroids[c][1];
        const db = sample[2] - centroids[c][2];
        const distance = dr * dr + dg * dg + db * db;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = c;
        }
      }
      sums[best][0] += sample[0];
      sums[best][1] += sample[1];
      sums[best][2] += sample[2];
      sums[best][3] += 1;
    }
    for (let c = 0; c < centroids.length; c += 1) {
      if (!sums[c][3]) continue;
      centroids[c][0] = Math.round(sums[c][0] / sums[c][3]);
      centroids[c][1] = Math.round(sums[c][1] / sums[c][3]);
      centroids[c][2] = Math.round(sums[c][2] / sums[c][3]);
    }
  }

  const adjusted = centroids.map((colour) => adjustColour(colour, saturation, lightness));
  if (saturation < 0.05) {
    return adjusted.map((colour) => {
      const y = Math.round(luminance(colour[0], colour[1], colour[2]));
      return [y, y, y];
    });
  }
  return adjusted;
}

function nearestColourIndex(rgb, palette) {
  let best = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < palette.length; index += 1) {
    const colour = palette[index];
    const dr = rgb[0] - colour[0];
    const dg = rgb[1] - colour[1];
    const db = rgb[2] - colour[2];
    const distance = dr * dr + dg * dg + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  return best;
}

function duotoneMap(value, style) {
  const from = style.duo[0];
  const to = style.duo[1];
  const parse = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
  const a = parse(from);
  const b = parse(to);
  const t = clamp(value / 255, 0, 1);
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}

/* Crop is calculated from the face size so a small face in a group photo still
 * produces a usable avatar instead of a wide scene. */
export function avatarCropRect(imageWidth, imageHeight, face, zoom, offsetX, offsetY) {
  const minSide = Math.min(imageWidth, imageHeight);
  let side;
  if (face) {
    const faceW = face.w * imageWidth;
    const faceH = face.h * imageHeight;
    side = Math.max(faceW * 2.85, faceH * 2.3);
  } else {
    side = minSide;
  }
  side = clamp(side / Math.max(0.8, zoom || 1), minSide * 0.22, minSide);

  const centerX = face ? (face.x + face.w / 2) * imageWidth : imageWidth / 2;
  const centerY = face ? face.y * imageHeight + side * 0.34 : imageHeight / 2;
  let x = centerX - side / 2 + (offsetX || 0) * side * 0.4;
  let y = centerY - side * 0.5 + (offsetY || 0) * side * 0.4;
  x = clamp(x, 0, Math.max(0, imageWidth - side));
  y = clamp(y, 0, Math.max(0, imageHeight - side));
  return { x, y, width: side, height: side };
}

function paintBackground(ctx, background, size) {
  const options = background || { type: 'color', color: '#f6efe4' };
  if (options.type === 'transparent') return;
  if (options.type === 'gradient') {
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, options.from || '#ffffff');
    gradient.addColorStop(1, options.to || '#f1f5f9');
    ctx.fillStyle = gradient;
  } else {
    ctx.fillStyle = options.color || '#f6efe4';
  }
  ctx.fillRect(0, 0, size, size);
}

/* Render an illustrated avatar. */
export function renderAvatar(options) {
  const { image, face, style: styleName, background, outline, zoom, offsetX, offsetY } = options;
  const style = STYLES[styleName] || STYLES.paper;
  const size = Math.max(128, Math.round(options.size || 1024));
  const processSize = Math.min(760, Math.max(320, Math.round(size * 0.72)));
  const crop = avatarCropRect(
    sourceSize(image).width,
    sourceSize(image).height,
    face,
    zoom,
    offsetX,
    offsetY
  );

  const working = createCanvas(processSize, processSize);
  const workCtx = working.getContext('2d');
  workCtx.imageSmoothingQuality = 'high';
  workCtx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, processSize, processSize);

  if (options.mask) {
    const mask = options.mask;
    const maskW = mask.width || mask.naturalWidth;
    const maskH = mask.height || mask.naturalHeight;
    if (maskW && maskH) {
      workCtx.globalCompositeOperation = 'destination-in';
      workCtx.drawImage(
        mask,
        (crop.x / sourceSize(image).width) * maskW,
        (crop.y / sourceSize(image).height) * maskH,
        (crop.width / sourceSize(image).width) * maskW,
        (crop.height / sourceSize(image).height) * maskH,
        0,
        0,
        processSize,
        processSize
      );
      workCtx.globalCompositeOperation = 'source-over';
    }
  }

  const sourceData = workCtx.getImageData(0, 0, processSize, processSize);
  const pixels = sourceData.data;

  const step = Math.max(1, Math.floor((processSize * processSize) / 14000));
  const samples = [];
  for (let i = 0; i < processSize * processSize; i += step) {
    const offset = i * 4;
    if (pixels[offset + 3] < 180) continue;
    samples.push([pixels[offset], pixels[offset + 1], pixels[offset + 2]]);
  }

  let palette;
  if (style.duo) {
    palette = [0, 64, 128, 192, 255].map((value) => duotoneMap(value, style));
  } else if (samples.length) {
    palette = buildPalette(samples, style.colours, style.saturation, style.lightness);
  } else {
    palette = [[240, 240, 240]];
  }

  const totalPixels = processSize * processSize;
  const labels = new Int16Array(totalPixels).fill(-1);
  for (let i = 0; i < totalPixels; i += 1) {
    const offset = i * 4;
    if (pixels[offset + 3] < 8) continue;
    if (style.duo) {
      const y = luminance(pixels[offset], pixels[offset + 1], pixels[offset + 2]);
      labels[i] = Math.min(palette.length - 1, Math.max(0, Math.floor(y / 51.2)));
    } else {
      labels[i] = nearestColourIndex(
        [pixels[offset], pixels[offset + 1], pixels[offset + 2]],
        palette
      );
    }
  }

  /* A 3x3 mode filter removes isolated palette islands. Without it, a few
   * skin pixels land in a neighbouring colour and the edge pass draws a
   * speck of ink around every one of them. */
  const filtered = new Int16Array(totalPixels).fill(-1);
  const counts = new Uint16Array(palette.length);
  for (let y = 0; y < processSize; y += 1) {
    for (let x = 0; x < processSize; x += 1) {
      const index = y * processSize + x;
      if (labels[index] < 0) continue;
      counts.fill(0);
      let best = labels[index];
      let bestCount = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= processSize) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= processSize) continue;
          const label = labels[ny * processSize + nx];
          if (label < 0) continue;
          counts[label] += 1;
          if (counts[label] > bestCount) {
            bestCount = counts[label];
            best = label;
          }
        }
      }
      filtered[index] = best;
    }
  }

  const posterized = new Uint8ClampedArray(pixels.length);
  for (let i = 0; i < totalPixels; i += 1) {
    const label = filtered[i];
    if (label < 0) continue;
    const offset = i * 4;
    const colour = palette[label];
    posterized[offset] = colour[0];
    posterized[offset + 1] = colour[1];
    posterized[offset + 2] = colour[2];
    posterized[offset + 3] = pixels[offset + 3];
  }

  /* Luminance field for edge detection. A light 3x3 blur removes the
   * single-pixel speckle that posterisation can create on skin, while
   * keeping the boundaries between major colour regions. */
  const grey = new Float32Array(processSize * processSize);
  for (let i = 0; i < processSize * processSize; i += 1) {
    const offset = i * 4;
    grey[i] = luminance(posterized[offset], posterized[offset + 1], posterized[offset + 2]);
  }
  const smoothGrey = new Float32Array(processSize * processSize);
  for (let y = 0; y < processSize; y += 1) {
    for (let x = 0; x < processSize; x += 1) {
      const index = y * processSize + x;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= processSize) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= processSize) continue;
          sum += grey[ny * processSize + nx];
          count += 1;
        }
      }
      smoothGrey[index] = sum / count;
    }
  }

  const lineStrength = clamp((outline == null ? 100 : outline) / 100, 0, 1);
  if (lineStrength > 0.01) {
    const threshold = style.threshold * (1.35 - 0.55 * lineStrength);
    const line = style.lineRgb;
    for (let y = 1; y < processSize - 1; y += 1) {
      for (let x = 1; x < processSize - 1; x += 1) {
        const index = y * processSize + x;
        if (posterized[index * 4 + 3] < 40) continue;
        const gx =
          -smoothGrey[index - processSize - 1] - 2 * smoothGrey[index - 1] - smoothGrey[index + processSize - 1] +
          smoothGrey[index - processSize + 1] + 2 * smoothGrey[index + 1] + smoothGrey[index + processSize + 1];
        const gy =
          -smoothGrey[index - processSize - 1] - 2 * smoothGrey[index - processSize] - smoothGrey[index - processSize + 1] +
          smoothGrey[index + processSize - 1] + 2 * smoothGrey[index + processSize] + smoothGrey[index + processSize + 1];
        const magnitude = Math.sqrt(gx * gx + gy * gy);
        let edge = magnitude > threshold;

        if (!edge) {
          const alpha = posterized[index * 4 + 3];
          const neighbours = [
            posterized[(index - 1) * 4 + 3],
            posterized[(index + 1) * 4 + 3],
            posterized[(index - processSize) * 4 + 3],
            posterized[(index + processSize) * 4 + 3]
          ];
          edge = alpha > 120 && neighbours.some((value) => value < 60);
        }

        if (edge) {
          const offset = index * 4;
          const mix = clamp(0.55 + 0.45 * lineStrength, 0, 1);
          posterized[offset] = Math.round(posterized[offset] * (1 - mix) + line[0] * mix);
          posterized[offset + 1] = Math.round(posterized[offset + 1] * (1 - mix) + line[1] * mix);
          posterized[offset + 2] = Math.round(posterized[offset + 2] * (1 - mix) + line[2] * mix);
          posterized[offset + 3] = Math.max(posterized[offset + 3], Math.round(190 * lineStrength));
        }
      }
    }
  }

  const processed = createCanvas(processSize, processSize);
  processed.getContext('2d').putImageData(new ImageData(posterized, processSize, processSize), 0, 0);

  const out = createCanvas(size, size);
  const ctx = out.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  paintBackground(ctx, background, size);
  ctx.drawImage(processed, 0, 0, size, size);

  /* Keep the illustration inside a subtle vignette so light backgrounds do not
   * wash out the face. */
  const vignette = ctx.createRadialGradient(size / 2, size * 0.42, size * 0.2, size / 2, size / 2, size * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(15,23,42,0.06)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, size, size);

  return { canvas: out, palette, crop };
}

export function avatarDefaultBackground(styleName) {
  const style = STYLES[styleName] || STYLES.paper;
  return style.paper;
}
