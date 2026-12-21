'use strict';

/* Generate the four Group 3 image toolkit pages from scripts/image-tools-data.js.
 * Header, mobile menu, search dialog, footer and the analytics snippet are
 * copied verbatim from the hand-written PDF Editor page so chrome and
 * tracking stay identical across tools. Run via `npm run build:image`
 * (also part of `npm run build`). Generated HTML is committed like the
 * face-tool pages so the static server can serve it directly. */

const fs = require('fs');
const path = require('path');
const { tools } = require('./image-tools-data');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://letitedit.com';

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function chrome() {
  const editor = fs.readFileSync(
    path.join(ROOT, 'media-and-motion/pdf-editor/index.html'), 'utf8');
  const headScripts = editor.slice(0, editor.indexOf('<meta charset'));
  const headerStart = editor.indexOf('<a class="skip-link"');
  const headerEnd = editor.indexOf('<main id="main-content">');
  const footerStart = editor.indexOf('<footer class="site-footer">');
  const footerEnd = editor.indexOf('<script src="../../js/site.js" defer>');
  if ([headScripts, headerStart, headerEnd, footerStart, footerEnd].some((v) => v === -1 || v === '')) {
    throw new Error('Could not extract chrome from pdf-editor page');
  }
  return {
    headScripts,
    header: editor.slice(headerStart, headerEnd),
    footer: editor.slice(footerStart, footerEnd)
  };
}

function schema(tool) {
  const url = `${SITE}/media-and-motion/${tool.slug}/`;
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Categories', item: `${SITE}/categories/` },
          { '@type': 'ListItem', position: 3, name: 'Image & Photo Editing', item: `${SITE}/categories/image-photo-editing/` },
          { '@type': 'ListItem', position: 4, name: tool.name, item: url }
        ]
      },
      {
        '@type': 'SoftwareApplication',
        name: tool.name,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any modern browser',
        url,
        description: tool.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: tool.points.concat(['Local browser-side processing', 'No account needed'])
      },
      {
        '@type': 'FAQPage',
        mainEntity: tool.faq.map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: { '@type': 'Answer', text }
        }))
      }
    ]
  });
}

function related(tool) {
  const others = tools.filter((t) => t.slug !== tool.slug);
  const items = others.map((t) =>
    `    <a href="/media-and-motion/${t.slug}/"><span class="doc-related-icon" aria-hidden="true">${t.icon}</span><span>${esc(t.name)}</span></a>`
  );
  items.push('    <a href="/media-and-motion/image-size-compressor/"><span class="doc-related-icon" aria-hidden="true">🗜️</span><span>Image Size Compressor</span></a>');
  items.push('    <a href="/media-and-motion/image-photo-editor/"><span class="doc-related-icon" aria-hidden="true">🖼️</span><span>Image &amp; Photo Editor</span></a>');
  items.push('    <a href="/media-and-motion/passport-photo-maker/"><span class="doc-related-icon" aria-hidden="true">🪪</span><span>Passport Photo Maker</span></a>');
  items.push('    <a href="/categories/image-photo-editing/"><span class="doc-related-icon" aria-hidden="true">📚</span><span>Image &amp; Photo Editing</span></a>');
  return items.join('\n');
}

