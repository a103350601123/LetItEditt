'use strict';

/* Build the seven Face & Portrait Editing tool pages.
 *
 * Usage: node scripts/build-face-tools.js
 *
 * The generated HTML is committed, like the growth pages. Run this script after
 * editing scripts/face-tools-data.js or a workspace template.
 */

const fs = require('fs');
const path = require('path');
const { tools } = require('./face-tools-data');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://letitedit.com';
const TODAY = new Date().toLocaleDateString('en-CA');

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function attr(value) {
  return esc(value).replace(/'/g, '&#39;');
}

function json(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

const GTM = `  <script>
    /* Load Tag Manager after the page is usable. Events pushed to dataLayer
       before it arrives are processed once it starts, so tracking is kept. */
    (function () {
      function loadGtm() {
        if (document.querySelector('script[data-gtm-loader]')) return;
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TRTFBNML';
        s.setAttribute('data-gtm-loader', '');
        document.head.appendChild(s);
      }
      function schedule() {
        var events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
        function once() {
          events.forEach(function (name) { window.removeEventListener(name, once); });
          loadGtm();
        }
        events.forEach(function (name) {
          window.addEventListener(name, once, { passive: true });
        });
        setTimeout(loadGtm, 12000);
      }
      if (document.readyState === 'complete') schedule();
      else window.addEventListener('load', schedule, { once: true });
    })();
  </script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
  </script>`;

function head(tool) {
  const canonical = SITE + tool.path;
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: 'Categories', item: SITE + '/categories/' },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Face & Portrait Editing',
            item: SITE + '/categories/face-portrait-editing/'
          },
          { '@type': 'ListItem', position: 4, name: tool.name, item: canonical }
        ]
      },
      {
        '@type': 'SoftwareApplication',
        name: tool.name,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any modern desktop or mobile browser',
        url: canonical,
        description: tool.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        featureList: tool.features
      },
      {
        '@type': 'FAQPage',
        mainEntity: tool.faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      }
    ]
  };

  return `<head>
${GTM}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(tool.title)}</title>
  <meta name="description" content="${attr(tool.description)}">
  <meta name="theme-color" content="${tool.themeColor || '#2563EB'}">
  <link rel="canonical" href="${attr(canonical)}">
  <meta property="og:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${attr(tool.ogAlt || 'LetitEdit — free browser tools for images, video and audio')}">
  <meta name="twitter:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta name="twitter:image:alt" content="${attr(tool.ogAlt || 'LetitEdit — free browser tools for images, video and audio')}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${attr(tool.title)}">
  <meta property="og:description" content="${attr(tool.description)}">
  <meta property="og:url" content="${attr(canonical)}">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%232563eb'/%3E%3Cpath d='M6 17V7h3l3 5 3-5h3v10' fill='none' stroke='white' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="../../css/site.css">
  <link rel="stylesheet" href="../../css/face-tools.css">
  <script type="application/ld+json">${json(graph)}</script>
</head>`;
}

function header() {
  return `<a class="skip-link" href="#main-content">Skip to main content</a>
<header class="topbar">
  <nav class="nav" aria-label="Primary navigation">
    <a class="brand" href="/" aria-label="LetitEdit home"><span class="brand-mark" aria-hidden="true"><span class="brand-mark-letter">L</span></span><span>LetitEdit</span></a>
    <div class="nav-links" id="primary-links">
      <a href="/categories/">Categories</a>
      <a href="/blog/">Blog</a>
      <a href="/news/">News</a>
      <a href="/faq/">FAQ</a>
    </div>
    <div class="nav-actions">
      <button class="menu-button" type="button" aria-controls="primary-links" aria-expanded="false">Menu</button>
    </div>
  </nav>
</header>`;
}

