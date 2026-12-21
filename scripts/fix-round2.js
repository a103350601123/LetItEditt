/* Fix round 2 — professional polish, deterministic from js/brand-data.js.
   Root cause of live search failure: /js/* and /css/* were served with
   max-age=86400 + stale-while-revalidate=604800 and unversioned URLs, so
   returning browsers kept running the pre-fix home.js / search-index.js
   for up to a week after each deploy. Fix: content-hash ?v= on every
   local JS/CSS reference (HTML + dynamic lazy loads), so a changed file
   is a new URL and can never be served stale.
   Also: unify footer + mobile-nav categories sitewide (12), homepage
   category-card counts, tool-specific feature copy (no self-referential
   templated marketing). Idempotent; run after fix-dummy-look, before
   build:pages. Run: node scripts/fix-round2.js */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const data = require(path.join(ROOT, 'js/brand-data.js'));
const cats = Object.fromEntries(data.categories.map((c) => [c.id, c]));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let changed = 0;
function write(rel, next) {
  const file = path.join(ROOT, rel);
  if (fs.readFileSync(file, 'utf8') !== next) { fs.writeFileSync(file, next); changed++; }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function hashOf(rel) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex').slice(0, 10);
}

/* Normalize trailing blank lines batch scripts accumulate, so content
   hashes (and therefore ?v= URLs) are stable across builds. */
for (const f of ['js/brand-data.js', 'js/search-index.js']) {
  write(f, read(f).replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '\n'));
}

