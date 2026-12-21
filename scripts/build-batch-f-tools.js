'use strict';
/* Batch F: generate separate exact source pages (beautifier/hash/case presets + handwriting) into existing categories
   and integrate into brand data + search index.
   Idempotent. Chrome copied from the PDF Editor page (analytics intact). */
const fs = require('fs');
const path = require('path');
const { tools } = require('./batch-f-tools-data');
const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://letitedit.com';
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bySlug = {}; tools.forEach((t) => { bySlug[t.slug] = t; });

function chrome() {
  const editor = fs.readFileSync(path.join(ROOT, 'media-and-motion/pdf-editor/index.html'), 'utf8');
  const headScripts = editor.slice(0, editor.indexOf('<meta charset'));
  const header = editor.slice(editor.indexOf('<a class="skip-link"'), editor.indexOf('<main id="main-content">'));
  const footer = editor.slice(editor.indexOf('<footer class="site-footer">'), editor.search(/<script src="\.\.\/\.\.\/js\/site\.js(?:\?v=[a-f0-9]+)?" defer>/));
  if (!headScripts || !header || !footer) throw new Error('Could not extract chrome');
  return { headScripts, header, footer };
}
function head(shell, title, meta, url) {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
${shell.headScripts}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(meta)}">
<meta name="theme-color" content="#2563EB">
<link rel="canonical" href="${url}">
<meta property="og:image" content="${SITE}/assets/og-letitedit.jpg">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(meta)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%232563EB'/%3E%3Cpath d='M6 17V7h3l3 5 3-5h3v10' fill='none' stroke='white' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="../../css/site.css">
<link rel="stylesheet" href="../../css/saas.css">
<link rel="stylesheet" href="../../css/doc-tools.css">
<link rel="stylesheet" href="../../css/batch-d-toolkit.css">
<link rel="stylesheet" href="../../css/dev-text-toolkit.css">`;
}
function schema(tool) {
  const url = `${SITE}/media-and-motion/${tool.slug}/`;
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Categories', item: SITE + '/categories/' },
      { '@type': 'ListItem', position: 3, name: tool.categoryName, item: `${SITE}/categories/${tool.categorySlug}/` },
      { '@type': 'ListItem', position: 4, name: tool.name, item: url } ] },
    { '@type': 'SoftwareApplication', name: tool.name, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any modern browser', url, description: tool.description, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
    { '@type': 'FAQPage', mainEntity: faq(tool).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
  ] });
}
function faq(tool) {
  return [
    ['Is the ' + tool.name + ' free?', 'Yes — free with no sign-up, no watermark and no usage cap.'],
    ['Does it work on my phone?', 'Yes. The workspace is mobile-first with large tap targets, and it works on desktop too.'],
    ['Is my data uploaded?', 'No. Everything runs in your browser tab; closing the tab discards your input. The only exceptions are tools that must load a public icon or ask your device for camera, location or vibration — each page says so plainly.'],
    ['What are the limits?', tool.limit]
  ];
}
function renderTool(tool, shell) {
  const url = `${SITE}/media-and-motion/${tool.slug}/`;
  const related = tool.related.map((slug) => {
    const r = bySlug[slug];
    return `    <a href="/media-and-motion/${slug}/"><span class="doc-related-icon" aria-hidden="true">🧰</span><span>${esc(r ? r.name : slug)}</span></a>`;
  }).join('\n');
  const faqHtml = faq(tool).map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n');
  const qrBridge = '';
  return head(shell, tool.title, tool.meta, url) + `
<script type="application/ld+json">
${schema(tool)}
</script>
</head>
<body class="tool-page saas-tool doc-page">
${shell.header}<main id="main-content">
<nav class="container breadcrumbs" aria-label="Breadcrumb">
  <a href="../../">Home</a><span aria-hidden="true">/</span>
  <a href="../../categories/">Categories</a><span aria-hidden="true">/</span>
  <a href="../../categories/${tool.categorySlug}/">${esc(tool.categoryName)}</a><span aria-hidden="true">/</span>
  <span aria-current="page">${esc(tool.name)}</span>
