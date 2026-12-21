/* LetItEdit Batch E workspace UI. Original implementation, local-only
   except tools that say otherwise (YouTube lookup, IP detector, speech). */
(function () {
  'use strict';
  var host = document.getElementById('batche-tool-app');
  if (!host) return;
  var slug = host.getAttribute('data-batche-tool');
  var C = window.LETITEDIT_BATCHE;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function field(label, input) { var w = el('label', 'bd-field'); w.appendChild(el('span', 'bd-label', label)); w.appendChild(input); return w; }
  function input(type, value, attrs) { var i = el('input', 'bd-input'); i.type = type || 'text'; if (value != null) i.value = value; if (attrs) Object.keys(attrs).forEach(function (k) { i.setAttribute(k, attrs[k]); }); return i; }
  function textarea(value, rows) { var t = el('textarea', 'bd-input bd-area'); t.rows = rows || 7; t.value = value || ''; return t; }
  function select(options, value) { var s = el('select', 'bd-input'); options.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.appendChild(op); }); return s; }
  function btn(label, cls) { var b = el('button', 'bd-btn ' + (cls || ''), label); b.type = 'button'; return b; }
  function grid(children) { var g = el('div', 'bd-grid'); children.forEach(function (c) { if (c) g.appendChild(c); }); return g; }
  function hint(t) { return el('p', 'bd-hint', t); }
  function copyBtn(getText, label) { var b = btn(label || 'Copy result'); b.addEventListener('click', function () { var t = getText(); if (!t) return; navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = label || 'Copy result'; }, 1600); }); }); return b; }
  function download(name, blob) { var a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
  function downloadBtn(label, get) { var b = btn(label); b.addEventListener('click', function () { var r = get(); if (r) download(r.name, r.blob); }); return b; }
  function textBlob(t, type) { return new Blob([t], { type: type || 'text/plain;charset=utf-8' }); }
  function toolbar(buttons) { var t = el('div', 'bd-toolbar'); buttons.forEach(function (b) { t.appendChild(b); }); return t; }
  function errBox() { var e = el('p', 'bd-error'); e.hidden = true; e.setAttribute('role', 'alert'); return e; }
  function showErr(box, err) { box.textContent = err ? err.message : ''; box.hidden = !err; }

  /* generic text-in / text-out */
  function textTool(cfg) {
    var inp = textarea(cfg.sample || '', 8);
    inp.setAttribute('aria-label', 'Input text');
    var out = textarea('', 8); out.readOnly = true; out.setAttribute('aria-label', 'Result');
    var stats = hint('');
    var controls = cfg.controls ? cfg.controls() : { nodes: [], values: function () { return {}; } };
    function run() {
      try {
        var r = cfg.transform(inp.value, controls.values());
        out.value = Array.isArray(r) ? r.join('\n\n--- part ---\n\n') : r;
        stats.textContent = inp.value.length + ' characters in · ' + out.value.length + ' characters out';
      } catch (e) { out.value = 'Error: ' + e.message; }
    }
    inp.addEventListener('input', run);
    controls.nodes.forEach(function (n) { n.addEventListener('input', run); n.addEventListener('change', run); });
    host.append(field(cfg.inputLabel || 'Your text', inp));
    if (controls.nodes.length) host.append(grid(controls.nodes));
    host.append(field('Result', out), stats, toolbar([
      copyBtn(function () { return out.value; }),
      downloadBtn('Download .txt', function () { return { name: slug + '.txt', blob: textBlob(out.value) }; }),
      btn('Sample', '').addEventListener ? sampleBtn() : null,
      clearBtn()
    ]));
    function sampleBtn() { var b = btn('Load sample'); b.addEventListener('click', function () { inp.value = cfg.sample || ''; run(); }); return b; }
    function clearBtn() { var b = btn('Clear'); b.addEventListener('click', function () { inp.value = ''; run(); }); return b; }
    if (cfg.note) host.append(hint(cfg.note));
    run();
  }
  function numControl(label, value, min, max) {
    var i = input('number', value, { min: min, max: max });
    i._field = field(label, i);
    return i;
  }
  function textControl(label, value, ph) {
    var i = input('text', value || '', { placeholder: ph || '' });
    i._field = field(label, i);
    return i;
  }
  function selectControl(label, options, value) {
    var s = select(options, value);
    s._field = field(label, s);
    return s;
  }
  function checkControl(label, checked) {
    var i = input('checkbox'); i.checked = checked !== false;
    var w = el('label', 'bd-check'); w.append(i, el('span', null, label));
    i._field = w;
    return i;
  }
  function wrapControls(list) {
    return { nodes: list.map(function (c) { return c._field; }), list: list, values: function () { return list; } };
  }

  var inits = {};

  /* ---------- text tools ---------- */
  inits['redact-text-online'] = function () {
    var words, emails, phones, numbers;
    textTool({
      sample: 'Contact John at john.doe@example.com or +92 300 1234567. His CNIC is 35202-1234567-1 and password is hunter2.',
      controls: function () {
        words = textControl('Words to redact (comma separated)', 'password, hunter2');
        emails = checkControl('Redact emails'); phones = checkControl('Redact phone numbers'); numbers = checkControl('Redact all numbers', false);
        return wrapControls([words, emails, phones, numbers]);
      },
      transform: function (t) {
        return C.redactText(t, { emails: emails.checked, phones: phones.checked, numbers: numbers.checked, words: words.value.split(',').map(function (s) { return s.trim(); }) });
      }
    });
  };
  inits['bionic-reading-converter'] = function () {
    var preview = el('div', 'bd-output');
    textTool({
      sample: 'Bionic reading bolds the first part of each word so your eyes glide faster across the page.',
      transform: function (t) {
        var md = C.bionicReading(t);
        preview.innerHTML = '';
        md.split(/(\*\*[^*]+\*\*)/g).forEach(function (part) {
          if (part.startsWith('**')) preview.appendChild(el('strong', null, part.slice(2, -2)));
          else preview.appendChild(document.createTextNode(part));
        });
        return md;
      }
    });
    host.append(field('Reading preview', preview));
  };
  inits['find-adjectives'] = function () {
    textTool({
      sample: 'The beautiful old house stood beside a quiet, green garden under the bright morning sky.',
      transform: function (t) {
        var found = C.findAdjectives(t);
        return found.length ? 'Adjectives found (' + found.length + '):\n' + found.join(', ') : 'No adjectives found. Try a more descriptive sentence.';
      }
    });
  };
  inits['rich-text-to-markdown'] = function () {
    textTool({
      inputLabel: 'Paste rich text HTML',
      sample: '<h1>My Title</h1><p>This is <strong>bold</strong> and <em>italic</em> with a <a href="https://letitedit.com">link</a>.</p><ul><li>First</li><li>Second</li></ul>',
      transform: function (t) { return C.richTextToMarkdown(t); },
      note: 'Tip: copy from a web page, then use “Paste” in a rich editor first if your clipboard gives plain text; pasting HTML source works directly here.'
    });
  };
  inits['split-text-online'] = function () {
    var mode, size;
    textTool({
      sample: 'One two three four five six seven eight nine ten eleven twelve.',
      controls: function () {
        mode = selectControl('Split by', [['chars', 'Characters per part'], ['words', 'Words per part'], ['lines', 'Lines']], 'words');
        size = numControl('Part size', 4, 1, 100000);
        return wrapControls([mode, size]);
      },
      transform: function (t) { return C.splitText(t, { mode: mode.value, size: +size.value }); }
    });
  };
  inits['word-wrap-online'] = function () {
    var width;
    textTool({
      sample: 'Word wrap breaks long lines at a fixed width so plain-text emails and code comments stay readable on every screen.',
      controls: function () { width = numControl('Line width (characters)', 40, 10, 200); return wrapControls([width]); },
      transform: function (t) { return C.wordWrap(t, +width.value); }
    });
  };
  inits['straight-to-curly-quotes'] = function () {
    textTool({ sample: '"Hello," she said. "It\'s a beautiful day -- don\'t you think..."', transform: function (t) { return C.curlyQuotes(t); } });
  };
  inits['text-to-list-converter'] = function () {
    var style;
    textTool({
      sample: 'Apples\nBananas\nMilk\nEggs',
      controls: function () { style = selectControl('List style', [['bullet', 'Bullet list'], ['number', 'Numbered list'], ['check', 'Checklist'], ['html', 'HTML list'], ['comma', 'Comma separated']], 'bullet'); return wrapControls([style]); },
      transform: function (t) { return C.textToList(t, style.value); }
    });
  };
  inits['add-prefix-or-suffix'] = function () {
    var pre, suf, skip;
    textTool({
      sample: 'apple\nbanana\ncherry',
      controls: function () { pre = textControl('Prefix', '- '); suf = textControl('Suffix', ''); skip = checkControl('Skip empty lines'); return wrapControls([pre, suf, skip]); },
      transform: function (t) { return C.prefixSuffix(t, pre.value, suf.value, skip.checked); }
    });
  };
  inits['prefix-suffix-generator'] = function () {
    var kind, pre, suf;
    textTool({
      sample: 'Chapter one\nChapter two\nChapter three',
      controls: function () {
        kind = selectControl('Sequence', [['number', 'Numbers 1, 2, 3'], ['letter', 'Letters a, b, c'], ['custom', 'Custom text only']], 'number');
        pre = textControl('Prefix text', ''); suf = textControl('Suffix text', '. ');
        return wrapControls([kind, pre, suf]);
      },
      transform: function (t) {
        return t.split('\n').map(function (l, i) {
          var seq = kind.value === 'number' ? String(i + 1) : kind.value === 'letter' ? String.fromCharCode(97 + (i % 26)) : '';
          return pre.value + seq + suf.value + l;
        }).join('\n');
      }
    });
  };
  inits['text-filter-online'] = function () {
    var contains, excludes, starts, minLen;
    textTool({
      sample: 'apple pie recipe\nbanana bread\napple juice\norange cake',
      controls: function () {
        contains = textControl('Keep lines containing', 'apple');
        excludes = textControl('Remove lines containing', '');
        starts = textControl('Starts with', '');
        minLen = numControl('Minimum length', 0, 0, 500);
        return wrapControls([contains, excludes, starts, minLen]);
      },
      transform: function (t) { return C.textFilter(t, { contains: contains.value, excludes: excludes.value, startsWith: starts.value, minLength: +minLen.value }); }
    });
  };
  inits['bank-statement-converter'] = function () {
    var inp = textarea('Date,Description,Credit,Debit\n2026-12-01,Salary,150000,\n2026-12-03,Groceries,,8500\n2026-12-05,Electricity bill,,6200', 8);
    var out = el('div', 'bd-output'); var err = errBox(); var last = null;
    function run() {
      try {
        showErr(err, null);
        last = C.bankStatement(inp.value);
        out.innerHTML = '';
        var table = el('table', 'bd-table');
        var head = el('tr'); last.headers.forEach(function (h) { head.appendChild(el('th', null, h)); }); table.appendChild(head);
        last.rows.slice(0, 100).forEach(function (r) { var tr = el('tr'); r.forEach(function (c) { tr.appendChild(el('td', null, c)); }); table.appendChild(tr); });
        out.append(table, hint(last.rows.length + ' transactions · Total in: ' + last.totalIn.toLocaleString() + ' · Total out: ' + last.totalOut.toLocaleString()));
      } catch (e) { showErr(err, e); }
    }
    inp.addEventListener('input', run);
    var file = input('file', null, { accept: '.csv,.txt' });
    file.addEventListener('change', function () { if (file.files[0]) file.files[0].text().then(function (t) { inp.value = t; run(); }); });
    host.append(field('Statement CSV or pasted transactions', inp), field('Or upload CSV', file), err, out,
      toolbar([downloadBtn('Download clean CSV', function () { return last && { name: 'bank-statement.csv', blob: textBlob(last.csv, 'text/csv') }; }), copyBtn(function () { return last && last.csv; }, 'Copy CSV')]),
      hint('Your statement is processed only in this tab — never uploaded.'));
    run();
  };

  /* ---------- dictation / transcription ---------- */
  function speechTool(lang, label) {
    var out = textarea('', 10); out.placeholder = 'Your dictated text will appear here…';
    var status = hint('Tap Start and speak. Chrome or Edge gives the best results.');
    var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    var rec = null, listening = false;
    var startBtn = btn('🎙 Start dictation', 'bd-btn-primary');
    if (!Rec) { status.textContent = 'Speech recognition is not supported in this browser. Try Chrome or Edge — you can still type or paste text below.'; startBtn.disabled = true; }
    startBtn.addEventListener('click', function () {
      if (listening) { rec.stop(); return; }
      rec = new Rec(); rec.lang = lang; rec.continuous = true; rec.interimResults = true;
      var finalText = out.value;
      rec.onresult = function (e) {
        var interim = '';
        for (var i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' ';
          else interim += e.results[i][0].transcript;
        }
        out.value = finalText + interim;
      };
      rec.onend = function () { listening = false; startBtn.textContent = '🎙 Start dictation'; status.textContent = 'Stopped. Tap Start to continue.'; };
      rec.onerror = function (e) { status.textContent = 'Microphone error: ' + e.error + '. Check microphone permission.'; };
      rec.start(); listening = true; startBtn.textContent = '⏹ Stop';
      status.textContent = 'Listening… speak now (' + label + ').';
    });
    host.append(status, field('Transcribed text', out), toolbar([
      startBtn, copyBtn(function () { return out.value; }),
      downloadBtn('Download .txt', function () { return { name: slug + '.txt', blob: textBlob(out.value) }; }),
      downloadBtn('Download .srt', function () {
        var lines = out.value.split(/(?<=[.!?])\s+/).filter(Boolean);
        var srt = lines.map(function (l, i) {
          function ts(s) { return '00:' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') + ',000'; }
          return (i + 1) + '\n' + ts(i * 4) + ' --> ' + ts(i * 4 + 4) + '\n' + l + '\n';
        }).join('\n');
        return { name: slug + '.srt', blob: textBlob(srt) };
      })
    ]), hint('Honest note: this uses your browser’s built-in speech recognition. Fully automatic transcription of uploaded audio/video files would need a large AI model download, so it is not faked here — play the file aloud near your mic, or use the Subtitle Generator to edit captions.'));
  }
  inits['dictation-online'] = function () { speechTool('en-US', 'English'); };
  inits['spanish-dictation-online'] = function () { speechTool('es-ES', 'Español'); };
  inits['audio-video-transcription'] = function () { speechTool('en-US', 'English'); };

  /* ---------- developer tools ---------- */
  function fileText(inputEl, cb) {
    inputEl.addEventListener('change', function () {
      if (inputEl.files[0]) inputEl.files[0].text().then(cb);
    });
  }
  inits['har-viewer'] = function () {
    var inp = textarea('', 6); inp.placeholder = 'Paste HAR JSON or upload a .har file…';
    var file = input('file', null, { accept: '.har,.json' });
    var out = el('div', 'bd-output'); var err = errBox();
    function run() {
      if (!inp.value.trim()) { out.innerHTML = ''; return; }
      try {
        showErr(err, null);
        var entries = C.harEntries(inp.value);
        out.innerHTML = '';
        var table = el('table', 'bd-table');
        var head = el('tr'); ['Method', 'Status', 'Time', 'Size', 'URL'].forEach(function (h) { head.appendChild(el('th', null, h)); }); table.appendChild(head);
        entries.slice(0, 200).forEach(function (e) {
          var tr = el('tr');
          [e.method, e.status, e.time + ' ms', Math.round(e.size / 102.4) / 10 + ' KB', e.url].forEach(function (v) { tr.appendChild(el('td', null, String(v))); });
          table.appendChild(tr);
        });
        out.append(hint(entries.length + ' requests'), table);
      } catch (e) { showErr(err, new Error('Could not parse HAR: ' + e.message)); }
    }
    inp.addEventListener('input', run);
    fileText(file, function (t) { inp.value = t; run(); });
    host.append(field('HAR content', inp), field('Or upload .har file', file), err, out);
  };
  inits['har-sanitizer'] = function () {
    var inp = textarea('{"log":{"entries":[{"request":{"method":"GET","url":"https://example.com/?token=abc123","headers":[{"name":"Authorization","value":"Bearer secret"}]},"response":{"status":200}}]}}', 8);
    var out = textarea('', 8); out.readOnly = true; var err = errBox();
    var file = input('file', null, { accept: '.har,.json' });
    function run() {
      try { showErr(err, null); out.value = inp.value.trim() ? C.harSanitize(inp.value) : ''; }
      catch (e) { showErr(err, new Error('Could not parse HAR: ' + e.message)); }
    }
    inp.addEventListener('input', run);
    fileText(file, function (t) { inp.value = t; run(); });
    host.append(field('HAR content', inp), field('Or upload .har file', file), err, field('Sanitized HAR', out),
      toolbar([copyBtn(function () { return out.value; }), downloadBtn('Download sanitized .har', function () { return { name: 'sanitized.har', blob: textBlob(out.value, 'application/json') }; })]));
    run();
  };
  inits['code-to-image-converter'] = function () {
    var code = textarea('function hello(name) {\n  return "Hello, " + name + "!";\n}\n\nconsole.log(hello("world"));', 8);
    var theme = select([['dark', 'Dark'], ['light', 'Light'], ['midnight', 'Midnight blue']], 'dark');
    var title = input('text', 'hello.js');
    var canvas = el('canvas', 'bd-canvas');
    function draw() {
      var lines = code.value.split('\n');
      var pad = 36, lh = 24, fs = 16;
      var w = Math.max(520, Math.max.apply(null, lines.map(function (l) { return l.length; })) * 9.6 + pad * 2);
      var h = lines.length * lh + pad * 2 + 28;
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d');
      var bg = theme.value === 'light' ? '#ffffff' : theme.value === 'midnight' ? '#0f172a' : '#1e1e2e';
      var fg = theme.value === 'light' ? '#1e293b' : '#e2e8f0';
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ['#ff5f57', '#febc2e', '#28c840'].forEach(function (c, i) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(pad + i * 22, 26, 7, 0, 7); ctx.fill(); });
      ctx.fillStyle = fg; ctx.font = '14px Arial'; ctx.fillText(title.value, pad + 76, 31);
      ctx.font = fs + 'px Consolas, monospace';
      lines.forEach(function (line, i) {
        var y = pad + 40 + i * lh;
        ctx.fillStyle = theme.value === 'light' ? '#94a3b8' : '#64748b';
        ctx.fillText(String(i + 1), pad, y);
        ctx.fillStyle = /^\s*(\/\/|#)/.test(line) ? '#7d8590' : fg;
        ctx.fillText(line, pad + 36, y);
      });
    }
    [code, theme, title].forEach(function (n) { n.addEventListener('input', draw); n.addEventListener('change', draw); });
    host.append(field('Your code', code), grid([field('Theme', theme), field('Window title', title)]), canvas,
      toolbar([downloadBtn('Download PNG', function () { return { name: 'code.png', blob: null }; })]));
    host.querySelector('.bd-toolbar .bd-btn').addEventListener('click', function () { canvas.toBlob(function (b) { download('code.png', b); }); });
    draw();
  };
  inits['large-csv-viewer-editor'] = function () {
    var inp = textarea('name,city,score\nAyesha,Lahore,92\nBilal,Karachi,85\nChen,Beijing,97', 6);
    var file = input('file', null, { accept: '.csv,.txt' });
    var search = input('text', '', { placeholder: 'Search rows…' });
    var out = el('div', 'bd-output'); var rows = [];
    function render() {
      rows = C.parseCsv(inp.value);
      out.innerHTML = '';
      if (!rows.length) return;
      var q = search.value.toLowerCase();
      var table = el('table', 'bd-table');
      rows.slice(0, 201).forEach(function (r, ri) {
        if (ri > 0 && q && r.join(' ').toLowerCase().indexOf(q) === -1) return;
        var tr = el('tr');
        r.forEach(function (c, ci) {
          var cell = el(ri === 0 ? 'th' : 'td');
          if (ri === 0) cell.textContent = c;
          else {
            var edit = input('text', c); edit.className = 'bd-cell-input';
            edit.addEventListener('input', function () { rows[ri][ci] = edit.value; });
            cell.appendChild(edit);
          }
          tr.appendChild(cell);
        });
        table.appendChild(tr);
      });
      out.append(hint((rows.length - 1) + ' rows · showing first 200 · edit any cell, then download'), table);
    }
    inp.addEventListener('input', render); search.addEventListener('input', render);
    fileText(file, function (t) { inp.value = t; render(); });
    host.append(field('CSV data', inp), grid([field('Or upload CSV', file), field('Search', search)]), out,
      toolbar([downloadBtn('Download edited CSV', function () { return { name: 'edited.csv', blob: textBlob(C.toCsv(rows), 'text/csv') }; })]));
    render();
  };
  inits['css-specificity-calculator'] = function () {
    var sel;
    textTool({
      inputLabel: 'CSS selector (one per line)',
      sample: '#header .nav a:hover\n.btn.primary\ndiv > p.intro::first-line',
      transform: function (t) {
        return t.split('\n').filter(Boolean).map(function (s) {
          var r = C.cssSpecificity(s.trim());
          return s.trim() + '\n  IDs: ' + r.ids + ' · Classes/attrs/pseudo: ' + r.classes + ' · Elements: ' + r.elements + ' · Score: ' + r.score;
        }).join('\n\n');
      }
    });
  };
  inits['programming-bug-generator'] = function () {
    var out = el('div', 'bd-output');
    function gen() {
      var b = C.programmingBug();
      out.innerHTML = '';
      out.append(el('div', 'bd-big', '🐛 ' + b.title), hint('Symptom: ' + b.symptom), hint('Fix: ' + b.fix));
    }
    var b = btn('Generate a bug', 'bd-btn-primary'); b.addEventListener('click', gen);
    host.append(out, toolbar([b])); gen();
  };
  inits['git-simulator-online'] = function () {
    var log = el('div', 'bd-terminal');
    var cmd = input('text', '', { placeholder: 'Type a git command, e.g. git status' });
    var state = { branch: 'main', staged: false, commits: 0 };
    function print(t) { log.appendChild(el('div', null, t)); log.scrollTop = log.scrollHeight; }
    print('Welcome to the Git Simulator. Try: git status, git add ., git commit -m "first", git push, git branch, git log --oneline, help');
    function run() {
      var c = cmd.value.trim(); if (!c) return;
      print('$ ' + c); cmd.value = '';
      if (c === 'help') Object.keys(C.GIT_COMMANDS).forEach(function (k) { print(k + ' — ' + C.GIT_COMMANDS[k]); });
      else if (c === 'git status') print('On branch ' + state.branch + '\n' + (state.staged ? 'Changes to be committed: index.html' : 'nothing to commit, working tree clean (1 modified file: index.html)'));
      else if (c.startsWith('git add')) { state.staged = true; print('Staged all changes.'); }
      else if (c.startsWith('git commit')) { if (!state.staged) print('nothing to commit — run git add . first'); else { state.staged = false; state.commits++; print('[' + state.branch + ' abc' + state.commits + '23] commit saved'); } }
      else if (c === 'git push') print(state.commits ? 'Pushed ' + state.commits + ' commit(s) to origin/' + state.branch : 'Everything up-to-date');
      else if (c === 'git pull') print('Already up to date.');
      else if (c === 'git branch') print('* ' + state.branch);
      else if (c.startsWith('git checkout -b ')) { state.branch = c.slice(16).trim() || 'feature'; print('Switched to a new branch ' + state.branch); }
      else if (c.startsWith('git log')) print(state.commits ? 'abc123 latest commit' : 'No commits yet');
      else if (C.GIT_COMMANDS[c]) print(C.GIT_COMMANDS[c]);
      else print('Unknown command in simulator. Type help for supported commands.');
    }
    cmd.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    var b = btn('Run', 'bd-btn-primary'); b.addEventListener('click', run);
    host.append(log, grid([field('Command', cmd)]), toolbar([b]));
  };
  inits['pixel-width-calculator'] = function () {
    var size;
    textTool({
      sample: 'Hello World',
      controls: function () { size = numControl('Font size (px)', 16, 6, 200); return wrapControls([size]); },
      transform: function (t) {
        return t.split('\n').map(function (l) { return '"' + l + '" ≈ ' + C.pixelWidth(l, +size.value) + ' px at ' + size.value + 'px font'; }).join('\n');
      }
    });
  };
  inits['external-css-to-inline-css'] = function () {
    var html = textarea('<h1 class="title">Hello</h1>\n<p class="intro">Welcome to my email.</p>', 5);
    var css = textarea('.title { color: #2563eb; font-size: 28px; }\n.intro { color: #334155; line-height: 1.6; }', 5);
    var out = textarea('', 7); out.readOnly = true;
    function run() { out.value = C.inlineCss(html.value, css.value); }
    [html, css].forEach(function (n) { n.addEventListener('input', run); });
    host.append(field('HTML', html), field('CSS', css), field('HTML with inline styles', out),
      toolbar([copyBtn(function () { return out.value; })])); run();
  };
  inits['aspect-ratio-to-pixel-converter'] = function () {
    var w = input('number', 16), h = input('number', 9), tw = input('number', 1920), th = input('number', '');
    var out = el('div', 'bd-output');
    function run() {
      var r = C.aspectPixels(w.value, h.value, tw.value, th.value);
      out.innerHTML = '';
      out.appendChild(el('div', 'bd-big', r ? r.width + ' × ' + r.height + ' px' : 'Enter a ratio and one side'));
    }
    [w, h, tw, th].forEach(function (n) { n.addEventListener('input', run); });
    host.append(grid([field('Ratio width', w), field('Ratio height', h), field('Target width (px)', tw), field('Or target height (px)', th)]), out); run();
  };
  inits['remove-duplicate-css'] = function () {
    textTool({
      inputLabel: 'Your CSS',
      sample: '.btn { color: red; color: blue; padding: 8px; }\n.btn { color: red; color: blue; padding: 8px; }\n.card { margin: 0; }',
      transform: function (t) { var r = C.dedupeCss(t); return r.css + '\n\n/* Removed ' + r.removed + ' duplicate rule(s) */'; }
    });
  };
  inits['svg-extractor'] = function () {
    var inp = textarea('<div><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="red"/></svg><p>text</p><svg viewBox="0 0 24 24"><rect width="24" height="24" fill="blue"/></svg></div>', 6);
    var out = el('div', 'bd-output');
    function run() {
      var svgs = C.extractSvgs(inp.value);
      out.innerHTML = '';
      out.appendChild(hint(svgs.length + ' SVG(s) found'));
      svgs.forEach(function (s, i) {
        var row = el('div', 'bd-svg-row');
        var preview = el('div', 'bd-svg-preview'); preview.innerHTML = s;
        var dl = btn('Download SVG ' + (i + 1));
        dl.addEventListener('click', function () { download('extracted-' + (i + 1) + '.svg', textBlob(s, 'image/svg+xml')); });
        row.append(preview, dl); out.appendChild(row);
      });
    }
    inp.addEventListener('input', run);
    host.append(field('Paste HTML containing inline SVG', inp), out); run();
  };
  inits['svg-to-css-converter'] = function () {
    textTool({
      inputLabel: 'SVG markup',
      sample: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2563eb"/></svg>',
      transform: function (t) { return '.icon {\n  ' + C.svgToCss(t) + '\n  background-repeat: no-repeat;\n  background-size: contain;\n}'; }
    });
  };
  inits['image-placeholder-generator'] = function () {
    var w = input('number', 600), h = input('number', 400), bg = input('color', '#e2e8f0'), fg = input('color', '#64748b'), label = input('text', '');
    var preview = el('div', 'bd-output');
    function svg() { return C.placeholderSvg(w.value, h.value, bg.value, fg.value, label.value); }
    function run() { preview.innerHTML = svg(); preview.firstChild.style.maxWidth = '100%'; preview.firstChild.style.height = 'auto'; }
    [w, h, bg, fg, label].forEach(function (n) { n.addEventListener('input', run); });
    host.append(grid([field('Width', w), field('Height', h), field('Background', bg), field('Text color', fg), field('Label (optional)', label)]), preview,
      toolbar([
        downloadBtn('Download SVG', function () { return { name: 'placeholder.svg', blob: textBlob(svg(), 'image/svg+xml') }; }),
        copyBtn(function () { return 'data:image/svg+xml,' + encodeURIComponent(svg()); }, 'Copy data URI')
      ])); run();
  };
  function imageDataTool(mode) {
    return function () {
      var file = input('file', null, { accept: 'image/*' });
      var out = textarea('', 8); out.readOnly = true;
      var preview = el('img', 'bd-preview-img'); preview.alt = 'Uploaded preview'; preview.hidden = true;
      var stats = hint('Choose an image to convert.');
      file.addEventListener('change', function () {
        var f = file.files[0]; if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          var uri = reader.result;
          preview.src = uri; preview.hidden = false;
          out.value = mode === 'base64' ? uri.split(',')[1] : mode === 'html' ? '<img src="' + uri + '" alt="' + f.name.replace(/"/g, '') + '">' : uri;
          stats.textContent = f.name + ' · ' + Math.round(f.size / 102.4) / 10 + ' KB · output ' + out.value.length.toLocaleString() + ' characters';
        };
        reader.readAsDataURL(f);
      });
      host.append(field('Choose image', file), preview, stats, field('Result', out),
        toolbar([copyBtn(function () { return out.value; }), downloadBtn('Download .txt', function () { return { name: slug + '.txt', blob: textBlob(out.value) }; })]));
    };
  }
  inits['image-to-data-uri-converter'] = imageDataTool('uri');
  inits['image-to-html-link-generator'] = imageDataTool('html');
  inits['image-to-base64-encoder'] = imageDataTool('base64');
  inits['html-editor'] = function () {
    var code = textarea('<h1 style="color:#2563eb">Hello!</h1>\n<p>Edit the HTML on the left and watch the preview update.</p>\n<button>Click me</button>', 10);
    var frame = el('iframe', 'bd-frame'); frame.setAttribute('sandbox', ''); frame.title = 'HTML preview';
    function run() { frame.srcdoc = code.value; }
    code.addEventListener('input', run);
    host.append(field('HTML code', code), field('Live preview (sandboxed)', frame),
      toolbar([downloadBtn('Download .html', function () { return { name: 'page.html', blob: textBlob(code.value, 'text/html') }; }), copyBtn(function () { return code.value; })]));
    run();
  };
  inits['json-to-table-converter'] = function () {
    var inp = textarea('[{"name":"Ayesha","city":"Lahore","score":92},{"name":"Bilal","city":"Karachi","score":85}]', 6);
    var out = el('div', 'bd-output'); var err = errBox(); var last = null;
    function run() {
      try {
        showErr(err, null); last = C.jsonToTable(inp.value);
        out.innerHTML = '';
        var table = el('table', 'bd-table');
        var head = el('tr'); last.headers.forEach(function (h) { head.appendChild(el('th', null, h)); }); table.appendChild(head);
        last.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (c) { tr.appendChild(el('td', null, c)); }); table.appendChild(tr); });
        out.appendChild(table);
      } catch (e) { showErr(err, new Error('Invalid JSON: ' + e.message)); }
    }
    inp.addEventListener('input', run);
    host.append(field('JSON array', inp), err, out,
      toolbar([downloadBtn('Download CSV', function () { return last && { name: 'table.csv', blob: textBlob(last.csv, 'text/csv') }; })])); run();
  };
  function chartTool(kind) {
    return function () {
      var sample = kind === 'csv' ? 'Month,Sales\nJan,120\nFeb,190\nMar,160\nApr,240' : '<data><item><label>Jan</label><value>120</value></item><item><label>Feb</label><value>190</value></item><item><label>Mar</label><value>160</value></item></data>';
      var inp = textarea(sample, 7);
      var type = select([['bar', 'Bar chart'], ['line', 'Line chart'], ['pie', 'Pie chart']], 'bar');
      var canvas = el('canvas', 'bd-canvas'); canvas.width = 720; canvas.height = 440;
      function draw() {
        var d = kind === 'csv' ? C.chartDataFromCsv(inp.value) : C.chartDataFromXml(inp.value);
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 720, 440);
        if (!d.values.length) { ctx.fillStyle = '#64748b'; ctx.font = '16px Arial'; ctx.fillText('Add label/value data to draw a chart', 40, 60); return; }
        var colors = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#9333ea', '#0891b2', '#db2777'];
        var max = Math.max.apply(null, d.values);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px Arial'; ctx.fillText(d.title, 40, 36);
        if (type.value === 'pie') {
          var total = d.values.reduce(function (a, b) { return a + b; }, 0), start = -Math.PI / 2;
          d.values.forEach(function (v, i) {
            var slice = v / total * Math.PI * 2;
            ctx.fillStyle = colors[i % colors.length];
            ctx.beginPath(); ctx.moveTo(300, 240); ctx.arc(300, 240, 160, start, start + slice); ctx.fill();
            ctx.fillRect(500, 90 + i * 28, 16, 16);
            ctx.fillStyle = '#0f172a'; ctx.font = '15px Arial';
            ctx.fillText(d.labels[i] + ' (' + v + ')', 524, 103 + i * 28);
            start += slice;
          });
        } else {
          var bw = 620 / d.values.length;
          ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(50, 380); ctx.lineTo(690, 380); ctx.stroke();
          var points = d.values.map(function (v, i) { return [60 + i * bw + bw / 2, 380 - (v / max) * 300]; });
          if (type.value === 'bar') {
            d.values.forEach(function (v, i) {
              ctx.fillStyle = colors[i % colors.length];
              ctx.fillRect(60 + i * bw + 6, 380 - (v / max) * 300, bw - 12, (v / max) * 300);
            });
          } else {
            ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 3; ctx.beginPath();
            points.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
            ctx.stroke();
            points.forEach(function (p) { ctx.fillStyle = '#2563eb'; ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fill(); });
          }
          ctx.fillStyle = '#334155'; ctx.font = '14px Arial'; ctx.textAlign = 'center';
          d.labels.forEach(function (l, i) { ctx.fillText(l, 60 + i * bw + bw / 2, 404); ctx.fillText(String(d.values[i]), 60 + i * bw + bw / 2, 372 - (d.values[i] / max) * 300); });
          ctx.textAlign = 'left';
        }
      }
      [inp, type].forEach(function (n) { n.addEventListener('input', draw); n.addEventListener('change', draw); });
      var dl = btn('Download chart PNG'); dl.addEventListener('click', function () { canvas.toBlob(function (b) { download('chart.png', b); }); });
      host.append(field(kind === 'csv' ? 'CSV data' : 'XML data', inp), grid([field('Chart type', type)]), canvas, toolbar([dl]));
      draw();
    };
  }
  inits['csv-to-chart'] = chartTool('csv');
  inits['xml-to-chart'] = chartTool('xml');
  inits['csv-to-insert-sql'] = function () {
    var table;
    textTool({
      inputLabel: 'CSV data',
      sample: 'id,name,city\n1,Ayesha,Lahore\n2,Bilal,Karachi',
      controls: function () { table = textControl('Table name', 'users'); return wrapControls([table]); },
      transform: function (t) { return C.csvToSql(t, table.value); }
    });
  };

  /* ---------- image tools ---------- */
  function loadImage(file, cb) {
    var img = new Image();
    img.onload = function () { cb(img); };
    img.src = URL.createObjectURL(file);
  }
  function imageTool(cfg) {
    var file = input('file', null, { accept: 'image/*' });
    var canvas = el('canvas', 'bd-canvas');
    var status = hint('Choose a photo to begin. Processing stays on your device.');
    var img = null;
    var controls = cfg.controls ? cfg.controls() : { nodes: [] };
    function render() {
      if (!img) return;
      cfg.render(canvas, img, controls);
      status.textContent = 'Ready — download your result below.';
    }
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      loadImage(file.files[0], function (i) { img = i; render(); });
    });
    controls.nodes.forEach(function (n) { n.addEventListener('input', render); n.addEventListener('change', render); });
    var dl = btn('Download PNG', 'bd-btn-primary');
    dl.addEventListener('click', function () { if (img) canvas.toBlob(function (b) { download(slug + '.png', b); }); });
    host.append(field('Choose photo', file));
    if (controls.nodes.length) host.append(grid(controls.nodes));
    host.append(status, canvas, toolbar([dl]));
    if (cfg.note) host.append(hint(cfg.note));
    return { getImg: function () { return img; }, render: render, canvas: canvas };
  }
  function samplePixels(img, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }
  function patternTool(kind) {
    return function () {
      var size;
      imageTool({
        controls: function () { size = numControl(kind === 'brick' ? 'Studs across' : 'Grid width', kind === 'brick' ? 32 : 48, 12, 120); return wrapControls([size]); },
        render: function (canvas, img) {
          var gw = +size.value, gh = Math.max(8, Math.round(gw * img.height / img.width));
          var data = samplePixels(img, gw, gh).data;
          var cell = kind === 'brick' ? 22 : 16;
          canvas.width = gw * cell; canvas.height = gh * cell;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
            var i = (y * gw + x) * 4;
            var col = C.nearestPalette(data[i], data[i + 1], data[i + 2], C.THREAD_PALETTE);
            ctx.fillStyle = 'rgb(' + col.join(',') + ')';
            if (kind === 'bead') { ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell / 2 - 1, 0, 7); ctx.fill(); }
            else if (kind === 'brick') {
              ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
              ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell / 4, 0, 7);
              ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
            } else {
              ctx.fillRect(x * cell, y * cell, cell, cell);
              if (kind === 'stitch') {
                ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath();
                ctx.moveTo(x * cell + 2, y * cell + 2); ctx.lineTo(x * cell + cell - 2, y * cell + cell - 2);
                ctx.moveTo(x * cell + cell - 2, y * cell + 2); ctx.lineTo(x * cell + 2, y * cell + cell - 2); ctx.stroke();
              }
            }
          }
          ctx.strokeStyle = 'rgba(100,116,139,0.35)';
          for (var gx = 0; gx <= gw; gx += 10) { ctx.beginPath(); ctx.moveTo(gx * cell, 0); ctx.lineTo(gx * cell, canvas.height); ctx.stroke(); }
          for (var gy = 0; gy <= gh; gy += 10) { ctx.beginPath(); ctx.moveTo(0, gy * cell); ctx.lineTo(canvas.width, gy * cell); ctx.stroke(); }
        },
        note: 'Colors are matched to a standard 16-color craft palette.'
      });
    };
  }
  inits['cross-stitch-pattern-maker'] = patternTool('stitch');
  inits['bead-pattern-maker'] = patternTool('bead');
  inits['brick-mosaic-maker'] = patternTool('brick');
  inits['paint-by-numbers-generator'] = function () {
    var colors;
    imageTool({
      controls: function () { colors = numControl('Color levels', 5, 3, 8); return wrapControls([colors]); },
      render: function (canvas, img) {
        var gw = 90, gh = Math.max(20, Math.round(gw * img.height / img.width));
        var data = samplePixels(img, gw, gh).data;
        var cell = 10;
        canvas.width = gw * cell; canvas.height = gh * cell;
        var ctx = canvas.getContext('2d');
        var palette = [], index = {};
        for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
          var i = (y * gw + x) * 4;
          var q = C.quantizeColor(data[i], data[i + 1], data[i + 2], +colors.value);
          var key = q.join(',');
          if (!(key in index)) { index[key] = palette.length + 1; palette.push(q); }
          ctx.fillStyle = 'rgb(' + q.map(function (v) { return Math.round(v * 0.25 + 191); }).join(',') + ')';
          ctx.fillRect(x * cell, y * cell, cell, cell);
          ctx.fillStyle = '#334155'; ctx.font = '7px Arial'; ctx.textAlign = 'center';
          ctx.fillText(String(index[key]), x * cell + cell / 2, y * cell + cell / 2 + 2);
        }
        ctx.textAlign = 'left';
      },
      note: 'Each region shows its color number; the pale fill hints the final color.'
    });
  };
  inits['string-art-generator'] = function () {
    var lines;
    imageTool({
      controls: function () { lines = numControl('String lines', 900, 200, 3000); return wrapControls([lines]); },
      render: function (canvas, img) {
        var S = 720; canvas.width = S; canvas.height = S;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, S, S);
        var pins = C.stringArtPins(180, S);
        var small = samplePixels(img, 180, 180).data;
        function darkness(x, y) {
          var px = Math.min(179, Math.max(0, Math.floor(x / S * 180)));
          var py = Math.min(179, Math.max(0, Math.floor(y / S * 180)));
          var i = (py * 180 + px) * 4;
          return 255 - (small[i] * 0.3 + small[i + 1] * 0.59 + small[i + 2] * 0.11);
        }
        var current = 0;
        ctx.strokeStyle = 'rgba(15,23,42,0.35)'; ctx.lineWidth = 1;
        for (var n = 0; n < +lines.value; n++) {
          var best = -1, bestScore = -1;
          for (var step = 8; step < 172; step += 4) {
            var cand = (current + step) % 180;
            var score = 0;
            for (var t = 0.15; t < 0.9; t += 0.15) {
              score += darkness(pins[current][0] + (pins[cand][0] - pins[current][0]) * t,
                                 pins[current][1] + (pins[cand][1] - pins[current][1]) * t);
            }
            if (score > bestScore) { bestScore = score; best = cand; }
          }
          ctx.beginPath(); ctx.moveTo(pins[current][0], pins[current][1]); ctx.lineTo(pins[best][0], pins[best][1]); ctx.stroke();
          current = best;
        }
        ctx.fillStyle = '#0f172a';
        pins.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 2, 0, 7); ctx.fill(); });
      },
      note: 'Greedy string-art approximation with 180 pins. Higher line counts take longer.'
    });
  };
  inits['crt-monitor-effect'] = function () {
    imageTool({
      render: function (canvas, img) {
        var scale = Math.min(1, 900 / img.width);
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext('2d');
        ctx.filter = 'saturate(1.3) contrast(1.1) brightness(1.05)';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (var y = 0; y < canvas.height; y += 4) ctx.fillRect(0, y, canvas.width, 2);
        ctx.fillStyle = 'rgba(255,0,80,0.05)'; ctx.fillRect(0, 0, canvas.width / 3, canvas.height);
        ctx.fillStyle = 'rgba(0,200,255,0.05)'; ctx.fillRect(canvas.width * 2 / 3, 0, canvas.width / 3, canvas.height);
        var grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.width / 3, canvas.width / 2, canvas.height / 2, canvas.width / 1.3);
        grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    });
  };
  inits['image-dithering'] = function () {
    var mode;
    imageTool({
      controls: function () { mode = selectControl('Mode', [['bw', 'Black & white dither'], ['color', 'Color levels dither']], 'bw'); return wrapControls([mode]); },
      render: function (canvas, img) {
        var scale = Math.min(1, 700 / img.width);
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var data = samplePixels(img, w, h);
        var px = data.data;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var i = (y * w + x) * 4;
          if (mode.value === 'bw') {
            var gray = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
            var v = C.ditherPixel(gray, x, y);
            px[i] = px[i + 1] = px[i + 2] = v;
          } else {
            var q = C.quantizeColor(px[i], px[i + 1], px[i + 2], 4);
            px[i] = q[0]; px[i + 1] = q[1]; px[i + 2] = q[2];
          }
        }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').putImageData(data, 0, 0);
      }
    });
  };
  function overlayTool(cfg) {
    return function () {
      var text, size, color, posX, posY;
      var tool = imageTool({
        controls: function () {
          text = textControl(cfg.label || 'Text', cfg.defaultText || '');
          size = numControl('Size', cfg.defaultSize || 64, 16, 300);
          color = input('color', cfg.defaultColor || '#ffffff'); color._field = field('Color', color);
          posX = numControl('Horizontal position %', 50, 0, 100);
          posY = numControl('Vertical position %', cfg.defaultY || 85, 0, 100);
          return wrapControls([text, size, color, posX, posY]);
        },
        render: function (canvas, img) {
          var scale = Math.min(1, 1000 / img.width);
          canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var fs = +size.value * canvas.width / 800;
          ctx.font = (cfg.font || 'bold ') + fs + 'px ' + (cfg.family || 'Arial, sans-serif');
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          var x = canvas.width * (+posX.value) / 100, y = canvas.height * (+posY.value) / 100;
          if (cfg.hat) drawHat(ctx, x, y, fs * 2.2);
          else {
            ctx.lineWidth = Math.max(2, fs / 12); ctx.strokeStyle = 'rgba(0,0,0,0.65)';
            ctx.strokeText(text.value, x, y);
            ctx.fillStyle = color.value; ctx.fillText(text.value, x, y);
          }
        },
        note: cfg.note
      });
      // drag to position
      var dragging = false;
      tool.canvas.addEventListener('pointerdown', function (e) { dragging = true; move(e); });
      tool.canvas.addEventListener('pointermove', function (e) { if (dragging) move(e); });
      window.addEventListener('pointerup', function () { dragging = false; });
      function move(e) {
        var r = tool.canvas.getBoundingClientRect();
        posX.value = Math.round((e.clientX - r.left) / r.width * 100);
        posY.value = Math.round((e.clientY - r.top) / r.height * 100);
        tool.render();
      }
    };
  }
  function drawHat(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.moveTo(-s / 2, s / 4); ctx.quadraticCurveTo(0, -s * 0.9, s / 2, s / 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, s / 4, s / 2, s / 9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.28, s / 7, 0, 7); ctx.fill();
    ctx.restore();
  }
  inits['add-happy-birthday-text-to-photo'] = overlayTool({ defaultText: '🎂 Happy Birthday! 🎉', defaultColor: '#ffd700', defaultSize: 72 });
  inits['add-signature-to-photo'] = overlayTool({ label: 'Your signature', defaultText: 'Your Name', family: '"Segoe Script", cursive', font: 'italic ', defaultY: 90, note: 'Type your name and it is drawn in a handwriting style. Drag to position.' });
  inits['add-sticker-to-photo'] = overlayTool({ label: 'Sticker emoji', defaultText: '⭐', defaultSize: 140, defaultY: 30, note: 'Type any emoji, drag it into place, resize with the slider.' });
  inits['add-emoji-to-photo'] = overlayTool({ label: 'Emoji', defaultText: '😍', defaultSize: 160, defaultY: 30 });
  inits['add-christmas-hat-to-photo'] = overlayTool({ label: 'Hat (drag on photo)', defaultText: '', defaultSize: 110, defaultY: 22, hat: true, note: 'Drag the Santa hat onto the head, adjust size with the slider.' });
  inits['add-name-and-date-on-photo'] = function () {
    var name, date, size, color;
    imageTool({
      controls: function () {
        name = textControl('Name', 'Your Name');
        date = input('date', new Date().toISOString().slice(0, 10)); date._field = field('Date', date);
        size = numControl('Text size', 40, 14, 120);
        color = input('color', '#ffffff'); color._field = field('Color', color);
        return wrapControls([name, date, size, color]);
      },
      render: function (canvas, img) {
        var scale = Math.min(1, 1000 / img.width);
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        var fs = +size.value * canvas.width / 800;
        ctx.font = 'bold ' + fs + 'px Arial'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(0, canvas.height - fs * 2.6, canvas.width, fs * 2.6);
        ctx.fillStyle = color.value;
        ctx.fillText(name.value, canvas.width / 2, canvas.height - fs * 1.7);
        ctx.font = fs * 0.8 + 'px Arial';
        ctx.fillText(date.value, canvas.width / 2, canvas.height - fs * 0.6);
      }
    });
  };
  inits['image-to-svg-converter'] = function () {
    var file = input('file', null, { accept: 'image/*' });
    var detail = input('number', 60, { min: 20, max: 140 });
    var out = textarea('', 8); out.readOnly = true;
    var preview = el('div', 'bd-output');
    var img = null;
    function run() {
      if (!img) return;
      var gw = +detail.value, gh = Math.max(10, Math.round(gw * img.height / img.width));
      var data = samplePixels(img, gw, gh).data;
      var rects = '';
      for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
        var i = (y * gw + x) * 4;
        if (data[i + 3] < 20) continue;
        var q = C.quantizeColor(data[i], data[i + 1], data[i + 2], 6);
        rects += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="rgb(' + q.join(',') + ')"/>';
      }
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + gw + ' ' + gh + '">' + rects + '</svg>';
      out.value = svg;
      preview.innerHTML = svg;
      preview.firstChild.style.width = '100%'; preview.firstChild.style.height = 'auto';
    }
    file.addEventListener('change', function () { if (file.files[0]) loadImage(file.files[0], function (i) { img = i; run(); }); });
    detail.addEventListener('input', run);
    host.append(field('Choose image', file), grid([field('Detail (width in shapes)', detail)]), preview, field('SVG code', out),
      toolbar([copyBtn(function () { return out.value; }, 'Copy SVG code'), downloadBtn('Download .svg', function () { return { name: 'image.svg', blob: textBlob(out.value, 'image/svg+xml') }; })]),
      hint('Best for logos and simple graphics. Photos produce large SVG files.'));
  };
  inits['image-to-qr-code'] = function () {
    var file = input('file', null, { accept: 'image/*' });
    var out = el('div', 'bd-output');
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      out.innerHTML = '';
      if (!('BarcodeDetector' in window)) {
        out.appendChild(hint('QR decoding from images needs the BarcodeDetector API (Chrome/Edge/Android). Your browser does not support it — try the QR Code Scanner on a supported browser.'));
        return;
      }
      createImageBitmap(f).then(function (bmp) {
        return new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp);
      }).then(function (codes) {
        out.innerHTML = '';
        if (!codes.length) out.appendChild(hint('No QR code found in that image. Try a sharper, larger image.'));
        codes.forEach(function (c) {
          out.append(el('div', 'bd-big', c.rawValue));
          if (/^https?:\/\//.test(c.rawValue)) {
            var a = el('a', 'bd-btn', 'Open link'); a.href = c.rawValue; a.target = '_blank'; a.rel = 'noopener noreferrer';
            out.appendChild(a);
          }
        });
      }).catch(function (e) { out.appendChild(hint('Could not decode: ' + e.message)); });
    });
    host.append(field('Choose QR code image', file), out);
  };

  /* ---------- video tools ---------- */
  function videoTool(cfg) {
    var file = input('file', null, { accept: 'video/*' });
    var video = el('video', 'bd-video'); video.controls = true; video.playsInline = true; video.muted = true;
    var canvas = el('canvas', 'bd-canvas');
    var status = hint('Choose a video. Processing and export happen locally; export plays the video in real time.');
    var controls = cfg.controls ? cfg.controls() : { nodes: [] };
    var raf = null;
    function drawLoop() {
      if (video.paused || video.ended) { raf = null; return; }
      cfg.draw(canvas, video, controls);
      raf = requestAnimationFrame(drawLoop);
    }
    video.addEventListener('play', function () { if (!raf) drawLoop(); });
    video.addEventListener('loadedmetadata', function () {
      canvas.width = Math.min(720, video.videoWidth || 640);
      canvas.height = Math.round(canvas.width * (video.videoHeight || 360) / (video.videoWidth || 640));
      cfg.draw(canvas, video, controls);
      status.textContent = 'Preview ready. Press play to see the effect, then Export.';
    });
    file.addEventListener('change', function () {
      if (file.files[0]) video.src = URL.createObjectURL(file.files[0]);
    });
    controls.nodes.forEach(function (n) { n.addEventListener('input', function () { if (video.videoWidth) cfg.draw(canvas, video, controls); }); });
    var exportBtn = btn('Export WebM', 'bd-btn-primary');
    exportBtn.addEventListener('click', function () {
      if (!video.videoWidth) { status.textContent = 'Choose a video first.'; return; }
      var stream = canvas.captureStream(30);
      try {
        var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        var src = audioCtx.createMediaElementSource(video);
        var dest = audioCtx.createMediaStreamDestination();
        src.connect(dest); src.connect(audioCtx.destination);
        dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      } catch (e) { /* video-only export */ }
      var rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' });
      var chunks = [];
      rec.ondataavailable = function (e) { chunks.push(e.data); };
      rec.onstop = function () { download(slug + '.webm', new Blob(chunks, { type: 'video/webm' })); status.textContent = 'Exported. Check your downloads.'; };
      video.currentTime = 0;
      video.play().then(function () {
        rec.start();
        status.textContent = 'Exporting in real time… keep this tab open.';
        video.onended = function () { rec.stop(); };
      });
    });
    host.append(field('Choose video', file));
    if (controls.nodes.length) host.append(grid(controls.nodes));
    host.append(video, canvas, status, toolbar([exportBtn]));
    if (cfg.note) host.append(hint(cfg.note));
  }
  inits['video-background-remover'] = function () {
    var mode, keyColor, tolerance;
    var tmp = document.createElement('canvas');
    videoTool({
      controls: function () {
        mode = selectControl('Mode', [['blur', 'Blur background'], ['chroma', 'Remove solid color (chroma key)'], ['color', 'Replace with color']], 'blur');
        keyColor = input('color', '#00ff00'); keyColor._field = field('Background color to remove', keyColor);
        tolerance = numControl('Color tolerance', 90, 10, 220);
        return wrapControls([mode, keyColor, tolerance]);
      },
      draw: function (canvas, video) {
        var ctx = canvas.getContext('2d');
        if (mode.value === 'blur') {
          ctx.filter = 'blur(18px)'; ctx.drawImage(video, -20, -20, canvas.width + 40, canvas.height + 40);
          ctx.filter = 'none';
          var w = canvas.width * 0.72, h = canvas.height * 0.72;
          ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          return;
        }
        tmp.width = canvas.width; tmp.height = canvas.height;
        var tctx = tmp.getContext('2d');
        tctx.drawImage(video, 0, 0, tmp.width, tmp.height);
        var frame = tctx.getImageData(0, 0, tmp.width, tmp.height);
        var px = frame.data;
        var kc = [parseInt(keyColor.value.slice(1, 3), 16), parseInt(keyColor.value.slice(3, 5), 16), parseInt(keyColor.value.slice(5, 7), 16)];
        var tol = +tolerance.value;
        for (var i = 0; i < px.length; i += 4) {
          var d = Math.abs(px[i] - kc[0]) + Math.abs(px[i + 1] - kc[1]) + Math.abs(px[i + 2] - kc[2]);
          if (d < tol) px[i + 3] = 0;
        }
        tctx.putImageData(frame, 0, 0);
        ctx.fillStyle = mode.value === 'color' ? '#2563eb' : '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(tmp, 0, 0);
      },
      note: 'Honest limits: blur mode frames your video over a blurred copy; chroma mode removes one solid background color (best with green screen). Full AI segmentation per frame is heavy on phones and is not faked.'
    });
  };
  inits['remove-text-from-video'] = function () {
    var x, y, w, h, strength;
    videoTool({
      controls: function () {
        x = numControl('Region left %', 5, 0, 95); y = numControl('Region top %', 80, 0, 95);
        w = numControl('Region width %', 90, 5, 100); h = numControl('Region height %', 15, 3, 100);
        strength = numControl('Blur strength', 18, 4, 60);
        return wrapControls([x, y, w, h, strength]);
      },
      draw: function (canvas, video) {
        var ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        var rx = canvas.width * x.value / 100, ry = canvas.height * y.value / 100;
        var rw = canvas.width * w.value / 100, rh = canvas.height * h.value / 100;
        ctx.save();
        ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
        ctx.filter = 'blur(' + strength.value + 'px)';
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.restore();
        ctx.strokeStyle = 'rgba(37,99,235,0.8)'; ctx.strokeRect(rx, ry, rw, rh);
      },
      note: 'Covers burned-in text/logos with a strong blur region. It cannot reconstruct the original pixels behind text.'
    });
  };
  inits['add-music-to-photo'] = function () {
    var photo = input('file', null, { accept: 'image/*' });
    var audio = input('file', null, { accept: 'audio/*' });
    var canvas = el('canvas', 'bd-canvas'); canvas.width = 720; canvas.height = 720;
    var status = hint('Choose a photo and a music file, then export.');
    var img = null;
    photo.addEventListener('change', function () {
      if (!photo.files[0]) return;
      loadImage(photo.files[0], function (i) {
        img = i;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 720, 720);
        var scale = Math.min(720 / i.width, 720 / i.height);
        ctx.drawImage(i, (720 - i.width * scale) / 2, (720 - i.height * scale) / 2, i.width * scale, i.height * scale);
        status.textContent = 'Photo ready. Now choose music and export.';
      });
    });
    var exportBtn = btn('Export video (WebM)', 'bd-btn-primary');
    exportBtn.addEventListener('click', function () {
      if (!img || !audio.files[0]) { status.textContent = 'Choose both a photo and a music file first.'; return; }
      var audioEl = new Audio(URL.createObjectURL(audio.files[0]));
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var src = ctx.createMediaElementSource(audioEl);
      var dest = ctx.createMediaStreamDestination();
      src.connect(dest);
      var stream = canvas.captureStream(10);
      dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      var rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
      var chunks = [];
      rec.ondataavailable = function (e) { chunks.push(e.data); };
      rec.onstop = function () { download('photo-music.webm', new Blob(chunks, { type: 'video/webm' })); status.textContent = 'Exported. Check your downloads.'; };
      audioEl.onended = function () { rec.stop(); };
      audioEl.play().then(function () { rec.start(); status.textContent = 'Recording in real time for the length of the music…'; });
    });
    host.append(grid([field('Photo', photo), field('Music (MP3/WAV)', audio)]), canvas, status, toolbar([exportBtn]));
  };
  inits['youtube-playlist-id-extractor'] = function () {
    textTool({
      inputLabel: 'YouTube playlist URL',
      sample: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLrAXtmRdnEQy6nuLMHjMUs3LSMUs3LSMU',
      transform: function (t) {
        return t.split('\n').map(function (l) {
          var id = C.playlistId(l.trim());
          return id ? 'Playlist ID: ' + id + '\nPlaylist URL: https://www.youtube.com/playlist?list=' + id : 'No playlist ID found in: ' + l;
        }).join('\n\n');
      }
    });
  };
  inits['youtube-lookup'] = function () {
    var url = input('text', '', { placeholder: 'https://www.youtube.com/watch?v=…' });
    var out = el('div', 'bd-output');
    var b = btn('Look up video', 'bd-btn-primary');
    b.addEventListener('click', function () {
      var id = C.videoId(url.value);
      out.innerHTML = '';
      if (!id) { out.appendChild(hint('Paste a valid YouTube video URL.')); return; }
      out.appendChild(hint('Looking up…'));
      fetch('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + id + '&format=json')
        .then(function (r) { if (!r.ok) throw new Error('Video not found or embedding disabled'); return r.json(); })
        .then(function (d) {
          out.innerHTML = '';
          var img = el('img', 'bd-preview-img'); img.src = d.thumbnail_url; img.alt = d.title;
          out.append(img, el('div', 'bd-big', d.title), hint('Channel: ' + d.author_name), hint('Video ID: ' + id));
        })
        .catch(function (e) { out.innerHTML = ''; out.appendChild(hint(e.message)); });
    });
    host.append(field('YouTube video URL', url), toolbar([b]), out,
      hint('Uses YouTube’s public oEmbed service; requires internet.'));
  };

  /* ---------- social tools ---------- */
  function fancyTextTool(defaultStyle, styles) {
    return function () {
      var style;
      textTool({
        sample: 'Hello World 123',
        controls: function () {
          style = selectControl('Style', styles || [['bold', 'Bold'], ['italic', 'Italic'], ['boldItalic', 'Bold italic'], ['sans', 'Sans'], ['sansBold', 'Sans bold'], ['mono', 'Monospace'], ['script', 'Script']], defaultStyle || 'bold');
          return wrapControls([style]);
        },
        transform: function (t) { return C.boldMap(t, style.value); }
      });
    };
  }
  inits['bold-text-generator'] = fancyTextTool('bold');
  inits['facebook-bold-text'] = fancyTextTool('bold');
  inits['twitter-font-generator'] = fancyTextTool('sansBold');
  inits['free-fire-bold-text-generator'] = fancyTextTool('boldItalic');
  inits['linkedin-text-formatter'] = fancyTextTool('bold');
  inits['reddit-text-formatter'] = function () {
    var mode;
    textTool({
      sample: 'This is important and secret',
      controls: function () {
        mode = selectControl('Format', [['bold', '**Bold**'], ['italic', '*Italic*'], ['spoiler', '>!Spoiler!<'], ['quote', '> Quote'], ['code', '`Code`'], ['strike', '~~Strikethrough~~']], 'bold');
        return wrapControls([mode]);
      },
      transform: function (t) {
        var wraps = { bold: ['**', '**'], italic: ['*', '*'], spoiler: ['>!', '!<'], quote: ['> ', ''], code: ['`', '`'], strike: ['~~', '~~'] };
        var w = wraps[mode.value];
        return t.split('\n').map(function (l) { return l ? w[0] + l + w[1] : l; }).join('\n');
      }
    });
  };
  inits['whatsapp-link-generator'] = function () {
    var phone = input('tel', '', { placeholder: '923001234567 (country code + number)' });
    var msg = textarea('Hello! I found you on LetitEdit.', 3);
    var out = el('div', 'bd-output');
    function run() {
      var link = C.whatsappLink(phone.value, msg.value);
      out.innerHTML = '';
      if (!link) { out.appendChild(hint('Enter a phone number with country code.')); return; }
      out.append(el('div', 'bd-big', link));
      var a = el('a', 'bd-btn', 'Test link'); a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer';
      out.appendChild(a);
    }
    [phone, msg].forEach(function (n) { n.addEventListener('input', run); });
    host.append(field('Phone number with country code', phone), field('Pre-filled message', msg), out,
      toolbar([copyBtn(function () { return C.whatsappLink(phone.value, msg.value); }, 'Copy WhatsApp link')]));
    run();
  };
  function postEditor(platform) {
    return function () {
      var name = input('text', platform === 'instagram' ? 'yourusername' : 'Your Name');
      var post = textarea(platform === 'instagram' ? 'Golden hour in the mountains 🏔️\n\n#travel #nature #sunset' : 'Excited to share what I learned building free tools for everyone.\n\n#buildinpublic #webdev', 7);
      var preview = el('div', 'bd-post-preview');
      var stats = hint('');
      function run() {
        preview.innerHTML = '';
        preview.append(el('strong', null, name.value || 'you'), el('p', null, post.value));
        var limit = platform === 'instagram' ? 2200 : 3000;
        stats.textContent = post.value.length + ' / ' + limit + ' characters · ' + (post.value.match(/#\w+/g) || []).length + ' hashtags';
      }
      [name, post].forEach(function (n) { n.addEventListener('input', run); });
      var boldBtn = btn('Make selection bold');
      boldBtn.addEventListener('click', function () {
        var s = post.selectionStart, e = post.selectionEnd;
        if (s === e) return;
        post.value = post.value.slice(0, s) + C.boldMap(post.value.slice(s, e), 'bold') + post.value.slice(e);
        run();
      });
      host.append(field(platform === 'instagram' ? 'Username' : 'Your name', name), field('Post text', post), stats,
        field('Preview', preview), toolbar([boldBtn, copyBtn(function () { return post.value; }, 'Copy post')]));
      run();
    };
  }
  inits['instagram-post-editor'] = postEditor('instagram');
  inits['linkedin-post-editor'] = postEditor('linkedin');

  /* ---------- generators / games / device ---------- */
  function promptTool(kind) {
    return function () {
      var topic, tone;
      textTool({
        inputLabel: 'Topic or task',
        sample: 'learning photography as a beginner',
        controls: function () {
          tone = selectControl('Tone', [['clear and helpful', 'Clear and helpful'], ['friendly', 'Friendly'], ['professional', 'Professional'], ['funny', 'Funny']], 'clear and helpful');
          return wrapControls([tone]);
        },
        transform: function (t) { return C.promptTemplate(kind, t.trim(), tone.value); }
      });
    };
  }
  inits['chatgpt-prompt-generator'] = promptTool('chatgpt');
  inits['chatgpt-prompt-generator-for-coders'] = promptTool('coder');
  inits['poe-prompt-generator'] = promptTool('poe');
  inits['infinite-craft'] = function () {
    var owned = ['Water', 'Fire', 'Earth', 'Air'];
    var selected = [];
    var gridEl = el('div', 'bd-craft-grid');
    var status = hint('Tap two elements to combine them. Discover all recipes!');
    function render() {
      gridEl.innerHTML = '';
      owned.forEach(function (name) {
        var b = btn(name, 'bd-craft-item' + (selected.indexOf(name) !== -1 ? ' bd-craft-selected' : ''));
        b.addEventListener('click', function () { pick(name); });
        gridEl.appendChild(b);
      });
      status.textContent = owned.length + ' elements discovered. ' + (selected.length ? 'Selected: ' + selected.join(' + ') : 'Tap two elements to combine.');
    }
    function pick(name) {
      selected.push(name);
      if (selected.length === 2) {
        var result = C.craftCombine(selected[0], selected[1]);
        if (result) {
          if (owned.indexOf(result) === -1) owned.push(result);
          status.textContent = selected.join(' + ') + ' = ' + result + ' 🎉';
        } else status.textContent = selected.join(' + ') + ' = nothing… try another pair.';
        selected = [];
        setTimeout(render, 900);
        gridEl.innerHTML = ''; owned.forEach(function (n) { var b = btn(n, 'bd-craft-item'); b.addEventListener('click', function () { pick(n); }); gridEl.appendChild(b); });
        return;
      }
      render();
    }
    host.append(status, gridEl, hint('A small original recipe set inspired by element-combining games.'));
    render();
  };
  inits['internet-provider-detector'] = function () {
    var out = el('div', 'bd-output');
    var b = btn('Detect my provider', 'bd-btn-primary');
    b.addEventListener('click', function () {
      out.innerHTML = ''; out.appendChild(hint('Detecting…'));
      fetch('https://ipapi.co/json/')
        .then(function (r) { if (!r.ok) throw new Error('Lookup failed'); return r.json(); })
        .then(function (d) {
          out.innerHTML = '';
          out.append(
            el('div', 'bd-big', d.org || 'Unknown provider'),
            hint('Public IP: ' + (d.ip || '—')),
            hint('Location: ' + [d.city, d.region, d.country_name].filter(Boolean).join(', ')),
            hint('Timezone: ' + (d.timezone || '—'))
          );
        })
        .catch(function () {
          out.innerHTML = '';
          out.appendChild(hint('Could not detect — the lookup service may be blocked or rate-limited. Your connection details were not stored.'));
        });
    });
    host.append(toolbar([b]), out,
      hint('Privacy: detection only runs when you tap the button. It queries the public ipapi.co service, which sees your IP address to answer. Nothing is stored by LetitEdit.'));
  };

  var init = inits[slug];
  if (init) { host.innerHTML = ''; init(); }
  else host.innerHTML = '<p class="bd-hint">This workspace is loading…</p>';
})();
