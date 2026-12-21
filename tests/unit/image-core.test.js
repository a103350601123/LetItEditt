import { describe, expect, it } from 'vitest';
import {
  SIGNATURE_PRESETS,
  RESIZE_PRESETS,
  findResizePreset,
  computeResize,
  fitFillRect,
  alphaFromLuminance,
  applySignatureThreshold,
  trimBounds,
  fitToTargetBytes,
  formatFromName,
  isHeicFile,
  conversionNote,
  outputName,
  validateImageFile,
  heicUnsupportedMessage,
  formatKB
} from '../../js/image-tools/image-core.js';

describe('presets', () => {
  it('includes the common 140x60 signature preset first', () => {
    expect(SIGNATURE_PRESETS[0]).toMatchObject({ width: 140, height: 60 });
  });

  it('finds social and form resize presets by id', () => {
    expect(findResizePreset('ig-portrait')).toMatchObject({ width: 1080, height: 1350 });
    expect(findResizePreset('yt-thumb')).toMatchObject({ width: 1280, height: 720 });
    expect(findResizePreset('photo-413x531')).toMatchObject({ width: 413, height: 531 });
    expect(findResizePreset('nope')).toBeNull();
    const total = RESIZE_PRESETS.reduce((sum, group) => sum + group.items.length, 0);
    expect(total).toBeGreaterThanOrEqual(12);
  });
});

describe('computeResize', () => {
  it('exact mode returns the requested pixels', () => {
    expect(computeResize(4000, 3000, { mode: 'exact', width: 140, height: 60 }))
      .toEqual({ width: 140, height: 60 });
  });

  it('width and height modes keep the ratio', () => {
    expect(computeResize(4000, 3000, { mode: 'width', width: 800 }))
      .toEqual({ width: 800, height: 600 });
    expect(computeResize(4000, 3000, { mode: 'height', height: 600 }))
      .toEqual({ width: 800, height: 600 });
  });

  it('percent mode scales both sides', () => {
    expect(computeResize(1920, 1080, { mode: 'percent', percent: 50 }))
      .toEqual({ width: 960, height: 540 });
  });

  it('reports plain-language errors', () => {
    expect(computeResize(0, 0, { mode: 'exact', width: 10, height: 10 }).error).toMatch(/Open an image/);
    expect(computeResize(100, 100, { mode: 'exact', width: 0, height: 10 }).error).toMatch(/both/);
    expect(computeResize(100, 100, { mode: 'percent', percent: 0 }).error).toMatch(/percentage/);
    expect(computeResize(100, 100, { mode: 'exact', width: 12000, height: 12000 }).error)
      .toMatch(/megapixel/);
  });
});

describe('fitFillRect', () => {
  it('fit letterboxes the whole image inside the frame', () => {
    const rect = fitFillRect(4000, 3000, 1080, 1080, 'fit');
    expect(rect.dw).toBe(1080);
    expect(rect.dh).toBe(810);
    expect(rect.dy).toBe(135);
  });

  it('fill covers the frame and overflows for centre-crop', () => {
    const rect = fitFillRect(4000, 3000, 1080, 1080, 'fill');
    expect(rect.dh).toBe(1080);
    expect(rect.dw).toBe(1440);
    expect(rect.dx).toBe(-180);
  });

  it('stretch distorts to exact size', () => {
    expect(fitFillRect(4000, 3000, 140, 60, 'stretch'))
      .toEqual({ dx: 0, dy: 0, dw: 140, dh: 60 });
  });
});