</nav>
<section class="container">
  <div class="doc-hero">
    <span class="eyebrow">${esc(tool.categoryName)} · Live tool</span>
    <h1>${esc(tool.h1)}</h1>
    <p class="doc-hero-lede">${esc(tool.lede)}</p>
    <div class="doc-hero-actions">
      <a class="doc-btn doc-btn-primary" href="#workspace">Start now — free</a>
      <a class="doc-btn doc-btn-ghost" href="#how-it-works">How it works</a>
    </div>
    <ul class="doc-hero-points">
      <li>Instant results</li>
      <li>Works on phone and desktop</li>
      <li>Runs locally — no upload</li>
      <li>Free, no sign-up</li>
    </ul>
  </div>
</section>
<section class="doc-section container" id="workspace">
  <div class="doc-section-head">
    <span class="doc-eyebrow">Workspace</span>
    <h2>${esc(tool.name)} workspace</h2>
    <p>Use the controls below to ${esc(tool.job)}.</p>
  </div>
  <section class="doc-panel">
    <div class="doc-panel-body doc-stack" id="${tool.kind === 'handwriting' ? 'batchf-handwriting-app' : 'devtext-tool-app'}" data-devtext-tool="${tool.slug}">
      <p class="doc-hint">Loading the ${esc(tool.name)} workspace… If it does not appear, enable JavaScript — this tool runs entirely in your browser.</p>
    </div>
  </section>
</section>
<section class="doc-section doc-section-soft" id="how-it-works">
  <div class="container">
    <div class="doc-section-head"><span class="doc-eyebrow">How it works</span><h2>Three steps, no account</h2></div>
    <div class="doc-grid doc-grid-3">
      <div class="doc-panel"><div class="doc-panel-body doc-stack"><h3>1. Open the workspace</h3><p class="doc-hint">No sign-up, no download — the tool is ready above.</p></div></div>
      <div class="doc-panel"><div class="doc-panel-body doc-stack"><h3>2. Adjust the options</h3><p class="doc-hint">Controls update the result live, with big touch-friendly targets on mobile.</p></div></div>
      <div class="doc-panel"><div class="doc-panel-body doc-stack"><h3>3. Copy, download or share</h3><p class="doc-hint">Take the result with you in one tap.</p></div></div>
    </div>
  </div>
</section>
<section class="doc-section container" id="features">
  <div class="doc-section-head"><span class="doc-eyebrow">Why this tool</span><h2>Built for the exact job, honest about limits</h2></div>
  <div class="doc-feature-grid">
    <article class="doc-feature"><h3>Made to ${esc(tool.job)}</h3><p>The workspace above is the whole tool — no separate app to install.</p></article>
    <article class="doc-feature"><h3>Instant and live</h3><p>The preview updates in the workspace so you can check the result before you take it.</p></article>
    <article class="doc-feature"><h3>Private by construction</h3><p>Processing happens on your device. Your input is not uploaded or stored.</p></article>
    <article class="doc-feature"><h3>Mobile-first</h3><p>Large tap targets and a layout that fits small phones as well as desktop screens.</p></article>
    <article class="doc-feature"><h3>Dark mode and favorites</h3><p>Star this tool to pin it on the homepage, and switch themes from the header.</p></article>
    <article class="doc-feature"><h3>Honest limits</h3><p>${esc(tool.limit)}</p></article>
  </div>
</section>
<section class="doc-section doc-section-soft" id="privacy-and-limits">
  <div class="container">
    <div class="doc-section-head"><span class="doc-eyebrow">Privacy and limits</span><h2>Local processing, plain-English boundaries</h2></div>
    <div class="doc-grid doc-grid-2">
      <div class="doc-panel"><div class="doc-panel-head"><h2>Your data stays on your device</h2></div>
        <div class="doc-panel-body doc-stack">
          <p>The ${esc(tool.name)} runs entirely in your browser. Input is not uploaded, stored, or sent in analytics events; closing the tab discards it.</p>
          <p class="doc-hint">The page uses Google Tag Manager for anonymous product analytics, as the rest of the site does.</p>
        </div></div>
      <div class="doc-panel"><div class="doc-panel-head"><h2>Limits that protect your browser</h2></div>
        <div class="doc-panel-body"><ul class="doc-list">
          <li><strong>Scope:</strong> ${esc(tool.limit)}</li>
          <li><strong>Privacy:</strong> Local processing only; nothing is stored after you leave the page.</li>
        </ul></div></div>
    </div>
  </div>
