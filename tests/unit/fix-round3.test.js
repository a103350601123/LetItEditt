import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, it, expect } from 'vitest';
import brand from '../../js/brand-data.js';

const root = new URL('../../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const read = (p) => readFileSync(join(root, p), 'utf8');

function homeSearch(query) {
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
  return windowStub.LETITEDIT_HOME_SEARCH;
}

describe('fix round 3', () => {
  it('exact-name search: exact first, only strongly related, capped at 6', () => {
    const api = homeSearch('Case Converter');
    const matches = api.findMatches('Case Converter', 8);
    expect(matches[0].title).toBe('Case Converter');
    expect(matches.length).toBeLessThanOrEqual(6);
    for (const m of matches.slice(1)) {
      const name = m.title.toLowerCase();
      const allInName = ['case', 'converter'].every((t) =>
        name.split(/[^a-z0-9]+/).some((w) => w.startsWith(t)));
      const sameCatNameHit = m.cat === 'text' && (name.includes('case') || name.includes('converter'));
      expect(allInName || sameCatNameHit, m.title).toBe(true);
    }
    const invoice = api.findMatches('Invoice Generator', 8);
    expect(invoice[0].title).toBe('Invoice Generator');
    expect(invoice.length).toBeLessThanOrEqual(6);
  });

  it('one merged toolbar: inner duplicates hidden + delegated, variants as extras', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain("node.setAttribute('data-pro-merged', kind)");
    expect(js).toContain("merged.copy.click()");
    expect(js).toContain("merged.download || findButton");
    expect(js).toContain('pro-bar-extras'); // Download JPG / Copy snippet variants
    expect(js).toContain("data-pro-moved"); // Generate / Add item join the one bar
    expect(js).not.toContain("actionButton('play'"); // no duplicate Play vs inner Spin/Roll
    expect(js).toContain('mergeInner()');
    const css = read('css/workspace-pro.css');
    expect(css).toContain('[data-pro-merged]{display:none!important}');
  });

  it('spin wheel status: entries, spins, last winner — never chars/words', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain("slug === 'spin-the-wheel'");
    expect(js).toContain("['Spins', String(plays)]");
    expect(js).toContain("['Last winner'");
    expect(js).toContain('Winner:\\s*(.+)');
    // Spin counting must run in capture phase: the wheel handler
    // disables/relabels its button before bubble listeners fire.
    expect(js).toContain('Capture phase: the wheel');
    expect(js).toMatch(/plays\+\+;\s*\n\s*queueStats\(\);\s*\n\s*}\s*\n\s*}, true\);/);
  });

  it('invoice status: live grand total with correct label, never subtotal', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain("'.bd-doc-grand, [data-grand-total]'");
    expect(js).toContain("['Total due'");
    expect(js).not.toContain("'.bd-doc-total, [data-total]'");
    expect(js).not.toContain("['Total', total]");
  });

  it('generator/game/counter/device status audit: relevant values only', () => {
    const js = read('js/workspace-pro.js');
    expect(js).toContain("['Items', String(itemRows)]");
    expect(js).toContain("['Results', String(listCount)]");
    expect(js).toContain("['Plays', String(plays)]");
    expect(js).toContain("['Progress', progress[1].trim()]");
    expect(js).toContain("['Keys pressed', String(pressed)]");
    // Digit/birth-year/lucky counters show Result, not a fake Count 0.
    expect(js).toContain('not a fake count');
  });

  it('compact hero: workspace near top, SEO copy still in DOM', () => {
    const css = read('css/workspace-pro.css');
    expect(css).toContain('.doc-hero,.saas-hero{padding:20px 26px!important');
    expect(css).toContain('-webkit-line-clamp:2');
    expect(css).toContain('.doc-hero-actions{display:none!important}');
    expect(css).toContain('#workspace .doc-section-head p{display:none}');
    const html = read('media-and-motion/case-converter/index.html');
    expect(html).toContain('<h1>Case Converter');
    expect(html).toContain('doc-hero-lede');
    expect(html).toContain('data-jump-workspace');
  });

  it('site search dialog ranked + tightened the same way', () => {
    const js = read('js/site.js');
    expect(js).toContain('function rankMatches(items)');
    expect(js).toContain('toolMatches.slice(0, 6)');
    expect(js).toContain('nameHits === 0');
  });
});
