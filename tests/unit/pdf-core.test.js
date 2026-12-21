import { describe, expect, it } from 'vitest';
import {
  parsePageRanges,
  parseRangeGroups,
  moveItem,
  normalizeRotation,
  pageSizeFor,
  fitRect,
  targetBytesFromKb,
  compressionPlan,
  rasterSettingsForBudget,
  validatePdfFile,
  validateImageFile,
  pdfLoadErrorMessage
} from '../../js/doc-tools/pdf-core.js';

describe('parsePageRanges', () => {
  it('parses singles, ranges and open-ended ranges', () => {
    expect(parsePageRanges('1-3, 5, 8-', 10)).toEqual({
      pages: [0, 1, 2, 4, 7, 8, 9],
      errors: []
    });
    expect(parsePageRanges('-2', 5).pages).toEqual([0, 1]);
    expect(parsePageRanges('3', 5).pages).toEqual([2]);
  });

  it('de-duplicates while preserving order', () => {
    expect(parsePageRanges('2, 1-3, 2', 5).pages).toEqual([1, 0, 2]);
  });

  it('reports invalid entries in plain language', () => {
    expect(parsePageRanges('', 5).errors).toHaveLength(1);
    expect(parsePageRanges('0', 5).errors[0]).toMatch(/pages start at 1/);
    expect(parsePageRanges('9', 5).errors[0]).toMatch(/outside this PDF/);
    expect(parsePageRanges('4-2', 5).errors[0]).toMatch(/ends before it starts/);
    expect(parsePageRanges('a-b', 5).errors[0]).toMatch(/not a page or range/);
    expect(parsePageRanges('1,,2', 5).errors[0]).toMatch(/empty entry/);
  });
});

describe('parseRangeGroups', () => {
  it('keeps each comma entry as its own group', () => {
    expect(parseRangeGroups('1-2, 4, 6-7', 10)).toEqual({
      groups: [[0, 1], [3], [5, 6]],
      errors: []
    });
  });
  it('collects errors across groups', () => {
    const result = parseRangeGroups('1-2, 99', 10);
    expect(result.groups).toEqual([[0, 1]]);
    expect(result.errors).toHaveLength(1);
  });
});

describe('ordering and rotation', () => {
  it('moves items without mutating the original', () => {
    const list = ['a', 'b', 'c'];
    expect(moveItem(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(list, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(list, 1, 1)).toEqual(list);
    expect(moveItem(list, -1, 1)).toEqual(list);
    expect(list).toEqual(['a', 'b', 'c']);
  });
  it('normalizes rotation', () => {
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(360)).toBe(0);
  });
});

describe('page geometry', () => {
  it('chooses A4/Letter orientation', () => {
    expect(pageSizeFor('a4', 'portrait', 800, 600).width).toBeCloseTo(595.28);
    expect(pageSizeFor('a4', 'auto', 1600, 900).width).toBeCloseTo(841.89);
    expect(pageSizeFor('letter', 'landscape', 800, 600)).toEqual({ width: 792, height: 612 });
  });
  it('fits image pages at 96 dpi with a cap', () => {
    expect(pageSizeFor('fit', 'auto', 800, 600)).toEqual({ width: 600, height: 450 });
    const huge = pageSizeFor('fit', 'auto', 8000, 4000);
    expect(huge.width).toBeLessThanOrEqual(1500);
  });
  it('fits a rect inside margins preserving aspect', () => {
    const rect = fitRect(1600, 900, 595.28, 841.89, 36);
    expect(rect.width).toBeCloseTo(523.28);
    expect(rect.height).toBeCloseTo(523.28 * 9 / 16);
    expect(rect.x).toBeCloseTo(36);
    expect(rect.y).toBeGreaterThan(36);
  });
});

describe('compression targeting', () => {
  it('converts KB targets at 1000 bytes', () => {
    expect(targetBytesFromKb(200)).toBe(200000);
    expect(targetBytesFromKb(0)).toBeNull();
    expect(targetBytesFromKb('x')).toBeNull();
  });
  it('classifies tiers honestly', () => {
    expect(compressionPlan(150000, 200000).tier).toBe('already');
    expect(compressionPlan(300000, 200000).tier).toBe('optimize');
    expect(compressionPlan(2000000, 200000).tier).toBe('raster');
  });
  it('lowers raster DPI as the per-page budget shrinks', () => {
    expect(rasterSettingsForBudget(400000).dpi).toBe(200);
    expect(rasterSettingsForBudget(50000).dpi).toBe(100);
    expect(rasterSettingsForBudget(5000).dpi).toBe(60);
  });
});

describe('file validation and errors', () => {
  it('validates PDFs', () => {
    expect(validatePdfFile({ name: 'a.pdf', type: 'application/pdf', size: 10 })).toBeNull();
    expect(validatePdfFile({ name: 'a.txt', type: 'text/plain', size: 10 })).toMatch(/does not look like a PDF/);
    expect(validatePdfFile({ name: 'a.pdf', type: 'application/pdf', size: 0 })).toMatch(/empty/);
    expect(validatePdfFile({ name: 'a.pdf', type: 'application/pdf', size: 101 * 1024 * 1024 })).toMatch(/100 MB/);
  });
  it('validates images', () => {
    expect(validateImageFile({ name: 'a.webp', type: 'image/webp', size: 10 })).toBeNull();
    expect(validateImageFile({ name: 'a.gif', type: 'image/gif', size: 10 })).toMatch(/not a JPG, PNG or WebP/);
  });
  it('explains encrypted and corrupt PDFs without a bypass claim', () => {
    expect(pdfLoadErrorMessage(new Error('encrypted'), 'x.pdf')).toMatch(/cannot remove passwords/);
    expect(pdfLoadErrorMessage(new Error('Invalid PDF header'), 'x.pdf')).toMatch(/corrupt/);
  });
});
