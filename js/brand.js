/* LetItEdit brand behaviour (Redesign Batch A): theme, flagship strip,
   favorites + recently used, icon tiles, "/" search shortcut, homepage
   directory, category filter and the shared tool shell. No libraries. */
(function (global) {
  'use strict';

  /* ---------- pure logic (unit-tested) ---------- */
  function toggleFavorite(list, slug) {
    var next = (list || []).filter(function (s) { return s !== slug; });
    if (next.length === (list || []).length) next.unshift(slug);
    return next;
  }
  function pushRecent(list, slug, limit) {
    var next = [slug].concat((list || []).filter(function (s) { return s !== slug; }));
    return next.slice(0, limit || 8);
  }
  function normalizeText(value) {
    return String(value == null ? '' : value).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
  }
  function filterTools(tools, cat, query) {
    var q = normalizeText(query);
    return (tools || []).filter(function (tool) {
      if (cat && cat !== 'all' && tool.cat !== cat) return false;
      if (!q) return true;
      return normalizeText(tool.name + ' ' + tool.catName + ' ' + tool.desc).indexOf(q) !== -1;
    });
  }
  function resolveTheme(stored, prefersDark) {
    if (stored === 'dark' || stored === 'light') return stored;
    return prefersDark ? 'dark' : 'light';
  }
  var api = { toggleFavorite: toggleFavorite, pushRecent: pushRecent, filterTools: filterTools, resolveTheme: resolveTheme, normalizeText: normalizeText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  global.LETITEDIT_BRAND_API = api;

  var DATA = global.LETITEDIT_BRAND || { categories: [], tools: [], flagship: [], popular: [], newTools: [] };
  var bySlug = {}; DATA.tools.forEach(function (t) { bySlug[t.slug] = t; });
  var catById = {}; DATA.categories.forEach(function (c) { catById[c.id] = c; });

  var ICONS = {
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    audio: '<path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
    text: '<path d="M4 6h16M4 11h12M4 16h16"/>',
    pen: '<path d="m4 20 4-1 11-11-3-3L5 16z"/><path d="m14 6 3 3"/>',
    code: '<path d="m8 8-4 4 4 4"/><path d="m16 8 4 4-4 4"/><path d="m13 5-2 14"/>',
    qr: '<rect x="3" y="3" width="6" height="6"/><rect x="15" y="3" width="6" height="6"/><rect x="3" y="15" width="6" height="6"/><path d="M15 15h2v2h-2zM19 19h2v2h-2zM15 21h2M21 15h-2"/>',
    face: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    sparkle: '<path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    motion: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    type: '<path d="M5 5h14M12 5v14M8 19h8"/>',
    badge: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 18a5 5 0 0 1 10 0"/>',
    signature: '<path d="M4 18c3-1 4-8 7-8 2 0 1 4 3 4s2-3 4-3"/><path d="M4 21h16"/>',
    scissors: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="m8 8.5 12 8M8 15.5 20 7"/>',
    merge: '<path d="M7 4v5a4 4 0 0 0 4 4h6"/><path d="m14 10 3 3-3 3"/><path d="M7 20v-5"/>',
    crop: '<path d="M6 3v13a2 2 0 0 0 2 2h13"/><path d="M3 6h13a2 2 0 0 1 2 2v13"/>',
    resize: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',
    compress: '<path d="M9 4v5H4M15 20v-5h5M4 9l5-5M20 15l-5 5"/>',
    convert: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>',
    record: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
    wave: '<path d="M3 12h2l2-6 3 12 3-9 2 3h6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    chart: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    'eye-off': '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><path d="m4 4 16 16"/>',
    star: '<path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6L3.3 9.4l6-.9z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    shield: '<path d="M12 3 5 6v5c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21c4 0 9-2.5 9-7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    caption: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 12h4M7 15.5h7M14 12h3"/>',
    share: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.7 10.7 6.6-3.4M8.7 13.3l6.6 3.4"/>',
    hash: '<path d="M9 3 7 21M17 3l-2 18M4 8h17M3 16h17"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a5 5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
    spark: '<path d="m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    count: '<path d="M5 4v16M12 4v16M19 4v16M3 9h18M3 15h18"/>',
    game: '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 11v4M6 13h4"/><circle cx="16" cy="11.5" r="1"/><circle cx="18.5" cy="14.5" r="1"/>',
    device: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/><circle cx="15.5" cy="8.5" r="1.3"/><circle cx="8.5" cy="15.5" r="1.3"/>',
    draw: '<path d="m4 20 4-1 11-11-3-3L5 16z"/><path d="m14 6 3 3"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
    pin: '<path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h13l-3 4 3 4H5"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7"/>',
    coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
    gift: '<rect x="4" y="10" width="16" height="10"/><path d="M12 10v10M3 6h18v4H3zM12 6c-4 0-4-4-1.5-4S12 6 12 6zm0 0c4 0 4-4 1.5-4S12 6 12 6z"/>',
    mouse: '<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M12 7v3"/>',
    keyboard: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M6 11h.01M10 11h.01M14 11h.01M18 11h.01M7 15h10"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 1 0-6-6l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 1 0 6 6L12.5 17.5"/>'
  };
  function iconSvg(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.sparkle) + '</svg>';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } }
  var FAV_KEY = 'letitedit:favorites', RECENT_KEY = 'letitedit:recent', THEME_KEY = 'letitedit:theme', STRIP_KEY = 'letitedit:strip-dismissed';

  function currentSlug() {
    var m = location.pathname.match(/\/media-and-motion\/([^/]+)\//);
    return m ? m[1] : null;
  }
  function toolCard(tool, badge) {
    var a = document.createElement('a');
    a.className = 'brand-tool-link'; a.href = tool.path; a.dataset.cat = tool.cat;
    a.innerHTML = '<span class="brand-tile">' + iconSvg(tool.icon) + '</span>' +
      '<span><strong>' + esc(tool.name) + '</strong><small>' + esc(tool.desc) + '</small></span>' +
      (badge ? '<span class="brand-new-badge">New</span>' : '');
    return a;
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    /* ---------- theme toggle ---------- */
    function applyTheme(theme) {
      document.documentElement.dataset.theme = theme;
      document.querySelectorAll('.brand-theme-btn').forEach(function (btn) {
        btn.innerHTML = iconSvg(theme === 'dark' ? 'sun' : 'moon');
        btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
      });
    }
    var theme = resolveTheme(localStorage.getItem(THEME_KEY),
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelectorAll('.nav-actions,.hp-header-actions').forEach(function (host) {
      if (host.querySelector('.brand-theme-btn')) return;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'brand-theme-btn'; btn.dataset.brandTheme = '';
      btn.addEventListener('click', function () {
        theme = theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
        applyTheme(theme);
      });
      host.insertBefore(btn, host.firstChild);
    });
    applyTheme(theme);

    /* ---------- flagship strip ---------- */
    if (!sessionStorage.getItem(STRIP_KEY) && DATA.flagship.length) {
      var strip = document.createElement('div');
      strip.className = 'brand-strip'; strip.setAttribute('aria-label', 'Flagship editors');
      var links = DATA.flagship.map(function (slug) {
        var t = bySlug[slug]; return t ? '<a href="' + t.path + '">' + esc(t.name.replace(/^(AI |Free Online )/, '')) + '</a>' : '';
      }).join('');
      strip.innerHTML = '<div class="brand-strip-inner"><span class="brand-strip-label">Editors</span>' + links +
        '<button class="brand-strip-x" type="button" aria-label="Dismiss editor shortcuts">×</button></div>';
      strip.querySelector('.brand-strip-x').addEventListener('click', function () {
        strip.remove(); try { sessionStorage.setItem(STRIP_KEY, '1'); } catch (e) { /* ignore */ }
      });
      document.body.insertBefore(strip, document.body.firstChild);
    }

    /* ---------- category hues + icons on existing cards ---------- */
    document.querySelectorAll('a[href*="/media-and-motion/"]').forEach(function (a) {
      var m = (a.getAttribute('href') || '').match(/\/media-and-motion\/([^/]+)\//);
      var tool = m && bySlug[m[1]];
      if (!tool) return;
      if (!a.dataset.cat) a.dataset.cat = tool.cat;
      var tile = a.querySelector('.hp-tool-icon,.tool-card-icon,.doc-related-icon,.related-icon,.card-icon');
      if (tile && !tile.querySelector('svg.brand-svg')) {
        tile.innerHTML = iconSvg(tool.icon);
        var svg = tile.querySelector('svg'); if (svg) svg.classList.add('brand-svg');
      }
    });
    document.querySelectorAll('a[href*="/categories/"]').forEach(function (a) {
      var cat = DATA.categories.filter(function (c) { return a.getAttribute('href') === c.path; })[0];
      if (cat && !a.dataset.cat) a.dataset.cat = cat.id;
    });

    /* ---------- favorites on cards ---------- */
    function refreshStars() {
      var favs = store(FAV_KEY, []);
      document.querySelectorAll('.brand-fav[data-slug]').forEach(function (btn) {
        var on = favs.indexOf(btn.dataset.slug) !== -1;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + (bySlug[btn.dataset.slug] || {}).name + (on ? ' from favorites' : ' to favorites'));
      });
    }
    function favButton(slug, labelled) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'brand-fav'; btn.dataset.slug = slug;
      btn.innerHTML = iconSvg('star') + (labelled ? '<span>Favorite</span>' : '');
      btn.addEventListener('click', function (event) {
        event.preventDefault(); event.stopPropagation();
        save(FAV_KEY, toggleFavorite(store(FAV_KEY, []), slug));
        refreshStars(); renderHomeRows();
      });
      return btn;
    }
    document.querySelectorAll('.hp-tool-card,.tool-card').forEach(function (card) {
      var m = (card.getAttribute('href') || '').match(/\/media-and-motion\/([^/]+)\//);
      if (m && bySlug[m[1]] && !card.querySelector('.brand-fav')) card.appendChild(favButton(m[1], false));
    });

    /* ---------- recently used ---------- */
    var slug = currentSlug();
    if (slug && bySlug[slug]) save(RECENT_KEY, pushRecent(store(RECENT_KEY, []), slug, 8));

    /* ---------- homepage rows + directory ---------- */
    function renderHomeRows() {
      [['brand-favorites', store(FAV_KEY, [])], ['brand-recent', store(RECENT_KEY, [])]].forEach(function (pair) {
        var host = document.getElementById(pair[0]);
        if (!host) return;
        var row = host.querySelector('.brand-scroll-row');
        var tools = pair[1].map(function (s) { return bySlug[s]; }).filter(Boolean);
        host.hidden = !tools.length;
        if (row) { row.innerHTML = ''; tools.forEach(function (t) { row.appendChild(toolCard(t)); }); }
      });
    }
    var newHost = document.getElementById('brand-new-row');
    if (newHost) DATA.newTools.forEach(function (s) { if (bySlug[s]) newHost.appendChild(toolCard(bySlug[s], true)); });
    var popHost = document.getElementById('brand-popular-row');
    if (popHost) DATA.popular.forEach(function (s) { if (bySlug[s]) popHost.appendChild(toolCard(bySlug[s])); });
    renderHomeRows(); refreshStars();

    var dirHost = document.getElementById('brand-directory');
    if (dirHost) {
      var pills = document.createElement('div');
      pills.className = 'brand-directory-pills'; pills.setAttribute('role', 'group'); pills.setAttribute('aria-label', 'Filter tools by category');
      var all = [{ id: 'all', name: 'All tools' }].concat(DATA.categories);
      pills.innerHTML = all.map(function (c) {
        return '<button type="button" class="brand-pill" data-dir-cat="' + c.id + '" aria-pressed="' + (c.id === 'all') + '">' + esc(c.name) + '</button>';
      }).join('');
      dirHost.appendChild(pills);
      DATA.categories.forEach(function (cat) {
        var group = document.createElement('div');
        group.className = 'brand-dir-group'; group.dataset.cat = cat.id; group.dataset.dirGroup = cat.id;
        group.innerHTML = '<h3><span class="brand-tile brand-tile-sm">' + iconSvg(cat.icon) + '</span>' + esc(cat.full) +
          ' <span class="brand-count">' + cat.count + ' tools</span></h3>';
        var grid = document.createElement('div'); grid.className = 'brand-dir-grid';
        DATA.tools.filter(function (t) { return t.cat === cat.id; }).forEach(function (t) { grid.appendChild(toolCard(t)); });
        group.appendChild(grid); dirHost.appendChild(group);
      });
      pills.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-dir-cat]'); if (!btn) return;
        pills.querySelectorAll('.brand-pill').forEach(function (p) { p.setAttribute('aria-pressed', p === btn ? 'true' : 'false'); });
        dirHost.querySelectorAll('[data-dir-group]').forEach(function (g) {
          g.hidden = btn.dataset.dirCat !== 'all' && g.dataset.dirGroup !== btn.dataset.dirCat;
        });
      });
    }

    /* category page hue */
    DATA.categories.forEach(function (c) {
      if (location.pathname === c.path) document.body.dataset.cat = c.id;
    });

    /* ---------- category filter ---------- */
    if (document.body.classList.contains('cat-page')) {
      var cards = Array.prototype.slice.call(document.querySelectorAll('.tool-card'));
      var gridHost = cards.length && cards[0].parentElement;
      if (gridHost && cards.length > 3 && !document.querySelector('.brand-cat-filter')) {
        var wrap = document.createElement('div'); wrap.className = 'brand-cat-filter';
        wrap.innerHTML = '<input type="search" placeholder="Filter tools in this category…" aria-label="Filter tools in this category">' +
          '<span class="brand-cat-count" role="status">' + cards.length + ' tools</span>';
        gridHost.parentNode.insertBefore(wrap, gridHost);
        var input = wrap.querySelector('input'), count = wrap.querySelector('.brand-cat-count');
        input.addEventListener('input', function () {
          var q = normalizeText(input.value), shown = 0;
          cards.forEach(function (card) {
            var match = !q || normalizeText(card.textContent).indexOf(q) !== -1;
            card.hidden = !match; if (match) shown++;
          });
          count.textContent = shown + ' of ' + cards.length + ' tools';
        });
      }
    }

    /* ---------- tool shell: breadcrumb, privacy badge, favorite ---------- */
    if (slug && bySlug[slug]) {
      var tool = bySlug[slug], cat = catById[tool.cat];
      document.body.dataset.cat = tool.cat;
      var h1 = document.querySelector('main h1, h1');
      if (h1 && !document.querySelector('.breadcrumbs')) {
        var crumb = document.createElement('nav');
        crumb.className = 'breadcrumbs'; crumb.setAttribute('aria-label', 'Breadcrumb');
        crumb.innerHTML = '<a href="/">Home</a><span aria-hidden="true">›</span>' +
          '<a href="' + cat.path + '">' + esc(cat.full) + '</a><span aria-hidden="true">›</span>' +
          '<span aria-current="page">' + esc(tool.name) + '</span>';
        var anchor = h1.closest('section,header,div') || h1;
        anchor.parentNode.insertBefore(crumb, anchor);
        crumb.style.width = 'min(var(--max),calc(100% - 40px))'; crumb.style.marginInline = 'auto';
      }
      if (h1 && !document.querySelector('.brand-shell-bar')) {
        var isUpload = slug === 'background-remover';
        var bar = document.createElement('div'); bar.className = 'brand-shell-bar';
        bar.innerHTML = '<span class="brand-privacy' + (isUpload ? ' is-upload' : '') + '">' + iconSvg('shield') +
          (isUpload ? 'This tool uploads your image for AI processing — consent first' : 'Files stay on your device · No sign-up') + '</span>';
        bar.appendChild(favButton(slug, true));
        var hero = h1.closest('section');
        if (hero && hero.parentNode) hero.parentNode.insertBefore(bar, hero.nextSibling);
        else h1.parentNode.insertBefore(bar, h1.nextSibling);
        bar.style.width = 'min(var(--max),calc(100% - 40px))'; bar.style.marginInline = 'auto';
        refreshStars();
      }
    }

    /* ---------- "/" focuses search ---------- */
    document.addEventListener('keydown', function (event) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      var target = event.target;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      var homeSearch = document.getElementById('tool-search');
      var openBtn = document.querySelector('[data-search-open]');
      if (homeSearch) { event.preventDefault(); homeSearch.focus(); homeSearch.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      else if (openBtn) { event.preventDefault(); openBtn.click(); }
    });
    document.querySelectorAll('.search-button-label').forEach(function (label) {
      if (!label.parentNode.querySelector('.brand-kbd')) {
        var kbd = document.createElement('kbd'); kbd.className = 'brand-kbd'; kbd.textContent = '/';
        kbd.setAttribute('aria-hidden', 'true'); label.parentNode.appendChild(kbd);
      }
    });

    /* ---------- search result icon tiles (replace emoji) ---------- */
    var resultsHost = document.getElementById('search-results');
    if (resultsHost && window.MutationObserver) {
      new MutationObserver(function () {
        resultsHost.querySelectorAll('a[href*="/media-and-motion/"]').forEach(function (a) {
          var m = (a.getAttribute('href') || '').match(/\/media-and-motion\/([^/]+)\//);
          var t = m && bySlug[m[1]]; if (!t) return;
          a.dataset.cat = t.cat;
          var tile = a.querySelector('.search-result-icon,.hp-result-icon');
          if (tile && !tile.querySelector('svg')) tile.innerHTML = iconSvg(t.icon);
        });
      }).observe(resultsHost, { childList: true, subtree: true });
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
