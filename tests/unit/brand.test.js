import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const brand = require('../../js/brand.js');
const data = require('../../js/brand-data.js');

describe('brand favorites and recent', () => {
  it('toggles favorites without duplicates', () => {
    expect(brand.toggleFavorite([], 'pdf-merger')).toEqual(['pdf-merger']);
    expect(brand.toggleFavorite(['pdf-merger', 'qr-code-generator'], 'pdf-merger'))
      .toEqual(['qr-code-generator']);
    expect(brand.toggleFavorite(['a'], 'b')).toEqual(['b', 'a']);
  });
  it('keeps recent unique, newest first, capped', () => {
    expect(brand.pushRecent(['a', 'b'], 'b', 8)).toEqual(['b', 'a']);
    expect(brand.pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
});

describe('brand directory filter and theme', () => {
  it('filters by category and query', () => {
    const pdf = brand.filterTools(data.tools, 'pdf', '');
    expect(pdf).toHaveLength(8);
    expect(pdf.every((t) => t.cat === 'pdf')).toBe(true);
    expect(brand.filterTools(data.tools, 'all', 'passport').map((t) => t.slug))
      .toContain('passport-photo-maker');
    expect(brand.filterTools(data.tools, 'image', 'passport')).toHaveLength(0);
  });
  it('resolves theme from storage then OS', () => {
    expect(brand.resolveTheme('dark', false)).toBe('dark');
    expect(brand.resolveTheme('light', true)).toBe('light');
    expect(brand.resolveTheme(null, true)).toBe('dark');
    expect(brand.resolveTheme('bogus', false)).toBe('light');
  });
  it('brand data covers 44 tools in 8 live categories', () => {
    expect(data.tools).toHaveLength(44);
    expect(data.categories).toHaveLength(8);
    expect(data.categories.reduce((n, c) => n + c.count, 0)).toBe(44);
    for (const tool of data.tools) {
      expect(tool.icon, tool.slug).toBeTruthy();
      expect(data.categories.some((c) => c.id === tool.cat), tool.slug).toBe(true);
    }
  });
});
