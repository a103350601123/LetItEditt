'use strict';

/* Build the blog from scripts/blog-content/.
 *
 *   node scripts/build-blog.js
 *
 * Generates:
 *   - /blog/<slug>/ article pages
 *   - /blog/ hub
 *   - /feed.xml RSS feed
 *   - js/search-index.js `posts` array
 *
 * The generated HTML is committed so the site can be served statically.
 */

const fs = require('fs');
const path = require('path');
const posts = require('./blog-content');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://letitedit.com';
const TODAY = new Date().toLocaleDateString('en-CA');

/* ------------------------------------------------------------------------- */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------- */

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

function stripTags(value) {
  return String(value)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(value) {
  return stripTags(value)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function niceDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return day + ' ' + MONTHS[month - 1] + ' ' + year;
}

function words(post) {
  const body = post.blocks
    .map((block) => {
      if (block.p || block.h || block.callout || block.quote) {
        return stripTags(block.p || block.h || block.callout || block.quote);
      }
      if (block.ul || block.ol) {
        return (block.ul || block.ol).map(stripTags).join(' ');
      }
      if (block.table) {
        return block.table.head.concat(...block.table.rows).map(stripTags).join(' ');
      }
      return '';
    })
    .join(' ');
  return body.split(/\s+/).filter(Boolean).length;
}

function readingTime(post) {
  return Math.max(2, Math.round(words(post) / 220));
}

function isoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

function groupFor(post) {
  const category = post.category || '';
  if (category.indexOf('Image') !== -1 || category.indexOf('Face') !== -1) {
    return 'Images & photos';
  }
  if (category.indexOf('Video') !== -1 || category.indexOf('Audio') !== -1) {
    return 'Video & audio';
  }
  if (category.indexOf('PDF') !== -1 || category.indexOf('Text') !== -1) {
    return 'Documents & text';
  }
  return 'Site notes';
}

function sortedPosts() {
  return posts
    .slice()
    .sort((a, b) => {
      if (a.date === b.date) return a.h1.localeCompare(b.h1);
      return a.date < b.date ? 1 : -1;
    });
}

function bySlug(slug) {
  return posts.find((post) => post.slug === slug);
}

function relatedPosts(post) {
  const chosen = [];
  const add = (slug) => {
    const item = bySlug(slug);
    if (item && item.slug !== post.slug && !chosen.some((entry) => entry.slug === item.slug)) {
      chosen.push(item);
    }
  };

  (post.related || []).forEach((item) => {
    const match = /^\/blog\/([^/]+)\/$/.exec(item.path || '');
    if (match) add(match[1]);
  });

  if (chosen.length < 3) {
    const pool = posts
      .filter((item) => item.slug !== post.slug && item.category === post.category)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    pool.forEach((item) => {
      if (chosen.length < 3) add(item.slug);
    });
  }

  if (chosen.length < 3) {
    const tags = new Set(post.tags || []);
    const pool = posts
      .filter(
        (item) =>
          item.slug !== post.slug &&
          (item.tags || []).some((tag) => tags.has(tag))
      )
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    pool.forEach((item) => {
      if (chosen.length < 3) add(item.slug);
    });
  }

  if (chosen.length < 3) {
    sortedPosts().forEach((item) => {
      if (chosen.length < 3) add(item.slug);
    });
  }

  return chosen.slice(0, 3);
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
      <a href="/how-to/">How-to</a>
      <a href="/blog/" aria-current="page">Blog</a>
      <a href="/news/">News</a>
      <a href="/faq/">FAQ</a>
    </div>
    <div class="nav-actions">
      <button class="search-button" type="button" data-search-open aria-haspopup="dialog" aria-controls="search-dialog" aria-label="Search">
        <span class="search-button-icon" aria-hidden="true">🔍</span><span class="search-button-label">Search</span>
      </button>
      <button class="menu-button" type="button" aria-controls="mobile-menu" aria-expanded="false">Menu</button>
    </div>
  </nav>
</header>`;
}

function searchDialog() {
  return `<div class="search-dialog" id="search-dialog" hidden>
  <div class="search-backdrop" data-search-close></div>
  <div class="search-panel" role="dialog" aria-modal="true" aria-labelledby="search-title">
    <div class="search-head">
      <h2 id="search-title">Search LetitEdit</h2>
      <button class="icon-button" type="button" data-search-close aria-label="Close search">✕</button>
    </div>
    <form class="search-form" role="search" data-search-form>
      <label class="visually-hidden" for="site-search">Search tools, categories and articles</label>
      <input id="site-search" name="q" type="search" placeholder="Try “compress”, “PDF” or “handwriting”" autocomplete="off" enterkeyhint="search">
      <button class="btn btn-hero-primary" type="submit">Search</button>
    </form>
    <p class="search-hint">Search every category, live tool and published article.</p>
    <p class="search-status" role="status" aria-live="polite"></p>
    <div class="search-results" id="search-results"></div>
  </div>
</div>`;
}

function mobileMenu() {
  return `<div class="mobile-menu" id="mobile-menu" hidden>
  <div class="mobile-menu-backdrop" data-menu-close></div>
  <div class="mobile-menu-panel" role="dialog" aria-modal="true" aria-label="Site menu">
    <div class="mobile-menu-head">
      <a class="brand" href="/" aria-label="LetitEdit home"><span class="brand-mark" aria-hidden="true"><span class="brand-mark-letter">L</span></span><span>LetitEdit</span></a>
      <button class="icon-button" type="button" data-menu-close aria-label="Close menu">✕</button>
    </div>
    <button class="mobile-search" type="button" data-search-open aria-haspopup="dialog" aria-controls="search-dialog">
      <span aria-hidden="true">🔍</span><span>Search tools, categories and articles</span>
    </button>
    <nav class="mobile-nav" aria-label="Mobile navigation">
      <div class="mobile-primary">
        <a href="/categories/">Categories</a>
        <a href="/how-to/">How-to</a>
        <a href="/blog/" aria-current="page">Blog</a>
        <a href="/news/">News</a>
        <a href="/faq/">FAQ</a>
      </div>
      <div class="mobile-secondary">
        <a href="/about/">About</a>
        <a href="/contact/">Contact</a>
        <a href="/privacy-policy/">Privacy</a>
        <a href="/terms-of-service/">Terms</a>
      </div>
    </nav>
  </div>
</div>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="footer-logo" href="/" aria-label="LetitEdit home"><span class="brand-mark" aria-hidden="true"><span class="brand-mark-letter">L</span></span><span>LetitEdit</span></a>
        <p>Free browser tools and plain-English guides for images, video, audio and documents. Every live tool documents its formats, limits and privacy behaviour.</p>
        <a class="footer-contact" href="mailto:info@letitedit.com">info@letitedit.com</a>
      </div>
      <div class="footer-column">
        <h3>Explore</h3>
        <ul>
          <li><a href="/categories/">Categories</a></li>
          <li><a href="/how-to/">How-to guides</a></li>
          <li><a href="/blog/">Blog</a></li>
          <li><a href="/news/">News</a></li>
          <li><a href="/faq/">FAQ</a></li>
        </ul>
      </div>
      <div class="footer-column">
        <h3>Popular tools</h3>
        <ul>
          <li><a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a></li>
          <li><a href="/media-and-motion/video-trimmer/">Video Trimmer</a></li>
          <li><a href="/media-and-motion/audio-trimmer/">Audio Trimmer</a></li>
          <li><a href="/media-and-motion/pdf-editor/">PDF Editor</a></li>
          <li><a href="/media-and-motion/word-counter/">Word Counter</a></li>
          <li><a href="/media-and-motion/text-to-handwriting/">Text to Handwriting</a></li>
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
      </ul>
      <a class="footer-all-categories" href="/categories/">Browse live categories →</a>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> LetitEdit.com</span>
      <span>Original guides, written and reviewed for accuracy.</span>
    </div>
  </div>
</footer>`;
}

function head({ title, description, canonical, graph, type = 'article', extra = '' }) {
  const json = JSON.stringify(graph).replace(/</g, '\\u003c');
  return `<head>
${GTM}
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${attr(description)}">
  <meta name="theme-color" content="#2563EB">
  <link rel="canonical" href="${attr(canonical)}">
  <link rel="alternate" type="application/rss+xml" title="LetitEdit Blog" href="${SITE}/feed.xml">
  <meta property="og:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="LetitEdit — free browser tools and practical guides">
  <meta name="twitter:image" content="${SITE}/assets/og-letitedit.jpg">
  <meta name="twitter:image:alt" content="LetitEdit — free browser tools and practical guides">
  <meta property="og:type" content="${attr(type)}">
  <meta property="og:title" content="${attr(title)}">
  <meta property="og:description" content="${attr(description)}">
  <meta property="og:url" content="${attr(canonical)}">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  ${extra}
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='6' fill='%232563eb'/%3E%3Cpath d='M6 17V7h3l3 5 3-5h3v10' fill='none' stroke='white' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="/css/site.css">
  <script type="application/ld+json">${json}</script>
</head>`;
}

/* ------------------------------------------------------------------------- */
/* Article renderer                                                          */
/* ------------------------------------------------------------------------- */

function renderBlock(block) {
  if (block.h) {
    return `<h2 id="${attr(slugify(block.h))}">${block.h}</h2>`;
  }
  if (block.p) {
    return `<p>${block.p}</p>`;
  }
  if (block.ul) {
    return `<ul>\n${block.ul.map((item) => `  <li>${item}</li>`).join('\n')}\n</ul>`;
  }
  if (block.ol) {
    return `<ol>\n${block.ol.map((item) => `  <li>${item}</li>`).join('\n')}\n</ol>`;
  }
  if (block.table) {
    const head = block.table.head.map((cell) => `<th scope="col">${cell}</th>`).join('');
    const rows = block.table.rows
      .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
      .join('\n');
    return `<div class="table-wrap"><table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table></div>`;
  }
  if (block.callout) {
    return `<aside class="callout"><strong>Keep in mind:</strong> ${block.callout}</aside>`;
  }
  if (block.quote) {
    return `<blockquote><p>${block.quote}</p></blockquote>`;
  }
  throw new Error('Unknown blog block: ' + JSON.stringify(block));
}

function articleGraph(post) {
  const canonical = `${SITE}/blog/${post.slug}/`;
  const graph = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` },
        { '@type': 'ListItem', position: 3, name: post.h1, item: canonical }
      ]
    },
    {
      '@type': 'BlogPosting',
      headline: post.h1,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      mainEntityOfPage: canonical,
      url: canonical,
      image: `${SITE}/assets/og-letitedit.jpg`,
      articleSection: post.category,
      keywords: (post.tags || []).join(', '),
      wordCount: words(post),
      timeRequired: `PT${readingTime(post)}M`,
      author: { '@type': 'Organization', name: 'LetitEdit', url: `${SITE}/about/` },
      publisher: {
        '@type': 'Organization',
        name: 'LetitEdit',
        url: `${SITE}/`,
        logo: { '@type': 'ImageObject', url: `${SITE}/assets/og-letitedit.jpg` }
      }
    }
  ];

  if (post.faq && post.faq.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: post.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a }
      }))
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

