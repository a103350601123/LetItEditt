/* LetItEdit professional workspace shell for every tool page.
   ONE toolbar per tool (round 3): the shell bar above #workspace owns
   Sample / Paste / Open file / Copy / Download / Reset / Full screen.
   Inner toolkit buttons with those actions are merged into it (hidden
   in place, delegated on click, so their own logic still runs);
   download/copy format variants become extra shell buttons; unique
   top actions (Generate, Add item…) move up into the same bar.
   The bar is a sibling of #workspace so toolkit re-renders can never
   wipe it; a MutationObserver re-merges after any re-render. */
(function () {
  'use strict';
  var workspace = document.getElementById('workspace');
  if (!workspace || document.querySelector('.pro-bar')) return;
  var brand = window.LETITEDIT_BRAND;
  var slug = (location.pathname.replace(/\/+$/, '').split('/').pop() || '');
  var tool = null, cat = null;
  if (brand) {
    tool = (brand.tools || []).filter(function (t) { return t.slug === slug; })[0] || null;
    if (tool) cat = (brand.categories || []).filter(function (c) { return c.id === tool.cat; })[0] || null;
  }
  var title = tool ? tool.name : ((document.querySelector('h1') || {}).textContent || 'Workspace').trim();
  var catId = cat ? cat.id : '';
  var TYPE = {
    text: 'text', developer: 'text', social: 'text', seo: 'text', utility: 'text',
    image: 'file', video: 'file', pdf: 'file',
    generators: 'form', counters: 'count', games: 'play', device: 'test'
  }[catId] || 'text';
  document.body.setAttribute('data-pro-type', TYPE);
  if (catId) document.body.setAttribute('data-cat', catId);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var toast = el('div', 'pro-toast');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  var toastTimer = null;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }
  function mainTextInput() { return workspace.querySelector('textarea:not([readonly])'); }
  function outputText() {
    var out = workspace.querySelector(
      'textarea[readonly], .dt-output textarea, [data-output], .bd-big, .bd-output, .util-result, .cr-stats, .doc-results');
    if (!out) return '';
    return ('value' in out ? out.value : out.textContent || '').trim();
  }
  function fireInput(node) {
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function findButton(pattern) {
    return Array.prototype.filter.call(workspace.querySelectorAll('button, a[download]'),
      function (b) { return pattern.test((b.textContent || '').trim()); })[0] || null;
  }

  /* ---- Inner-action classification (the merge) ---- */
  function labelOf(node) {
    return (node.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function classify(node) {
    var label = labelOf(node);
    if (node.classList && node.classList.contains('dt-file')) return 'open';
    if (/^(sample|example|demo|load sample|try (a )?sample)\b/i.test(label)) return 'sample';
    if (/^paste$/i.test(label)) return 'paste';
    if (/^open file$/i.test(label)) return 'open';
    if (/^copy\b/i.test(label)) return 'copy';
    if (/^(download|export|save)\b/i.test(label)) return 'download';
    if (/^(clear|reset|start over|clear all data)$/i.test(label)) return 'clear';
    return null;
  }
  /* Only toolkit action buttons merge; flagship editor internals
     (canvas tools, timeline, export panels) are the tool itself. */
  function innerActionNodes() {
    return Array.prototype.filter.call(
      workspace.querySelectorAll('button, label.dt-file, a[download]'),
      function (node) {
        if (node.hasAttribute('data-pro-moved')) return false;
        if (node.closest('.editor-section, .se-section, .sr-section, .vtr-section, .cmp-panel, .hw-preview-toolbar')) return false;
        var cls = node.className || '';
        return /(^|\s)(dt-btn|bd-btn|cr-btn|doc-btn|util-btn|dt-file)(\s|$)/.test(cls) ||
          !!node.closest('.dt-toolbar, .bd-toolbar, .cr-toolbar, .doc-toolbar');
      });
  }
  var merged = { sample: null, paste: null, copy: null, download: null, open: null, clear: null, extras: [] };

  function resetWorkspace() {
    if (merged.clear) { merged.clear.click(); showToast(title + ' reset'); return; }
    workspace.querySelectorAll('textarea, input[type="text"], input[type="number"], input[type="url"], input[type="email"]')
      .forEach(function (node) { if (!node.readOnly) { node.value = ''; fireInput(node); } });
    workspace.querySelectorAll('input[type="file"]').forEach(function (node) { node.value = ''; fireInput(node); });
    showToast(title + ' reset');
  }

  /* ---- The one toolbar (sibling of workspace) ---- */
  var bar = el('div', 'pro-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', title + ' workspace actions');
  var titleWrap = el('span', 'pro-bar-title');
  titleWrap.appendChild(el('span', 'pro-bar-dot'));
  titleWrap.appendChild(el('span', 'pro-bar-name', title));
  bar.appendChild(titleWrap);
  if (cat) bar.appendChild(el('span', 'pro-bar-chip', cat.name));
  var actions = el('span', 'pro-bar-actions');
  var outer = {};
  function actionButton(key, label, primary, handler) {
    var b = el('button', 'pro-btn' + (primary ? ' pro-btn-primary' : ''), label);
    b.type = 'button';
    b.setAttribute('data-pro-action', key);
    b.addEventListener('click', handler);
    actions.appendChild(b);
    outer[key] = b;
    return b;
  }
  actionButton('sample', 'Sample', false, function () {
    if (merged.sample) { merged.sample.click(); showToast('Sample loaded — result updated'); }
  });
  actionButton('paste', 'Paste', false, function () {
    if (!navigator.clipboard || !navigator.clipboard.readText) return;
    navigator.clipboard.readText().then(function (text) {
      var input = mainTextInput();
      if (!input || !text) { showToast('Clipboard is empty'); return; }
      input.value = text; fireInput(input); input.focus();
      showToast('Pasted from clipboard');
    }).catch(function () { showToast('Paste blocked by browser — long-press the box and tap Paste'); });
  });
  actionButton('open', 'Open file', false, function () {
    if (merged.open) merged.open.click();
  });
  actionButton('copy', 'Copy result', true, function () {
    if (merged.copy) { merged.copy.click(); return; }
    var text = outputText();
    if (!text) { showToast('Nothing to copy yet — add input first'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast('Result copied ✓'); },
        function () { showToast('Copy blocked by browser'); });
    }
  });
  actionButton('download', 'Download', true, function () {
    var own = merged.download || findButton(/^(download|export|save)\b/i);
    if (!own) { showToast('Add your file or details first, then download'); return; }
    if (own.disabled) { showToast('Finish the steps in the workspace first'); return; }
    own.click();
  });
  var extrasWrap = el('span', 'pro-bar-extras');
  actions.appendChild(extrasWrap);
  actionButton('reset', 'Reset', false, resetWorkspace);
  var fsBtn = actionButton('full-screen', 'Full screen', false, function () {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (workspace.classList.contains('pro-expanded')) {
      workspace.classList.remove('pro-expanded');
      document.body.classList.remove('pro-expanded-lock');
      fsBtn.textContent = 'Full screen';
      return;
    }
    if (workspace.requestFullscreen) {
      workspace.requestFullscreen().catch(function () { expandFallback(); });
    } else expandFallback();
    function expandFallback() {
      workspace.classList.add('pro-expanded');
      document.body.classList.add('pro-expanded-lock');
      fsBtn.textContent = 'Exit full screen';
      workspace.scrollTop = 0;
    }
  });
  document.addEventListener('fullscreenchange', function () {
    fsBtn.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  });
  bar.appendChild(actions);
  workspace.parentNode.insertBefore(bar, workspace);

  /* Merge inner duplicates into the shell bar; move unique top actions
     (Generate, Add item, extraAction…) up into it. Counters/games/device
     keep their in-stage controls (minus/start/spin) where they belong,
     and their own Reset stays visible instead of a shell duplicate. */
  var extrasSignature = '';
  var merging = false;
  function mergeInner() {
    if (merging) return;
    merging = true;
    try {
      var next = { sample: null, paste: null, copy: null, download: null, open: null, clear: null, extras: [] };
      var keepInnerClear = TYPE === 'count' || TYPE === 'play' || TYPE === 'test';
      innerActionNodes().forEach(function (node) {
        var kind = classify(node);
        if (!kind) return;
        if (kind === 'clear' && keepInnerClear) { next.clear = next.clear || node; return; }
        if (!next[kind]) next[kind] = node;
        else if (kind === 'copy' || kind === 'download') next.extras.push(node);
        if (!node.hasAttribute('data-pro-merged')) {
          node.setAttribute('data-pro-merged', kind);
          node.setAttribute('aria-hidden', 'true');
          node.tabIndex = -1;
          node.style.display = 'none';
        }
      });
      merged = next;
      /* Unique actions from shared toolkit toolbars join the one bar. */
      if (!keepInnerClear) {
        workspace.querySelectorAll('.dt-toolbar button, .bd-toolbar button').forEach(function (node) {
          if (classify(node) || node.hasAttribute('data-pro-moved')) return;
          var label = labelOf(node);
          var stale = actions.querySelector('[data-pro-moved][data-pro-label="' + label.replace(/"/g, '') + '"]');
          if (stale && stale !== node) stale.remove();
          node.setAttribute('data-pro-moved', '1');
          node.setAttribute('data-pro-label', label);
          node.classList.add('pro-btn');
          if (/btn-primary/.test(node.className)) node.classList.add('pro-btn-primary');
          actions.insertBefore(node, actions.firstChild);
        });
      }
      /* Hide toolkit toolbars left empty by the merge. */
      workspace.querySelectorAll('.dt-toolbar, .bd-toolbar, .cr-toolbar').forEach(function (tb) {
        var visible = Array.prototype.some.call(tb.children, function (child) {
          return child.style.display !== 'none' &&
            !/toolbar-spacer/.test(child.className || '') &&
            labelOf(child) !== '';
        });
        tb.style.display = visible ? '' : 'none';
      });
      /* Format variants (Download JPG, Copy HTML snippet…) as extras. */
      var signature = merged.extras.map(labelOf).join('|');
      if (signature !== extrasSignature) {
        extrasSignature = signature;
        extrasWrap.innerHTML = '';
        merged.extras.forEach(function (node) {
          var b = el('button', 'pro-btn', labelOf(node));
          b.type = 'button';
          b.setAttribute('data-pro-action', 'extra');
          b.addEventListener('click', function () { node.click(); });
          extrasWrap.appendChild(b);
        });
      }
      outer.sample.style.display = merged.sample ? '' : 'none';
      outer.paste.style.display =
        TYPE === 'text' && mainTextInput() && navigator.clipboard && navigator.clipboard.readText ? '' : 'none';
      outer.open.style.display = merged.open ? '' : 'none';
      outer.copy.style.display = merged.copy || TYPE === 'text' ? '' : 'none';
      outer.download.style.display =
        merged.download || TYPE === 'file' || TYPE === 'form' ? '' : 'none';
      outer.reset.style.display = keepInnerClear ? 'none' : '';
    } finally {
      merging = false;
    }
  }

  /* ---- Relevant, live status bar per tool type ---- */
  var stats = el('div', 'pro-stats');
  stats.setAttribute('aria-live', 'off');
  if (workspace.nextSibling) workspace.parentNode.insertBefore(stats, workspace.nextSibling);
  else workspace.parentNode.appendChild(stats);
  var plays = 0;
  var lastWinner = '';
  /* Capture phase: the wheel's own handler disables + relabels its
     button ("Spinning…") before a bubbling listener would run, so a
     bubble-phase count saw btn.disabled and never incremented. */
  workspace.addEventListener('click', function (event) {
    var btn = event.target.closest('button');
    if (!btn || btn.disabled) return;
    if (TYPE === 'play' && /^(spin|roll|flip|draw|pick|play|start)\b/i.test(labelOf(btn))) {
      plays++;
      queueStats();
    }
  }, true);
  function bigText() {
    var big = workspace.querySelector('.bd-big');
    return big ? big.textContent.trim() : '';
  }
  function pairs() {
    if (TYPE === 'text') {
      var input = mainTextInput();
      var text = input ? input.value : '';
      var result = outputText();
      return [['Input', text.length + ' chars'],
        ['Words', String(text.trim() ? text.trim().split(/\s+/).length : 0)],
        ['Result', result ? result.length + ' chars' : '—'],
        ['Privacy', 'On-device · no sign-up']];
    }
    if (TYPE === 'file') {
      var files = [];
      workspace.querySelectorAll('input[type="file"]').forEach(function (n) {
        if (n.files) for (var i = 0; i < n.files.length; i++) files.push(n.files[i]);
      });
      var size = files.reduce(function (a, f) { return a + f.size; }, 0);
      return [['Files', files.length ? files.length + ' selected' : 'None yet'],
        ['Size', files.length ? (size / 1048576).toFixed(2) + ' MB' : '—'],
        ['Privacy', 'On-device · no upload']];
    }
    if (TYPE === 'form') {
      var fields = workspace.querySelectorAll('input:not([type="file"]):not([type="hidden"]), textarea, select');
      var filled = Array.prototype.filter.call(fields, function (n) { return String(n.value || '').trim(); }).length;
      var out = [['Fields', filled + ' of ' + fields.length + ' filled']];
      var itemRows = workspace.querySelectorAll('.bd-item-row').length;
      if (itemRows) out.push(['Items', String(itemRows)]);
      /* Grand total only — never the subtotal line, never stale: the
         preview re-renders on every edit and this bar follows it. */
      var grand = workspace.querySelector('.bd-doc-grand, [data-grand-total]');
      if (grand) out.push(['Total due', grand.textContent.trim().replace(/^Total:\s*/i, '')]);
      var listCount = workspace.querySelectorAll('.bd-list li').length;
      if (listCount) out.push(['Results', String(listCount)]);
      out.push(['Privacy', 'On-device · no sign-up']);
      return out;
    }
    if (TYPE === 'play') {
      var entries = mainTextInput();
      var count = entries && entries.value.trim()
        ? entries.value.trim().split(/\n+/).filter(function (s) { return s.trim(); }).length : 0;
      var big = bigText();
      var winnerMatch = big.match(/Winner:\s*(.+)/i);
      if (winnerMatch) lastWinner = winnerMatch[1].trim();
      var spinning = !!workspace.querySelector('.bd-spinning, [aria-busy="true"]');
      if (slug === 'spin-the-wheel') {
        return [['Entries', String(count)],
          ['Spins', String(plays)],
          ['Last winner', spinning ? 'Spinning…' : (lastWinner || 'Not spun yet')],
          ['Privacy', 'On-device']];
      }
      var out2 = [];
      if (count) out2.push(['Entries', String(count)]);
      out2.push(['Plays', String(plays)]);
      out2.push(['Result', spinning ? 'Working…' : (big.slice(0, 60) || 'Press the big button')]);
      out2.push(['Privacy', 'On-device']);
      return out2;
    }
    if (TYPE === 'count') {
      var display = workspace.querySelector('.bd-counter-display');
      if (display) {
        var out3 = [['Count', display.textContent.trim()]];
        var hint = workspace.querySelector('.bd-hint');
        var progress = hint && hint.textContent.match(/(\d+ of \d+[^·]*)/);
        if (progress) out3.push(['Progress', progress[1].trim()]);
        out3.push(['Privacy', 'On-device · no sign-up']);
        return out3;
      }
      /* Digit / birth-year / lucky-number: result, not a fake count. */
      return [['Result', bigText().slice(0, 60) || '—'],
        ['Privacy', 'On-device · no sign-up']];
    }
    /* Device testers: live readout, not a generic "Ready". */
    var pressed = workspace.querySelectorAll('.bd-key.active, .bd-key.pressed').length;
    var readout = bigText() || (workspace.querySelector('.bd-output') || {}).textContent || '';
    var out4 = [];
    if (pressed) out4.push(['Keys pressed', String(pressed)]);
    out4.push(['Status', readout.trim().slice(0, 60) || 'Ready — interact with the tester']);
    out4.push(['Privacy', 'On-device · no sign-up']);
    return out4;
  }
  function renderStats() {
    stats.innerHTML = '';
    pairs().forEach(function (pair) {
      var span = el('span');
      span.appendChild(el('strong', null, pair[0] + ': '));
      span.appendChild(document.createTextNode(pair[1]));
      stats.appendChild(span);
    });
  }
  var statsQueued = false;
  function queueStats() {
    if (statsQueued) return;
    statsQueued = true;
    setTimeout(function () { statsQueued = false; renderStats(); }, 60);
  }
  workspace.addEventListener('input', queueStats);
  workspace.addEventListener('change', queueStats);
  var mergeQueued = false;
  new MutationObserver(function () {
    queueStats();
    if (mergeQueued) return;
    mergeQueued = true;
    setTimeout(function () { mergeQueued = false; mergeInner(); }, 50);
  }).observe(workspace, { childList: true, subtree: true, characterData: true });
  mergeInner();
  renderStats();

  /* ---- Success feedback for copy/download actions ---- */
  workspace.addEventListener('click', function (event) {
    var btn = event.target.closest('button, a[download]');
    if (!btn) return;
    var label = labelOf(btn);
    if (/^(download|export|save)\b/i.test(label)) setTimeout(function () { showToast('Download started ✓'); }, 350);
    else if (/^copy\b/i.test(label)) setTimeout(function () { showToast('Copied ✓'); }, 350);
  });
  bar.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-pro-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-pro-action');
    if (action === 'download' || action === 'extra') setTimeout(function () { showToast('Download started ✓'); }, 350);
    if (action === 'copy') setTimeout(function () { showToast('Copied ✓'); }, 350);
  });

  /* ---- Keyboard shortcuts (text tools) ---- */
  document.addEventListener('keydown', function (event) {
    var mod = event.ctrlKey || event.metaKey;
    if (mod && event.key === 'Enter') {
      var primary = actions.querySelector('.pro-btn-primary:not([data-pro-action])') ||
        workspace.querySelector('.doc-btn-primary, .bd-btn-primary, .dt-btn-primary, .cr-btn-primary, .cmp-btn-primary');
      if (primary && !primary.disabled) { event.preventDefault(); primary.click(); }
    } else if (mod && event.shiftKey && event.key.toLowerCase() === 'c' && TYPE === 'text') {
      var text = outputText();
      if (text && navigator.clipboard) {
        event.preventDefault();
        navigator.clipboard.writeText(text).then(function () { showToast('Result copied ✓'); });
      }
    } else if (event.key === 'Escape' && workspace.classList.contains('pro-expanded')) {
      workspace.classList.remove('pro-expanded');
      document.body.classList.remove('pro-expanded-lock');
      fsBtn.textContent = 'Full screen';
    }
  });
})();
