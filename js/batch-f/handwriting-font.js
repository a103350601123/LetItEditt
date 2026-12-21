/* LetItEdit Handwriting to Font Converter (Batch F).
   Draw each character; export a letter-sheet PNG, an SVG sprite and JSON
   stroke data. Honest scope: no installable TTF/OTF is generated — that
   requires font-engineering tooling. Everything stays on-device. */
(function () {
  'use strict';
  var host = document.getElementById('batchf-handwriting-app');
  if (!host) return;
  var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?\'-'.split('');
  var strokes = {}; /* char -> [ [ {x,y}, ... ], ... ] normalized 0..1 */
  var current = 'A';

  host.innerHTML =
    '<p class="doc-hint">Pick a character, draw it in the box with finger, mouse or pen, then move to the next. ' +
    'Export a letter sheet (PNG), SVG sprite or stroke data (JSON). This does not create an installable TTF/OTF font file.</p>' +
    '<div class="cr-toolbar" role="group" aria-label="Characters" id="hw-chars" style="display:flex;flex-wrap:wrap;gap:6px"></div>' +
    '<div class="cr-canvas-wrap" style="text-align:center">' +
    '<canvas id="hw-canvas" width="360" height="360" aria-label="Draw the selected character" ' +
    'style="width:min(320px,90vw);height:min(320px,90vw);touch-action:none;background:#fff;border:2px solid var(--border,#cbd5e1);border-radius:16px"></canvas>' +
    '<p>Drawing: <strong id="hw-current">A</strong> · <span id="hw-progress">0 of ' + CHARS.length + ' characters drawn</span></p></div>' +
    '<div class="cr-toolbar" style="display:flex;flex-wrap:wrap;gap:8px">' +
    '<button type="button" class="doc-btn" id="hw-clear">Clear character</button>' +
    '<button type="button" class="doc-btn" id="hw-next">Next character →</button>' +
    '<button type="button" class="doc-btn doc-btn-primary" id="hw-png">Download letter sheet PNG</button>' +
    '<button type="button" class="doc-btn" id="hw-svg">Download SVG sprite</button>' +
    '<button type="button" class="doc-btn" id="hw-json">Download stroke data JSON</button>' +
    '</div><p class="doc-hint" id="hw-status" role="status"></p>';

  var charsEl = host.querySelector('#hw-chars');
  var canvas = host.querySelector('#hw-canvas');
  var ctx = canvas.getContext('2d');
  var statusEl = host.querySelector('#hw-status');

  CHARS.forEach(function (ch) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'doc-btn doc-btn-small';
    b.textContent = ch;
    b.dataset.char = ch;
    b.setAttribute('aria-label', 'Draw character ' + ch);
    b.addEventListener('click', function () { select(ch); });
    charsEl.appendChild(b);
  });

  function drawnCount() {
    return CHARS.filter(function (ch) { return strokes[ch] && strokes[ch].length; }).length;
  }
  function redraw() {
    ctx.clearRect(0, 0, 360, 360);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    [90, 180, 270].forEach(function (p) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 360); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(360, p); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(37,99,235,0.10)';
    ctx.font = '700 260px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(current, 180, 190);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    (strokes[current] || []).forEach(function (stroke) {
      ctx.beginPath();
      stroke.forEach(function (pt, i) {
        if (i === 0) ctx.moveTo(pt.x * 360, pt.y * 360);
        else ctx.lineTo(pt.x * 360, pt.y * 360);
      });
      ctx.stroke();
    });
    host.querySelector('#hw-current').textContent = current;
    host.querySelector('#hw-progress').textContent = drawnCount() + ' of ' + CHARS.length + ' characters drawn';
    charsEl.querySelectorAll('button').forEach(function (b) {
      var done = strokes[b.dataset.char] && strokes[b.dataset.char].length;
      b.style.outline = b.dataset.char === current ? '3px solid #2563eb' : '';
      b.style.opacity = done || b.dataset.char === current ? '1' : '0.65';
    });
  }
  function select(ch) { current = ch; redraw(); }

  var drawing = false, activeStroke = null;
  function point(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    };
  }
  canvas.addEventListener('pointerdown', function (e) {
    drawing = true;
    activeStroke = [point(e)];
    if (!strokes[current]) strokes[current] = [];
    strokes[current].push(activeStroke);
    canvas.setPointerCapture(e.pointerId);
    redraw();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drawing || !activeStroke) return;
    activeStroke.push(point(e));
    redraw();
  });
  canvas.addEventListener('pointerup', function () { drawing = false; activeStroke = null; redraw(); });

  host.querySelector('#hw-clear').addEventListener('click', function () {
    strokes[current] = [];
    redraw();
  });
  host.querySelector('#hw-next').addEventListener('click', function () {
    var i = CHARS.indexOf(current);
    select(CHARS[Math.min(CHARS.length - 1, i + 1)]);
  });

  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function requireDrawn() {
    if (!drawnCount()) {
      statusEl.textContent = 'Draw at least one character first.';
      return false;
    }
    return true;
  }
  host.querySelector('#hw-png').addEventListener('click', function () {
    if (!requireDrawn()) return;
    var cols = 8, cell = 180;
    var rows = Math.ceil(CHARS.length / cols);
    var sheet = document.createElement('canvas');
    sheet.width = cols * cell; sheet.height = rows * cell;
    var sctx = sheet.getContext('2d');
    sctx.fillStyle = '#ffffff'; sctx.fillRect(0, 0, sheet.width, sheet.height);
    CHARS.forEach(function (ch, i) {
      var ox = (i % cols) * cell, oy = Math.floor(i / cols) * cell;
      sctx.strokeStyle = '#e2e8f0'; sctx.lineWidth = 1;
      sctx.strokeRect(ox, oy, cell, cell);
      sctx.fillStyle = '#94a3b8'; sctx.font = '16px system-ui, sans-serif';
      sctx.fillText(ch, ox + 8, oy + 22);
      sctx.strokeStyle = '#0f172a'; sctx.lineWidth = 5; sctx.lineCap = 'round'; sctx.lineJoin = 'round';
      (strokes[ch] || []).forEach(function (stroke) {
        sctx.beginPath();
        stroke.forEach(function (pt, j) {
          if (j === 0) sctx.moveTo(ox + pt.x * cell, oy + pt.y * cell);
          else sctx.lineTo(ox + pt.x * cell, oy + pt.y * cell);
        });
        sctx.stroke();
      });
    });
    sheet.toBlob(function (blob) {
      download(blob, 'letitedit-handwriting-letter-sheet.png');
      statusEl.textContent = 'Letter sheet downloaded with ' + drawnCount() + ' drawn characters.';
    }, 'image/png');
  });
  host.querySelector('#hw-svg').addEventListener('click', function () {
    if (!requireDrawn()) return;
    var symbols = CHARS.filter(function (ch) { return strokes[ch] && strokes[ch].length; }).map(function (ch) {
      var paths = strokes[ch].map(function (stroke) {
        return '<path d="M' + stroke.map(function (pt) {
          return (pt.x * 100).toFixed(1) + ' ' + (pt.y * 100).toFixed(1);
        }).join(' L') + '" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>';
      }).join('');
      var id = 'char-' + ch.codePointAt(0);
      return '<symbol id="' + id + '" viewBox="0 0 100 100"><title>' + ch + '</title>' + paths + '</symbol>';
    }).join('\n');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg">\n' + symbols + '\n</svg>\n';
    download(new Blob([svg], { type: 'image/svg+xml' }), 'letitedit-handwriting-sprite.svg');
    statusEl.textContent = 'SVG sprite downloaded. Use each symbol by its character code id.';
  });
  host.querySelector('#hw-json').addEventListener('click', function () {
    if (!requireDrawn()) return;
    var data = { tool: 'LetitEdit Handwriting to Font Converter', note: 'Stroke data only — not an installable font file.', characters: strokes };
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'letitedit-handwriting-strokes.json');
    statusEl.textContent = 'Stroke data JSON downloaded.';
  });

  redraw();
})();