const CATEGORY_LINKS = [
  ['Image & Photo Editing', 'image-photo-editing'],
  ['Video Editing', 'video-editing'],
  ['Audio & Music Editing', 'audio-music-editing'],
  ['PDF & Document Editing', 'pdf-document-editing'],
  ['Text & Writing Editing', 'text-writing-editing'],
  ['Graphic Design & Creative Editing', 'graphic-design-creative-editing'],
  ['Web & Code Editing', 'web-code-editing'],
  ['Diagram, Presentation & Productivity Design', 'diagram-presentation-productivity-design'],
  ['QR, Barcode & Utility Design', 'qr-barcode-utility-design'],
  ['Face & Portrait Editing', 'face-portrait-editing'],
  ['AI Image Enhancement & Restoration', 'ai-image-enhancement-restoration'],
  ['3D Design & Model Editing', '3d-design-model-editing'],
  ['Animation & Motion Graphics', 'animation-motion-graphics'],
  ['Font & Typography Editing', 'font-typography-editing'],
  ['Color & Gradient Tools', 'color-gradient-tools'],
  ['Logo & Branding Tools', 'logo-branding-tools'],
  ['Social Media Design Tools', 'social-media-design-tools'],
  ['Screenshot & Screen Image Editing', 'screenshot-screen-image-editing'],
  ['Data Visualization & Infographic Editing', 'data-visualization-infographic-editing'],
  ['eBook & Publishing Tools', 'ebook-publishing-tools'],
  ['Email & Newsletter Design', 'email-newsletter-design'],
  ['Sound Effects & Voice Design', 'sound-effects-voice-design'],
  ['CAD & Technical Drawing', 'cad-technical-drawing'],
  ['Signature & Document Annotation', 'signature-document-annotation'],
  ['UI/UX & Website Design Tools', 'ui-ux-website-design-tools'],
  ['Print & Marketing Material Design', 'print-marketing-material-design'],
  ['Metadata & File Information Editing', 'metadata-file-information-editing'],
  ['Digital Drawing & Illustration', 'digital-drawing-illustration']
];

