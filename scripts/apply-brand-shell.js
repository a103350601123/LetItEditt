/* Inject the brand design-system assets into every HTML page (idempotent).
   Generators include the same tags in their templates; this script covers
   hand-written pages. Run: node scripts/apply-brand-shell.js */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['dist', 'node_modules', 'vendor', 'test-results', '.git']);
const THEME_INIT = `<script>/* LetItEdit theme: stored choice wins, else OS preference (no flash). */
(function(){try{var t=localStorage.getItem('letitedit:theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='light';}})();
</script>`;
const CSS = '<link rel="stylesheet" href="/css/brand.css">';
const JS = '<script src="/js/brand-data.js" defer></script>\n<script src="/js/brand.js" defer></script>';

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}
let changed = 0;
for (const file of walk(ROOT, [])) {
  let html = fs.readFileSync(file, 'utf8');
  const before = html;
  if (!html.includes('letitedit:theme')) {
    html = html.replace(/(<meta charset="utf-8">)/i, '$1\n' + THEME_INIT);
    if (html === before) html = html.replace(/<head>/i, '<head>\n' + THEME_INIT);
  }
  if (!html.includes('/css/brand.css')) html = html.replace(/<\/head>/i, CSS + '\n</head>');
  if (!html.includes('/js/brand.js')) html = html.replace(/<\/body>/i, JS + '\n</body>');
  if (html !== before) { fs.writeFileSync(file, html); changed++; }
}
console.log('Brand shell applied to ' + changed + ' HTML files.');
