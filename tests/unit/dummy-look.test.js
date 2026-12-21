import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import brand from '../../js/brand-data.js';

const root = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const read = (p) => readFileSync(join(root, p), 'utf8');
const searchIndex = JSON.parse(
  read('js/search-index.js').replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '').replace(/;\s*$/, '')
);
const cats = Object.fromEntries(brand.categories.map((c) => [c.id, c]));

describe('dummy-look fixes', () => {
  it('search index contains every brand tool, searchable by its exact name', () => {
    expect(searchIndex.tools).toHaveLength(brand.tools.length);
    const byPath = new Map(searchIndex.tools.map((t) => [t.path, t]));
    for (const tool of brand.tools) {
      const entry = byPath.get(tool.path);
      expect(entry, tool.slug).toBeTruthy();
      expect(entry.name).toBe(tool.name);
      const haystack = [entry.name, entry.category, ...(entry.keywords || [])]
        .join(' ').toLowerCase();
      for (const token of tool.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) {
        expect(haystack, `${tool.slug} token ${token}`).toContain(token);
      }
      expect(entry.category).toBe(cats[tool.cat].full);
    }
    expect(searchIndex.categories).toHaveLength(brand.categories.length);
    expect(searchIndex.categories.map((c) => c.path).sort())
      .toEqual(brand.categories.map((c) => c.path).sort());
  });

  it('homepage search is built from all brand data, not only featured cards', () => {
    const home = read('js/home.js');
    expect(home).toContain('LETITEDIT_BRAND');
    expect(home).toContain('brand.tools');
    expect(home).toContain('brand.categories');
  });

  it('homepage counts, category cards and footer agree with brand data', () => {
    const html = read('index.html');
    expect(html).toContain(`<strong>${brand.tools.length}</strong><span>Live tools</span>`);
    expect(html).toContain(`<strong>${brand.categories.length}</strong><span>Live categories</span>`);
    expect(html).not.toContain('<strong>77</strong>');
    expect(html).not.toContain('Audio Merger');
    const cards = [...html.matchAll(/class="hp-category-card" href="([^"]+)"/g)].map((m) => m[1]);
    expect(cards.sort()).toEqual(brand.categories.map((c) => c.path).sort());
    const footer = html.match(/hp-footer-categories[\s\S]*?<\/nav>/)[0];
    for (const c of brand.categories) expect(footer).toContain(`href="${c.path}"`);
    expect(html).not.toContain('<li></li>');
  });

  it('no tool page has mock hero art; every tool has a jump-to-workspace button', () => {
    for (const tool of brand.tools) {
      const file = join(tool.path.replace(/^\//, ''), 'index.html');
      expect(existsSync(join(root, file)), tool.slug).toBe(true);
      const html = read(file);
      expect(html.includes('tool-hero-art'), tool.slug).toBe(false);
      expect(html.includes('data-jump-workspace'), tool.slug).toBe(true);
      expect(html.includes('id="workspace"'), tool.slug).toBe(true);
    }
  });

  it('breadcrumb and eyebrow name the actual directory category', () => {
    for (const tool of brand.tools) {
      const html = read(join(tool.path.replace(/^\//, ''), 'index.html'));
      const cat = cats[tool.cat];
      const crumb = html.match(/class="container breadcrumbs"[\s\S]*?<\/nav>/);
      expect(crumb, tool.slug).toBeTruthy();
      const text = crumb[0].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
      expect(text.includes(cat.full) || text.includes(cat.name), tool.slug).toBe(true);
      expect(crumb[0]).toContain(cat.path.replace('/categories/', '../../categories/'));
      expect(html).not.toContain('Media &amp; Motion · Live tool');
    }
  });

  it('spin wheel announces winner and spinning state in text', () => {
    const js = read('js/batch-d/batchd-toolkit.js');
    expect(js).toContain('Winner: ');
    expect(js).toContain('Spinning the wheel');
    expect(js).toContain("spin.textContent = 'Spinning…'");
  });
});

describe('professional workspace system', () => {
  it('every tool page loads workspace-pro css/js and has a workspace', () => {
    for (const tool of brand.tools) {
      const html = read(join(tool.path.replace(/^\//, ''), 'index.html'));
      expect(html.includes('/css/workspace-pro.css'), tool.slug).toBe(true);
      expect(html.includes('/js/workspace-pro.js'), tool.slug).toBe(true);
      expect(html.includes('id="workspace"'), tool.slug).toBe(true);
    }
  });
  it('toolbar actions are conditional, never dummy', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain('outer.sample.style.display = merged.sample'); // round 3 merged toolbar
    expect(js).toContain('navigator.clipboard.readText');
    expect(js).toContain('Nothing to copy yet');
    expect(js).toContain('pro-stats');
    expect(js).toContain('showToast');
  });
  it('per-category stage layouts exist in css', () => {
    const css = read('css/workspace-pro.css');
    for (const cat of brand.categories) expect(css).toContain(`body[data-cat="${cat.id}"]`);
    expect(css).toContain('checkerboard'.length ? 'linear-gradient(45deg' : '');
    expect(css).toContain('@media(max-width:720px)');
    expect(css).toContain('min-height:44px');
  });
});