function footer() {
  const categories = CATEGORY_LINKS.map(
    ([label, slug]) => `        <li><a href="/categories/${slug}/">${esc(label)}</a></li>`
  ).join('\n');
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="footer-logo" href="/" aria-label="LetitEdit home"><span class="brand-mark" aria-hidden="true"><span class="brand-mark-letter">L</span></span><span>LetitEdit</span></a>
        <p>A category-led home for guides, updates and carefully built browser-side tools. Every live tool documents its formats, limits and privacy behaviour.</p>
        <a class="footer-contact" href="mailto:info@letitedit.com">info@letitedit.com</a>
      </div>
      <div class="footer-column">
        <h3>Explore</h3>
        <ul>
          <li><a href="/categories/">Categories</a></li>
          <li><a href="/blog/">Blog</a></li>
          <li><a href="/news/">News</a></li>
          <li><a href="/faq/">FAQ</a></li>
        </ul>
      </div>
      <div class="footer-column">
        <h3>Popular tools</h3>
        <ul>
          <li><a href="/media-and-motion/passport-photo-maker/">Passport Photo Maker</a></li>
          <li><a href="/media-and-motion/background-replacer/">Background Replacer</a></li>
          <li><a href="/media-and-motion/portrait-background-blur/">Portrait Background Blur</a></li>
          <li><a href="/media-and-motion/face-blur/">Face Blur</a></li>
          <li><a href="/media-and-motion/profile-picture-auto-crop/">Profile Picture Auto-Crop</a></li>
          <li><a href="/media-and-motion/photo-to-avatar/">Photo to Avatar</a></li>
          <li><a href="/media-and-motion/photo-to-profile-picture/">Photo to Profile Picture</a></li>
          <li><a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a></li>
          <li><a href="/media-and-motion/background-remover/">AI Background Remover</a></li>
        </ul>
      </div>
      <div class="footer-column">
        <h3>Trust &amp; policies</h3>
        <ul>
          <li><a href="/about/">About LetitEdit</a></li>
          <li><a href="/contact/">Contact</a></li>
          <li><a href="/privacy-policy/">Privacy Policy</a></li>
          <li><a href="/terms-of-service/">Terms of Service</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-categories">
      <h3>All categories</h3>
      <ul class="footer-category-list">
${categories}
      </ul>
      <a class="footer-all-categories" href="/categories/">Browse all 28 categories →</a>
    </div>
    <div class="footer-promise">
      <span aria-hidden="true">🔒</span>
      <p><strong>Privacy by design.</strong> This suite runs face detection and portrait segmentation in your browser. Photos are not uploaded, and no account is required.</p>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> LetitEdit.com</span>
      <span>Built for privacy, accuracy and plain-English tooling.</span>
    </div>
  </div>
</footer>`;
}

function hero(tool) {
  return `<section class="fx-hero">
  <div class="container fx-hero-inner">
    <div class="fx-hero-copy">
      <span class="fx-eyebrow">${esc(tool.eyebrow)}</span>
      <h1>${esc(tool.h1)}</h1>
      <p class="fx-lede">${esc(tool.lede)}</p>
      <ul class="fx-points">
${tool.points.map((point) => `        <li>${esc(point)}</li>`).join('\n')}
      </ul>
      <div class="fx-hero-actions">
        <a class="fx-btn fx-btn-primary" href="#workspace">Open the workspace</a>
        <span class="fx-hero-note">${esc(tool.heroNote)}</span>
      </div>
    </div>
    <div class="fx-hero-art" aria-hidden="true">
      <div class="fx-art-window">
        <div class="fx-art-bar">
          <span class="fx-art-dots"><i></i><i></i><i></i></span>
          <span>${esc(tool.artTitle || 'portrait.jpg')}</span>
          <span class="fx-art-badge">Local</span>
        </div>
        <div class="fx-art-body">
          <div class="fx-art-portrait">
            <span class="fx-art-hair"></span>
            <span class="fx-art-head"></span>
            <span class="fx-art-shoulders"></span>
          </div>
          <span class="fx-art-guide"></span>
        </div>
        <div class="fx-art-foot"><span>${esc(tool.artFootA || 'No upload')}</span><span>${esc(tool.artFootB || 'No account')}</span><span>${esc(tool.artFootC || 'Free')}</span></div>
      </div>
      <div class="fx-art-float"><strong>${esc(tool.artFloat || 'On-device')}</strong><span>${esc(tool.artFloatSub || 'MediaPipe runtime')}</span></div>
    </div>
  </div>
</section>`;
}

function sidebar(tool) {
  const facts = tool.facts
    .map((fact) => `          <li>${esc(fact[0])} <span>${esc(fact[1])}</span></li>`)
    .join('\n');
  const related = tool.related
    .map(
      (item) =>
        `          <li><a href="${attr(item.path)}"><span class="related-icon" aria-hidden="true">${item.icon}</span><span>${esc(item.label)}</span></a></li>`
    )
    .join('\n');
  return `<aside class="fx-side">
      <div class="info-card">
        <h2>At a glance</h2>
        <ul class="fx-facts">
${facts}
        </ul>
      </div>
      <div class="info-card">
        <h2>Related tools</h2>
        <ul class="related-list">
${related}
        </ul>
        <p><a class="text-link" href="/categories/face-portrait-editing/">Face &amp; Portrait Editing →</a></p>
      </div>
    </aside>`;
}

function content(tool) {
  const sections = tool.sections
    .map(
      (section) =>
        `        <h2>${esc(section.h2)}</h2>\n${section.html
          .split('\n')
          .map((line) => '        ' + line)
          .join('\n')}`
    )
    .join('\n\n');
  const faqs = tool.faqs
    .map(
      (item) =>
        `          <details><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`
    )
    .join('\n');
  return `<section class="fx-content">
  <div class="container fx-content-layout">
    <article class="fx-article">
      <span class="fx-eyebrow">${esc(tool.articleEyebrow || 'Guide')}</span>
${sections}

        <h2>Frequently asked questions</h2>
        <div class="fx-faq">
${faqs}
        </div>

        <h2>More face &amp; portrait tools</h2>
        <div class="fx-related-grid">
${tool.relatedTools
  .map(
    (item) =>
      `          <a class="fx-related-card" href="${attr(item.path)}"><span aria-hidden="true">${item.icon}</span><span>${esc(item.label)}</span></a>`
  )
  .join('\n')}
        </div>
    </article>
${sidebar(tool)}
  </div>
</section>`;
}

function cta(tool) {
  return `<section class="cat-cta" aria-label="Open the workspace">
  <div class="container cat-cta-inner">
    <div><span class="eyebrow">Ready when you are</span><h2>${esc(tool.ctaTitle || 'Open the workspace.')}</h2><p>${esc(tool.ctaText || 'Free, browser-based and documented. No account, no installation.')}</p></div>
    <div class="cat-cta-actions"><a class="fx-btn fx-btn-primary" href="#workspace">Open the tool</a><a class="fx-btn fx-btn-secondary" href="/categories/face-portrait-editing/">Face &amp; Portrait Editing</a></div>
  </div>
</section>`;
}

function render(tool) {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
${head(tool)}
<body class="fx-page ${tool.bodyClass}">
${header()}
<main id="main-content">
<nav class="container breadcrumbs" aria-label="Breadcrumb">
  <a href="../../">Home</a><span aria-hidden="true">/</span>
  <a href="../../categories/">Categories</a><span aria-hidden="true">/</span>
  <a href="../../categories/face-portrait-editing/">Face &amp; Portrait Editing</a><span aria-hidden="true">/</span>
  <span aria-current="page">${esc(tool.name)}</span>
</nav>

${hero(tool)}

${tool.workspace}

${content(tool)}

${cta(tool)}
</main>

${footer()}

<script src="../../js/search-index.js"></script>
<script src="../../js/site.js"></script>
<script type="module" src="../../js/face/${tool.script}"></script>
</body>
</html>
`;
}

let count = 0;
for (const tool of tools) {
  const directory = path.join(ROOT, tool.path.replace(/^\//, '').replace(/\/$/, ''));
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'index.html'), render(tool), 'utf8');
  count += 1;
}

console.log('Face & portrait tool pages written: ' + count + ' (' + TODAY + ')');
