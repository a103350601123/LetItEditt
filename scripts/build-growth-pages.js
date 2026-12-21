'use strict';

/* Build the growth layer:
 *
 *   1. /how-to/ hub and /how-to/<slug>/ task pages from scripts/growth-content.js
 *   2. noindex,follow on category pages that do not contain a live tool
 *   3. sitemap.xml containing only indexable, substantive URLs
 *   4. llms.txt kept in sync with the live inventory
 *
 * Run with `npm run build:growth` (also runs before `npm run build`).
 * The generated HTML is committed so the static server and Cloudflare Pages can
 * serve it without a runtime.
 */

const fs = require('fs');
const path = require('path');
const { SITE, pages } = require('./growth-content');
const blogPosts = require('./blog-content');

const ROOT = path.resolve(__dirname, '..');
const TODAY = new Date().toLocaleDateString('en-CA');

const CORE_PAGES = [
  '/',
  '/categories/',
  '/how-to/',
  '/news/',
  '/blog/',
  '/faq/',
  '/about/',
  '/contact/',
  '/privacy-policy/',
  '/terms-of-service/',
  '/licenses/'
];

const CATEGORY_NAV = [
  ['Image & Photo Editing', '/categories/image-photo-editing/', '🖼️'],
  ['Video Editing', '/categories/video-editing/', '🎬'],
  ['Audio & Music Editing', '/categories/audio-music-editing/', '🎧']
];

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

