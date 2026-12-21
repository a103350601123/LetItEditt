import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

const root = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const read = (relativePath) => readFileSync(join(root, relativePath), 'utf8');

function htmlFiles(dir) {
  const results = [];
  for (const entry of readdirSync(join(root, dir))) {
    const full = join(root, dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      if (
        ['dist', 'node_modules', 'blog', 'test-results', 'playwright-report', '.git', '.wrangler', '.cache'].includes(
          entry
        )
      )
        continue;
      results.push(...htmlFiles(join(dir, entry)));
    } else if (entry.endsWith('.html')) {
      results.push(join(dir, entry).replace(/\\/g, '/'));
    }
  }
  return results;
}

const searchIndex = JSON.parse(
  read('js/search-index.js')
    .replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '')
    .replace(/;\s*$/, '')
);

describe('site accuracy', () => {
  it('keeps the FAQ schema in sync with the visible questions', () => {
    const html = read('faq/index.html');
    const script = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
    const schema = JSON.parse(script[1]);
    expect(schema['@type']).toBe('FAQPage');

    const visible = [...html.matchAll(/<details class="faq-item">\s*<summary>(.*?)<\/summary>/gs)].map(
      (match) => match[1].trim()
    );
    expect(schema.mainEntity.map((entry) => entry.name)).toEqual(visible);
    expect(visible.length).toBeGreaterThanOrEqual(6);
  });

  it('does not describe the site as an empty content-only rebuild', () => {
    const stale = /content-only|nine categories|The nine categories|tool library was removed|no tools available/i;
    for (const file of htmlFiles('.')) {
      const html = read(file);
      expect(stale.test(html), `${file} contains a stale site description`).toBe(false);
    }
  });

  it('states the real inventory on the main pages', () => {
    const liveTools = searchIndex.tools.length;
    const categories = searchIndex.categories.length;

    expect(liveTools).toBe(196);
    expect(categories).toBe(12); // live categories only

    const about = read('about/index.html');
    expect(about).toContain(`${liveTools} free tools`);
    expect(about).toContain('12 live categories');

    const categoriesHub = read('categories/index.html');
    expect(categoriesHub).toContain('196 live tools');

    const home = read('index.html');
    expect(home).toContain(`${liveTools} live tools`);
  });

  it('removes the old planned-tool search hint from every page', () => {
    const staleHint = 'Search every category and planned tool.';
    for (const file of htmlFiles('.')) {
      const html = read(file);
      expect(html.includes(staleHint), `${file} still contains the old search hint`).toBe(false);
    }
  });

  it('links the homepage blog cards to generated articles', () => {
    const home = read('index.html');
    const cards = [...home.matchAll(/data-track-post="([a-z0-9-]+)"/g)].map((match) => match[1]);
    expect(cards.length).toBeGreaterThanOrEqual(3);
    for (const slug of new Set(cards)) {
      expect(() => read(`blog/${slug}/index.html`), slug).not.toThrow();
    }
  });

  it('keeps the 404 page honest', () => {
    const html = read('404.html');
    expect(html).toContain('The page you requested could not be found.');
    expect(html).toContain('Browse the live tools, categories and guides instead.');
  });
});