function relatedList(post, className) {
  return relatedPosts(post)
    .map(
      (item) =>
        `<li><a class="${className}" href="/blog/${attr(item.slug)}/"><span>${esc(item.h1)}</span></a></li>`
    )
    .join('\n');
}

function toc(post) {
  return post.blocks
    .filter((block) => block.h)
    .map(
      (block, index) =>
        `<li><a href="#${attr(slugify(block.h))}">${esc(stripTags(block.h))}</a></li>`
    )
    .join('\n');
}

function renderArticle(post) {
  const canonical = `${SITE}/blog/${post.slug}/`;
  const headings = post.blocks.filter((block) => block.h);
  const body = post.blocks.map(renderBlock).join('\n');
  const faq = (post.faq || [])
    .map(
      (item) =>
        `<details class="faq-item"><summary>${esc(item.q)}</summary><p>${esc(item.a)}</p></details>`
    )
    .join('\n');
  const related = relatedList(post, 'blog-related-link');
  const tags = (post.tags || [])
    .map((tag) => `<span class="blog-tag">${esc(tag)}</span>`)
    .join(' ');
  const toolCard = post.tool
    ? `<div class="blog-side-card blog-tool-card">
        <span class="eyebrow">Try it</span>
        <h2>${esc(post.tool.name)}</h2>
        <p>Use the free browser tool for this job. No account and no installation.</p>
        <a class="btn btn-primary btn-small" href="${attr(post.tool.path)}" data-track="blog_tool_click" data-track-post="${attr(post.slug)}">Open the tool</a>
      </div>`
    : `<div class="blog-side-card">
        <span class="eyebrow">Explore</span>
        <h2>Find a tool</h2>
        <p>Browse every live browser tool by category, or search from the header.</p>
        <a class="btn btn-secondary btn-small" href="/categories/">Browse categories</a>
      </div>`;

  const updated =
    post.updated && post.updated !== post.date
      ? `<span>Updated <time datetime="${attr(post.updated)}">${esc(niceDate(post.updated))}</time></span>`
      : '';

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
${head({
    title: post.title,
    description: post.description,
    canonical,
    graph: articleGraph(post)
  })}
<body class="blog-article-page">
${header()}
${mobileMenu()}
${searchDialog()}
<main id="main-content">
  <nav class="container breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span>
    <a href="/blog/">Blog</a><span aria-hidden="true">/</span>
    <span aria-current="page">${esc(post.h1)}</span>
  </nav>

  <section class="container page-head blog-post-head">
    <span class="eyebrow">${esc(post.category)}</span>
    <h1>${esc(post.h1)}</h1>
    <p>${esc(post.excerpt)}</p>
    <p class="article-meta blog-meta-row">
      <time datetime="${attr(post.date)}">${esc(niceDate(post.date))}</time>
      <span aria-hidden="true">·</span>
      <span>${readingTime(post)} min read</span>
      <span aria-hidden="true">·</span>
      <span>By LetitEdit</span>
      ${updated}
    </p>
  </section>

  <section class="section blog-section">
    <div class="container blog-layout">
      <article class="article-card blog-article">
        ${body}
        ${
          faq
            ? `<h2 id="frequently-asked-questions">Frequently asked questions</h2>\n${faq}`
            : ''
        }
        <div class="blog-tags" aria-label="Topics">${tags}</div>
        <div class="blog-reviewed">
          <strong>Written and reviewed by the LetitEdit team.</strong>
          <p>This guide is original content based on the behaviour of the tools on this site. It is not copied from another publication. Test your own file before relying on any preset for an official submission.</p>
        </div>
      </article>

      <aside class="blog-aside" aria-label="Article sidebar">
        ${toolCard}
        ${
          headings.length
            ? `<nav class="blog-side-card" aria-label="On this page">
          <h2>On this page</h2>
          <ol class="blog-toc">${toc(post)}</ol>
        </nav>`
            : ''
        }
        <div class="blog-side-card">
          <h2>Related guides</h2>
          <ul class="blog-related-list">${related}</ul>
          <p><a class="text-link" href="/blog/">Browse all articles →</a></p>
        </div>
      </aside>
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
/* Hub                                                                       */
/* ------------------------------------------------------------------------- */

function hubGraph(list) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` }
        ]
      },
      {
        '@type': 'CollectionPage',
        name: 'LetitEdit Blog',
        description:
          'Original, practical guides for images, video, audio, documents and privacy.',
        url: `${SITE}/blog/`
      },
      {
        '@type': 'ItemList',
        itemListElement: list.map((post, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: post.h1,
          url: `${SITE}/blog/${post.slug}/`
        }))
      }
    ]
  };
}

function card(post) {
  return `<a class="card article-card-list" href="/blog/${attr(post.slug)}/" data-track="blog_card_click" data-track-post="${attr(post.slug)}">
  <time datetime="${attr(post.date)}">${esc(niceDate(post.date))}</time>
  <h2>${esc(post.h1)}</h2>
  <p>${esc(post.excerpt)}</p>
  <span class="card-tag">${esc(post.category)}</span>
</a>`;
}

function renderHub(list) {
  const groups = ['Images & photos', 'Video & audio', 'Documents & text', 'Site notes'];
  const latest = list.slice(0, 3);
  const sections = groups
    .map((group) => {
      const items = list.filter((post) => groupFor(post) === group);
      if (!items.length) return '';
      return `<section class="blog-group" aria-labelledby="group-${attr(slugify(group))}">
        <div class="blog-group-head">
          <h2 id="group-${attr(slugify(group))}">${esc(group)}</h2>
          <span>${items.length} ${items.length === 1 ? 'article' : 'articles'}</span>
        </div>
        <div class="grid article-grid">
          ${items.map(card).join('\n')}
        </div>
      </section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
${head({
    title: 'Blog — Practical Guides for Real File Tasks | LetitEdit',
    description:
      'Original, practical guides for compressing images, trimming video, editing audio, working with PDFs and keeping files private. Every guide links to a free browser tool.',
    canonical: `${SITE}/blog/`,
    graph: hubGraph(list),
    type: 'website'
  })}
<body>
${header()}
${mobileMenu()}
${searchDialog()}
<main id="main-content">
  <nav class="container breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Home</a><span aria-hidden="true">/</span>
    <span aria-current="page">Blog</span>
  </nav>

  <section class="container page-head">
    <span class="eyebrow">Original guides</span>
    <h1>Practical guides for real file tasks</h1>
    <p>Clear explanations for the jobs people actually search for: hitting an upload limit, cropping a video, cleaning up a voice note, editing a PDF or sharing a photo without exposing a face. No padding, no copied articles.</p>
  </section>

  <section class="section blog-hub">
    <div class="container">
      <div class="blog-start">
        <div class="blog-start-copy">
          <span class="eyebrow">Start here</span>
          <h2>Fix the file, not just the settings</h2>
          <p>Each guide explains what the format or tool can actually do, where the limits are, and which output to choose. Tool links open the free browser workspace.</p>
        </div>
        <div class="blog-start-list">
          ${latest.map(card).join('\n')}
        </div>
      </div>

      ${sections}

      <div class="blog-feed-note">
        <p><strong>${list.length} original articles and counting.</strong> Subscribe with <a href="/feed.xml">the RSS feed</a> or browse the <a href="/how-to/">task guides</a>.</p>
      </div>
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
/* RSS and search index                                                      */
/* ------------------------------------------------------------------------- */

function renderRss(list) {
  const items = list
    .map(
      (post) => `    <item>
      <title>${esc(post.h1)}</title>
      <link>${SITE}/blog/${esc(post.slug)}/</link>
      <guid isPermaLink="true">${SITE}/blog/${esc(post.slug)}/</guid>
      <pubDate>${new Date(post.date + 'T09:00:00Z').toUTCString()}</pubDate>
      <category>${esc(post.category)}</category>
      <description>${esc(post.excerpt)}</description>
    </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>LetitEdit Blog</title>
    <link>${SITE}/blog/</link>
    <description>Original guides for images, video, audio, documents and private file handling.</description>
    <language>en</language>
    <lastBuildDate>${new Date(TODAY + 'T09:00:00Z').toUTCString()}</lastBuildDate>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

function updateSearchIndex(list) {
  const file = path.join(ROOT, 'js/search-index.js');
  const source = fs.readFileSync(file, 'utf8');
  const start = source.indexOf('{');
  const end = source.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Could not parse js/search-index.js');
  const index = JSON.parse(source.slice(start, end + 1));
  index.generated = TODAY;
  index.posts = list.map((post) => ({
    name: post.h1,
    path: `/blog/${post.slug}/`,
    icon: '📝',
    category: post.category,
    description: post.excerpt,
    keywords: (post.tags || []).concat(post.h1.toLowerCase()).slice(0, 16)
  }));
  write(file, 'window.LETITEDIT_SEARCH = ' + JSON.stringify(index) + ';\n');
}

/* ------------------------------------------------------------------------- */
/* Validation and main                                                       */
/* ------------------------------------------------------------------------- */

function validate(list) {
  const slugs = new Set();
  const descriptions = new Set();
  for (const post of list) {
    const where = post.slug || '(missing slug)';
    if (!post.slug || !/^[a-z0-9-]+$/.test(post.slug)) {
      throw new Error('Invalid blog slug: ' + where);
    }
    if (slugs.has(post.slug)) throw new Error('Duplicate blog slug: ' + post.slug);
    slugs.add(post.slug);
    if (!post.title || !post.h1 || !post.description || !post.excerpt) {
      throw new Error('Missing core metadata for ' + where);
    }
    if (descriptions.has(post.description)) {
      throw new Error('Duplicate meta description for ' + where);
    }
    descriptions.add(post.description);
    if (!isoDate(post.date)) throw new Error('Invalid date for ' + where);
    if (post.updated && !isoDate(post.updated)) {
      throw new Error('Invalid updated date for ' + where);
    }
    if (!Array.isArray(post.blocks) || post.blocks.length < 6) {
      throw new Error('Too little content for ' + where);
    }
    if (words(post) < 450) throw new Error('Article too thin for ' + where);
    if (!post.faq || post.faq.length < 3) {
      throw new Error('Blog post needs at least three FAQ entries: ' + where);
    }
    if (post.description.length > 165) {
      throw new Error('Meta description too long (' + post.description.length + '): ' + where);
    }
    if (post.title.length > 70) {
      throw new Error('Title too long (' + post.title.length + '): ' + where);
    }
  }
}

function main() {
  const list = sortedPosts();
  validate(list);

  for (const post of list) {
    write(path.join(ROOT, 'blog', post.slug, 'index.html'), renderArticle(post));
  }
  write(path.join(ROOT, 'blog', 'index.html'), renderHub(list));
  write(path.join(ROOT, 'feed.xml'), renderRss(list));
  updateSearchIndex(list);

  console.log('Blog: ' + list.length + ' articles');
  console.log('Blog hub: /blog/');
  console.log('RSS: /feed.xml');
  console.log('Search index: ' + list.length + ' posts added');
}

main();
