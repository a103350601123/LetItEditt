/* LetItEdit Batch E pure logic. Original implementation, local-only.
   Works in browser (window.LETITEDIT_BATCHE) and Node tests. */
(function (root) {
  'use strict';

  /* ---------- text ---------- */
  function redactText(text, opts) {
    opts = opts || {};
    var block = opts.block || '█';
    var out = String(text || '');
    if (opts.emails !== false) out = out.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, function (m) { return block.repeat(Math.min(m.length, 16)); });
    if (opts.phones !== false) out = out.replace(/(\+?\d[\d\s()-]{7,}\d)/g, function (m) { return m.replace(/\d/g, block); });
    if (opts.numbers) out = out.replace(/\d/g, block);
    (opts.words || []).forEach(function (w) {
      if (!w) return;
      out = out.split(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')).join(block.repeat(Math.max(3, w.length)));
    });
    return out;
  }
  function bionicReading(text) {
    return String(text || '').replace(/[A-Za-zÀ-ÿ]+/g, function (w) {
      var n = w.length <= 3 ? 1 : Math.ceil(w.length / 2);
      return '**' + w.slice(0, n) + '**' + w.slice(n);
    });
  }
  var ADJECTIVES = ('beautiful big small large tiny happy sad quick slow bright dark red blue green yellow orange purple pink brown black white golden silver wooden plastic metal soft hard rough smooth sharp sweet sour bitter salty fresh old new young ancient modern strong weak heavy light tall short long wide narrow deep shallow high low good bad great terrible wonderful amazing awful lovely pretty ugly clean dirty empty full open closed free busy easy difficult simple hard soft loud quiet hot cold warm cool dry wet fast slow rich poor safe dangerous happy angry calm brave kind cruel funny serious proud shy polite rude honest lazy smart silly strange normal special common rare important different same first last next other').split(' ');
  function findAdjectives(text) {
    var set = {}; ADJECTIVES.forEach(function (a) { set[a] = 1; });
    var found = [];
    String(text || '').toLowerCase().match(/[a-z]+/g)?.forEach(function (w) {
      if (set[w] || /(ous|ful|less|able|ible|ive|ish|est)$/.test(w) && w.length > 4) found.push(w);
    });
    return found;
  }
  function splitText(text, opts) {
    opts = opts || {};
    var t = String(text || '');
    if (opts.mode === 'chars') {
      var n = Math.max(1, opts.size || 100), parts = [];
      for (var i = 0; i < t.length; i += n) parts.push(t.slice(i, i + n));
      return parts;
    }
    if (opts.mode === 'words') {
      var words = t.split(/\s+/).filter(Boolean), m = Math.max(1, opts.size || 50), out = [];
      for (var j = 0; j < words.length; j += m) out.push(words.slice(j, j + m).join(' '));
      return out;
    }
    return t.split(opts.delimiter || '\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function wordWrap(text, width) {
    width = Math.max(10, width || 80);
    return String(text || '').split('\n').map(function (para) {
      var words = para.split(/\s+/).filter(Boolean), lines = [], cur = '';
      words.forEach(function (w) {
        if ((cur + ' ' + w).trim().length > width && cur) { lines.push(cur); cur = w; }
        else cur = (cur + ' ' + w).trim();
      });
      if (cur) lines.push(cur);
      return lines.join('\n');
    }).join('\n');
  }
  function curlyQuotes(text) {
    return String(text || '')
      .replace(/"([^"]*)"/g, '“$1”')
      .replace(/(\w)'(\w)/g, '$1’$2')
      .replace(/'([^']*)'/g, '‘$1’')
      .replace(/--/g, '—').replace(/\.\.\./g, '…');
  }
  function textToList(text, style) {
    var lines = String(text || '').split(/[\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    return lines.map(function (l, i) {
      if (style === 'number') return (i + 1) + '. ' + l;
      if (style === 'html') return '<li>' + l + '</li>';
      if (style === 'check') return '- [ ] ' + l;
      if (style === 'comma') return l;
      return '- ' + l;
    }).join(style === 'comma' ? ', ' : '\n');
  }
  function prefixSuffix(text, prefix, suffix, skipEmpty) {
    return String(text || '').split('\n').map(function (l) {
      if (skipEmpty && !l.trim()) return l;
      return (prefix || '') + l + (suffix || '');
    }).join('\n');
  }
  function textFilter(text, opts) {
    opts = opts || {};
    var lines = String(text || '').split('\n');
    return lines.filter(function (l) {
      if (opts.contains && l.toLowerCase().indexOf(opts.contains.toLowerCase()) === -1) return false;
      if (opts.excludes && l.toLowerCase().indexOf(opts.excludes.toLowerCase()) !== -1) return false;
      if (opts.minLength && l.trim().length < opts.minLength) return false;
      if (opts.startsWith && l.trim().toLowerCase().indexOf(opts.startsWith.toLowerCase()) !== 0) return false;
      return true;
    }).join('\n');
  }
  function parseCsv(text) {
    var rows = [], row = [], cell = '', quoted = false, t = String(text || '');
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (quoted) {
        if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim() !== ''; }); });
  }
  function toCsv(rows) {
    return rows.map(function (r) {
      return r.map(function (c) {
        c = String(c == null ? '' : c);
        return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
      }).join(',');
    }).join('\n');
  }
  function bankStatement(text) {
    var rows = parseCsv(text);
    if (rows.length && /date|description|amount|debit|credit|balance/i.test(rows[0].join(' '))) {
      var head = rows[0].map(function (h) { return h.trim(); });
      var body = rows.slice(1);
      var totalIn = 0, totalOut = 0;
      body.forEach(function (r) {
        r.forEach(function (c, i) {
          var v = parseFloat(String(c).replace(/[^0-9.-]/g, ''));
          if (!isNaN(v) && /credit|deposit|in/i.test(head[i] || '')) totalIn += Math.abs(v);
          if (!isNaN(v) && /debit|withdraw|out/i.test(head[i] || '')) totalOut += Math.abs(v);
        });
      });
      return { headers: head, rows: body, totalIn: totalIn, totalOut: totalOut, csv: toCsv([head].concat(body)) };
    }
    // plain text lines: date description amount
    var parsed = [];
    String(text || '').split('\n').forEach(function (line) {
      var m = line.trim().match(/^(\d{1,4}[-/]\d{1,2}[-/]\d{1,4})\s+(.+?)\s+(-?[\d,]+\.\d{2})\s*$/);
      if (m) parsed.push([m[1], m[2], m[3]]);
    });
    var tin = 0, tout = 0;
    parsed.forEach(function (r) { var v = parseFloat(r[2].replace(/,/g, '')); if (v >= 0) tin += v; else tout += -v; });
    return { headers: ['Date', 'Description', 'Amount'], rows: parsed, totalIn: tin, totalOut: tout, csv: toCsv([['Date', 'Description', 'Amount']].concat(parsed)) };
  }
  function richTextToMarkdown(html) {
    var s = String(html || '');
    s = s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, function (m, n, t) { return '\n' + '#'.repeat(+n) + ' ' + stripTags(t) + '\n'; });
    s = s.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
    s = s.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**');
    s = s.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, '*$2*');
    s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
    s = s.replace(/<\/(p|div|ul|ol|tr)>/gi, '\n\n').replace(/<br\s*\/?>/gi, '\n');
    s = stripTags(s);
    return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
  }
  function stripTags(s) { return String(s).replace(/<[^>]+>/g, ''); }

  /* ---------- developer ---------- */
  function harEntries(text) {
    var har = JSON.parse(text);
    var entries = (har.log && har.log.entries) || [];
    return entries.map(function (e) {
      return {
        method: e.request && e.request.method, url: e.request && e.request.url,
        status: e.response && e.response.status,
        time: Math.round(e.time || 0),
        size: (e.response && e.response.content && e.response.content.size) || 0,
        type: (e.response && e.response.content && e.response.content.mimeType) || ''
      };
    });
  }
  function harSanitize(text) {
    var har = JSON.parse(text);
    var secret = /authorization|cookie|token|password|secret|api[-_]?key|session/i;
    function scrub(obj) {
      if (Array.isArray(obj)) return obj.map(scrub);
      if (obj && typeof obj === 'object') {
        var out = {};
        Object.keys(obj).forEach(function (k) {
          if (k === 'name' && secret.test(String(obj[k]))) out[k] = obj[k];
          else if (k === 'value' && secret.test(String(obj.name || ''))) out[k] = '[REDACTED]';
          else if (secret.test(k) && typeof obj[k] === 'string') out[k] = '[REDACTED]';
          else out[k] = scrub(obj[k]);
        });
        return out;
      }
      if (typeof obj === 'string') return obj.replace(/([?&](?:token|key|password|secret|session)=)[^&]*/gi, '$1[REDACTED]');
      return obj;
    }
    return JSON.stringify(scrub(har), null, 2);
  }
  function cssSpecificity(selector) {
    var s = String(selector || '');
    var ids = (s.match(/#[\w-]+/g) || []).length;
    var classes = (s.match(/\.[\w-]+/g) || []).length + (s.match(/\[[^\]]+\]/g) || []).length +
      (s.match(/:(?!:)[a-z-]+(\([^)]*\))?/gi) || []).filter(function (p) { return !/^:(before|after|first-line|first-letter)/i.test(p); }).length;
    var elements = (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[a-z-]+(\([^)]*\))?/gi, ' ').match(/[a-z][\w-]*/gi) || []).length +
      (s.match(/::[a-z-]+/gi) || []).length;
    return { ids: ids, classes: classes, elements: elements, score: ids * 100 + classes * 10 + elements };
  }
  var BUGS = [
    ['Null pointer', 'Reading a property of undefined/null crashes the page.', 'Check the value exists before using it, or use optional chaining (?.)'],
    ['Off-by-one loop', 'Loop runs one time too many and reads past the array end.', 'Use i < length, not i <= length.'],
    ['Async race', 'Two requests finish out of order and stale data wins.', 'Track a request id and ignore older responses.'],
    ['Memory leak', 'Event listeners are added on every render and never removed.', 'Remove listeners in cleanup / on unmount.'],
    ['Timezone shift', 'A date parsed as UTC shows as the previous day locally.', 'Parse date-only strings as local time.'],
    ['Floating point money', '0.1 + 0.2 gives 0.30000000000000004 in totals.', 'Store money as integer cents.'],
    ['CSS z-index war', 'Modal appears under the header despite a huge z-index.', 'Check stacking contexts (transform/opacity on parents).'],
    ['Infinite re-render', 'State updates during render trigger render again forever.', 'Move the update into an event handler or effect.']
  ];
  function programmingBug(seed) {
    var i = Math.abs(Math.floor(seed == null ? Math.random() * BUGS.length : seed)) % BUGS.length;
    return { title: BUGS[i][0], symptom: BUGS[i][1], fix: BUGS[i][2] };
  }
  function pixelWidth(text, fontSize) {
    var widths = { i: 0.28, l: 0.28, j: 0.3, f: 0.32, t: 0.36, r: 0.38, ' ': 0.3, m: 0.86, w: 0.8, W: 0.94, M: 0.88 };
    var units = 0;
    String(text || '').split('').forEach(function (c) {
      units += widths[c] || (/[A-Z]/.test(c) ? 0.68 : /[0-9]/.test(c) ? 0.56 : 0.52);
    });
    return Math.round(units * (fontSize || 16) * 10) / 10;
  }
  function inlineCss(html, css) {
    var rules = {};
    String(css || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{}]+)\{([^{}]*)\}/g, function (m, sel, body) {
      sel.split(',').forEach(function (s) { rules[s.trim()] = (rules[s.trim()] || '') + body.trim(); });
      return m;
    });
    var out = String(html || '');
    Object.keys(rules).forEach(function (sel) {
      var decl = rules[sel].replace(/\s+/g, ' ').trim();
      if (sel[0] === '.') {
        var cls = sel.slice(1);
        out = out.replace(new RegExp('(<[^>]*class="[^"]*\\b' + cls + '\\b[^"]*")', 'g'), function (tag) {
          return /style="/.test(tag) ? tag.replace(/style="/, 'style="' + decl + ' ') : tag + ' style="' + decl + '"';
        });
      } else if (sel[0] === '#') {
        var id = sel.slice(1);
        out = out.replace(new RegExp('(<[^>]*id="' + id + '")', 'g'), function (tag) {
          return /style="/.test(tag) ? tag.replace(/style="/, 'style="' + decl + ' ') : tag + ' style="' + decl + '"';
        });
      } else if (/^[a-z][\w-]*$/i.test(sel)) {
        out = out.replace(new RegExp('<' + sel + '(\\s[^>]*)?>', 'gi'), function (tag) {
          if (/style="/.test(tag)) return tag.replace(/style="/, 'style="' + decl + ' ');
          return tag.replace(/>$/, ' style="' + decl + '">');
        });
      }
    });
    return out;
  }
  function aspectPixels(w, h, targetW, targetH) {
    w = +w; h = +h;
    if (!w || !h) return null;
    if (targetW) return { width: +targetW, height: Math.round(targetW * h / w) };
    if (targetH) return { width: Math.round(targetH * w / h), height: +targetH };
    return { width: w, height: h };
  }
  function dedupeCss(css) {
    var seen = {}, removed = 0;
    var out = String(css || '').replace(/([^{}]+)\{([^{}]*)\}/g, function (m, sel, body) {
      var key = sel.trim().replace(/\s+/g, ' ') + '{' + body.trim().replace(/\s+/g, ' ') + '}';
      if (seen[key]) { removed++; return ''; }
      seen[key] = 1;
      // dedupe declarations inside rule, last wins
      var decls = {}, order = [];
      body.split(';').forEach(function (d) {
        var i = d.indexOf(':'); if (i === -1) return;
        var prop = d.slice(0, i).trim().toLowerCase();
        if (!decls[prop]) order.push(prop);
        decls[prop] = d.slice(i + 1).trim();
      });
      return sel.trim() + ' {\n' + order.map(function (p) { return '  ' + p + ': ' + decls[p] + ';'; }).join('\n') + '\n}\n';
    });
    return { css: out.trim(), removed: removed };
  }
  function extractSvgs(html) {
    return String(html || '').match(/<svg[\s\S]*?<\/svg>/gi) || [];
  }
  function svgToCss(svg) {
    var encoded = encodeURIComponent(String(svg || '').trim()).replace(/'/g, '%27').replace(/"/g, '%22');
    return 'background-image: url("data:image/svg+xml,' + encoded + '");';
  }
  function placeholderSvg(w, h, bg, fg, text) {
    w = Math.min(2000, Math.max(10, +w || 600)); h = Math.min(2000, Math.max(10, +h || 400));
    var label = String(text || (w + ' × ' + h)).replace(/[<>&"]/g, '');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<rect width="100%" height="100%" fill="' + (bg || '#e2e8f0') + '"/>' +
      '<text x="50%" y="50%" font-family="Arial,sans-serif" font-size="' + Math.max(14, Math.min(w, h) / 8) + '" fill="' + (fg || '#64748b') + '" text-anchor="middle" dominant-baseline="middle">' + label + '</text></svg>';
  }
  function jsonToTable(text) {
    var data = JSON.parse(text);
    if (!Array.isArray(data)) data = [data];
    var headers = [];
    data.forEach(function (row) { Object.keys(row || {}).forEach(function (k) { if (headers.indexOf(k) === -1) headers.push(k); }); });
    var rows = data.map(function (row) { return headers.map(function (h) { var v = row ? row[h] : ''; return v != null && typeof v === 'object' ? JSON.stringify(v) : String(v == null ? '' : v); }); });
    return { headers: headers, rows: rows, csv: toCsv([headers].concat(rows)) };
  }
  function chartDataFromCsv(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return { labels: [], values: [] };
    var labels = [], values = [];
    rows.slice(1).forEach(function (r) {
      var v = parseFloat(String(r[1] || '').replace(/[^0-9.-]/g, ''));
      if (!isNaN(v)) { labels.push(r[0]); values.push(v); }
    });
    return { labels: labels, values: values, title: rows[0][1] || 'Value' };
  }
  function chartDataFromXml(text) {
    var labels = [], values = [];
    var re = /<(\w+)[^>]*>([^<]+)<\/\1>/g, m, pending = null;
    var pairs = {};
    while ((m = re.exec(String(text || '')))) {
      var v = parseFloat(m[2]);
      if (!isNaN(v) && pending) { labels.push(pending); values.push(v); pending = null; }
      else if (isNaN(v)) pending = m[2].trim();
    }
    return { labels: labels, values: values, title: 'Value' };
  }
  function csvToSql(text, table) {
    var rows = parseCsv(text);
    if (!rows.length) return '';
    table = String(table || 'my_table').replace(/[^\w]/g, '_');
    var head = rows[0].map(function (h) { return h.trim().replace(/[^\w]/g, '_'); });
    return rows.slice(1).map(function (r) {
      var vals = r.map(function (c) {
        return /^-?\d+(\.\d+)?$/.test(c.trim()) ? c.trim() : "'" + c.replace(/'/g, "''") + "'";
      });
      return 'INSERT INTO ' + table + ' (' + head.join(', ') + ') VALUES (' + vals.join(', ') + ');';
    }).join('\n');
  }
  var GIT_COMMANDS = {
    'git status': 'Shows changed, staged and untracked files.',
    'git add .': 'Stages all changes for the next commit.',
    'git commit -m "message"': 'Saves staged changes as a commit with a message.',
    'git push': 'Uploads your commits to the remote repository.',
    'git pull': 'Downloads and merges remote changes.',
    'git branch': 'Lists branches; current branch is marked with *.',
    'git checkout -b feature': 'Creates and switches to a new branch named feature.',
    'git log --oneline': 'Shows commit history, one line per commit.',
    'git diff': 'Shows unstaged changes as a diff.',
    'git clone <url>': 'Copies a remote repository to your computer.'
  };

  /* ---------- image pattern logic (pure pixel ops) ---------- */
  function quantizeColor(r, g, b, levels) {
    var step = 255 / (levels - 1);
    return [r, g, b].map(function (v) { return Math.round(Math.round(v / step) * step); });
  }
  function nearestPalette(r, g, b, palette) {
    var best = palette[0], bd = 1e9;
    palette.forEach(function (p) {
      var d = (r - p[0]) * (r - p[0]) + (g - p[1]) * (g - p[1]) + (b - p[2]) * (b - p[2]);
      if (d < bd) { bd = d; best = p; }
    });
    return best;
  }
  var THREAD_PALETTE = [[255,255,255],[0,0,0],[237,28,36],[255,127,39],[255,242,0],[34,177,76],[0,162,232],[63,72,204],[163,73,164],[255,174,201],[185,122,87],[127,127,127],[195,195,195],[136,0,21],[255,201,14],[181,230,29]];
  function ditherPixel(gray, x, y) {
    var bayer = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
    var t = (bayer[y % 4][x % 4] + 0.5) / 16 * 255;
    return gray > t ? 255 : 0;
  }
  function stringArtPins(count, size) {
    var pins = [];
    for (var i = 0; i < count; i++) {
      var a = i / count * Math.PI * 2;
      pins.push([size / 2 + Math.cos(a) * size * 0.48, size / 2 + Math.sin(a) * size * 0.48]);
    }
    return pins;
  }

  /* ---------- social / generators ---------- */
  function boldMap(text, style) {
    var maps = {
      bold: [0x1D400, 0x1D41A, 0x1D7CE],
      italic: [0x1D434, 0x1D44E, null],
      boldItalic: [0x1D468, 0x1D482, null],
      sans: [0x1D5A0, 0x1D5BA, 0x1D7E2],
      sansBold: [0x1D5D4, 0x1D5EE, 0x1D7EC],
      mono: [0x1D670, 0x1D68A, 0x1D7F6],
      script: [0x1D49C, 0x1D4B6, null]
    };
    var m = maps[style] || maps.bold;
    return String(text || '').split('').map(function (c) {
      var code = c.charCodeAt(0);
      if (code >= 65 && code <= 90 && m[0]) return String.fromCodePoint(m[0] + code - 65);
      if (code >= 97 && code <= 122 && m[1]) {
        if (style === 'italic' && c === 'h') return 'ℎ';
        return String.fromCodePoint(m[1] + code - 97);
      }
      if (code >= 48 && code <= 57 && m[2]) return String.fromCodePoint(m[2] + code - 48);
      return c;
    }).join('');
  }
  function whatsappLink(phone, message) {
    var digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return '';
    return 'https://wa.me/' + digits + (message ? '?text=' + encodeURIComponent(message) : '');
  }
  function playlistId(url) {
    var m = String(url || '').match(/[?&]list=([\w-]+)/);
    return m ? m[1] : '';
  }
  function videoId(url) {
    var m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{6,})/);
    return m ? m[1] : '';
  }
  function promptTemplate(kind, topic, tone) {
    topic = topic || 'your topic'; tone = tone || 'clear and helpful';
    if (kind === 'coder') return 'Act as a senior software engineer. Task: ' + topic + '. Explain your approach first, then give clean, commented code with error handling, and finish with how to test it. Tone: ' + tone + '.';
    if (kind === 'poe') return 'You are a helpful AI assistant. Topic: ' + topic + '. Answer step by step in a ' + tone + ' tone, with examples, and ask one clarifying question at the end.';
    return 'Act as an expert on ' + topic + '. Write a ' + tone + ' response with a short introduction, 3-5 key points with examples, and a practical conclusion. Avoid fluff.';
  }
  var CRAFT = {
    'water+fire': 'Steam', 'earth+water': 'Mud', 'earth+fire': 'Lava', 'air+fire': 'Smoke',
    'air+water': 'Rain', 'earth+air': 'Dust', 'mud+fire': 'Brick', 'steam+earth': 'Geyser',
    'lava+water': 'Stone', 'rain+earth': 'Plant', 'plant+fire': 'Ash', 'stone+fire': 'Metal',
    'metal+electricity': 'Robot', 'electricity+water': 'Energy', 'dust+fire': 'Gunpowder',
    'brick+stone': 'House', 'plant+water': 'Swamp', 'ash+water': 'Soap', 'smoke+water': 'Fog'
  };
  function craftCombine(a, b) {
    var key1 = (a + '+' + b).toLowerCase(), key2 = (b + '+' + a).toLowerCase();
    return CRAFT[key1] || CRAFT[key2] || null;
  }

  var api = {
    redactText: redactText, bionicReading: bionicReading, findAdjectives: findAdjectives,
    splitText: splitText, wordWrap: wordWrap, curlyQuotes: curlyQuotes, textToList: textToList,
    prefixSuffix: prefixSuffix, textFilter: textFilter, parseCsv: parseCsv, toCsv: toCsv,
    bankStatement: bankStatement, richTextToMarkdown: richTextToMarkdown,
    harEntries: harEntries, harSanitize: harSanitize, cssSpecificity: cssSpecificity,
    programmingBug: programmingBug, pixelWidth: pixelWidth, inlineCss: inlineCss,
    aspectPixels: aspectPixels, dedupeCss: dedupeCss, extractSvgs: extractSvgs,
    svgToCss: svgToCss, placeholderSvg: placeholderSvg, jsonToTable: jsonToTable,
    chartDataFromCsv: chartDataFromCsv, chartDataFromXml: chartDataFromXml, csvToSql: csvToSql,
    GIT_COMMANDS: GIT_COMMANDS, quantizeColor: quantizeColor, nearestPalette: nearestPalette,
    THREAD_PALETTE: THREAD_PALETTE, ditherPixel: ditherPixel, stringArtPins: stringArtPins,
    boldMap: boldMap, whatsappLink: whatsappLink, playlistId: playlistId, videoId: videoId,
    promptTemplate: promptTemplate, craftCombine: craftCombine
  };
  root.LETITEDIT_BATCHE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
