/* LetItEdit Batch D workspace UI. Original implementation, local-only. */
(function () {
  'use strict';
  var host = document.getElementById('batchd-tool-app');
  if (!host) return;
  var slug = host.getAttribute('data-batchd-tool');
  var C = window.LETITEDIT_BATCHD;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function field(label, input) { var w = el('label', 'bd-field'); w.appendChild(el('span', 'bd-label', label)); w.appendChild(input); return w; }
  function input(type, value, attrs) { var i = el('input', 'bd-input'); i.type = type || 'text'; if (value != null) i.value = value; if (attrs) Object.keys(attrs).forEach(function (k) { i.setAttribute(k, attrs[k]); }); return i; }
  function textarea(value, rows) { var t = el('textarea', 'bd-input bd-area'); t.rows = rows || 6; t.value = value || ''; return t; }
  function select(options, value) { var s = el('select', 'bd-input'); options.forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.appendChild(op); }); return s; }
  function btn(label, cls) { var b = el('button', 'bd-btn ' + (cls || ''), label); b.type = 'button'; return b; }
  function toolbar() { return el('div', 'bd-toolbar'); }
  function outputBox() { var o = el('div', 'bd-output'); o.setAttribute('aria-live', 'polite'); return o; }
  function errorBox() { var e = el('p', 'bd-error'); e.hidden = true; e.setAttribute('role', 'alert'); return e; }
  function showError(box, err) { box.textContent = err ? err.message : ''; box.hidden = !err; }
  function copyBtn(getText) { var b = btn('Copy result'); b.addEventListener('click', function () { var t = getText(); if (!t) return; navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = 'Copy result'; }, 1600); }); }); return b; }
  function downloadBtn(label, getBlob) { var b = btn(label); b.addEventListener('click', function () { var r = getBlob(); if (!r) return; var a = el('a'); a.href = URL.createObjectURL(r.blob); a.download = r.name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }); return b; }
  function textBlob(text) { return new Blob([text], { type: 'text/plain;charset=utf-8' }); }
  function lines(text) { return String(text || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function bigResult(out, text, sub) { out.innerHTML = ''; out.appendChild(el('div', 'bd-big', text)); if (sub) out.appendChild(el('p', 'bd-hint', sub)); }
  function listResult(out, items) { out.innerHTML = ''; var ul = el('ul', 'bd-list'); items.forEach(function (i) { ul.appendChild(el('li', null, i)); }); out.appendChild(ul); }
  function grid(children) { var g = el('div', 'bd-grid'); children.forEach(function (c) { g.appendChild(c); }); return g; }

  var inits = {};

  /* ---------- invoice / quotation ---------- */
  function docTool(kind) {
    return function () {
      var title = kind === 'invoice' ? 'Invoice' : 'Quotation';
      var from = input('text', '', { placeholder: 'Your business name' });
      var to = input('text', '', { placeholder: 'Client name' });
      var number = input('text', kind === 'invoice' ? 'INV-001' : 'QT-001');
      var date = input('date', new Date().toISOString().slice(0, 10));
      var currency = select([['$', 'USD $'], ['€', 'EUR €'], ['£', 'GBP £'], ['Rs ', 'PKR Rs'], ['₹', 'INR ₹']], '$');
      var tax = input('number', 0, { min: 0, step: '0.01' });
      var discount = input('number', 0, { min: 0, max: 100, step: '0.01' });
      var notes = textarea(kind === 'invoice' ? 'Payment due within 14 days. Thank you for your business.' : 'This quotation is valid for 14 days.', 2);
      var itemsWrap = el('div', 'bd-items');
      var preview = el('div', 'bd-doc-preview');
      function addItem(desc, qty, rate) {
        var row = el('div', 'bd-item-row');
        var d = input('text', desc || '', { placeholder: 'Description', 'aria-label': 'Item description' });
        var q = input('number', qty || 1, { min: 0, step: '0.01', 'aria-label': 'Quantity' });
        var r = input('number', rate || 0, { min: 0, step: '0.01', 'aria-label': 'Rate' });
        var del = btn('Remove', 'bd-btn-small'); del.addEventListener('click', function () { row.remove(); render(); });
        [d, q, r].forEach(function (i) { i.addEventListener('input', render); });
        row.append(d, q, r, del); itemsWrap.appendChild(row);
      }
      function items() { return Array.from(itemsWrap.children).map(function (row) { var i = row.querySelectorAll('input'); return { desc: i[0].value, qty: i[1].value, rate: i[2].value }; }); }
      function render() {
        var t = C.docTotals(items(), tax.value, discount.value); var cur = currency.value;
        preview.innerHTML = '';
        preview.appendChild(el('h3', 'bd-doc-title', title + ' ' + number.value));
        preview.appendChild(el('p', 'bd-hint', 'From: ' + (from.value || 'Your business') + ' · To: ' + (to.value || 'Client') + ' · Date: ' + date.value));
        var table = el('table', 'bd-table');
        table.innerHTML = '<thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>';
        var body = el('tbody');
        items().forEach(function (it) { var tr = el('tr'); [it.desc || '—', it.qty, cur + Number(it.rate || 0).toFixed(2), cur + (Number(it.qty || 0) * Number(it.rate || 0)).toFixed(2)].forEach(function (v) { tr.appendChild(el('td', null, v)); }); body.appendChild(tr); });
        table.appendChild(body); preview.appendChild(table);
        [['Subtotal', t.subtotal], ['Discount', -t.discount], ['Tax', t.tax], ['Total', t.total]].forEach(function (row) {
          var p = el('p', 'bd-doc-total' + (row[0] === 'Total' ? ' bd-doc-grand' : ''), row[0] + ': ' + cur + row[1].toFixed(2)); preview.appendChild(p);
        });
        if (notes.value) preview.appendChild(el('p', 'bd-hint', notes.value));
      }
      var add = btn('Add item'); add.addEventListener('click', function () { addItem('', 1, 0); render(); });
      var print = btn('Download PDF (print)', 'bd-btn-primary');
      print.addEventListener('click', function () {
        var w = window.open('', '_blank'); if (!w) return;
        w.document.write('<html><head><title>' + title + ' ' + number.value + '</title><style>body{font-family:Arial,sans-serif;padding:40px;color:#0f172a}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left}.bd-doc-total{text-align:right}.bd-doc-grand{font-weight:bold;font-size:18px}</style></head><body>' + preview.innerHTML + '</body></html>');
        w.document.close(); w.focus(); w.print();
      });
      [from, to, number, date, currency, tax, discount, notes].forEach(function (i) { i.addEventListener('input', render); i.addEventListener('change', render); });
      addItem('Design service', 1, 250); addItem('Hosting (monthly)', 1, 20);
      var bar = toolbar(); bar.append(add, print);
      host.append(grid([field('From', from), field('To', to), field(title + ' number', number), field('Date', date), field('Currency', currency), field('Tax %', tax), field('Discount %', discount)]),
        el('p', 'bd-label', 'Items — description, quantity, rate'), itemsWrap, field('Notes', notes), bar, preview);
      render();
    };
  }
  inits['invoice-generator'] = docTool('invoice');
  inits['quotation-generator'] = docTool('quotation');

  /* ---------- simple generators ---------- */
  function generatorTool(opts) {
    return function () {
      var count = input('number', opts.count || 10, { min: 1, max: 200 });
      var extra = opts.extra ? opts.extra() : null;
      var out = outputBox(); var last = [];
      var gen = btn('Generate', 'bd-btn-primary');
      function run() { last = opts.make(Number(count.value) || 10, extra); listResult(out, last); }
      gen.addEventListener('click', run);
      var bar = toolbar(); bar.append(gen, copyBtn(function () { return last.join('\n'); }),
        downloadBtn('Download .txt', function () { return { blob: textBlob(last.join('\n')), name: slug + '.txt' }; }));
      var fields = [field('How many?', count)]; if (extra && extra.field) fields.push(extra.field);
      host.append(grid(fields), bar, out); run();
    };
  }
  inits['random-word-generator'] = generatorTool({ make: function (n) { return C.randomWords(n); } });
  inits['random-phone-number-generator'] = generatorTool({ make: function (n) { return Array.from({ length: n }, function () { return C.randomPhone(); }); } });
  inits['california-street-address-generator'] = generatorTool({ make: function (n) { return Array.from({ length: n }, function () { return C.californiaAddress(); }); } });
  inits['japanese-username-generator'] = generatorTool({ make: function (n) { return Array.from({ length: n }, function () { return C.japaneseUsername(); }); } });
  inits['xbox-gamertag-generator'] = generatorTool({ make: function (n) { return Array.from({ length: n }, function () { return C.xboxGamertag(); }); } });
  inits['godly-name-generator'] = generatorTool({ make: function (n) { return Array.from({ length: n }, function () { return C.godlyName(); }); } });
  inits['pictionary-word-generator'] = generatorTool({ count: 5, make: function (n) { return Array.from({ length: n }, function () { return C.pictionaryWord(); }); } });
  inits['random-anime-character-generator'] = generatorTool({ count: 5, make: function (n) { return Array.from({ length: n }, function () { var a = C.animeCharacter(); return a.name + ', ' + a.age + ' — ' + a.role + '; power: ' + a.power; }); } });

  inits['random-number-generator'] = function () {
    var min = input('number', 1), max = input('number', 100), count = input('number', 10, { min: 1, max: 1000 });
    var decimals = input('number', 0, { min: 0, max: 10 });
    var unique = select([['no', 'Allow repeats'], ['yes', 'Unique only']], 'no');
    var sort = select([['none', 'Random order'], ['asc', 'Smallest first'], ['desc', 'Largest first']], 'none');
    var out = outputBox(), err = errorBox(), last = [];
    var gen = btn('Generate numbers', 'bd-btn-primary');
    function run() {
      try { last = C.randomNumbers({ min: min.value, max: max.value, count: count.value, decimals: decimals.value, unique: unique.value === 'yes', sort: sort.value }); showError(err, null); listResult(out, last.map(String)); }
      catch (e) { showError(err, e); }
    }
    gen.addEventListener('click', run);
    var bar = toolbar(); bar.append(gen, copyBtn(function () { return last.join(', '); }));
    host.append(grid([field('Minimum', min), field('Maximum', max), field('How many?', count), field('Decimal places', decimals), field('Duplicates', unique), field('Sort', sort)]), bar, err, out); run();
  };

  inits['random-word-from-text-generator'] = function () {
    var text = textarea('Paste any paragraph here and the tool will pick random words from your own text for games, prompts or sampling.', 6);
    var count = input('number', 10, { min: 1, max: 200 });
    var out = outputBox(), err = errorBox(), last = [];
    var gen = btn('Pick random words', 'bd-btn-primary');
    gen.addEventListener('click', function () {
      var pool = C.wordsFromText(text.value);
      if (!pool.length) { showError(err, new Error('Paste some text first.')); return; }
      showError(err, null);
      last = Array.from({ length: Number(count.value) || 10 }, function () { return pool[Math.floor(Math.random() * pool.length)]; });
      listResult(out, last);
    });
    var bar = toolbar(); bar.append(gen, copyBtn(function () { return last.join('\n'); }));
    host.append(field('Your text', text), grid([field('How many words?', count)]), bar, err, out);
  };

  inits['random-name-drawing-generator'] = function () {
    var names = textarea('Ayesha\nBilal\nChen\nDana\nElias\nFatima', 7);
    var winners = input('number', 1, { min: 1, max: 50 });
    var out = outputBox(), err = errorBox();
    var draw = btn('Draw winner(s)', 'bd-btn-primary');
    draw.addEventListener('click', function () {
      var list = lines(names.value);
      if (list.length < 2) { showError(err, new Error('Add at least 2 names, one per line.')); return; }
      showError(err, null);
      var shuffled = C.shuffle(Math.random, list);
      bigResult(out, shuffled.slice(0, Math.min(Number(winners.value) || 1, list.length)).join(', '), 'Drawn from ' + list.length + ' names.');
    });
    var bar = toolbar(); bar.append(draw);
    host.append(field('Names, one per line', names), grid([field('Number of winners', winners)]), bar, err, out);
  };

  inits['business-identity-generator'] = function () {
    var industry = input('text', '', { placeholder: 'e.g. Design, Bakery, Tech (optional)' });
    var out = outputBox(); var last = null;
    var gen = btn('Generate identity', 'bd-btn-primary');
    function run() {
      last = C.businessIdentity(industry.value.trim());
      out.innerHTML = '';
      var card = el('div', 'bd-identity');
      var mono = el('div', 'bd-monogram', last.monogram); mono.style.background = last.palette[0];
      var text = el('div'); text.appendChild(el('div', 'bd-big', last.name)); text.appendChild(el('p', 'bd-hint', last.tagline));
      var sw = el('div', 'bd-swatches');
      last.palette.forEach(function (c) { var s = el('span', 'bd-swatch', c); s.style.background = c; sw.appendChild(s); });
      text.appendChild(sw); card.append(mono, text); out.appendChild(card);
    }
    gen.addEventListener('click', run);
    var bar = toolbar(); bar.append(gen, copyBtn(function () { return last ? last.name + '\n' + last.tagline + '\nColors: ' + last.palette.join(', ') : ''; }));
    host.append(grid([field('Industry (optional)', industry)]), bar, out); run();
  };

  inits['flag-maker'] = function () {
    var layout = select([['h3', '3 horizontal stripes'], ['v3', '3 vertical stripes'], ['h2', '2 horizontal stripes'], ['cross', 'Cross'], ['circle', 'Circle in center']], 'h3');
    var c1 = input('color', '#2563eb'), c2 = input('color', '#ffffff'), c3 = input('color', '#dc2626');
    var canvas = el('canvas', 'bd-canvas'); canvas.width = 900; canvas.height = 600;
    function draw() {
      var x = canvas.getContext('2d'); var W = 900, H = 600;
      if (layout.value === 'h3') { [c1, c2, c3].forEach(function (c, i) { x.fillStyle = c.value; x.fillRect(0, i * H / 3, W, H / 3); }); }
      else if (layout.value === 'v3') { [c1, c2, c3].forEach(function (c, i) { x.fillStyle = c.value; x.fillRect(i * W / 3, 0, W / 3, H); }); }
      else if (layout.value === 'h2') { x.fillStyle = c1.value; x.fillRect(0, 0, W, H / 2); x.fillStyle = c2.value; x.fillRect(0, H / 2, W, H / 2); }
      else if (layout.value === 'cross') { x.fillStyle = c1.value; x.fillRect(0, 0, W, H); x.fillStyle = c2.value; x.fillRect(W * 0.36, 0, W * 0.28, H); x.fillRect(0, H * 0.36, W, H * 0.28); x.fillStyle = c3.value; x.fillRect(W * 0.43, 0, W * 0.14, H); x.fillRect(0, H * 0.43, W, H * 0.14); }
      else { x.fillStyle = c1.value; x.fillRect(0, 0, W, H); x.fillStyle = c2.value; x.beginPath(); x.arc(W / 2, H / 2, H * 0.3, 0, 7); x.fill(); x.fillStyle = c3.value; x.beginPath(); x.arc(W / 2, H / 2, H * 0.18, 0, 7); x.fill(); }
    }
    [layout, c1, c2, c3].forEach(function (i) { i.addEventListener('input', draw); i.addEventListener('change', draw); });
    var dl = btn('Download PNG', 'bd-btn-primary');
    dl.addEventListener('click', function () { canvas.toBlob(function (b) { var a = el('a'); a.href = URL.createObjectURL(b); a.download = 'flag.png'; a.click(); }); });
    var random = btn('Random colors');
    random.addEventListener('click', function () { [c1, c2, c3].forEach(function (c) { c.value = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'); }); draw(); });
    var bar = toolbar(); bar.append(dl, random);
    host.append(grid([field('Layout', layout), field('Color 1', c1), field('Color 2', c2), field('Color 3', c3)]), canvas, bar); draw();
  };

  inits['random-art-drawing-generator'] = function () {
    var canvas = el('canvas', 'bd-canvas'); canvas.width = 900; canvas.height = 600;
    var style = select([['shapes', 'Geometric shapes'], ['lines', 'Flowing lines'], ['dots', 'Dot field']], 'shapes');
    function draw() {
      var x = canvas.getContext('2d'); var rng = Math.random;
      x.fillStyle = '#0f172a'; x.fillRect(0, 0, 900, 600);
      var palette = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#f8fafc'];
      for (var i = 0; i < 90; i++) {
        x.fillStyle = x.strokeStyle = palette[Math.floor(rng() * palette.length)];
        x.globalAlpha = 0.35 + rng() * 0.65;
        if (style.value === 'shapes') { if (rng() < 0.5) { x.beginPath(); x.arc(rng() * 900, rng() * 600, 8 + rng() * 70, 0, 7); x.fill(); } else x.fillRect(rng() * 900, rng() * 600, 10 + rng() * 120, 10 + rng() * 120); }
        else if (style.value === 'lines') { x.lineWidth = 1 + rng() * 5; x.beginPath(); x.moveTo(rng() * 900, rng() * 600); x.bezierCurveTo(rng() * 900, rng() * 600, rng() * 900, rng() * 600, rng() * 900, rng() * 600); x.stroke(); }
        else { x.beginPath(); x.arc(rng() * 900, rng() * 600, 2 + rng() * 9, 0, 7); x.fill(); }
      }
      x.globalAlpha = 1;
    }
    var gen = btn('Generate art', 'bd-btn-primary'); gen.addEventListener('click', draw);
    var dl = btn('Download PNG');
    dl.addEventListener('click', function () { canvas.toBlob(function (b) { var a = el('a'); a.href = URL.createObjectURL(b); a.download = 'random-art.png'; a.click(); }); });
    var bar = toolbar(); bar.append(gen, dl);
    host.append(grid([field('Style', style)]), canvas, bar); draw();
  };

  inits['ai-prompt-generator'] = function () {
    var topic = input('text', '', { placeholder: 'e.g. starting a small bakery' });
    var style = select([['clear and practical', 'Clear and practical'], ['friendly and simple', 'Friendly and simple'], ['professional and detailed', 'Professional and detailed'], ['creative and playful', 'Creative and playful']], 'clear and practical');
    var audience = input('text', '', { placeholder: 'e.g. complete beginners' });
    var out = textarea('', 7); out.readOnly = true;
    var gen = btn('Generate prompt', 'bd-btn-primary');
    function run() { out.value = C.aiPrompt(topic.value, style.value, audience.value); }
    gen.addEventListener('click', run);
    var bar = toolbar(); bar.append(gen, copyBtn(function () { return out.value; }));
    host.append(grid([field('Topic', topic), field('Style', style), field('Audience', audience)]), bar, field('Your prompt', out)); run();
  };

  /* ---------- counters ---------- */
  function counterTool(opts) {
    return function () {
      var count = 0, target = opts.target || 0;
      var display = el('div', 'bd-counter-display', '0');
      var sub = el('p', 'bd-hint', opts.hint || 'Tap the big button, or press Space / ↑. ↓ subtracts.');
      var plus = btn(opts.plusLabel || '+ Count', 'bd-btn-primary bd-btn-huge');
      var minus = btn('−1'), reset = btn('Reset');
      function render() { display.textContent = String(count); if (target) sub.textContent = count + ' of ' + target + (count >= target ? ' — complete ✓' : ' · ' + (target - count) + ' to go'); }
      plus.addEventListener('click', function () { count++; render(); if (navigator.vibrate) navigator.vibrate(10); });
      minus.addEventListener('click', function () { count = Math.max(0, count - 1); render(); });
      reset.addEventListener('click', function () { count = 0; render(); });
      host.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); count++; render(); } if (e.key === 'ArrowDown') { count = Math.max(0, count - 1); render(); } });
      host.tabIndex = 0;
      var bar = toolbar(); bar.append(minus, reset);
      host.append(display, sub, plus, bar); render();
    };
  }
  inits['tally-counter'] = counterTool({});
  inits['naam-japa-counter'] = counterTool({ target: 108, plusLabel: '+ Jap', hint: 'One mala is 108. Tap for each repetition.' });
  inits['radha-naam-jap-counter'] = counterTool({ target: 108, plusLabel: '+ Radha Naam', hint: 'One mala is 108. Tap for each repetition.' });
  inits['rosary-prayer-counter'] = counterTool({ target: 53, plusLabel: '+ Prayer', hint: 'A five-decade rosary has 53 Hail Marys. Tap for each prayer.' });

  inits['automatic-counter'] = function () {
    var count = 0, timer = null;
    var startAt = input('number', 0), step = input('number', 1), speed = input('number', 500, { min: 10, step: 10 });
    var display = el('div', 'bd-counter-display', '0');
    var start = btn('Start', 'bd-btn-primary'), stop = btn('Stop'), reset = btn('Reset');
    start.addEventListener('click', function () { if (timer) return; count = Number(startAt.value) || 0; timer = setInterval(function () { count += Number(step.value) || 1; display.textContent = String(count); }, Math.max(10, Number(speed.value) || 500)); });
    stop.addEventListener('click', function () { clearInterval(timer); timer = null; });
    reset.addEventListener('click', function () { stop.click(); count = Number(startAt.value) || 0; display.textContent = String(count); });
    var bar = toolbar(); bar.append(start, stop, reset);
    host.append(grid([field('Start at', startAt), field('Step', step), field('Speed (ms per step)', speed)]), display, bar);
  };

  inits['digit-counter'] = function () {
    var text = textarea('Order 4521 has 3 items and 12 boxes.', 5);
    var out = outputBox();
    function run() { var r = C.digitCount(text.value); bigResult(out, r.digits + ' digits', r.characters + ' characters · ' + r.letters + ' letters · ' + r.words + ' words'); }
    text.addEventListener('input', run);
    host.append(field('Your text', text), out); run();
  };

  inits['birth-year-calculator'] = function () {
    var age = input('number', 25, { min: 0, max: 130 });
    var birthday = select([['yes', 'Yes, already had it this year'], ['no', 'Not yet this year'], ['unsure', 'Not sure']], 'unsure');
    var out = outputBox(), err = errorBox();
    function run() {
      try {
        var years = C.birthYear(age.value, new Date().getFullYear(), birthday.value === 'yes' ? true : birthday.value === 'no' ? false : undefined);
        if (birthday.value === 'unsure') years = C.birthYear(age.value, new Date().getFullYear(), false);
        showError(err, null);
        bigResult(out, years.join(' or '), 'Possible birth year' + (years.length > 1 ? 's, depending on whether the birthday has happened yet this year.' : '.'));
      } catch (e) { showError(err, e); }
    }
    [age, birthday].forEach(function (i) { i.addEventListener('input', run); i.addEventListener('change', run); });
    host.append(grid([field('Age', age), field('Birthday this year?', birthday)]), err, out); run();
  };

  inits['lucky-number-calculator'] = function () {
    var name = input('text', '', { placeholder: 'Enter a name' });
    var out = outputBox(), err = errorBox();
    function run() {
      if (!name.value.trim()) { out.innerHTML = ''; return; }
      try { var r = C.luckyNumber(name.value); showError(err, null); bigResult(out, String(r.number), 'Letter values add up to ' + r.sum + ', reduced to a single digit. For fun only.'); }
      catch (e) { showError(err, e); }
    }
    name.addEventListener('input', run);
    host.append(grid([field('Name', name)]), err, out);
  };

  /* ---------- games ---------- */
  function diceTool(sides, label) {
    return function () {
      var count = input('number', 1, { min: 1, max: 20 });
      var out = outputBox();
      var roll = btn('Roll ' + label, 'bd-btn-primary bd-btn-huge');
      roll.addEventListener('click', function () {
        var rolls = C.diceRoll(sides, Number(count.value) || 1);
        bigResult(out, rolls.join(' · '), rolls.length > 1 ? 'Total: ' + rolls.reduce(function (a, b) { return a + b; }, 0) : '');
      });
      host.append(grid([field('How many dice?', count)]), roll, out);
    };
  }
  inits['dice-roller'] = diceTool(6, 'dice');
  inits['d20-dice-roller'] = diceTool(20, 'D20');
  inits['d2-dice-roller'] = diceTool(2, 'D2');
  inits['dnd-dice-roller'] = function () {
    var sides = select([['4', 'D4'], ['6', 'D6'], ['8', 'D8'], ['10', 'D10'], ['12', 'D12'], ['20', 'D20'], ['100', 'D100']], '20');
    var count = input('number', 1, { min: 1, max: 20 });
    var modifier = input('number', 0);
    var out = outputBox();
    var roll = btn('Roll', 'bd-btn-primary bd-btn-huge');
    roll.addEventListener('click', function () {
      var rolls = C.diceRoll(Number(sides.value), Number(count.value) || 1);
      var total = rolls.reduce(function (a, b) { return a + b; }, 0) + (Number(modifier.value) || 0);
      bigResult(out, String(total), 'Rolls: ' + rolls.join(', ') + (Number(modifier.value) ? ' · modifier ' + modifier.value : ''));
    });
    host.append(grid([field('Die', sides), field('How many?', count), field('Modifier', modifier)]), roll, out);
  };
  function coinTool(label) {
    return function () {
      var out = outputBox(); var heads = 0, tails = 0;
      var flip = btn(label, 'bd-btn-primary bd-btn-huge');
      flip.addEventListener('click', function () {
        var r = C.coinFlip(); if (r === 'Heads') heads++; else tails++;
        bigResult(out, r, 'Heads ' + heads + ' · Tails ' + tails);
      });
      host.append(flip, out);
    };
  }
  inits['heads-or-tails-coin-flip'] = coinTool('Flip the coin');
  inits['flip-indian-coin'] = coinTool('Flip the Indian coin (₹)');

  inits['spin-the-wheel'] = function () {
    var entries = textarea('Pizza\nBurger\nSushi\nPasta\nSalad\nTacos', 7);
    var canvas = el('canvas', 'bd-canvas bd-wheel'); canvas.width = 560; canvas.height = 560;
    var out = outputBox(), err = errorBox();
    var angle = 0, spinning = false;
    var colors = ['#2563eb', '#db2777', '#059669', '#ea580c', '#7c3aed', '#0891b2', '#dc2626', '#65a30d'];
    function draw() {
      var list = lines(entries.value); var x = canvas.getContext('2d');
      x.clearRect(0, 0, 560, 560);
      if (!list.length) return;
      var slice = Math.PI * 2 / list.length;
      list.forEach(function (name, i) {
        x.beginPath(); x.moveTo(280, 280);
        x.arc(280, 280, 260, angle + i * slice, angle + (i + 1) * slice);
        x.fillStyle = colors[i % colors.length]; x.fill();
        x.save(); x.translate(280, 280); x.rotate(angle + (i + 0.5) * slice);
        x.fillStyle = '#fff'; x.font = 'bold 20px sans-serif'; x.textAlign = 'right';
        x.fillText(name.slice(0, 18), 245, 7); x.restore();
      });
      x.beginPath(); x.arc(280, 280, 34, 0, 7); x.fillStyle = '#0f172a'; x.fill();
      x.fillStyle = '#0f172a'; x.beginPath(); x.moveTo(262, 2); x.lineTo(298, 2); x.lineTo(280, 38); x.fill();
    }
    var spin = btn('Spin the wheel', 'bd-btn-primary bd-btn-huge');
    spin.addEventListener('click', function () {
      var list = lines(entries.value);
      if (list.length < 2) { showError(err, new Error('Add at least 2 entries, one per line.')); return; }
      if (spinning) return; spinning = true; showError(err, null);
      spin.disabled = true; spin.textContent = 'Spinning…'; spin.setAttribute('aria-busy', 'true');
      out.innerHTML = ''; out.appendChild(el('p', 'bd-hint bd-spinning', 'Spinning the wheel…'));
      var target = angle + Math.PI * 2 * (5 + Math.random() * 3) + Math.random() * Math.PI * 2;
      var start = performance.now(), from = angle;
      (function frame(now) {
        var t = Math.min(1, (now - start) / 4200); var ease = 1 - Math.pow(1 - t, 3);
        angle = from + (target - from) * ease; draw();
        if (t < 1) requestAnimationFrame(frame);
        else {
          spinning = false;
          spin.disabled = false; spin.textContent = 'Spin again'; spin.removeAttribute('aria-busy');
          var slice = Math.PI * 2 / list.length;
          var pointer = ((Math.PI * 1.5 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          var winner = list[Math.floor(pointer / slice) % list.length];
          bigResult(out, '🏆 Winner: ' + winner, 'Chosen from ' + list.length + ' entries. Spin again for another pick.');
        }
      })(start);
    });
    entries.addEventListener('input', draw);
    host.append(field('Entries, one per line', entries), canvas, spin, err, out); draw();
  };

  inits['secret-santa-generator'] = function () {
    var names = textarea('Ayesha\nBilal\nChen\nDana\nElias', 7);
    var out = outputBox(), err = errorBox();
    var gen = btn('Generate pairings', 'bd-btn-primary');
    gen.addEventListener('click', function () {
      try { var pairs = C.secretSanta(lines(names.value)); showError(err, null); listResult(out, pairs.map(function (p) { return p.giver + ' → buys for ' + p.receiver; })); }
      catch (e) { showError(err, e); }
    });
    host.append(field('Names, one per line (at least 3)', names), gen, err, out);
  };

  inits['typing-hacker'] = function () {
    var code = 'function greet(name) {\n  const message = "Hello, " + name;\n  console.log(message);\n  return message.toUpperCase();\n}\n\nconst users = ["Ayesha", "Bilal", "Chen"];\nusers.forEach(function (u) { greet(u); });\n\n// Access granted. Welcome back, operator.';
    var screen = el('pre', 'bd-hacker', 'Press any key or tap here to start typing like a hacker…');
    screen.tabIndex = 0; var pos = 0;
    function type() { pos = Math.min(code.length, pos + 3); screen.textContent = code.slice(0, pos) + '▌'; if (pos >= code.length) pos = 0; }
    screen.addEventListener('keydown', function (e) { e.preventDefault(); type(); });
    screen.addEventListener('pointerdown', function () { screen.focus(); type(); });
    var reset = btn('Reset'); reset.addEventListener('click', function () { pos = 0; screen.textContent = 'Press any key or tap here to start typing like a hacker…'; });
    host.append(screen, reset);
  };

  inits['keyboard-simulator'] = function () {
    var out = textarea('', 4); out.placeholder = 'Tap keys below — your text appears here.';
    var rows = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    var wrap = el('div', 'bd-keyboard');
    rows.forEach(function (row) {
      var r = el('div', 'bd-key-row');
      row.split('').forEach(function (k) { var b = btn(k, 'bd-key'); b.addEventListener('click', function () { out.value += k; }); r.appendChild(b); });
      wrap.appendChild(r);
    });
    var bottom = el('div', 'bd-key-row');
    var space = btn('Space', 'bd-key bd-key-wide'); space.addEventListener('click', function () { out.value += ' '; });
    var back = btn('⌫', 'bd-key'); back.addEventListener('click', function () { out.value = out.value.slice(0, -1); });
    var clear = btn('Clear', 'bd-key'); clear.addEventListener('click', function () { out.value = ''; });
    bottom.append(space, back, clear); wrap.appendChild(bottom);
    var bar = toolbar(); bar.append(copyBtn(function () { return out.value; }));
    host.append(field('Typed text', out), wrap, bar);
  };

  inits['mouse-simulator'] = function () {
    var pad = el('div', 'bd-mouse-pad', 'Move your finger or mouse here');
    var out = outputBox(); var clicks = 0, moves = 0;
    pad.addEventListener('pointermove', function (e) { moves++; var r = pad.getBoundingClientRect(); bigResult(out, Math.round(e.clientX - r.left) + ', ' + Math.round(e.clientY - r.top), 'Moves: ' + moves + ' · Clicks/taps: ' + clicks); });
    pad.addEventListener('pointerdown', function () { clicks++; if (navigator.vibrate) navigator.vibrate(10); });
    host.append(pad, out);
  };

  inits['tetris-game'] = function () {
    var canvas = el('canvas', 'bd-canvas bd-tetris'); canvas.width = 300; canvas.height = 600;
    var status = el('p', 'bd-hint', 'Arrow keys / A D to move, ↑ or W to rotate, ↓ to drop faster, Space for hard drop. Touch buttons below on mobile.');
    var scoreEl = el('div', 'bd-big', 'Score 0');
    var board, piece, px, py, score, timer, over;
    var COLORS = { I: '#22d3ee', O: '#facc15', T: '#a78bfa', S: '#4ade80', Z: '#f87171', J: '#60a5fa', L: '#fb923c' };
    var KEYS = Object.keys(C.SHAPES);
    function spawn() {
      var k = KEYS[Math.floor(Math.random() * KEYS.length)];
      piece = { shape: C.SHAPES[k].map(function (r) { return r.slice(); }), color: COLORS[k] };
      px = 3; py = -1;
      if (C.collides(board, piece.shape, px, py)) { over = true; clearInterval(timer); status.textContent = 'Game over — final score ' + score + '. Press Start to play again.'; }
    }
    function draw() {
      var x = canvas.getContext('2d'); x.fillStyle = '#0f172a'; x.fillRect(0, 0, 300, 600);
      board.forEach(function (row, r) { row.forEach(function (cell, c) { if (cell) { x.fillStyle = cell; x.fillRect(c * 30 + 1, r * 30 + 1, 28, 28); } }); });
      if (piece) piece.shape.forEach(function (row, r) { row.forEach(function (cell, c) { if (cell && py + r >= 0) { x.fillStyle = piece.color; x.fillRect((px + c) * 30 + 1, (py + r) * 30 + 1, 28, 28); } }); });
      scoreEl.textContent = 'Score ' + score;
    }
    function step() {
      if (over) return;
      if (!C.collides(board, piece.shape, px, py + 1)) py++;
      else { var res = C.mergeAndClear(board, piece.shape, px, py, piece.color); board = res.board; score += [0, 100, 300, 500, 800][res.cleared] || 0; spawn(); }
      draw();
    }
    function move(dx) { if (!over && !C.collides(board, piece.shape, px + dx, py)) { px += dx; draw(); } }
    function rotate() { if (over) return; var r = C.rotateMatrix(piece.shape); if (!C.collides(board, r, px, py)) { piece.shape = r; draw(); } }
    function hardDrop() { if (over) return; while (!C.collides(board, piece.shape, px, py + 1)) py++; step(); }
    var start = btn('Start game', 'bd-btn-primary');
    start.addEventListener('click', function () { board = C.emptyBoard(10, 20); score = 0; over = false; spawn(); draw(); clearInterval(timer); timer = setInterval(step, 550); canvas.focus(); });
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a') move(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd') move(1);
      else if (e.key === 'ArrowUp' || e.key === 'w') rotate();
      else if (e.key === 'ArrowDown') step();
      else if (e.code === 'Space') { e.preventDefault(); hardDrop(); }
      else return;
      e.preventDefault();
    });
    var controls = el('div', 'bd-key-row');
    [['←', function () { move(-1); }], ['⟳', rotate], ['→', function () { move(1); }], ['↓', step], ['Drop', hardDrop]].forEach(function (pair) {
      var b = btn(pair[0], 'bd-key'); b.addEventListener('click', pair[1]); controls.appendChild(b);
    });
    board = C.emptyBoard(10, 20); score = 0; over = true; piece = null;
    host.append(scoreEl, canvas, controls, start, status); draw();
  };

  inits['missile-interceptor-game'] = function () {
    var canvas = el('canvas', 'bd-canvas'); canvas.width = 900; canvas.height = 520;
    var status = el('p', 'bd-hint', 'Tap or click where a missile is heading to intercept it. Protect the city — 3 hits and it is over.');
    var scoreEl = el('div', 'bd-big', 'Score 0 · City health 3');
    var missiles = [], blasts = [], score = 0, health = 3, running = false, raf, lastSpawn = 0;
    function frame(now) {
      if (!running) return;
      var x = canvas.getContext('2d');
      x.fillStyle = '#0b1226'; x.fillRect(0, 0, 900, 520);
      x.fillStyle = '#1e293b'; x.fillRect(0, 480, 900, 40);
      x.fillStyle = '#fbbf24'; for (var i = 0; i < 12; i++) x.fillRect(60 + i * 68, 448 - (i % 3) * 14, 40, 32 + (i % 3) * 14);
      if (now - lastSpawn > Math.max(450, 1100 - score * 18)) { lastSpawn = now; missiles.push({ x: Math.random() * 860 + 20, y: -10, vx: (Math.random() - 0.5) * 0.7, vy: 1.1 + Math.random() * 1.3 + score * 0.02 }); }
      missiles = missiles.filter(function (m) {
        m.x += m.vx; m.y += m.vy;
        x.strokeStyle = '#f87171'; x.lineWidth = 3; x.beginPath(); x.moveTo(m.x - m.vx * 14, m.y - m.vy * 14); x.lineTo(m.x, m.y); x.stroke();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(m.x, m.y, 4, 0, 7); x.fill();
        var hit = blasts.some(function (b) { return Math.hypot(b.x - m.x, b.y - m.y) < b.r; });
        if (hit) { score++; return false; }
        if (m.y >= 480) { health--; return false; }
        return true;
      });
      blasts = blasts.filter(function (b) { b.r += 2.4; x.strokeStyle = 'rgba(96,165,250,0.8)'; x.lineWidth = 3; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.stroke(); return b.r < 62; });
      scoreEl.textContent = 'Score ' + score + ' · City health ' + health;
      if (health <= 0) { running = false; status.textContent = 'Game over — you intercepted ' + score + ' missiles. Press Start to play again.'; return; }
      raf = requestAnimationFrame(frame);
    }
    canvas.addEventListener('pointerdown', function (e) {
      var r = canvas.getBoundingClientRect();
      blasts.push({ x: (e.clientX - r.left) * 900 / r.width, y: (e.clientY - r.top) * 520 / r.height, r: 6 });
    });
    var start = btn('Start game', 'bd-btn-primary');
    start.addEventListener('click', function () { missiles = []; blasts = []; score = 0; health = 3; running = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); });
    host.append(scoreEl, canvas, start, status);
  };

  /* ---------- device testers ---------- */
  inits['keyboard-tester'] = function () {
    var out = outputBox(); var pressed = {};
    var display = el('div', 'bd-big', 'Press any key');
    var list = el('p', 'bd-hint', 'Keys tested: none yet');
    host.tabIndex = 0;
    host.addEventListener('keydown', function (e) {
      e.preventDefault();
      pressed[e.code] = true;
      display.textContent = e.key === ' ' ? 'Space' : e.key;
      list.textContent = 'Code: ' + e.code + ' · Key code: ' + e.keyCode + ' · Keys tested (' + Object.keys(pressed).length + '): ' + Object.keys(pressed).join(', ');
    });
    var focusBtn = btn('Tap here, then press keys', 'bd-btn-primary');
    focusBtn.addEventListener('click', function () { host.focus(); });
    out.append(display, list);
    host.append(focusBtn, out);
  };

  inits['mouse-tester'] = function () {
    var pad = el('div', 'bd-mouse-pad', 'Click, double-click, right-click and scroll inside this pad');
    var out = outputBox();
    var counts = { left: 0, middle: 0, right: 0, double: 0, scroll: 0, moves: 0 };
    function render(extra) { bigResult(out, 'Left ' + counts.left + ' · Right ' + counts.right + ' · Middle ' + counts.middle, 'Double-clicks: ' + counts.double + ' · Scroll events: ' + counts.scroll + ' · Moves: ' + counts.moves + (extra ? ' · ' + extra : '')); }
    pad.addEventListener('mousedown', function (e) { counts[['left', 'middle', 'right'][e.button] || 'left']++; render('Last button: ' + ['left', 'middle', 'right'][e.button]); });
    pad.addEventListener('dblclick', function () { counts.double++; render(); });
    pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    pad.addEventListener('wheel', function () { counts.scroll++; render(); }, { passive: true });
    pad.addEventListener('pointermove', function () { counts.moves++; if (counts.moves % 10 === 0) render(); });
    host.append(pad, out); render();
  };

  inits['phone-vibration-tester'] = function () {
    var out = outputBox();
    var supported = 'vibrate' in navigator;
    var patterns = [['Short buzz', [200]], ['Long buzz', [800]], ['Double buzz', [200, 120, 200]], ['SOS pattern', [150, 100, 150, 100, 150, 300, 400, 100, 400, 100, 400, 300, 150, 100, 150, 100, 150]]];
    var bar = toolbar();
    patterns.forEach(function (p) {
      var b = btn(p[0], 'bd-btn-primary');
      b.addEventListener('click', function () {
        if (!supported) { bigResult(out, 'Not supported', 'This browser or device does not expose vibration. Try Chrome on Android.'); return; }
        navigator.vibrate(p[1]); bigResult(out, 'Vibrating…', p[0] + ' pattern sent to your phone.');
      });
      bar.appendChild(b);
    });
    var stop = btn('Stop'); stop.addEventListener('click', function () { if (supported) navigator.vibrate(0); });
    bar.appendChild(stop);
    host.append(el('p', 'bd-hint', supported ? 'Your browser supports vibration. Tap a pattern.' : 'Vibration is not available in this browser (common on iPhone and desktop).'), bar, out);
  };

  inits['display-type-checker'] = function () {
    var out = outputBox();
    function render() {
      var dpr = window.devicePixelRatio || 1;
      var rows = [
        'Screen: ' + screen.width + ' × ' + screen.height + ' CSS px',
        'Physical pixels (approx): ' + Math.round(screen.width * dpr) + ' × ' + Math.round(screen.height * dpr),
        'Device pixel ratio: ' + dpr,
        'Color depth: ' + screen.colorDepth + '-bit',
        'Viewport: ' + window.innerWidth + ' × ' + window.innerHeight,
        'Orientation: ' + (screen.orientation ? screen.orientation.type : (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait')),
        'Touch points: ' + (navigator.maxTouchPoints || 0),
        'Color gamut: ' + (matchMedia('(color-gamut: rec2020)').matches ? 'Rec.2020' : matchMedia('(color-gamut: p3)').matches ? 'Display P3' : 'sRGB'),
        'HDR: ' + (matchMedia('(dynamic-range: high)').matches ? 'supported' : 'not reported')
      ];
      listResult(out, rows);
    }
    window.addEventListener('resize', render);
    host.append(out); render();
  };

  inits['location-checker'] = function () {
    var out = outputBox();
    var btnEl = btn('Check my location', 'bd-btn-primary bd-btn-huge');
    btnEl.addEventListener('click', function () {
      if (!navigator.geolocation) { bigResult(out, 'Not supported', 'This browser does not provide location.'); return; }
      bigResult(out, 'Locating…', 'Your browser will ask for permission. Coordinates stay on this page.');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var c = pos.coords;
        listResult(out, [
          'Latitude: ' + c.latitude.toFixed(6),
          'Longitude: ' + c.longitude.toFixed(6),
          'Accuracy: ±' + Math.round(c.accuracy) + ' m',
          c.altitude != null ? 'Altitude: ' + Math.round(c.altitude) + ' m' : 'Altitude: not reported',
          c.speed != null ? 'Speed: ' + (c.speed * 3.6).toFixed(1) + ' km/h' : 'Speed: not reported',
          'Map: https://www.openstreetmap.org/?mlat=' + c.latitude + '&mlon=' + c.longitude + '#map=15/' + c.latitude + '/' + c.longitude
        ]);
      }, function (err) { bigResult(out, 'Location unavailable', err.message + ' — check location permission for this site.'); }, { enableHighAccuracy: true, timeout: 15000 });
    });
    host.append(el('p', 'bd-hint', 'Uses your device GPS/browser location only after you tap and allow it. Nothing is uploaded.'), btnEl, out);
  };

  /* ---------- SEO ---------- */
  inits['open-graph-preview'] = function () {
    var title = input('text', 'My page title'), desc = textarea('A short, clear description of the page that makes people want to click.', 2);
    var url = input('url', 'https://example.com/page'), image = input('url', '', { placeholder: 'https://example.com/cover.jpg' });
    var site = input('text', 'Example');
    var card = el('div', 'bd-og-card');
    var tags = textarea('', 8); tags.readOnly = true;
    function render() {
      card.innerHTML = '';
      if (image.value) { var img = el('img', 'bd-og-img'); img.src = image.value; img.alt = ''; card.appendChild(img); }
      var body = el('div', 'bd-og-body');
      body.appendChild(el('p', 'bd-hint', (C.extractDomains(url.value)[0] || 'example.com').toUpperCase()));
      body.appendChild(el('strong', null, title.value || 'Page title'));
      body.appendChild(el('p', 'bd-hint', desc.value));
      card.appendChild(body);
      tags.value = C.openGraphTags({ title: title.value, description: desc.value, url: url.value, image: image.value, siteName: site.value });
    }
    [title, desc, url, image, site].forEach(function (i) { i.addEventListener('input', render); });
    var bar = toolbar(); bar.append(copyBtn(function () { return tags.value; }));
    host.append(grid([field('Title', title), field('Site name', site), field('Page URL', url), field('Image URL', image)]), field('Description', desc), el('p', 'bd-label', 'Social preview'), card, field('Meta tags to paste in <head>', tags), bar);
    render();
  };

  inits['utm-link-generator'] = function () {
    var base = input('url', 'https://example.com/landing');
    var source = input('text', 'newsletter'), medium = input('text', 'email'), campaign = input('text', 'spring-launch');
    var term = input('text', ''), content = input('text', '');
    var out = textarea('', 3); out.readOnly = true; var err = errorBox();
    function render() {
      try { out.value = C.utmLink(base.value, { source: source.value, medium: medium.value, campaign: campaign.value, term: term.value, content: content.value }); showError(err, null); }
      catch (e) { showError(err, e); }
    }
    [base, source, medium, campaign, term, content].forEach(function (i) { i.addEventListener('input', render); });
    var bar = toolbar(); bar.append(copyBtn(function () { return out.value; }));
    host.append(grid([field('Website URL', base), field('Campaign source', source), field('Campaign medium', medium), field('Campaign name', campaign), field('Term (optional)', term), field('Content (optional)', content)]), err, field('Your UTM link', out), bar);
    render();
  };

  inits['google-drive-direct-download'] = function () {
    var link = input('url', '', { placeholder: 'https://drive.google.com/file/d/FILE_ID/view?usp=sharing' });
    var out = textarea('', 3); out.readOnly = true; var err = errorBox();
    function render() {
      if (!link.value.trim()) { out.value = ''; showError(err, null); return; }
      try { out.value = C.driveDirectLink(link.value); showError(err, null); } catch (e) { showError(err, e); }
    }
    link.addEventListener('input', render);
    var bar = toolbar(); bar.append(copyBtn(function () { return out.value; }));
    host.append(field('Google Drive sharing link', link), err, field('Direct download link', out), bar,
      el('p', 'bd-hint', 'The file must be shared as “Anyone with the link” for the direct link to work for other people.'));
  };

  inits['domain-extractor'] = function () {
    var text = textarea('Paste any text, HTML or list of links here.\nhttps://www.example.com/page and blog.test.org/post will be extracted.', 7);
    var out = outputBox(); var last = [];
    function render() { last = C.extractDomains(text.value); listResult(out, last.length ? last : ['No domains found yet.']); }
    text.addEventListener('input', render);
    var bar = toolbar(); bar.append(copyBtn(function () { return last.join('\n'); }),
      downloadBtn('Download .txt', function () { return { blob: textBlob(last.join('\n')), name: 'domains.txt' }; }));
    host.append(field('Text or links', text), bar, out); render();
  };

  inits['favicon-extractor'] = function () {
    var domain = input('text', '', { placeholder: 'example.com' });
    var out = outputBox(), err = errorBox();
    var go = btn('Extract favicon', 'bd-btn-primary');
    go.addEventListener('click', function () {
      try {
        var r = C.faviconUrls(domain.value); showError(err, null);
        out.innerHTML = '';
        [['Direct /favicon.ico', r.direct], ['Google favicon service (128px)', r.google]].forEach(function (pair) {
          var row = el('div', 'bd-favicon-row');
          var img = el('img', 'bd-favicon-img'); img.src = pair[1]; img.alt = r.domain + ' favicon';
          var a = el('a', null, pair[0]); a.href = pair[1]; a.target = '_blank'; a.rel = 'noopener';
          row.append(img, a); out.appendChild(row);
        });
        out.appendChild(el('p', 'bd-hint', 'Right-click or long-press an icon to save it. Only use another site’s logo where you have the right to.'));
      } catch (e) { showError(err, e); }
    });
    host.append(grid([field('Domain', domain)]), go, err, out);
  };

  inits['qr-code-scanner'] = function () {
    var out = outputBox();
    var video = el('video', 'bd-canvas'); video.playsInline = true; video.muted = true;
    var file = input('file', null, { accept: 'image/*' });
    var startBtn = btn('Start camera scan', 'bd-btn-primary');
    var stream = null, timer = null;
    function showResult(text) { bigResult(out, text, 'Decoded QR content. Check links carefully before opening them.'); }
    function stop() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; clearInterval(timer); }
    startBtn.addEventListener('click', function () {
      if (!('BarcodeDetector' in window)) { bigResult(out, 'Camera scanning not supported here', 'This browser has no built-in barcode detector. Upload a QR image below, or try Chrome on Android/desktop.'); return; }
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (s) {
        stream = s; video.srcObject = s; video.play();
        var detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        timer = setInterval(function () {
          detector.detect(video).then(function (codes) { if (codes.length) { showResult(codes[0].rawValue); stop(); } }).catch(function () {});
        }, 400);
      }).catch(function (e) { bigResult(out, 'Camera unavailable', e.message); });
    });
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      if (!('BarcodeDetector' in window)) { bigResult(out, 'Image scanning not supported here', 'This browser has no built-in barcode detector. Try Chrome on Android/desktop.'); return; }
      createImageBitmap(file.files[0]).then(function (bmp) {
        return new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp);
      }).then(function (codes) { showResult(codes.length ? codes[0].rawValue : 'No QR code found in that image.'); })
        .catch(function (e) { bigResult(out, 'Could not scan image', e.message); });
    });
    host.append(el('p', 'bd-hint', 'Scanning happens on your device; camera frames are not uploaded.'), startBtn, video, field('Or upload a QR image', file), out);
  };

  inits['url-to-qr-code'] = function () {
    var url = input('url', 'https://letitedit.com', { placeholder: 'https://example.com' });
    var size = select([['256', '256 px'], ['512', '512 px'], ['1024', '1024 px']], '512');
    var canvas = el('canvas', 'bd-canvas bd-qr');
    var err = errorBox();
    function render() {
      var core = window.LETITEDIT_QR;
      if (!core || !core.qrMatrix) { showError(err, new Error('QR engine failed to load. Reload the page.')); return; }
      try {
        var matrix = core.qrMatrix(url.value.trim() || ' ', 'M');
        var n = matrix.length, px = Number(size.value);
        canvas.width = px; canvas.height = px;
        var x = canvas.getContext('2d'); var cell = px / (n + 8);
        x.fillStyle = '#fff'; x.fillRect(0, 0, px, px); x.fillStyle = '#0f172a';
        matrix.forEach(function (row, r) { row.forEach(function (cellOn, c) { if (cellOn) x.fillRect((c + 4) * cell, (r + 4) * cell, Math.ceil(cell), Math.ceil(cell)); }); });
        showError(err, null);
      } catch (e) { showError(err, e); }
    }
    [url, size].forEach(function (i) { i.addEventListener('input', render); i.addEventListener('change', render); });
    var dl = btn('Download PNG', 'bd-btn-primary');
    dl.addEventListener('click', function () { canvas.toBlob(function (b) { var a = el('a'); a.href = URL.createObjectURL(b); a.download = 'url-qr-code.png'; a.click(); }); });
    document.addEventListener('letitedit:qr-ready', render);
    host.append(grid([field('URL', url), field('Size', size)]), canvas, err, dl); render();
  };

  if (inits[slug]) { host.innerHTML = ''; inits[slug](); }
  else host.textContent = 'This workspace failed to load. Please reload the page.';
})();
