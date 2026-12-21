/* LetItEdit professional workspace shell for every tool page.
   Adds an app toolbar (only actions that really work on this page),
   a live stats bar, success toasts and keyboard shortcuts.
   No dummy buttons: Paste/Copy/Clear/Sample appear only when the
   workspace actually supports them. */
(function () {
  'use strict';
  var workspace = document.getElementById('workspace');
  if (!workspace) return;
  var brand = window.LETITEDIT_BRAND;
  var slug = (location.pathname.replace(/\/+$/, '').split('/').pop() || '');
  var tool = null, cat = null;
  if (brand) {
    tool = (brand.tools || []).filter(function (t) { return t.slug === slug; })[0] || null;
    if (tool) cat = (brand.categories || []).filter(function (c) { return c.id === tool.cat; })[0] || null;
  }
  var title = tool ? tool.name : (document.querySelector('h1') || {}).textContent || 'Workspace';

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

  function mainTextInput() {
    return workspace.querySelector('textarea:not([readonly])');
  }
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

  /* ---- App toolbar ---- */
  var bar = el('div', 'pro-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', title + ' workspace actions');
  var titleWrap = el('span', 'pro-bar-title');
  titleWrap.appendChild(el('span', 'pro-bar-dot'));
  titleWrap.appendChild(el('span', null, title));
  bar.appendChild(titleWrap);
  if (cat) bar.appendChild(el('span', 'pro-bar-chip', cat.name));
  var actions = el('span', 'pro-bar-actions');

  function actionButton(label, primary, handler) {
    var b = el('button', 'pro-btn' + (primary ? ' pro-btn-primary' : ''), label);
    b.type = 'button';
    b.addEventListener('click', handler);
    actions.appendChild(b);
    return b;
  }
  var sampleBtn = Array.prototype.filter.call(
    workspace.querySelectorAll('button'),
    function (b) { return /sample|example|demo/i.test(b.textContent); })[0];
  if (sampleBtn) {
    actionButton('Sample', false, function () { sampleBtn.click(); showToast('Sample loaded — result updated'); });
  }
  if (mainTextInput() && navigator.clipboard && navigator.clipboard.readText) {
    actionButton('Paste', false, function () {
      navigator.clipboard.readText().then(function (text) {
        var input = mainTextInput();
        if (!input || !text) { showToast('Clipboard is empty'); return; }
        input.value = text; fireInput(input); input.focus();
        showToast('Pasted from clipboard');
      }).catch(function () { showToast('Paste blocked by browser — long-press the box and tap Paste'); });
    });
  }
  actionButton('Copy result', true, function () {
    var text = outputText();
    if (!text) { showToast('Nothing to copy yet — add input first'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast('Result copied ✓'); },
        function () { showToast('Copy blocked by browser'); });
    }
  });
  if (workspace.querySelector('textarea, input[type="text"], input[type="number"]')) {
    actionButton('Clear', false, function () {
      workspace.querySelectorAll('textarea, input[type="text"], input[type="number"], input[type="url"]')
        .forEach(function (node) { if (!node.readOnly) { node.value = ''; fireInput(node); } });
      showToast('Workspace cleared');
      var input = mainTextInput();
      if (input) input.focus();
    });
  }
  if (document.documentElement.requestFullscreen) {
    actionButton('Full screen', false, function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (workspace.requestFullscreen) workspace.requestFullscreen().catch(function () {});
    });
  }
  bar.appendChild(actions);
  workspace.insertBefore(bar, workspace.firstChild);

  /* ---- Live stats bar ---- */
  var stats = el('div', 'pro-stats');
  stats.setAttribute('aria-live', 'off');
  workspace.appendChild(stats);
  function renderStats() {
    var input = mainTextInput();
    var text = input ? input.value : '';
    var words = text.trim() ? text.trim().split(/\s+/).length : 0;
    var lines = text ? text.split('\n').length : 0;
    var result = outputText();
    stats.innerHTML = '';
    [['Input', text.length + ' chars'], ['Words', String(words)], ['Lines', String(lines)],
     ['Result', result ? result.length + ' chars' : '—'],
     ['Privacy', 'On-device · no sign-up']].forEach(function (pair) {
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
    setTimeout(function () { statsQueued = false; renderStats(); }, 250);
  }
  workspace.addEventListener('input', queueStats);
  new MutationObserver(queueStats).observe(workspace, { childList: true, subtree: true, characterData: true });
  renderStats();

  /* ---- Success feedback for existing copy/download actions ---- */
  workspace.addEventListener('click', function (event) {
    var btn = event.target.closest('button, a[download]');
    if (!btn || btn.closest('.pro-bar')) return;
    var label = (btn.textContent || '').trim();
    if (/download|export|save/i.test(label)) setTimeout(function () { showToast('Download started ✓'); }, 350);
    else if (/^copy/i.test(label)) setTimeout(function () { showToast('Copied ✓'); }, 350);
  });

  /* ---- Keyboard shortcuts ---- */
  document.addEventListener('keydown', function (event) {
    var mod = event.ctrlKey || event.metaKey;
    if (mod && event.key === 'Enter') {
      var primary = workspace.querySelector(
        '.doc-btn-primary, .bd-btn-primary, .dt-btn-primary, .cr-btn-primary, .cmp-btn-primary');
      if (primary && !primary.disabled) { event.preventDefault(); primary.click(); }
    } else if (mod && event.shiftKey && event.key.toLowerCase() === 'c') {
      var text = outputText();
      if (text && navigator.clipboard) {
        event.preventDefault();
        navigator.clipboard.writeText(text).then(function () { showToast('Result copied ✓'); });
      }
    }
  });
})();