</section>
<section class="doc-section container" id="faq">
  <div class="doc-section-head"><span class="doc-eyebrow">FAQ</span><h2>${esc(tool.name)} questions</h2></div>
  <div class="doc-faq">
${faqHtml}
  </div>
</section>
<section class="doc-section doc-section-soft">
  <div class="container">
    <div class="doc-section-head"><span class="doc-eyebrow">Keep working</span><h2>More ${esc(tool.categoryName)} tools</h2></div>
    <div class="doc-related">
${related}
    <a href="/categories/${tool.categorySlug}/"><span class="doc-related-icon" aria-hidden="true">📚</span><span>${esc(tool.categoryName)}</span></a>
    </div>
  </div>
</section>
</main>
${shell.footer}
<script src="../../js/site.js" defer></script>
${tool.kind === 'handwriting'
  ? '<script src="../../js/batch-f/handwriting-font.js"></script>'
  : '<script src="../../js/dev-text/devtext-core.js"></script>\n<script src="../../js/dev-text/devtext-toolkit.js"></script>'}
</body>
</html>
`;
}

function integrateBrandData() {
  const file = path.join(ROOT, 'js/brand-data.js');
  let src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf('{', src.indexOf('var data ='));
  const end = src.lastIndexOf('};');
  const data = JSON.parse(src.slice(start, end + 1));
  for (const tool of tools) {
    const entry = { slug: tool.slug, name: tool.name, path: '/media-and-motion/' + tool.slug + '/', cat: tool.cat, catName: tool.catName, icon: tool.icon, desc: tool.description, isNew: true };
    const existing = data.tools.find((t) => t.slug === tool.slug);
    if (existing) Object.assign(existing, entry); else data.tools.push(entry);
  }
  for (const cat of data.categories) cat.count = data.tools.filter((t) => t.cat === cat.id).length;
  const header = src.slice(0, src.indexOf('var data ='));
  fs.writeFileSync(file, header + 'var data = ' + JSON.stringify(data, null, 1) + ';\n' + src.slice(end + 2));
  return data;
}
function integrateSearchIndex() {
  const file = path.join(ROOT, 'js/search-index.js');
  const index = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '').replace(/;\s*$/, ''));
  for (const tool of tools) {
    const p = '/media-and-motion/' + tool.slug + '/';
    const entry = { name: tool.name, path: p, icon: '🧰', category: tool.categoryName, keywords: tool.keywords, description: tool.description };
    const existing = index.tools.find((t) => t.path === p);
    if (existing) Object.assign(existing, entry); else index.tools.push(entry);
  }
  index.generated = '2026-12-21';
  fs.writeFileSync(file, 'window.LETITEDIT_SEARCH = ' + JSON.stringify(index) + ';\n');
  return index;
}
function updateCounts(totalTools) {
  const files = ['index.html', 'about/index.html', 'faq/index.html', 'categories/index.html'];
  for (const rel of files) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, 'utf8');
    html = html.replace(/\b198\b/g, String(totalTools));
    fs.writeFileSync(file, html);
  }
}
function main() {
  const shell = chrome();
  for (const tool of tools) {
    const file = path.join(ROOT, 'media-and-motion', tool.slug, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, renderTool(tool, shell), 'utf8');
  }
  const brand = integrateBrandData();
  const index = integrateSearchIndex();
  updateCounts(index.tools.length);
  console.log('Batch F: ' + tools.length + ' tool pages; totals ' + index.tools.length + ' tools, ' + brand.categories.length + ' live categories');
}
main();
