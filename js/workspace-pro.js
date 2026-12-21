/* LetItEdit professional workspace shell for every tool page.
   One consistent app toolbar + status bar on all 196 tools, but the
   actions and stats are relevant to the tool type: text tools get
   Paste/Copy, file tools get Download/Reset, games get Play/Reset,
   generators get Download/Reset. No dummy or irrelevant buttons.
   The bar is a sibling of #workspace so toolkits that re-render their
   app container can never wipe the shell. */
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
  /* Tool type drives which actions/stats are relevant. */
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
  function resetWorkspace() {
    workspace.querySelectorAll('textarea, input[type="text"], input[type="number"], input[type="url"], input[type="email"]')
      .forEach(function (node) { if (!node.readOnly) { node.value = ''; fireInput(node); } });
    workspace.querySelectorAll('input[type="file"]').forEach(function (node) { node.value = ''; fireInput(node); });
    var own = findButton(/^(reset|clear|start over)/i);
    if (own) own.click();
    showToast(title + ' reset');
  }

  /* ---- App toolbar (sibling of workspace: survives re-renders) ---- */
  var bar = el('div', 'pro-bar');
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', title + ' workspace actions');
  var titleWrap = el('span', 'pro-bar-title');
  titleWrap.appendChild(el('span', 'pro-bar-dot'));
  titleWrap.appendChild(el('span', 'pro-bar-name', title));
  bar.appendChild(titleWrap);
  if (cat) bar.appendChild(el('span', 'pro-bar-chip', cat.name));
  var actions = el('span', 'pro-bar-actions');
  function actionButton(label, primary, handler) {
    var b = el('button', 'pro-btn' + (primary ? ' pro-btn-primary' : ''), label);
    b.type = 'button';
    b.setAttribute('data-pro-action', label.toLowerCase().replace(/\s+/g, '-'));
    b.addEventListener('click', handler);
    actions.appendChild(b);
    return b;
  }
  var sampleBtn = findButton(/sample|example|demo/i);
  if (sampleBtn && TYPE === 'text') {
    actionButton('Sample', false, function () { sampleBtn.click(); showToast('Sample loaded — result updated'); });
  }
  if (TYPE === 'text' && mainTextInput() && navigator.clipboard && navigator.clipboard.readText) {
    actionButton('Paste', false, function () {
      navigator.clipboard.readText().then(function (text) {
        var input = mainTextInput();
        if (!input || !text) { showToast('Clipboard is empty'); return; }
        input.value = text; fireInput(input); input.focus();
        showToast('Pasted from clipboard');
      }).catch(function () { showToast('Paste blocked by browser — long-press the box and tap Paste'); });
    });
  }
  if (TYPE === 'text') {
    actionButton('Copy result', true, function () {
      var text = outputText();
      if (!text) { showToast('Nothing to copy yet — add input first'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { showToast('Result copied ✓'); },
          function () { showToast('Copy blocked by browser'); });
      }
    });
  }
  if (TYPE === 'file' || TYPE === 'form') {
    actionButton('Download', true, function () {
      var own = findButton(/download|export|save/i);
      if (!own) { showToast('Add your file or details first, then download'); return; }
      if (own.disabled) { showToast('Finish the steps in the workspace first'); return; }
      own.click();
    });
  }
  if (TYPE === 'play') {
    actionButton('Play', true, function () {
      var own = findButton(/spin|roll|flip|play|start|draw|pick/i);
      if (own && !own.disabled) { own.click(); workspace.scrollIntoView({ block: 'center' }); }
      else showToast('Use the big button in the workspace');
    });
  }
  if (TYPE !== 'test') actionButton('Reset', false, resetWorkspace);
  /* Full screen on every tool: native where supported (desktop/Android),
     expanded overlay fallback where it is not (iPhone Safari). */
  var fsBtn = actionButton('Full screen', false, function () {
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

  /* ---- Relevant status bar per tool type ---- */
  var stats = el('div', 'pro-stats');
  stats.setAttribute('aria-live', 'off');
  if (workspace.nextSibling) workspace.parentNode.insertBefore(stats, workspace.nextSibling);
  else workspace.parentNode.appendChild(stats);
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
      var fields = workspace.querySelectorAll('input:not([type="file"]), textarea, select');
      var filled = Array.prototype.filter.call(fields, function (n) { return String(n.value || '').trim(); }).length;
      var totalNode = workspace.querySelector('.bd-doc-total, [data-total]');
      var total = totalNode ? totalNode.textContent.trim() : '';
      var out = [['Fields', filled + ' of ' + fields.length + ' filled']];
      if (total) out.push(['Total', total]);
      out.push(['Privacy', 'On-device · no sign-up']);
      return out;
    }
    if (TYPE === 'play') {
      var entries = mainTextInput();
      var count = entries && entries.value.trim() ? entries.value.trim().split(/\n+/).length : 0;
      var winner = workspace.querySelector('[aria-live], .bd-big, .bd-output');
      var last = winner ? winner.textContent.trim().slice(0, 60) : '';
      var out2 = [];
      if (count) out2.push(['Entries', String(count)]);
      out2.push(['Result', last || 'Press Play']);
      out2.push(['Privacy', 'On-device']);
      return out2;
    }
    if (TYPE === 'count') {
      var display = workspace.querySelector('.bd-counter-display, .bd-big');
      return [['Count', display ? display.textContent.trim() : '0'],
        ['Privacy', 'On-device · no sign-up']];
    }
    return [['Status', 'Ready'], ['Privacy', 'On-device · no sign-up']];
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
    setTimeout(function () { statsQueued = false; renderStats(); }, 250);
  }
  workspace.addEventListener('input', queueStats);
  workspace.addEventListener('change', queueStats);
  new MutationObserver(queueStats).observe(workspace, { childList: true, subtree: true, characterData: true });
  renderStats();

  /* ---- Success feedback for existing copy/download actions ---- */
  workspace.addEventListener('click', function (event) {
    var btn = event.target.closest('button, a[download]');
    if (!btn) return;
    var label = (btn.textContent || '').trim();
    if (/download|export|save/i.test(label)) setTimeout(function () { showToast('Download started ✓'); }, 350);
    else if (/^copy/i.test(label)) setTimeout(function () { showToast('Copied ✓'); }, 350);
  });

  /* ---- Keyboard shortcuts (text tools) ---- */
  document.addEventListener('keydown', function (event) {
    var mod = event.ctrlKey || event.metaKey;
    if (mod && event.key === 'Enter') {
      var primary = workspace.querySelector(
        '.doc-btn-primary, .bd-btn-primary, .dt-btn-primary, .cr-btn-primary, .cmp-btn-primary');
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
