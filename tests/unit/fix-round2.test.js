import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { describe, it, expect } from 'vitest';
import brand from '../../js/brand-data.js';

const root = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const read = (p) => readFileSync(join(root, p), 'utf8');
const hash = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex').slice(0, 10);

/* Minimal DOM stub good enough to execute js/home.js and simulate a
   homepage search exactly as the browser would: type query -> render. */
function simulateHomepageSearch(query) {
  class El {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.className = '';
      this.hidden = false; this.value = ''; this._text = ''; this.attrs = {};
    }
    set textContent(v) { this._text = String(v); this.children = []; }
    get textContent() { return this._text + this.children.map((c) => c.textContent || '').join(''); }
    set innerHTML(v) { if (!v) { this.children = []; this._text = ''; } }
    get innerHTML() { return ''; }
    appendChild(c) { this.children.push(c); return c; }
    addEventListener() {}
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] || null; }
    querySelector() { return null; }
    closest() { return null; }
    focus() {}
  }
  const input = new El('input'); input.value = query;
  const results = new El('div'); const status = new El('p');
  const byId = { 'tool-search': input, 'search-results': results, 'mobile-nav': null };
  const documentStub = {
    readyState: 'complete', head: new El('head'), body: new El('body'),
    getElementById: (id) => byId[id] || null,
    querySelector: (sel) => (sel === '[data-search-status]' ? status : null),
    querySelectorAll: () => [],
    createElement: (tag) => new El(tag),
    createTextNode: (t) => ({ textContent: t }),
    addEventListener() {},
  };
  const windowStub = {
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    LETITEDIT_BRAND: brand,
    requestAnimationFrame: (fn) => fn(),
  };
  const ctx = vm.createContext({ window: windowStub, document: documentStub, console });
  vm.runInContext(read('js/home.js'), ctx);
  const api = windowStub.LETITEDIT_HOME_SEARCH;
  expect(api, 'home search API exposed').toBeTruthy();
  api.renderQuery(query);
  return { api, resultsText: results.textContent, status: status.textContent };
}

describe('fix round 2', () => {
  it('homepage search simulation: Case Converter and Invoice Generator are found', () => {
    for (const [query, name] of [['Case Converter', 'Case Converter'], ['Invoice Generator', 'Invoice Generator']]) {
      const { api, resultsText } = simulateHomepageSearch(query);
      expect(api.indexSize()).toBe(brand.tools.length + brand.categories.length);
      const matches = api.findMatches(query, 8);
      expect(matches[0].title, query).toBe(name);
      expect(matches[0].type).toBe('tool');
      expect(resultsText).toContain(name);
      expect(resultsText).not.toContain('No tools or categories match');
    }
  });

  it('dist homepage loads versioned brand-data before versioned home.js', () => {
    const html = read('dist/index.html');
    const brandAt = html.indexOf(`/js/brand-data.js?v=${hash('js/brand-data.js')}`);
    const homeAt = html.indexOf(`js/home.js?v=${hash('js/home.js')}`);
    expect(brandAt).toBeGreaterThan(-1);
    expect(homeAt).toBeGreaterThan(brandAt);
  });

  it('every local JS/CSS reference in dist homepage + sample tools is cache-busted', () => {
    for (const page of ['dist/index.html',
      'dist/media-and-motion/case-converter/index.html',
      'dist/media-and-motion/spin-the-wheel/index.html',
      'dist/media-and-motion/invoice-generator/index.html']) {
      const html = read(page);
      const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+?\.(?:js|css))(\?v=[a-f0-9]+)?"/g)]
        .filter((m) => !/^(https?:)?\/\//.test(m[1]));
      expect(refs.length, page).toBeGreaterThan(3);
      for (const m of refs) expect(m[2], `${page} ${m[1]}`).toBeTruthy();
    }
    // Dynamic lazy loads are versioned too.
    expect(read('js/site.js')).toContain(`/js/search-index.js?v=${hash('js/search-index.js')}`);
    expect(read('js/home.js')).toContain(`/js/brand-data.js?v=${hash('js/brand-data.js')}`);
  });

  it('tool footer + mobile nav list all 12 categories on sample tools', () => {
    for (const slug of ['case-converter', 'spin-the-wheel', 'invoice-generator', 'image-size-compressor']) {
      const html = read(`media-and-motion/${slug}/index.html`);
      const footer = html.match(/footer-category-list">([\s\S]*?)<\/ul>/)[1];
      const mobile = html.match(/mobile-cat-list">([\s\S]*?)<\/ul>/)[1];
      for (const c of brand.categories) {
        expect(footer, `${slug} footer ${c.id}`).toContain(`href="${c.path}"`);
        expect(mobile, `${slug} mobile ${c.id}`).toContain(`href="${c.path}"`);
      }
      expect(html).not.toContain('<li></li>');
    }
  });

  it('homepage category cards all show tool counts', () => {
    const html = read('index.html');
    for (const c of brand.categories) {
      const card = html.match(new RegExp(`hp-category-card" href="${c.path.replace(/\//g, '\\/')}"[\\s\\S]*?hp-cat-desc">([^<]+)`));
      expect(card, c.id).toBeTruthy();
      expect(card[1]).toContain(`${c.count} tools:`);
    }
  });

  it('no self-referential templated marketing remains on tool pages', () => {
    for (const tool of brand.tools) {
      const html = read(join(tool.path.replace(/^\//, ''), 'index.html'));
      expect(html.includes('same professional LetitEdit shell'), tool.slug).toBe(false);
      expect(html.includes('tap or spin'), tool.slug).toBe(false);
      expect(html.includes('Dark mode and favorites'), tool.slug).toBe(false);
    }
    const invoice = read('media-and-motion/invoice-generator/index.html');
    expect(invoice).toContain('What the Invoice Generator does');
    expect(invoice).toContain('Input in, result out');
  });

  it('workspace shell: relevant actions per type, fullscreen always, sibling bar', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain("insertBefore(bar, workspace)"); // sibling, survives re-render
    expect(js).toContain("TYPE === 'text'");
    expect(js).toContain("actionButton('Full screen'");
    expect(js).toContain('pro-expanded'); // iPhone fallback
    expect(js).toContain("['Files'"); // file stats, not chars
    expect(js).toContain("['Fields'"); // generator stats
    expect(js).toContain("['Entries'"); // games stats
    const css = read('css/workspace-pro.css');
    expect(css).toContain('body[data-cat="generators"]{--pro-accent:#2563eb'); // brand blue, not orange
    expect(css).toContain('#workspace{scroll-margin-top:132px}');
    expect(read('css/brand.css')).toContain('white-space:nowrap'); // pill labels never clip
  });
});