function ensureDir(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

function write(file, content) {
  ensureDir(file);
  fs.writeFileSync(file, content, 'utf8');
}

function readSearchIndex() {
  const source = fs.readFileSync(path.join(ROOT, 'js/search-index.js'), 'utf8');
  const start = source.indexOf('{');
  const end = source.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Could not parse js/search-index.js');
  return JSON.parse(source.slice(start, end + 1));
}

function categoriesWithTools(index) {
  const names = new Set(index.tools.map((tool) => tool.category));
  return index.categories.filter((category) => names.has(category.name));
}

function categoriesWithoutTools(index) {
  const names = new Set(index.tools.map((tool) => tool.category));
  return index.categories.filter((category) => !names.has(category.name));
}

/* ------------------------------------------------------------------------- */
/* Shared shell                                                              */
/* ------------------------------------------------------------------------- */

const GTM = `  <script>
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

function header() {
  return `<a class="skip-link" href="#main-content">Skip to main content</a>
<header class="topbar">
  <nav class="nav" aria-label="Primary navigation">
    <a class="brand" href="/" aria-label="LetitEdit home"><span class="brand-mark" aria-hidden="true"><span class="brand-mark-letter">L</span></span><span>LetitEdit</span></a>
    <div class="nav-links" id="primary-links">
      <a href="/categories/">Categories</a>
      <a href="/how-to/" aria-current="page">How-to</a>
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

function footer() {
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
          <li><a href="/">Home</a></li>
          <li><a href="/how-to/">How-to guides</a></li>
          <li><a href="/categories/">Categories</a></li>
          <li><a href="/blog/">Blog</a></li>
          <li><a href="/faq/">FAQ</a></li>
        </ul>
      </div>
      <div class="footer-column">
        <h3>Popular tools</h3>
        <ul>
          <li><a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a></li>
          <li><a href="/media-and-motion/audio-trimmer/">Audio Trimmer</a></li>
          <li><a href="/media-and-motion/audio-merger/">Audio Merger</a></li>
          <li><a href="/media-and-motion/voice-enhancer/">AI Voice Enhancer</a></li>
          <li><a href="/media-and-motion/video-trimmer/">Video Trimmer</a></li>
          <li><a href="/media-and-motion/video-compressor/">Video Compressor</a></li>
        </ul>
      </div>
      <div class="footer-column">
        <h3>Trust &amp; policies</h3>
        <ul>
          <li><a href="/about/">About LetitEdit</a></li>
          <li><a href="/contact/">Contact</a></li>
          <li><a href="/privacy-policy/">Privacy Policy</a></li>
          <li><a href="/terms-of-service/">Terms of Service</a></li>
          <li><a href="/licenses/">Open-source licences</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-categories">
      <h3>Live categories</h3>
      <ul class="footer-category-list">
        <li><a href="/categories/image-photo-editing/">Image & Photo Editing</a></li>
        <li><a href="/categories/video-editing/">Video Editing</a></li>
        <li><a href="/categories/audio-music-editing/">Audio & Music Editing</a></li>
        <li><a href="/categories/pdf-document-editing/">PDF & Document Editing</a></li>
        <li><a href="/categories/text-writing-editing/">Text & Writing Editing</a></li>
        <li><a href="/categories/face-portrait-editing/">Face & Portrait Editing</a></li>
        <li><a href="/categories/animation-motion-graphics/">Animation & Motion Graphics</a></li>
        <li><a href="/categories/qr-barcode-utility-design/">QR, Barcode & Utility Design</a></li>
        <li><a href="/categories/web-code-editing/">Developer Tools</a></li>
      </ul>
      <a class="footer-all-categories" href="/categories/">Browse live categories →</a>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> LetitEdit.com</span>
      <span>Built for privacy, accuracy and plain-English tooling.</span>
    </div>
  </div>
</footer>`;
}

function head({ title, description, canonical, graph }) {
  const json = JSON.stringify(graph).replace(/</g, '\\u003c');
  return `<head>
${GTM}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${attr(description)}">
  <meta name="theme-color" content="#2563EB">
  <link rel="canonical" href="${attr(canonical)}">
  <meta property="og:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="LetitEdit — free browser tools for images, video and audio">
  <meta name="twitter:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta name="twitter:image:alt" content="LetitEdit — free browser tools for images, video and audio">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${attr(title)}">
  <meta property="og:description" content="${attr(description)}">
  <meta property="og:url" content="${attr(canonical)}">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%232563eb'/%3E%3Cpath d='M6 17V7h3l3 5 3-5h3v10' fill='none' stroke='white' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="/css/site.css">
  <link rel="stylesheet" href="/css/saas.css">
  <link rel="stylesheet" href="/css/how-to.css">
  <script type="application/ld+json">${json}</script>
</head>`;
}

/* ------------------------------------------------------------------------- */
/* Task page                                                                */
/* ------------------------------------------------------------------------- */

function taskGraph(page) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'How-to guides', item: `${SITE}/how-to/` },
          { '@type': 'ListItem', position: 3, name: page.h1, item: `${SITE}/how-to/${page.slug}/` }
        ]
      },
      {
        '@type': 'HowTo',
        name: page.h1,
        description: page.description,
        totalTime: 'PT5M',
        tool: [{ '@type': 'HowToTool', name: page.tool.name }],
        step: page.steps.map((step, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          name: step.title,
          text: step.body
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: page.faq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      }
    ]
  };
}

function renderTask(page) {
  const canonical = `${SITE}/how-to/${page.slug}/`;
  const track = `data-track="guide_tool_click" data-track-guide="${attr(page.slug)}" data-track-tool="${attr(page.tool.path)}"`;

  const intro = page.intro.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('\n        ');
  const steps = page.steps
    .map(
      (step) =>
        `<li><strong>${esc(step.title)}</strong><p>${esc(step.body)}</p></li>`
    )
    .join('\n          ');
  const specs = page.specs
    .map(
      (spec) =>
        `<div><dt>${esc(spec.label)}</dt><dd>${esc(spec.value)}</dd></div>`
    )
    .join('\n          ');
  const tips = page.tips.map((tip) => `<li>${esc(tip)}</li>`).join('\n          ');
  const faq = page.faq
    .map(
      (item) =>
        `<details class="howto-faq"><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`
    )
    .join('\n        ');
  const related = page.related
    .map(
      (item) =>
        `<li><a href="${attr(item.path)}" data-track="guide_related_click" data-track-guide="${attr(page.slug)}"><span class="related-icon" aria-hidden="true">${item.icon}</span><span>${esc(item.label)}</span></a></li>`
    )
    .join('\n          ');
  const points = page.points.map((point) => `<li>${esc(point)}</li>`).join('');

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
${head({
    title: page.title,
    description: page.description,
    canonical,
    graph: taskGraph(page)
  })}
<body class="howto-page">
${header()}
<main id="main-content">
  <nav class="container breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span>
    <a href="/how-to/">How-to guides</a><span aria-hidden="true">/</span>
    <span aria-current="page">${esc(page.h1)}</span>
  </nav>

  <section class="howto-hero">
    <div class="container">
      <span class="eyebrow" style="color:#2563eb">${esc(page.eyebrow)}</span>
      <h1>${esc(page.h1)}</h1>
      <p class="howto-lede">${esc(page.lede)}</p>
      <div class="howto-actions">
        <a class="btn btn-primary" href="${attr(page.tool.path)}" ${track}>Open the ${esc(page.tool.name)}</a>
        <a class="btn btn-secondary" href="/how-to/">All how-to guides</a>
      </div>
      <ul class="howto-points">${points}</ul>
    </div>
  </section>

  <section class="section">
    <div class="container howto-layout">
      <div class="howto-main">
        <div class="info-card">
          <h2>What to expect</h2>
          ${intro}
        </div>

        <div class="info-card">
          <h2>Step by step</h2>
          <ol class="howto-steps">
          ${steps}
          </ol>
        </div>

        <div class="info-card">
          <h2>What the tool supports</h2>
          <dl class="howto-specs">
          ${specs}
          </dl>
        </div>

        <div class="info-card">
          <h2>Practical tips</h2>
          <ul>
          ${tips}
          </ul>
        </div>

        <div class="info-card">
          <h2>Frequently asked questions</h2>
        ${faq}
        </div>
      </div>

      <aside class="howto-side">
        <div class="info-card howto-cta-card">
          <span class="howto-tool-icon" aria-hidden="true">${page.tool.icon}</span>
          <h2>${esc(page.tool.name)}</h2>
          <p>${esc(page.tool.blurb)}</p>
          <a class="btn btn-primary" href="${attr(page.tool.path)}" ${track}>Open the tool</a>
          <p class="howto-note">${esc(page.tool.privacy)} Free, no account.</p>
        </div>

        <div class="info-card">
          <h2>Related guides</h2>
          <ul class="related-list">
          ${related}
          </ul>
          <p><a class="text-link" href="/how-to/">Browse all how-to guides →</a></p>
        </div>

        <div class="info-card">
          <h2>Category</h2>
          <p><a class="howto-tool-link" href="${attr(page.category.path)}">${esc(page.category.name)} →</a></p>
          <ul class="howto-trust">
            <li><span>✓</span><span>Free to use, no account required</span></li>
            <li><span>✓</span><span>Limits documented on the tool page</span></li>
            <li><span>✓</span><span>${esc(page.tool.privacy)}</span></li>
          </ul>
        </div>
      </aside>
    </div>
  </section>

  <section class="cat-cta" aria-label="Try the tool">
    <div class="container cat-cta-inner">
      <div><span class="eyebrow">Ready when you are</span><h2>Open the ${esc(page.tool.name)}.</h2><p>Free, browser-based and documented. No account, no installation.</p></div>
      <div class="cat-cta-actions"><a class="btn btn-primary" href="${attr(page.tool.path)}" ${track}>Open the tool</a><a class="btn btn-ghost" href="/how-to/">More guides</a></div>
    </div>
  </section>
</main>
${footer()}
<script src="/js/site.js" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------------- */
/* Hub                                                                      */
/* ------------------------------------------------------------------------- */

function hubGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'How-to guides', item: `${SITE}/how-to/` }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: 'How-to guides for real file tasks',
        description: 'Practical guides for compressing, trimming, converting and resizing images, audio and video in your browser.',
        url: `${SITE}/how-to/`
      },
      {
        '@type': 'ItemList',
        itemListElement: pages.map((page, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: page.h1,
          url: `${SITE}/how-to/${page.slug}/`
        }))
      }
    ]
  };
}

function hubCard(page) {
  const firstSentence = page.lede.split('. ')[0].replace(/\.$/, '') + '.';
  return `<a class="howto-card" href="/how-to/${attr(page.slug)}/" data-track="guide_card_click" data-track-guide="${attr(page.slug)}">
          <span class="howto-card-icon" aria-hidden="true">${page.tool.icon}</span>
          <span class="howto-card-body">
            <span class="howto-card-kicker">${esc(page.eyebrow)}</span>
            <span class="howto-card-title">${esc(page.h1)}</span>
            <span class="howto-card-desc">${esc(firstSentence)}</span>
          </span>
        </a>`;
}

function renderHub(index) {
  const groups = ['Image & Photo Editing', 'Audio & Music Editing', 'Video Editing'];
  const sections = groups
    .map((group) => {
      const items = pages.filter((page) => page.category.name === group);
      if (!items.length) return '';
      return `<div class="info-card">
          <h2>${esc(group)}</h2>
          <div class="howto-hub-grid">
        ${items.map(hubCard).join('\n        ')}
          </div>
        </div>`;
    })
    .join('\n      ');

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
${head({
    title: 'How-to Guides for Images, Audio & Video | LetitEdit',
    description:
      'Practical guides for compressing, trimming, converting and resizing images, audio and video in your browser. Each guide links to a free tool with no upload.',
    canonical: `${SITE}/how-to/`,
    graph: hubGraph()
  })}
<body class="howto-page">
${header()}
<main id="main-content">
  <nav class="container breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span>
    <span aria-current="page">How-to guides</span>
  </nav>

  <section class="howto-hero">
    <div class="container">
      <span class="eyebrow" style="color:#2563eb">How-to guides</span>
      <h1>How-to guides for real file tasks</h1>
      <p class="howto-lede">Short, practical guides for the jobs people actually search for: compressing a photo to a form limit, trimming a voice note, merging tracks, resizing for TikTok or shrinking a video for chat. Each guide opens the free browser tool that does the work.</p>
      <ul class="howto-points"><li>No account</li><li>Documented limits</li><li>Most tools run locally</li><li>Free to use</li></ul>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="howto-main">
      ${sections}
      </div>
    </div>
  </section>

  <section class="cat-cta" aria-label="Browse tools">
    <div class="container cat-cta-inner">
      <div><span class="eyebrow">Prefer the tool?</span><h2>Browse all ${index.tools.length} live tools.</h2><p>Every tool page documents formats, limits and how files are handled.</p></div>
      <div class="cat-cta-actions"><a class="btn btn-primary" href="/categories/">Browse categories</a><a class="btn btn-ghost" href="/">Home</a></div>
    </div>
  </section>
</main>
${footer()}
<script src="/js/site.js" defer></script>
</body>
</html>
`;
}

/* ------------------------------------------------------------------------- */
/* Indexing and discovery                                                   */
/* ------------------------------------------------------------------------- */

function applyCategoryIndexing(index) {
  const withTools = new Set(index.tools.map((tool) => tool.category));
  const robots = '<meta name="robots" content="noindex,follow">';
  let noindexed = 0;
  let indexed = 0;

  for (const category of index.categories) {
    const slug = category.path.replace(/^\/categories\//, '').replace(/\/$/, '');
    const file = path.join(ROOT, 'categories', slug, 'index.html');
    if (!fs.existsSync(file)) {
      console.warn('Missing category page: ' + file);
      continue;
    }
    let html = fs.readFileSync(file, 'utf8');
    html = html.replace(/\s*<meta name="robots" content="noindex,follow">/g, '');

    if (withTools.has(category.name)) {
      indexed += 1;
    } else {
      html = html.replace(/(<meta name="viewport"[^>]*>)/, `$1\n${robots}`);
      noindexed += 1;
    }
    fs.writeFileSync(file, html, 'utf8');
  }

  return { noindexed, indexed };
}

function writeSitemap(index) {
  const urls = new Map();
  const add = (url, lastmod = TODAY) => {
    if (!urls.has(url)) urls.set(url, lastmod);
  };

  CORE_PAGES.forEach((url) => add(url));
  categoriesWithTools(index).forEach((category) => add(category.path));
  index.tools.forEach((tool) => add(tool.path));
  pages.forEach((page) => add(`/how-to/${page.slug}/`));
  blogPosts.forEach((post) =>
    add(`/blog/${post.slug}/`, post.updated || post.date)
  );

  const body = [...urls.entries()]
    .map(
      ([url, lastmod]) =>
        `  <url><loc>${SITE}${url}</loc><lastmod>${lastmod}</lastmod></url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
  write(path.join(ROOT, 'sitemap.xml'), xml);
  return urls.size;
}

function linkGuidesFromTools() {
  let linked = 0;

  for (const page of pages) {
    const file = path.join(ROOT, page.tool.path.replace(/^\//, ''), 'index.html');
    if (!fs.existsSync(file)) {
      console.warn('Missing tool page for guide link: ' + file);
      continue;
    }

    let html = fs.readFileSync(file, 'utf8');
    const guidePath = `/how-to/${page.slug}/`;
    if (html.includes(`href="${guidePath}"`)) continue;

    const item =
      `<li><a href="${guidePath}"><span class="related-icon" aria-hidden="true">${page.tool.icon}</span><span>How to: ${esc(page.h1)}</span></a></li>`;
    const marker = /(<h2>Related[^<]*<\/h2>\s*<ul class="related-list[^"]*">\s*\n)/;

    if (marker.test(html)) {
      html = html.replace(marker, `$1          ${item}\n`);
      fs.writeFileSync(file, html, 'utf8');
      linked += 1;
    } else {
      console.warn('No related list found on ' + page.tool.path);
    }
  }

  return linked;
}

function writeLlms(index) {
  const live = categoriesWithTools(index);
  const tools = index.tools
    .map(
      (tool) =>
        `- [${tool.name}](${SITE}${tool.path}): ${tool.description}`
    )
    .join('\n');
  const categories = live
    .map(
      (category) =>
        `- [${category.name}](${SITE}${category.path}): ${category.description}`
    )
    .join('\n');
  const guides = pages
    .map((page) => `- [${page.h1}](${SITE}/how-to/${page.slug}/): ${page.lede}`)
    .join('\n');
  const articles = blogPosts
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .map(
      (post) =>
        `- [${post.h1}](${SITE}/blog/${post.slug}/): ${post.description}`
    )
    .join('\n');

  const content = `# LetitEdit

> LetitEdit is a free, browser-based tool site for editing images, video, audio, documents, animated text and screen recordings. The ${index.tools.length} published tools need no account. Most process files entirely in the browser; the AI Background Remover sends one image to Cloudflare Images only after explicit consent. The site also publishes ${live.length} live category hubs and ${blogPosts.length} original guides. Roadmap categories are noindexed until a tool ships.

Canonical site: ${SITE}/

## Live tools

${tools}

## Live categories

${categories}

## How-to guides

${guides}

## Blog articles

${articles}

## Site pages

- [Live categories](${SITE}/categories/): Directory of categories with live tools.
- [How-to guides](${SITE}/how-to/): Practical task guides for images, audio and video.
- [About LetitEdit](${SITE}/about/): How the site is organised and how the tools are built.
- [FAQ](${SITE}/faq/): Answers about accounts, file handling and tool availability.
- [Blog](${SITE}/blog/): Original guides for file tasks, formats and privacy.
- [RSS feed](${SITE}/feed.xml): Latest blog articles.
- [News](${SITE}/news/): Site updates.
- [Contact](${SITE}/contact/): Contact information.
- [Privacy Policy](${SITE}/privacy-policy/): How data is handled.
- [Terms of Service](${SITE}/terms-of-service/): Terms for using the site.
- [Open-source licences](${SITE}/licenses/): Third-party libraries and models used by the tools, with licences.

## Notes

- Tool pages document their own formats, limits and processing behaviour.
- ${index.tools.length} tools are live across ${live.length} categories. Roadmap categories are not promoted in navigation and are not indexed until they contain a live tool.
- XML sitemap: ${SITE}/sitemap.xml
- Robots policy: ${SITE}/robots.txt
`;

  write(path.join(ROOT, 'llms.txt'), content);
}

/* ------------------------------------------------------------------------- */
/* Main                                                                     */
/* ------------------------------------------------------------------------- */

function main() {
  const index = readSearchIndex();

  for (const page of pages) {
    write(path.join(ROOT, 'how-to', page.slug, 'index.html'), renderTask(page));
  }
  write(path.join(ROOT, 'how-to', 'index.html'), renderHub(index));

  const indexing = applyCategoryIndexing(index);
  const sitemapCount = writeSitemap(index);
  const linkedTools = linkGuidesFromTools();
  writeLlms(index);

  console.log('Growth pages: ' + pages.length + ' task pages + 1 hub');
  console.log('Tool pages linked to guides: ' + linkedTools);
  console.log(
    'Categories: ' +
      indexing.indexed +
      ' indexable, ' +
      indexing.noindexed +
      ' noindex,follow'
  );
  console.log('Sitemap: ' + sitemapCount + ' URLs, lastmod ' + TODAY);
  console.log('llms.txt refreshed');
}

main();
