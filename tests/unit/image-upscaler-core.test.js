import { describe, expect, it } from 'vitest';
import {
  MAX_FILE_BYTES,
  MAX_INPUT_DIMENSION,
  MAX_INPUT_PIXELS,
  analyzeAlpha,
  defaultFormatForType,
  extensionForMime,
  formatBytes,
  formatDuration,
  makeOutputName,
  planTiles,
  tileWeight,
  validateInput
} from '../../js/image-upscaler-core.js';

describe('validateInput', () => {
  it('accepts a supported image inside every limit', () => {
    const result = validateInput({ width: 800, height: 600, bytes: 1024, type: 'image/png' });
    expect(result.ok).toBe(true);
    expect(result.two).toEqual({ width: 1600, height: 1200 });
    expect(result.four).toEqual({ width: 3200, height: 2400 });
    expect(result.fourPixels).toBe(7680000);
    expect(result.fourOk).toBe(true);
    expect(result.megapixels).toBeCloseTo(0.48);
  });

  it('accepts exactly 1.2 megapixels', () => {
    const result = validateInput({ width: 1200, height: 1000, bytes: 1024, type: 'image/jpeg' });
    expect(result.ok).toBe(true);
    expect(result.fourPixels).toBe(19200000);
    expect(result.fourOk).toBe(true);
  });

  it('rejects unsupported file types', () => {
    expect(validateInput({ width: 10, height: 10, type: 'image/gif' })).toMatchObject({
      ok: false,
      code: 'type'
    });
  });

  it('rejects files over 25 MB', () => {
    const result = validateInput({
      width: 10,
      height: 10,
      bytes: MAX_FILE_BYTES + 1,
      type: 'image/png'
    });
    expect(result).toMatchObject({ ok: false, code: 'size' });
    expect(result.limit).toBe(MAX_FILE_BYTES);
  });

  it('rejects invalid dimensions', () => {
    expect(validateInput({ width: 0, height: 10, type: 'image/png' })).toMatchObject({
      ok: false,
      code: 'invalid'
    });
    expect(validateInput({ width: 10, height: Number.NaN, type: 'image/png' })).toMatchObject({
      ok: false,
      code: 'invalid'
    });
  });

  it('rejects a longest side over 2400 px', () => {
    const result = validateInput({
      width: MAX_INPUT_DIMENSION + 1,
      height: 10,
      type: 'image/png'
    });
    expect(result).toMatchObject({ ok: false, code: 'dimension', limit: MAX_INPUT_DIMENSION });
  });

  it('rejects an image over 1.2 megapixels', () => {
    const result = validateInput({ width: 1500, height: 1000, type: 'image/webp' });
    expect(result).toMatchObject({ ok: false, code: 'pixels' });
    expect(result.pixels).toBe(1500000);
    expect(result.limit).toBe(MAX_INPUT_PIXELS);
  });
});

describe('planTiles', () => {
  it('covers the image with non-overlapping cores', () => {
    const tiles = planTiles(300, 200, 128, 8);
    expect(tiles).toHaveLength(6);
    expect(tiles[0]).toMatchObject({ cx: 0, cy: 0, cx1: 128, cy1: 128, ix0: 0, iy0: 0 });
    expect(tiles[2]).toMatchObject({ cx: 256, cx1: 300, ix0: 248, ix1: 300 });
    expect(tiles[5]).toMatchObject({ cx: 256, cy: 128, cx1: 300, cy1: 200, ix1: 300, iy1: 200 });
  });

  it('uses one tile for an image smaller than the tile size', () => {
    const tiles = planTiles(64, 48, 128, 8);
    expect(tiles).toHaveLength(1);
    expect(tiles[0]).toMatchObject({ cx: 0, cy: 0, cx1: 64, cy1: 48, ix0: 0, iy0: 0, ix1: 64, iy1: 48 });
  });

  it('clamps the expanded input rectangle to the image edges', () => {
    const tiles = planTiles(300, 300, 128, 16);
    expect(tiles[0].ix0).toBe(0);
    expect(tiles[0].iy0).toBe(0);
    expect(tiles[1].ix0).toBe(112);
    expect(tiles[1].ix1).toBe(272);
  });
});

describe('tileWeight', () => {
  const tile = { cx: 128, cy: 128, cx1: 256, cy1: 256, ix0: 120, iy0: 120, ix1: 264, iy1: 264 };

  it('weights the core at full strength', () => {
    expect(tileWeight(128 * 4, 128 * 4, tile, 4, 8)).toBe(1);
    expect(tileWeight(200 * 4, 200 * 4, tile, 4, 8)).toBe(1);
  });

  it('feathers the margin down to zero at the input edge', () => {
    const atEdge = tileWeight(120 * 4, 200 * 4, tile, 4, 8);
    expect(atEdge).toBeLessThan(0.05);
    const halfway = tileWeight(124 * 4, 200 * 4, tile, 4, 8);
    expect(halfway).toBeGreaterThan(0.4);
    expect(halfway).toBeLessThan(0.6);
  });

  it('does not feather at the image border where there is no margin', () => {
    const edgeTile = { cx: 0, cy: 0, cx1: 128, cy1: 128, ix0: 0, iy0: 0, ix1: 136, iy1: 136 };
    expect(tileWeight(0, 0, edgeTile, 2, 8)).toBe(1);
  });
});

describe('analyzeAlpha', () => {
  it('reports opaque images and averages visible colours', () => {
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255,
      0, 255, 0, 255
    ]);
    const result = analyzeAlpha(rgba);
    expect(result.hasAlpha).toBe(false);
    expect(result.average).toEqual([127.5, 127.5, 0]);
  });

  it('ignores fully transparent pixels when averaging', () => {
    const rgba = new Uint8ClampedArray([
      0, 0, 0, 0,
      10, 20, 30, 255
    ]);
    const result = analyzeAlpha(rgba);
    expect(result.hasAlpha).toBe(true);
    expect(result.average).toEqual([10, 20, 30]);
  });

  it('falls back to white when every pixel is transparent', () => {
    const rgba = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(analyzeAlpha(rgba)).toEqual({ hasAlpha: true, average: [255, 255, 255] });
  });
});

describe('formatting helpers', () => {
  it('picks a default output format', () => {
    expect(defaultFormatForType('image/jpeg')).toBe('image/jpeg');
    expect(defaultFormatForType('image/webp')).toBe('image/webp');
    expect(defaultFormatForType('image/png')).toBe('image/png');
  });

  it('maps MIME types to extensions', () => {
    expect(extensionForMime('image/jpeg')).toBe('jpg');
    expect(extensionForMime('image/webp')).toBe('webp');
    expect(extensionForMime('image/png')).toBe('png');
  });

  it('builds a descriptive output name', () => {
    expect(makeOutputName('holiday.photo.png', 4, 'image/webp')).toBe(
      'holiday.photo-upscaled-4x.webp'
    );
    expect(makeOutputName('', 2, 'image/jpeg')).toBe('image-upscaled-2x.jpg');
  });

  it('formats bytes and durations for the UI', () => {
    expect(formatBytes(900)).toBe('900 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatDuration(4200)).toBe('4 s');
    expect(formatDuration(65000)).toBe('1 min 5 s');
  });
});