function render(tool, shell) {
  const url = `${SITE}/media-and-motion/${tool.slug}/`;
  const steps = tool.steps.map(([title, body]) =>
    `      <div class="doc-panel"><div class="doc-panel-body doc-stack"><h3>${esc(title)}</h3><p class="doc-hint">${esc(body)}</p></div></div>`
  ).join('\n');
  const features = tool.features.map(([title, body]) =>
    `    <article class="doc-feature"><h3>${esc(title)}</h3><p>${esc(body)}</p></article>`
  ).join('\n');
  const faq = tool.faq.map(([q, a]) =>
    `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`
  ).join('\n');
  const points = tool.points.map((p) => `      <li>${esc(p)}</li>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
${shell.headScripts}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tool.title)}</title>
<meta name="description" content="${esc(tool.meta)}">
<meta name="theme-color" content="#2563EB">
<link rel="canonical" href="${url}">
<meta property="og:image" content="${SITE}/assets/og-letitedit.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="LetitEdit — free browser tools for images, video, audio and documents">
<meta name="twitter:image" content="${SITE}/assets/og-letitedit.jpg">
<meta name="twitter:image:alt" content="LetitEdit — free browser tools for images, video, audio and documents">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(tool.title)}">
<meta property="og:description" content="${esc(tool.meta)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%232563EB'/%3E%3Cpath d='M6 17V7h3l3 5 3-5h3v10' fill='none' stroke='white' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="../../css/site.css">
<link rel="stylesheet" href="../../css/saas.css">
<link rel="stylesheet" href="../../css/doc-tools.css">
<link rel="stylesheet" href="../../css/image-toolkit.css">
<script type="application/ld+json">
${schema(tool)}
</script>
</head>
<body class="tool-page saas-tool doc-page">
${shell.header}<main id="main-content">
<nav class="container breadcrumbs" aria-label="Breadcrumb">
  <a href="../../">Home</a><span aria-hidden="true">/</span>
  <a href="../../categories/">Categories</a><span aria-hidden="true">/</span>
  <a href="../../categories/image-photo-editing/">Image &amp; Photo Editing</a><span aria-hidden="true">/</span>
  <span aria-current="page">${esc(tool.name)}</span>
</nav>

<section class="container">
  <div class="doc-hero">
    <span class="eyebrow">Image &amp; Photo Editing · Live tool</span>
    <h1>${esc(tool.h1)}</h1>
    <p class="doc-hero-lede">${esc(tool.lede)}</p>
    <div class="doc-hero-actions">
      <a class="doc-btn doc-btn-primary" href="#workspace">Start now — free</a>
      <a class="doc-btn doc-btn-ghost" href="#how-it-works">How it works</a>
    </div>
    <ul class="doc-hero-points">
${points}
    </ul>
  </div>
</section>

<section class="doc-section container" id="workspace">
  <div class="doc-section-head">
    <span class="doc-eyebrow">Workspace</span>
    <h2>${esc(tool.name)} workspace</h2>
    <p>Everything runs in this browser tab. Your files are never uploaded to LetitEdit or any third-party service, and no account is needed.</p>
  </div>
  <section class="doc-panel">
    <div class="doc-panel-body doc-stack" id="image-tool-app" data-image-tool="${tool.slug}">
      <p class="doc-hint">Loading the ${esc(tool.name)} workspace… If it does not appear, enable JavaScript — this tool runs entirely in your browser.</p>
    </div>
  </section>
</section>

<section class="doc-section doc-section-soft" id="how-it-works">
  <div class="container">
    <div class="doc-section-head">
      <span class="doc-eyebrow">How it works</span>
      <h2>Three steps, no upload</h2>
    </div>
    <div class="doc-grid doc-grid-3">
${steps}
    </div>
  </div>
</section>

<section class="doc-section container" id="features">
  <div class="doc-section-head">
    <span class="doc-eyebrow">Why this tool</span>
    <h2>Built for the exact job, honest about limits</h2>
  </div>
  <div class="doc-feature-grid">
${features}
  </div>
</section>

<section class="doc-section doc-section-soft" id="privacy-and-limits">
  <div class="container">
    <div class="doc-section-head">
      <span class="doc-eyebrow">Privacy and limits</span>
      <h2>Local processing, plain-English boundaries</h2>
    </div>
    <div class="doc-grid doc-grid-2">
      <div class="doc-panel">
        <div class="doc-panel-head"><h2>Your files stay on your device</h2></div>
        <div class="doc-panel-body doc-stack">
          <p>This tool reads and writes files in this browser tab using your browser’s built-in image engine. Images are not uploaded, stored or shared.</p>
          <p class="doc-hint">The page uses Google Tag Manager for anonymous product analytics, as the rest of the site does. File contents and file names are never sent in analytics events.</p>
          <p class="doc-hint">Refreshing or closing the tab discards open files and results. Download your finished file before leaving.</p>
        </div>
      </div>
      <div class="doc-panel">
        <div class="doc-panel-head"><h2>Limits that protect your browser</h2></div>
        <div class="doc-panel-body">
          <ul class="doc-list">
            <li><strong>File size:</strong> up to 50 MB per image and 50 files per batch, so phones do not run out of memory mid-job.</li>
            <li><strong>Browser decoding:</strong> formats open only where your browser can decode them. HEIC needs native support (Safari on Apple devices); unsupported files are reported, never faked.</li>
            <li><strong>Corrupt files:</strong> reported by name in plain language, so one bad file does not hide the rest of a batch.</li>
            <li><strong>Pixel caps:</strong> very large images over 60 megapixels are refused with a clear message before work starts.</li>
            <li><strong>Originals:</strong> never modified. Every tool produces a new download.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="doc-section container" id="faq">
  <div class="doc-section-head">
    <span class="doc-eyebrow">FAQ</span>
    <h2>${esc(tool.name)} questions</h2>
  </div>
  <div class="doc-faq">
${faq}
  </div>
</section>

<section class="doc-section doc-section-soft">
  <div class="container">
    <div class="doc-section-head">
      <span class="doc-eyebrow">Keep working</span>
      <h2>More image tools</h2>
    </div>
    <div class="doc-related">
${related(tool)}
    </div>
  </div>
</section>
</main>

${shell.footer}
<script src="../../js/site.js" defer></script>
<script type="module" src="../../js/image-tools/image-toolkit.js"></script>
</body>
</html>
`;
}

function main() {
  const shell = chrome();
  for (const tool of tools) {
    const file = path.join(ROOT, 'media-and-motion', tool.slug, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(tool, shell), 'utf8');
  }
  console.log(`Image toolkit: ${tools.length} pages generated`);
}

main();