/* ---------- 1. Version dynamic lazy loads (search index / brand data) --- */
for (const [file, asset] of [['js/site.js', 'js/search-index.js'], ['js/home.js', 'js/brand-data.js']]) {
  let js = read(file);
  const v = hashOf(asset);
  js = js.replace(new RegExp("(/" + asset.replace(/\//g, '\\/') + ")(\\?v=[a-f0-9]+)?(['\"])", 'g'), `$1?v=${v}$3`);
  write(file, js);
}

/* ---------- 2. Tool-specific feature copy (kill templated marketing) --- */
const IO = {
  image: ['your photo (JPG, PNG, WebP or HEIC where supported)', 'a finished image file you download'],
  video: ['your video file', 'an exported video or animation file'],
  pdf: ['your PDF or document details', 'a finished PDF or document file'],
  text: ['the text you paste or type', 'cleaned-up text you copy or download'],
  utility: ['the details you enter', 'a ready-to-use code or result'],
  developer: ['the code or data you paste', 'formatted output you copy back into your project'],
  social: ['your post, caption or link', 'text formatted ready to paste into the app'],
  generators: ['the details you fill in', 'a finished document, name or result to download or copy'],
  counters: ['each tap on the counter', 'an accurate running total'],
  games: ['your entries or a press of the button', 'a fair random result, shown in words'],
  device: ['your device itself — keyboard, mouse, display or sensors', 'a clear pass/fail style readout'],
  seo: ['your URL or page details', 'tags, links or a preview you can copy'],
};
for (const t of data.tools) {
  const rel = path.join(t.path.replace(/^\//, ''), 'index.html');
  if (!fs.existsSync(path.join(ROOT, rel))) continue;
  let html = read(rel);
  if (!html.includes('doc-feature-grid')) continue;
  const cat = cats[t.cat];
  const [input, output] = IO[t.cat] || IO.text;
  // Preserve the page's own honest-limits sentence.
  const limits = (html.match(/<article class="doc-feature"><h3>Honest limits<\/h3><p>([\s\S]*?)<\/p><\/article>/) || [])[1]
    || 'Limits are stated in the workspace before you start.';
  const job = t.desc.replace(/^Free [^:]+:\s*/i, '').replace(/\s*Local browser processing, no sign-up\.?$/i, '').trim();
  const cards = [
    [`What the ${t.name} does`, `${esc(job.charAt(0).toUpperCase() + job.slice(1))} It is one of ${cat.count} ${esc(cat.name)} tools, and the workspace above is the whole tool — no separate app to install.`],
    ['Input in, result out', `You provide ${input}; you get ${output}. The preview updates in the workspace so you can check the result before you take it.`],
    ['Your data stays here', `The ${t.name} runs in this browser tab. Your input is not uploaded to a server, not stored, and is discarded when you close the tab.`],
    ['Honest limits', limits],
  ].map(([h, p]) => `    <article class="doc-feature"><h3>${esc(h)}</h3><p>${p}</p></article>`).join('\n');
  html = html.replace(/<div class="doc-feature-grid">[\s\S]*?<\/div>\s*<\/section>/,
    `<div class="doc-feature-grid">\n${cards}\n  </div>\n</section>`);
  write(rel, html);
}

/* ---------- 3. Homepage category cards: every card shows its count ----- */
(function homepageCards() {
  let html = read('index.html');
  for (const c of data.categories) {
    const re = new RegExp(`(class="hp-category-card" href="${c.path.replace(/\//g, '\\/')}"[^>]*>[\\s\\S]*?<span class="hp-cat-desc">)(?:\\d+ tools: )*`);
    html = html.replace(re, `$1${c.count} tools: `);
  }
  write('index.html', html);
})();

/* ---------- 4. Footer + mobile nav: all 12 categories, every page ------ */
const footerItems = data.categories
  .map((c) => `        <li><a href="${c.path}">${esc(c.full)}</a></li>`).join('\n');
const mobileList = '<ul class="mobile-cat-list">\n' + data.categories
  .map((c) => `        <li><a href="${c.path}"><span>${esc(c.full)}</span><span class="mobile-cat-count">${c.count} tools</span></a></li>`)
  .join('\n') + '\n      </ul>';
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['dist', 'node_modules', '.git', 'scripts', 'tests'].includes(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else if (e.name.endsWith('.html')) out.push(path.relative(ROOT, full));
  }
  return out;
}
const htmlFiles = walk(ROOT);
for (const rel of htmlFiles) {
  let html = read(rel);
  const before = html;
  html = html.replace(/(<ul class="footer-category-list">)[\s\S]*?(<\/ul>)/, `$1\n${footerItems}\n      $2`);
  // Mobile menu: replace grouped partial category lists with the full list.
  html = html.replace(/(<p class="mobile-nav-title">Live categories<\/p>)[\s\S]*?(?=<div class="mobile-secondary">)/,
    `$1\n      ${mobileList}\n      `);
  html = html.replace(/<li>\s*<\/li>/g, '');
  // Links to deleted flagship-function tools / missing legacy stylesheet.
  html = html.replace(/<li><a href="\.\.\/video-(?:merger|converter|compressor)\/">[\s\S]*?<\/li>/g, '');
  if (!fs.existsSync(path.join(ROOT, 'css/face-tools.css'))) {
    html = html.replace(/<link rel="stylesheet" href="[^"]*face-tools\.css[^"]*">\n?/g, '');
  }
  // Flagship pages with a simpler header still get the full category list.
  if (rel.startsWith('media-and-motion/') && !html.includes('mobile-cat-list')) {
    html = html.replace('</header>', `</header>\n<details class="mobile-cats container"><summary>All ${data.categories.length} live categories</summary>\n      ${mobileList}\n</details>`);
  }
  if (html !== before) write(rel, html);
}

/* ---------- 5. Cache-bust every local JS/CSS reference ----------------- */
const hashCache = {};
function assetHash(urlPath) {
  const rel = urlPath.replace(/^\//, '');
  if (!(rel in hashCache)) {
    hashCache[rel] = fs.existsSync(path.join(ROOT, rel)) ? hashOf(rel) : null;
  }
  return hashCache[rel];
}
for (const rel of htmlFiles) {
  let html = read(rel);
  const dir = path.dirname(rel);
  html = html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([^"]+?\.(?:js|css))(?:\?v=[a-f0-9]+)?(")/g,
    (m, pre, url, post) => {
      if (/^(https?:)?\/\//.test(url)) return m;
      const abs = url.startsWith('/') ? url : '/' + path.posix.normalize(path.posix.join(dir.split(path.sep).join('/'), url));
      const h = assetHash(abs);
      return h ? `${pre}${url}?v=${h}${post}` : m;
    });
  write(rel, html);
}
console.log(`fix-round2: ${changed} files updated (${data.tools.length} tools, ${data.categories.length} categories, ${htmlFiles.length} html pages).`);
