/* LetitEdit site behaviour: mobile navigation, search, category filters,
 * current year and keyboard dismissal. No third-party libraries. */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function normalize(value) {
    return String(value == null ? '' : value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064b-\u065f\u0670]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchesQuery(terms, query) {
    var tokens = query.split(' ').filter(Boolean);
    return tokens.every(function (token) { return terms.indexOf(token) !== -1; });
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

  function trapFocus(container, event) {
    var nodes = Array.prototype.filter.call(
      container.querySelectorAll(FOCUSABLE),
      function (element) { return element.offsetParent !== null; }
    );
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function anyOverlayOpen() {
    var menu = document.getElementById('mobile-menu');
    var search = document.getElementById('search-dialog');
    return (menu && !menu.hidden) || (search && !search.hidden);
  }

  function unlockBody() {
    if (!anyOverlayOpen()) document.body.classList.remove('overlay-open');
  }

  ready(function () {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    /* ---------- Mobile navigation ---------- */
    var menu = document.getElementById('mobile-menu');
    var menuButton = document.querySelector('.menu-button');
    var inlineNav = document.getElementById('primary-links');
    var usesInlineNav = !!menuButton && !menu && !!inlineNav;
    var menuReturnFocus = null;

    function inlineNavOpen() {
      return usesInlineNav && inlineNav.classList.contains('is-open');
    }

    function openMenu() {
      if (menu) {
        menuReturnFocus = document.activeElement;
        menu.hidden = false;
        document.body.classList.add('overlay-open');
        if (menuButton) menuButton.setAttribute('aria-expanded', 'true');
        var closeButton = menu.querySelector('.icon-button');
        if (closeButton) closeButton.focus();
        return;
      }
      if (!usesInlineNav || inlineNavOpen()) return;
      menuReturnFocus = document.activeElement;
      inlineNav.classList.add('is-open');
      if (menuButton) menuButton.setAttribute('aria-expanded', 'true');
      var firstLink = inlineNav.querySelector('a[href]');
      if (firstLink) firstLink.focus();
    }

    function closeMenu() {
      if (menu) {
        if (menu.hidden) return;
        menu.hidden = true;
        if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
        unlockBody();
      } else if (inlineNavOpen()) {
        inlineNav.classList.remove('is-open');
        if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
      } else {
        return;
      }
      if (menuReturnFocus && document.contains(menuReturnFocus)) menuReturnFocus.focus();
      menuReturnFocus = null;
    }

    if (menuButton) {
      menuButton.addEventListener('click', function () {
        var isOpen = menu ? !menu.hidden : inlineNavOpen();
        if (isOpen) closeMenu();
        else openMenu();
      });
    }

    if (menu) {
      menu.addEventListener('click', function (event) {
        if (event.target.closest('[data-menu-close]')) {
          closeMenu();
          return;
        }
        if (event.target.closest('a[href]')) closeMenu();
      });
    }

    if (usesInlineNav) {
      inlineNav.addEventListener('click', function (event) {
        if (event.target.closest('a[href]')) closeMenu();
      });
      document.addEventListener('click', function (event) {
        if (!inlineNavOpen()) return;
        if (event.target.closest('.menu-button') || inlineNav.contains(event.target)) return;
        closeMenu();
      });
    }

    /* ---------- Search ---------- */
    var search = document.getElementById('search-dialog');
    var searchInput = document.getElementById('site-search');
    var resultsList = document.getElementById('search-results');
    var statusEl = search ? search.querySelector('.search-status') : null;
    var searchReturnFocus = null;
    /* The search index (~40 KB) is lazy-loaded on first search open so it
       does not weigh down every page view. */
    var publishedTools = [];
    var index = [];
    var articles = [];
    var categoryTerms = [];
    var searchIndexPromise = null;

    function applySearchIndex() {
      publishedTools = (window.LETITEDIT_SEARCH && window.LETITEDIT_SEARCH.tools) || [];
      /* Only promote categories that contain a live tool. Roadmap categories
         stay in the index data for the build, but are not search results. */
      var liveCategoryNames = {};
      publishedTools.forEach(function (tool) { liveCategoryNames[tool.category] = true; });
      index = ((window.LETITEDIT_SEARCH && window.LETITEDIT_SEARCH.categories) || []).filter(function (item) {
        return liveCategoryNames[item.name];
      });
      articles = (window.LETITEDIT_SEARCH && window.LETITEDIT_SEARCH.posts) || [];
      categoryTerms = index.map(function (item) {
        return normalize([item.name, item.short, item.group, item.description, [].concat(item.keywords || []).join(' ')].join(' '));
      });
      if (searchHint) {
        searchHint.textContent = 'Search ' + index.length + ' live categories, ' + publishedTools.length + ' live tools and ' + articles.length + ' articles.';
      }
    }

    function loadSearchIndex() {
      if (window.LETITEDIT_SEARCH) {
        if (!publishedTools.length) applySearchIndex();
        return Promise.resolve();
      }
      if (!searchIndexPromise) {
        searchIndexPromise = new Promise(function (resolve, reject) {
          var script = document.createElement('script');
          script.src = '/js/search-index.js?v=0f7e6397c9';
          script.onload = function () { applySearchIndex(); resolve(); };
          script.onerror = function () {
            searchIndexPromise = null;
            reject(new Error('Search index failed to load'));
          };
          document.head.appendChild(script);
        });
      }
      return searchIndexPromise;
    }

    var searchHint = search ? search.querySelector('.search-hint') : null;
    if (window.LETITEDIT_SEARCH) applySearchIndex();
    if (searchInput && searchInput.placeholder.indexOf('upscale') !== -1) {
      searchInput.placeholder = 'Try “compress”, “PDF” or “handwriting”';
    }

    function resultIcon(icon) {
      var span = document.createElement('span');
      span.className = 'search-result-icon';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = icon;
      return span;
    }

    function categoryResult(item) {
      var link = document.createElement('a');
      link.className = 'search-result search-result-link';
      link.href = item.path;
      var body = document.createElement('span');
      body.className = 'search-result-main';
      var title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = item.name;
      var meta = document.createElement('span');
      meta.className = 'search-result-meta';
      meta.textContent = item.group + ' · Category';
      body.appendChild(title);
      body.appendChild(meta);
      link.appendChild(resultIcon(item.icon));
      link.appendChild(body);
      return link;
    }

    function toolResult(tool) {
      var link = document.createElement('a');
      link.className = 'search-result search-result-link';
      link.href = tool.path;
      var body = document.createElement('span');
      body.className = 'search-result-main';
      var title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = tool.name;
      var meta = document.createElement('span');
      meta.className = 'search-result-meta';
      meta.textContent = tool.category + ' · Tool';
      body.appendChild(title);
      body.appendChild(meta);
      link.appendChild(resultIcon(tool.icon || '🧰'));
      link.appendChild(body);
      return link;
    }

    function articleResult(post) {
      var link = document.createElement('a');
      link.className = 'search-result search-result-link';
      link.href = post.path;
      var body = document.createElement('span');
      body.className = 'search-result-main';
      var title = document.createElement('span');
      title.className = 'search-result-title';
      title.textContent = post.name;
      var meta = document.createElement('span');
      meta.className = 'search-result-meta';
      meta.textContent = post.category + ' · Article';
      body.appendChild(title);
      body.appendChild(meta);
      link.appendChild(resultIcon(post.icon || '📝'));
      link.appendChild(body);
      return link;
    }

    function addHeading(text) {
      var heading = document.createElement('p');
      heading.className = 'search-group-title';
      heading.textContent = text;
      resultsList.appendChild(heading);
    }

    function emptyResults(query) {
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      var title = document.createElement('p');
      title.className = 'search-empty-title';
      title.textContent = 'No matches for “' + query + '”';
      var copy = document.createElement('p');
      copy.textContent = 'Try a broader word such as photo, PDF or handwriting, or browse the full category directory.';
      var link = document.createElement('a');
      link.className = 'btn btn-secondary btn-small';
      link.href = '/categories/';
      link.textContent = 'Browse live categories';
      empty.appendChild(title);
      empty.appendChild(copy);
      empty.appendChild(link);
      resultsList.appendChild(empty);
    }

    function runSearch(rawQuery) {
      if (!resultsList) return;
      var query = normalize(rawQuery);
      clear(resultsList);

      if (!query) {
        if (statusEl) statusEl.textContent = 'Search ' + index.length + ' categories, ' + publishedTools.length + ' live tools and ' + articles.length + ' articles.';
        addHeading('Popular categories');
        index.slice(0, 6).forEach(function (item) {
          resultsList.appendChild(categoryResult(item));
        });
        return;
      }

      var categoryMatches = index.filter(function (item, position) {
        return matchesQuery(categoryTerms[position], query);
      });
      /* Ranked + tightened (round 3): exact name first; multi-word
         queries need a name/keyword hit, not description-only; an
         exact tool match caps the list to strongly related tools. */
      function rankMatches(items) {
        var tokens = query.split(' ').filter(Boolean);
        var scored = items.map(function (item) {
          var name = normalize(item.name);
          var keys = normalize([item.category, [].concat(item.keywords || []).join(' ')].join(' '));
          var desc = normalize(item.description || '');
          var score = 0, nameHits = 0;
          for (var i = 0; i < tokens.length; i++) {
            var token = tokens[i];
            if (name.indexOf(token) === 0) { score += 5; nameHits++; }
            else if (name.indexOf(token) !== -1) { score += 4; nameHits++; }
            else if (keys.indexOf(token) !== -1) score += 3;
            else if (desc.indexOf(token) !== -1) score += 2;
            else return null;
          }
          if (tokens.length > 1 && nameHits === 0) return null;
          if (name === query) score += 10;
          return { item: item, score: score, name: name };
        }).filter(Boolean).sort(function (a, b) {
          return b.score - a.score || a.item.name.localeCompare(b.item.name);
        });
        var exact = scored.filter(function (x) { return x.name === query; })[0];
        if (exact) {
          var tokens2 = query.split(' ').filter(Boolean);
          scored = scored.filter(function (x) {
            if (x === exact) return true;
            var words = x.name.split(/[^a-z0-9]+/);
            var allInName = tokens2.every(function (token) {
              return words.some(function (word) { return word.indexOf(token) === 0; });
            });
            var sameCat = x.item.category === exact.item.category &&
              tokens2.some(function (token) { return x.name.indexOf(token) !== -1; });
            return allInName || sameCat;
          }).slice(0, 6);
        }
        return scored.map(function (x) { return x.item; });
      }
      var toolMatches = rankMatches(publishedTools);
      var articleMatches = rankMatches(articles);

      var total = categoryMatches.length + toolMatches.length + articleMatches.length;
      if (statusEl) {
        statusEl.textContent = total === 0
          ? 'No results for “' + rawQuery.trim() + '”'
          : total + (total === 1 ? ' result for “' : ' results for “') + rawQuery.trim() + '”';
      }

      if (total === 0) {
        emptyResults(rawQuery.trim());
        return;
      }

      if (toolMatches.length) {
        addHeading('Live tools');
        toolMatches.slice(0, 6).forEach(function (tool) {
          resultsList.appendChild(toolResult(tool));
        });
      }
      if (articleMatches.length) {
        addHeading('Guides & articles');
        articleMatches.slice(0, 4).forEach(function (post) {
          resultsList.appendChild(articleResult(post));
        });
      }
      if (categoryMatches.length) {
        addHeading('Categories');
        categoryMatches.slice(0, 10).forEach(function (item) {
          resultsList.appendChild(categoryResult(item));
        });
      }
    }

    function openSearch(query) {
      if (!search) return;
      searchReturnFocus = document.activeElement;
      search.hidden = false;
      document.body.classList.add('overlay-open');
      if (searchInput) {
        searchInput.value = query || '';
        if (statusEl && !window.LETITEDIT_SEARCH) statusEl.textContent = 'Loading search…';
        loadSearchIndex().then(function () {
          if (!search.hidden) runSearch(searchInput.value);
        }).catch(function () {
          if (statusEl) statusEl.textContent = 'Search could not load. Browse the live categories instead.';
        });
        if (window.LETITEDIT_SEARCH) runSearch(searchInput.value);
        searchInput.focus();
        if (searchInput.value) searchInput.select();
      }
    }

    function closeSearch() {
      if (!search || search.hidden) return;
      search.hidden = true;
      unlockBody();
      if (searchReturnFocus && document.contains(searchReturnFocus)) searchReturnFocus.focus();
      searchReturnFocus = null;
    }

    document.querySelectorAll('[data-search-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        closeMenu();
        openSearch('');
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        runSearch(searchInput.value);
      });
      searchInput.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown') {
          var firstResult = resultsList ? resultsList.querySelector('a[href], button') : null;
          if (firstResult) {
            event.preventDefault();
            firstResult.focus();
          }
        }
      });
    }

    document.querySelectorAll('[data-search-form]').forEach(function (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var input = form.querySelector('input[type="search"]');
        var value = input ? input.value : '';
        if (search && search.hidden) openSearch(value);
        else runSearch(value);
      });
    });

    if (search) {
      search.addEventListener('click', function (event) {
        if (event.target.closest('[data-search-close]')) closeSearch();
      });
    }

    /* ---------- Keyboard handling for overlays ---------- */
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (search && !search.hidden) {
          closeSearch();
          return;
        }
        if ((menu && !menu.hidden) || inlineNavOpen()) closeMenu();
        return;
      }
      if (event.key !== 'Tab') return;
      if (search && !search.hidden) trapFocus(search, event);
      else if (menu && !menu.hidden) trapFocus(menu, event);
      else if (inlineNavOpen()) trapFocus(inlineNav, event);
    });

    if (window.matchMedia) {
      var desktop = window.matchMedia('(min-width: 721px)');
      var onChange = function (event) { if (event.matches) closeMenu(); };
      if (desktop.addEventListener) desktop.addEventListener('change', onChange);
      else if (desktop.addListener) desktop.addListener(onChange);
    }

    /* ---------- Category directory filter ---------- */
    var directoryInput = document.querySelector('[data-directory-search]');
    if (directoryInput) {
      if (directoryInput.placeholder.indexOf('planned tools') !== -1) {
        directoryInput.placeholder = 'Filter categories';
      }
      var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-category]'));
      var groupSections = Array.prototype.slice.call(document.querySelectorAll('[data-category-group]'));
      var directoryStatus = document.querySelector('[data-directory-status]');
      var directoryEmpty = document.querySelector('[data-directory-empty]');
      var totalCategories = tiles.length;

      var applyDirectoryFilter = function () {
        var query = normalize(directoryInput.value);
        var shown = 0;
        tiles.forEach(function (tile) {
          var terms = normalize(tile.getAttribute('data-terms') || tile.textContent);
          var match = !query || matchesQuery(terms, query);
          tile.hidden = !match;
          if (match) shown += 1;
        });
        groupSections.forEach(function (section) {
          section.hidden = !section.querySelector('[data-category]:not([hidden])');
        });
        if (directoryStatus) {
          directoryStatus.textContent = query
            ? 'Showing ' + shown + ' of ' + totalCategories + ' live categories'
            : 'Showing all ' + totalCategories + ' live categories';
        }
        if (directoryEmpty) directoryEmpty.hidden = shown !== 0;
      };

      directoryInput.addEventListener('input', applyDirectoryFilter);
      var directoryForm = directoryInput.closest('form');
      if (directoryForm) {
        directoryForm.addEventListener('submit', function (event) {
          event.preventDefault();
          applyDirectoryFilter();
        });
      }
    }

    /* ---------- Planned-tool filter on category pages ---------- */
    document.querySelectorAll('[data-filter-input]').forEach(function (input) {
      var scope = input.closest('.info-card') || document;
      var items = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-item]'));
      var empty = scope.querySelector('[data-filter-empty]');
      input.addEventListener('input', function () {
        var query = normalize(input.value);
        var shown = 0;
        items.forEach(function (item) {
          var match = !query || matchesQuery(normalize(item.textContent), query);
          item.hidden = !match;
          if (match) shown += 1;
        });
        if (empty) empty.hidden = shown !== 0;
      });
    });
  });
})();

/* ---------- Growth-page analytics ----------
 * Pushes a GA4-ready event when a tracked link is clicked. GTM can map these
 * names to GA4 events without changing the pages. */
(function () {
  'use strict';
  document.addEventListener('click', function (event) {
    var node = event.target && event.target.closest ? event.target.closest('[data-track]') : null;
    if (!node) return;
    window.dataLayer = window.dataLayer || [];
    var payload = { event: node.getAttribute('data-track') };
    ['guide', 'tool', 'placement'].forEach(function (key) {
      var value = node.getAttribute('data-track-' + key);
      if (value) payload[key] = value;
    });
    window.dataLayer.push(payload);
  });
})();
