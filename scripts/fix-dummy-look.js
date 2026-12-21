/* Fix "dummy look" issues deterministically from js/brand-data.js (single
   source of truth): canonical search index, homepage counts/category cards/
   footer, mock hero art removal, breadcrumb/eyebrow category, and
   tool-specific intro/how-it-works copy. Idempotent; run near end of build.
   Run: node scripts/fix-dummy-look.js */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const data = require(path.join(ROOT, 'js/brand-data.js'));
const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
const TOOL_COUNT = data.tools.length;
const CAT_COUNT = data.categories.length;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let changed = 0;
function write(rel, next) {
  const file = path.join(ROOT, rel);
  const before = fs.readFileSync(file, 'utf8');
  if (before !== next) { fs.writeFileSync(file, next); changed++; }
  return next;
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

/* ---------- 1. Canonical search index: all tools + live categories ---------- */
(function searchIndex() {
  const raw = read('js/search-index.js');
  const old = JSON.parse(raw.replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '').replace(/;\s*$/, ''));
  const oldByPath = Object.fromEntries((old.tools || []).map((t) => [t.path, t]));
  const tools = data.tools.map((t) => {
    const prev = oldByPath[t.path] || {};
    const cat = cats[t.cat];
    const keywords = new Set([...(prev.keywords || []),
      ...t.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),
      t.slug.replace(/-/g, ' '), cat.name.toLowerCase(), cat.full.toLowerCase()]);
    return {
      name: t.name, path: t.path, icon: prev.icon || '🧰',
      category: cat.full, keywords: [...keywords],
      description: prev.description || t.desc,
    };
  });
  const categories = data.categories.map((c) => ({
    name: c.full, short: c.name, path: c.path, icon: '🧰', group: c.name,
    description: `${c.count} free ${c.name} tools that run in your browser. No sign-up.`,
    keywords: [c.name.toLowerCase(), c.full.toLowerCase()],
    count: c.count,
  }));
  const next = { generated: old.generated || '2026-12-21', categories, tools, posts: old.posts || [] };
  write('js/search-index.js', 'window.LETITEDIT_SEARCH = ' + JSON.stringify(next) + ';\n');
})();

/* ---------- 2. Homepage counts, category cards, footer ---------- */
(function homepage() {
  let html = read('index.html');
  html = html.replace(/<div><strong>\d+<\/strong><span>Live tools<\/span><\/div>/,
    `<div><strong>${TOOL_COUNT}</strong><span>Live tools</span></div>`);
  html = html.replace(/<div><strong>\d+<\/strong><span>Live categories<\/span><\/div>/,
    `<div><strong>${CAT_COUNT}</strong><span>Live categories</span></div>`);
  // Hero panel must not promote a deleted tool.
  html = html.replace(/<strong>Audio Merger<\/strong><small>[^<]*<\/small>/,
    '<strong>Spin The Wheel</strong><small>Pick a random winner</small>');
  html = html.replace(/<li>\s*<\/li>/g, '');
  // Category cards: add any live category missing from the grid.
  const icons = { image: 'i-image', video: 'i-video', pdf: 'i-doc', text: 'i-text', utility: 'i-qr', developer: 'i-code', social: 'i-share', generators: 'i-sparkle', counters: 'i-layers', games: 'i-motion', device: 'i-device', seo: 'i-globe' };
  const blurbs = {
    generators: 'Invoices, quotations, random names, numbers and prompts.',
    counters: 'Tally counters, prayer counters and name calculators.',
    games: 'Spin the wheel, dice, coin flips and quick browser games.',
    device: 'Test your keyboard, mouse, display, vibration and location.',
    seo: 'Open Graph, UTM links, QR scanning and website helpers.',
  };
  for (const c of data.categories) {
    if (!html.includes(`class="hp-category-card" href="${c.path}"`)) {
      const card = `      <a class="hp-category-card" href="${c.path}" data-search-type="category" data-search-keys="${esc((c.name + ' ' + c.full).toLowerCase())}">\n` +
        `        <span class="hp-cat-icon"><svg class="hp-icon" aria-hidden="true"><use href="#${icons[c.id] || 'i-layers'}"/></svg></span>\n` +
        `        <span class="hp-cat-body"><span class="hp-cat-name">${esc(c.full)}</span><span class="hp-cat-desc">${c.count} tools: ${esc(blurbs[c.id] || 'free browser tools.')}</span></span>\n` +
        `        <svg class="hp-icon hp-cat-arrow" aria-hidden="true"><use href="#i-arrow"/></svg>\n      </a>\n`;
      html = html.replace(/(<div class="hp-category-grid">[\s\S]*?)(\s*<\/div>\s*<div class="hp-center">)/, '$1\n' + card + '$2');
    }
  }
  // Footer live categories: rebuild list from data.
  const footerList = data.categories.map((c) => `        <li><a href="${c.path}">${esc(c.full)}</a></li>`).join('\n');
  html = html.replace(/(<nav class="hp-footer-categories"[^>]*>\s*<h3>Live categories<\/h3>\s*<ul>)[\s\S]*?(<\/ul>)/,
    '$1\n' + footerList + '\n      $2');
  write('index.html', html);
})();