describe('signature paper removal', () => {
  it('white paper becomes transparent, dark ink stays opaque', () => {
    expect(alphaFromLuminance(255, 255, 255, 200, 60)).toBe(0);
    expect(alphaFromLuminance(20, 20, 40, 200, 60)).toBe(255);
    const mid = alphaFromLuminance(170, 170, 170, 200, 60);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(255);
  });

  it('applySignatureThreshold multiplies existing alpha and counts clear pixels', () => {
    const data = new Uint8ClampedArray([
      255, 255, 255, 255, // paper
      10, 10, 10, 255,    // ink
      10, 10, 10, 128     // half-transparent ink
    ]);
    const transparent = applySignatureThreshold(data, 200, 60);
    expect(transparent).toBe(1);
    expect(data[3]).toBe(0);
    expect(data[7]).toBe(255);
    expect(data[11]).toBe(128);
  });

  it('trimBounds finds the ink bounding box with padding', () => {
    const width = 10;
    const height = 6;
    const data = new Uint8ClampedArray(width * height * 4);
    data[(2 * width + 3) * 4 + 3] = 255;
    data[(4 * width + 7) * 4 + 3] = 255;
    expect(trimBounds(data, width, height, 1)).toEqual({ x: 2, y: 1, width: 7, height: 5 });
    expect(trimBounds(new Uint8ClampedArray(40), 10, 1)).toBeNull();
  });
});

describe('fitToTargetBytes', () => {
  const encoder = (bytesAtFullQuality) => async (quality) => ({
    size: Math.round(bytesAtFullQuality * quality)
  });

  it('finds a quality at or under the target', async () => {
    const fit = await fitToTargetBytes(encoder(100000), 20000);
    expect(fit.over).toBe(false);
    expect(fit.size).toBeLessThanOrEqual(20000);
    expect(fit.quality).toBeGreaterThan(0.1);
  });

  it('keeps maximum quality when it already fits', async () => {
    const fit = await fitToTargetBytes(encoder(10000), 20000);
    expect(fit.over).toBe(false);
    expect(fit.quality).toBe(0.95);
  });

  it('reports over-target with the smallest result instead of faking success', async () => {
    const fit = await fitToTargetBytes(encoder(1000000), 10000);
    expect(fit.over).toBe(true);
    expect(fit.size).toBeGreaterThan(10000);
  });
});

describe('formats and validation', () => {
  it('detects formats from names, including HEIC', () => {
    expect(formatFromName('photo.JPG')).toBe('jpeg');
    expect(formatFromName('IMG_0001.HEIC')).toBe('heic');
    expect(formatFromName('x.webp')).toBe('webp');
    expect(formatFromName('notes.txt')).toBeNull();
    expect(isHeicFile({ name: 'a.heif', type: '' })).toBe(true);
    expect(isHeicFile({ name: 'a.jpg', type: 'image/heic' })).toBe(true);
    expect(isHeicFile({ name: 'a.jpg', type: 'image/jpeg' })).toBe(false);
  });

  it('explains transparency flattening before conversion', () => {
    expect(conversionNote('png', 'jpeg')).toMatch(/flattened/);
    expect(conversionNote('jpeg', 'png')).toMatch(/lossless/);
    expect(conversionNote('jpeg', 'jpeg')).toMatch(/re-encoded/);
  });

  it('builds output names with suffix and new extension', () => {
    expect(outputName('IMG_0001.HEIC', 'jpeg')).toBe('IMG_0001.jpg');
    expect(outputName('sig.png', 'png', '-140x60')).toBe('sig-140x60.png');
  });

  it('validates files with plain-language errors', () => {
    expect(validateImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 100 })).toBeNull();
    expect(validateImageFile({ name: 'a.txt', type: 'text/plain', size: 100 })).toMatch(/not a supported/);
    expect(validateImageFile({ name: 'a.jpg', type: 'image/jpeg', size: 0 })).toMatch(/empty/);
    expect(validateImageFile(
      { name: 'a.jpg', type: 'image/jpeg', size: 100 }, { heicOnly: true })).toMatch(/not a HEIC/);
    expect(validateImageFile({ name: 'a.heic', type: '', size: 100 }, { heicOnly: true })).toBeNull();
  });

  it('HEIC unsupported message is honest and gives options', () => {
    const message = heicUnsupportedMessage('"IMG_1.HEIC"');
    expect(message).toMatch(/Safari/);
    expect(message).toMatch(/Most Compatible/);
    expect(message).toMatch(/not uploaded/);
  });

  it('formats KB with 1 KB = 1000 bytes', () => {
    expect(formatKB(500)).toBe('500 B');
    expect(formatKB(19566)).toBe('20 KB');
    expect(formatKB(1500000)).toBe('1.50 MB');
  });
});