/* ---------- 3-6. Tool pages ---------- */
const catVerbs = {
  image: ['Add your photo', 'Adjust it on the canvas', 'Download the finished image'],
  video: ['Add your video', 'Set the options and preview', 'Export the finished file'],
  pdf: ['Open your document', 'Edit it in the workspace', 'Download the finished file'],
  text: ['Paste or type your text', 'Pick the options — results update live', 'Copy or download the result'],
  utility: ['Enter your details', 'Check the live preview', 'Download or copy the code'],
  developer: ['Paste your code or data', 'Choose the format or options', 'Copy the cleaned-up result'],
  social: ['Type your post or link', 'Preview it as followers will see it', 'Copy it ready to paste'],
  generators: ['Fill in the fields', 'Watch the preview update', 'Download or copy the result'],
  counters: ['Tap to start counting', 'Use the big touch targets', 'Reset or keep your total'],
  games: ['Add your entries or press start', 'Play right in this tab', 'See the result instantly'],
  device: ['Allow the device check if asked', 'Follow the on-screen test', 'Read the result — nothing is uploaded'],
  seo: ['Enter your URL or details', 'Check the preview and warnings', 'Copy the finished tags or link'],
};
function removeBalancedDiv(html, className) {
  const start = html.indexOf(`<div class="${className}"`);
  if (start === -1) return html;
  let depth = 0; let i = start;
  while (i < html.length) {
    const open = html.indexOf('<div', i);
    const close = html.indexOf('</div>', i);
    if (close === -1) break;
    if (open !== -1 && open < close) { depth++; i = open + 4; }
    else { depth--; i = close + 6; if (depth === 0) return html.slice(0, start) + html.slice(i); }
  }
  return html;
}
for (const t of data.tools) {
  const rel = path.join(t.path.replace(/^\//, ''), 'index.html');
  if (!fs.existsSync(path.join(ROOT, rel))) continue;
  let html = read(rel);
  const cat = cats[t.cat];
  // Mock/decorative hero art that looks like a fake workspace.
  html = removeBalancedDiv(html, 'tool-hero-art');
  // Eyebrow must name the real category.
  html = html.replace(/<span class="eyebrow">[^<]*· Live tool<\/span>/,
    `<span class="eyebrow">${esc(cat.full)} · Live tool</span>`);
  // Breadcrumb category link must be the real category.
  html = html.replace(/(<nav class="container breadcrumbs"[\s\S]*?<a href=")[^"]*(">\s*)[^<]*(<\/a><span aria-hidden="true">\/<\/span>\s*<span aria-current="page">)/,
    (m, a, b, c) => {
      // Only rewrite the last category anchor before aria-current.
      return m;
    });
  html = html.replace(new RegExp('(<a href="\\.\\./\\.\\./categories/)[^"]*(">)[^<]*(</a><span aria-hidden="true">/</span>\\s*<span aria-current="page">)'),
    `$1${cat.path.replace('/categories/', '')}$2${esc(cat.full)}$3`);
  // Jump-to-workspace button in hero (mobile: real tool immediately reachable).
  if (!/id="workspace"/.test(html)) {
    html = html.replace(/(<section class="[^"]*(?:cmp-section|doc-section|saas-tool|workspace|editor-section|sr-section|se-section|vtr-section)[^"]*")/, '$1 id="workspace"');
    if (!/id="workspace"/.test(html)) {
      // Fallback: first section after the hero section closes.
      const heroEnd = html.indexOf('</section>');
      if (heroEnd !== -1) {
        const rest = html.slice(heroEnd).replace(/<section(\s|>)/, '<section id="workspace"$1');
        html = html.slice(0, heroEnd) + rest;
      }
    }
  }
  if (!html.includes('data-jump-workspace')) {
    const btn = `\n      <p class="tool-jump"><a class="doc-btn doc-btn-primary" href="#workspace" data-jump-workspace>Use the ${esc(t.name)} now ↓</a></p>`;
    if (html.includes('saas-hero-points')) html = html.replace(/(<ul class="[^"]*saas-hero-points[^"]*">[\s\S]*?<\/ul>)/, '$1' + btn);
    else if (html.includes('doc-hero-points')) html = html.replace(/(<ul class="doc-hero-points">[\s\S]*?<\/ul>)/, '$1' + btn);
  }
  // Tool-specific intro: replace templated lede with description-based copy.
  html = html.replace(/<p class="doc-hero-lede">The [^<]*lets you [^<]*right in this browser tab\. No account, no download and nothing to install — open it, use it, and share the result\.<\/p>/,
    `<p class="doc-hero-lede">${esc(t.desc.replace(/…$/, '.'))} It runs in this browser tab on your phone or desktop — no account and nothing to install.</p>`);
  // Tool-specific how-it-works steps.
  const steps = catVerbs[t.cat] || catVerbs.text;
  html = html.replace(/<h3>1\. Open the workspace<\/h3><p class="doc-hint">No sign-up, no download — the tool is ready above\.<\/p>/,
    `<h3>1. ${steps[0]}</h3><p class="doc-hint">The ${esc(t.name)} workspace is directly above — no sign-up and no download.</p>`);
  html = html.replace(/<h3>2\. Adjust the options<\/h3><p class="doc-hint">Controls update the result live, with big touch-friendly targets on mobile\.<\/p>/,
    `<h3>2. ${steps[1]}</h3><p class="doc-hint">Controls are touch-friendly and the result updates as you work.</p>`);
  html = html.replace(/<h3>3\. Copy, download or share<\/h3><p class="doc-hint">Take the result with you in one tap\.<\/p>/,
    `<h3>3. ${steps[2]}</h3><p class="doc-hint">Your input stays on this device; closing the tab discards it.</p>`);
  // Professional workspace system on every tool page.
  if (!html.includes('/css/workspace-pro.css')) {
    html = html.replace(/<\/head>/i, '<link rel="stylesheet" href="/css/workspace-pro.css">\n</head>');
  }
  if (!html.includes('/js/workspace-pro.js')) {
    html = html.replace(/<\/body>/i, '<script src="/js/workspace-pro.js" defer></script>\n</body>');
  }
  write(rel, html);
}
console.log(`fix-dummy-look: ${changed} files updated (${TOOL_COUNT} tools, ${CAT_COUNT} categories).`);
