/* LetItEdit dev/text toolkit pure logic. Original implementation.
   UMD: browser global LETITEDIT_DEVTEXT + Node module for unit tests.
   No eval of user code anywhere. */
(function (global) {
  'use strict';

  /* ---------------- text: case ---------------- */
  function wordsOf(text) {
    return String(text || '')
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^A-Za-z0-9]+/).filter(Boolean);
  }
  function convertCase(text, mode) {
    var s = String(text || '');
    var w = wordsOf(s);
    var cap = function (x) { return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); };
    switch (mode) {
      case 'upper': return s.toUpperCase();
      case 'lower': return s.toLowerCase();
      case 'title': return s.toLowerCase().replace(/(^|[^A-Za-z0-9'])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); });
      case 'sentence': return s.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, function (m) { return m.toUpperCase(); });
      case 'camel': return w.map(function (x, i) { return i === 0 ? x.toLowerCase() : cap(x); }).join('');
      case 'pascal': return w.map(cap).join('');
      case 'snake': return w.map(function (x) { return x.toLowerCase(); }).join('_');
      case 'kebab': return w.map(function (x) { return x.toLowerCase(); }).join('-');
      case 'constant': return w.map(function (x) { return x.toUpperCase(); }).join('_');
      case 'dot': return w.map(function (x) { return x.toLowerCase(); }).join('.');
      case 'ap': {
        var small = {a:1,an:1,and:1,as:1,at:1,but:1,by:1,en:1,for:1,if:1,in:1,nor:1,of:1,on:1,or:1,so:1,the:1,to:1,up:1,via:1,vs:1,yet:1};
        var parts = s.toLowerCase().split(/(\s+)/);
        var wordIdx = parts.map(function(x,i){return /\S/.test(x)?i:-1;}).filter(function(i){return i>=0;});
        return parts.map(function(part, i) {
          if (!/\S/.test(part)) return part;
          var bare = part.replace(/[^a-z0-9'-]/g, '');
          var first = i === wordIdx[0], last = i === wordIdx[wordIdx.length-1];
          if (!first && !last && small[bare] && bare.length < 4) return part;
          return part.replace(/[a-z]/, function(c){ return c.toUpperCase(); });
        }).join('');
      }
      case 'alternating': return s.split('').map(function (c, i) { return i % 2 ? c.toUpperCase() : c.toLowerCase(); }).join('');
      case 'inverse': return s.split('').map(function (c) { return c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); }).join('');
      default: return s;
    }
  }

  /* ---------------- text: slug ---------------- */
  function slugify(text, separator) {
    var sep = separator === '_' ? '_' : '-';
    return String(text || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, sep)
      .replace(new RegExp('^\\' + sep + '+|\\' + sep + '+$', 'g'), '')
      .replace(new RegExp('\\' + sep + '{2,}', 'g'), sep);
  }

  /* ---------------- text: cleaner / lines ---------------- */
  function cleanText(text, opts) {
    opts = opts || {};
    var s = String(text || '');
    if (opts.emojis) s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '');
    if (opts.punctuation) s = s.replace(/[^\p{L}\p{N}\s]/gu, '');
    if (opts.numbers) s = s.replace(/[0-9]/g, '');
    if (opts.htmlTags) s = s.replace(/<[^>]*>/g, '');
    if (opts.extraSpaces) s = s.split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n');
    if (opts.blankLines) s = s.replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
    if (opts.trimLines) s = s.split('\n').map(function (l) { return l.trim(); }).join('\n');
    return s;
  }
  function dedupeLines(text, opts) {
    opts = opts || {};
    var seen = {}, out = [], removed = 0;
    String(text || '').split('\n').forEach(function (line) {
      var key = opts.ignoreCase ? line.toLowerCase() : line;
      if (opts.trim) key = key.trim();
      if (seen[key]) { removed++; return; }
      seen[key] = 1; out.push(line);
    });
    return { text: out.join('\n'), removed: removed, kept: out.length };
  }
  function sortLines(text, mode, dedupe) {
    var lines = String(text || '').split('\n');
    if (dedupe) lines = dedupeLines(lines.join('\n'), {}).text.split('\n');
    var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    if (mode === 'az') lines.sort(collator.compare);
    else if (mode === 'za') lines.sort(function (a, b) { return collator.compare(b, a); });
    else if (mode === 'length') lines.sort(function (a, b) { return a.length - b.length; });
    else if (mode === 'reverse') lines.reverse();
    else if (mode === 'shuffle') {
      for (var i = lines.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = lines[i]; lines[i] = lines[j]; lines[j] = t;
      }
    }
    return lines.join('\n');
  }
  function findReplace(text, find, replace, opts) {
    opts = opts || {};
    if (!find) return { text: String(text || ''), count: 0 };
    var count = 0;
    if (opts.regex) {
      var flags = 'g' + (opts.ignoreCase ? 'i' : '');
      var re = new RegExp(find, flags);
      var out = String(text || '').replace(re, function () { count++; return replace; });
      return { text: out, count: count };
    }
    var hay = String(text || '');
    if (opts.ignoreCase) {
      var esc = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return findReplace(hay, esc, replace, { regex: true, ignoreCase: true });
    }
    var parts = hay.split(find);
    return { text: parts.join(replace), count: parts.length - 1 };
  }
  function addLineNumbers(text, start, separator) {
    var n = Number(start) || 1;
    return String(text || '').split('\n').map(function (line, i) {
      return (n + i) + (separator || '. ') + line;
    }).join('\n');
  }
  function removeLineBreaks(text, mode) {
    var s = String(text || '');
    if (mode === 'paragraphs') return s.replace(/\n{2,}/g, '\u0001').replace(/\n/g, ' ').replace(/\u0001/g, '\n\n').replace(/ {2,}/g, ' ');
    if (mode === 'none') return s.replace(/\n/g, '');
    return s.replace(/\s*\n\s*/g, ' ').replace(/ {2,}/g, ' ').trim();
  }
  function repeatText(text, times, separator) {
    var n = Math.max(0, Math.min(10000, Number(times) || 0));
    return new Array(n).fill(String(text || '')).join(separator == null ? '\n' : separator);
  }
  function reverseText(text, mode) {
    var s = String(text || '');
    if (mode === 'words') return s.split(/(\s+)/).reverse().join('');
    if (mode === 'lines') return s.split('\n').reverse().join('\n');
    return Array.from(s).reverse().join('');
  }

  /* ---------------- text: frequency ---------------- */
  function wordFrequency(text, opts) {
    opts = opts || {};
    var words = String(text || '').toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
    var counts = {};
    words.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });
    var rows = Object.keys(counts).map(function (w) {
      return { word: w, count: counts[w], density: words.length ? (counts[w] / words.length) * 100 : 0 };
    }).sort(function (a, b) { return b.count - a.count || a.word.localeCompare(b.word); });
    if (opts.minLength) rows = rows.filter(function (r) { return r.word.length >= opts.minLength; });
    return { total: words.length, unique: Object.keys(counts).length, rows: rows.slice(0, opts.limit || 50) };
  }

  /* ---------------- text: diff (LCS lines) ---------------- */
  function diffLines(a, b) {
    var A = String(a || '').split('\n'), B = String(b || '').split('\n');
    if (A.length * B.length > 400000) throw new Error('Texts are too large for line diff in this tool (limit about 600 lines each).');
    var dp = [];
    for (var i = 0; i <= A.length; i++) dp.push(new Array(B.length + 1).fill(0));
    for (i = A.length - 1; i >= 0; i--) {
      for (var j = B.length - 1; j >= 0; j--) {
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var out = [], x = 0, y = 0, added = 0, removed = 0;
    while (x < A.length && y < B.length) {
      if (A[x] === B[y]) { out.push({ type: 'same', text: A[x] }); x++; y++; }
      else if (dp[x + 1][y] >= dp[x][y + 1]) { out.push({ type: 'del', text: A[x] }); removed++; x++; }
      else { out.push({ type: 'add', text: B[y] }); added++; y++; }
    }
    while (x < A.length) { out.push({ type: 'del', text: A[x++] }); removed++; }
    while (y < B.length) { out.push({ type: 'add', text: B[y++] }); added++; }
    return { rows: out, added: added, removed: removed };
  }

  /* ---------------- text: morse / binary / nato / braille ---------------- */
  var MORSE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----', '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.', '@': '.--.-.' };
  var MORSE_REV = {};
  Object.keys(MORSE).forEach(function (k) { MORSE_REV[MORSE[k]] = k; });
  function textToMorse(text) {
    return String(text || '').toUpperCase().split(/\s+/).filter(Boolean).map(function (word) {
      return word.split('').map(function (c) { return MORSE[c] || ''; }).filter(Boolean).join(' ');
    }).join(' / ');
  }
  function morseToText(morse) {
    return String(morse || '').trim().split(/\s*\/\s*/).map(function (word) {
      return word.trim().split(/\s+/).filter(Boolean).map(function (code) { return MORSE_REV[code] || '�'; }).join('');
    }).join(' ');
  }
  function textToBinary(text) {
    var bytes = new TextEncoder().encode(String(text || ''));
    return Array.from(bytes).map(function (b) { return b.toString(2).padStart(8, '0'); }).join(' ');
  }
  function binaryToText(binary) {
    var groups = String(binary || '').trim().split(/\s+/).filter(Boolean);
    var bytes = groups.map(function (g) {
      if (!/^[01]{1,8}$/.test(g)) throw new Error('Invalid binary group: ' + g);
      return parseInt(g, 2);
    });
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
  var NATO = { A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray', Y: 'Yankee', Z: 'Zulu', 0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Niner' };
  function natoAlphabet(text) {
    return String(text || '').toUpperCase().split('').map(function (c) {
      if (c === ' ') return '/';
      return NATO[c] || c;
    }).join(' ');
  }
  var BRAILLE = { a: '⠁', b: '⠃', c: '⠉', d: '⠙', e: '⠑', f: '⠋', g: '⠛', h: '⠓', i: '⠊', j: '⠚', k: '⠅', l: '⠇', m: '⠍', n: '⠝', o: '⠕', p: '⠏', q: '⠟', r: '⠗', s: '⠎', t: '⠞', u: '⠥', v: '⠧', w: '⠺', x: '⠭', y: '⠽', z: '⠵', 1: '⠁', 2: '⠃', 3: '⠉', 4: '⠙', 5: '⠑', 6: '⠋', 7: '⠛', 8: '⠓', 9: '⠊', 0: '⠚', ',': '⠂', '.': '⠲', '?': '⠦', '!': '⠖', "'": '⠄', '-': '⠤' };
  var BRAILLE_REV = {};
  Object.keys(BRAILLE).forEach(function (k) { if (!/[0-9]/.test(k)) BRAILLE_REV[BRAILLE[k]] = k; });
  function textToBraille(text) {
    var out = '', numberMode = false;
    String(text || '').split('').forEach(function (c) {
      if (/[0-9]/.test(c)) { if (!numberMode) { out += '⠼'; numberMode = true; } out += BRAILLE[c]; return; }
      numberMode = false;
      if (/[A-Z]/.test(c)) { out += '⠠' + (BRAILLE[c.toLowerCase()] || ''); return; }
      out += BRAILLE[c] || c;
    });
    return out;
  }
  function brailleToText(braille) {
    var out = '', capital = false, number = false;
    Array.from(String(braille || '')).forEach(function (c) {
      if (c === '⠠') { capital = true; return; }
      if (c === '⠼') { number = true; return; }
      if (c === ' ') { out += ' '; number = false; return; }
      var letter = BRAILLE_REV[c];
      if (number && letter && 'abcdefghij'.indexOf(letter) !== -1) {
        out += String(('abcdefghij'.indexOf(letter) + 1) % 10); return;
      }
      number = false;
      if (letter) { out += capital ? letter.toUpperCase() : letter; capital = false; }
      else out += c;
    });
    return out;
  }

  /* ---------------- text: fun transforms ---------------- */
  function strikethrough(text, style) {
    var mark = style === 'underline' ? '̲' : style === 'slash' ? '̸' : '̶';
    return Array.from(String(text || '')).map(function (c) { return c === '\n' ? c : c + mark; }).join('');
  }
  var UPSIDE = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z', 1: 'Ɩ', 2: 'ᄅ', 3: 'Ɛ', 4: 'ㄣ', 5: 'ϛ', 6: '9', 7: 'ㄥ', 8: '8', 9: '6', 0: '0', '.': '˙', ',': "'", '?': '¿', '!': '¡', "'": ',', '"': '„', '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{' };
  function upsideDown(text) {
    return Array.from(String(text || '')).reverse().map(function (c) { return UPSIDE[c] || c; }).join('');
  }
  var ZALGO_UP = ['̍', '̎', '̄', '̅', '̿', '̑', '̆', '̐', '͒', '͗', '͑', '̇', '̈', '̊', '͂', '̓', '̈', '͊', '͋', '͌', '̃', '̂', '̌', '͐', '̀', '́', '̋', '̏', '̒', '̓', '̔', '̽', '̉', 'ͣ', 'ͤ', 'ͥ', 'ͦ', 'ͧ', 'ͨ', 'ͩ', 'ͪ', 'ͫ', 'ͬ', 'ͭ', 'ͮ', 'ͯ', '̾', '͛', '͆', '̚'];
  var ZALGO_DOWN = ['̖', '̗', '̘', '̙', '̜', '̝', '̞', '̟', '̠', '̤', '̥', '̦', '̩', '̪', '̫', '̬', '̭', '̮', '̯', '̰', '̱', '̲', '̳', '̹', '̺', '̻', '̼', 'ͅ', '͇', '͈', '͉', '͍', '͎', '͓', '͔', '͕', '͖', '͙', '͚', '̣'];
  function zalgo(text, intensity, rng) {
    var rand = rng || Math.random;
    var n = Math.max(0, Math.min(20, Number(intensity) || 5));
    return Array.from(String(text || '')).map(function (c) {
      if (c === ' ' || c === '\n') return c;
      var out = c;
      for (var i = 0; i < n; i++) {
        out += ZALGO_UP[Math.floor(rand() * ZALGO_UP.length)];
        out += ZALGO_DOWN[Math.floor(rand() * ZALGO_DOWN.length)];
      }
      return out;
    }).join('');
  }

  /* ---------------- lorem ipsum ---------------- */
  var LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ');
  function loremIpsum(opts, rng) {
    opts = opts || {};
    var rand = rng || Math.random;
    var count = Math.max(1, Math.min(200, Number(opts.count) || 3));
    var pick = function () { return LOREM[Math.floor(rand() * LOREM.length)]; };
    var sentence = function () {
      var len = 6 + Math.floor(rand() * 10), words = [];
      for (var i = 0; i < len; i++) words.push(pick());
      var s = words.join(' ');
      return s.charAt(0).toUpperCase() + s.slice(1) + '.';
    };
    var items = [];
    if (opts.unit === 'words') {
      var words = [];
      for (var i = 0; i < count; i++) words.push(pick());
      items = [words.join(' ')];
    } else if (opts.unit === 'sentences') {
      for (var s2 = 0; s2 < count; s2++) items.push(sentence());
      items = [items.join(' ')];
    } else if (opts.unit === 'list') {
      for (var l = 0; l < count; l++) items.push(sentence().replace(/\.$/, ''));
    } else {
      for (var p = 0; p < count; p++) {
        var sentences = [];
        var n = 3 + Math.floor(rand() * 4);
        for (var q = 0; q < n; q++) sentences.push(sentence());
        items.push(sentences.join(' '));
      }
    }
    if (opts.startWithLorem && items.length) {
      items[0] = items[0].replace(/^[^.]*\./, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.');
      if (opts.unit === 'words') items[0] = 'lorem ipsum dolor sit amet ' + items[0];
    }
    if (opts.format === 'html') {
      if (opts.unit === 'list') return '<ul>\n' + items.map(function (i) { return '  <li>' + i + '</li>'; }).join('\n') + '\n</ul>';
      return items.map(function (i) { return '<p>' + i + '</p>'; }).join('\n');
    }
    return items.join(opts.unit === 'list' ? '\n' : '\n\n');
  }

  /* ---------------- developer: encoding ---------------- */
  function bytesToBase64(bytes, urlSafe) {
    var bin = '';
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    var out = btoa(bin);
    if (urlSafe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return out;
  }
  function base64Encode(text, urlSafe) {
    return bytesToBase64(new TextEncoder().encode(String(text || '')), urlSafe);
  }
  function base64Decode(input) {
    var s = String(input || '').trim().replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function urlEncode(text, component) {
    return component ? encodeURIComponent(String(text || '')) : encodeURI(String(text || ''));
  }
  function urlDecode(text) { return decodeURIComponent(String(text || '').replace(/\+/g, ' ')); }
  var ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function htmlEntitiesEncode(text, numeric) {
    return String(text || '').split('').map(function (c) {
      if (ENTITIES[c]) return numeric ? '&#' + c.charCodeAt(0) + ';' : ENTITIES[c];
      if (numeric && c.charCodeAt(0) > 127) return '&#' + c.codePointAt(0) + ';';
      return c;
    }).join('');
  }
  function htmlEntitiesDecode(text) {
    return String(text || '')
      .replace(/&#x([0-9a-fA-F]+);/g, function (m, h) { return String.fromCodePoint(parseInt(h, 16)); })
      .replace(/&#(\d+);/g, function (m, d) { return String.fromCodePoint(Number(d)); })
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&');
  }
  function escapeHtml(text) { return htmlEntitiesEncode(text, false); }

  /* ---------------- developer: MD5 (original compact implementation) ---------------- */
  function md5(input) {
    var bytes = new TextEncoder().encode(String(input || ''));
    var origLen = bytes.length;
    var padded = new Uint8Array((((origLen + 9 + 63) >> 6) << 6));
    padded.set(bytes); padded[origLen] = 0x80;
    var view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, (origLen * 8) >>> 0, true);
    view.setUint32(padded.length - 4, Math.floor(origLen / 536870912), true);
    var S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
    var K = [];
    for (var i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296);
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    var rot = function (x, c) { return (x << c) | (x >>> (32 - c)); };
    for (var off = 0; off < padded.length; off += 64) {
      var M = [];
      for (i = 0; i < 16; i++) M[i] = view.getUint32(off + i * 4, true);
      var A = a0, B = b0, C = c0, D = d0;
      for (i = 0; i < 64; i++) {
        var F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[g]) | 0;
        A = D; D = C; C = B;
        B = (B + rot(F, S[i])) | 0;
      }
      a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
    }
    return [a0, b0, c0, d0].map(function (n) {
      var out = '';
      for (var i = 0; i < 4; i++) out += ((n >> (i * 8)) & 0xff).toString(16).padStart(2, '0');
      return out;
    }).join('');
  }
  function bytesToHex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  /* ---------------- developer: uuid / password ---------------- */
  function uuidV4(randomBytes) {
    var bytes = randomBytes ? randomBytes(16) : crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = bytesToHex(bytes.buffer || bytes);
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
  }
  var PW_SETS = {
    lower: 'abcdefghijkmnopqrstuvwxyz',
    upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    digits: '23456789',
    symbols: '!@#$%^&*()-_=+[]{};:,.?'
  };
  function generatePassword(opts, randomInt) {
    opts = opts || {};
    var length = Math.max(4, Math.min(128, Number(opts.length) || 20));
    var sets = [];
    if (opts.lower !== false) sets.push(PW_SETS.lower);
    if (opts.upper) sets.push(PW_SETS.upper);
    if (opts.digits) sets.push(PW_SETS.digits);
    if (opts.symbols) sets.push(PW_SETS.symbols);
    if (!sets.length) sets.push(PW_SETS.lower);
    var rand = randomInt || function (max) {
      var limit = Math.floor(4294967296 / max) * max;
      var buf = new Uint32Array(1);
      do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % max;
    };
    var pool = sets.join('');
    var chars = sets.map(function (set) { return set[rand(set.length)]; });
    while (chars.length < length) chars.push(pool[rand(pool.length)]);
    for (var i = chars.length - 1; i > 0; i--) {
      var j = rand(i + 1); var t = chars[i]; chars[i] = chars[j]; chars[j] = t;
    }
    var password = chars.slice(0, length).join('');
    var entropy = Math.round(length * Math.log2(pool.length));
    return { password: password, entropy: entropy, poolSize: pool.length,
      strength: entropy < 40 ? 'Weak' : entropy < 65 ? 'Fair' : entropy < 90 ? 'Strong' : 'Excellent' };
  }

  /* ---------------- developer: JWT ---------------- */
  function jwtDecode(token) {
    var parts = String(token || '').trim().split('.');
    if (parts.length !== 3) throw new Error('A JWT has three dot-separated parts (header.payload.signature).');
    var decode = function (part) {
      var json = base64Decode(part);
      return JSON.parse(json);
    };
    var header = decode(parts[0]);
    var payload = decode(parts[1]);
    var now = Math.floor(Date.now() / 1000);
    return {
      header: header, payload: payload,
      signaturePresent: parts[2].length > 0,
      expired: typeof payload.exp === 'number' ? payload.exp < now : null,
      expiresAt: typeof payload.exp === 'number' ? new Date(payload.exp * 1000).toISOString() : null,
      issuedAt: typeof payload.iat === 'number' ? new Date(payload.iat * 1000).toISOString() : null
    };
  }


  function base64UrlEncode(bytes) {
    var bin = '';
    var arr = bytes instanceof Uint8Array ? bytes : new TextEncoder().encode(String(bytes));
    arr.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function jwtSigningInput(payload, header) {
    var h = Object.assign({ alg: 'HS256', typ: 'JWT' }, header || {});
    if (h.alg !== 'HS256') throw new Error('Signing here supports HS256 only.');
    var p = typeof payload === 'string' ? JSON.parse(payload) : payload;
    if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Payload must be a JSON object.');
    return base64UrlEncode(JSON.stringify(h)) + '.' + base64UrlEncode(JSON.stringify(p));
  }
  /* SHA-224: SHA-256 compression with SHA-224 IV, truncated to 28 bytes.
     Needed because SubtleCrypto has no SHA-224. Original implementation. */
  function sha224(input) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0xc1059ed8,0x367cd507,0x3070dd17,0xf70e5939,0xffc00b31,0x68581511,0x64f98fa7,0xbefa4fa4];
    var bytes = Array.from(new TextEncoder().encode(String(input == null ? '' : input)));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) % 256);
    var rotr = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var chunk = 0; chunk < bytes.length; chunk += 64) {
      var w = new Array(64);
      for (var t = 0; t < 16; t++) w[t] = (bytes[chunk+t*4]<<24)|(bytes[chunk+t*4+1]<<16)|(bytes[chunk+t*4+2]<<8)|bytes[chunk+t*4+3];
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t-15],7) ^ rotr(w[t-15],18) ^ (w[t-15] >>> 3);
        var s1 = rotr(w[t-2],17) ^ rotr(w[t-2],19) ^ (w[t-2] >>> 10);
        w[t] = (w[t-16] + s0 + w[t-7] + s1) | 0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h=g; g=f; f=e; e=(d+temp1)|0; d=c; c=b; b=a; a=(temp1+temp2)|0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    return H.slice(0,7).map(function (x) { return (x >>> 0).toString(16).padStart(8,'0'); }).join('');
  }

  /* ---------------- developer: regex ---------------- */
  function regexTest(pattern, flags, text) {
    var f = String(flags || '');
    if (f.indexOf('g') === -1) f += 'g';
    var re = new RegExp(pattern, f);
    var matches = [], m, guard = 0;
    while ((m = re.exec(String(text || ''))) !== null && guard++ < 1000) {
      matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
      if (m[0] === '') re.lastIndex++;
    }
    return matches;
  }

  /* ---------------- developer: cron ---------------- */
  function parseCronField(field, min, max) {
    var values = {};
    String(field).split(',').forEach(function (part) {
      var stepParts = part.split('/');
      var step = stepParts[1] ? Number(stepParts[1]) : 1;
      if (!step || step < 1) throw new Error('Invalid cron step: ' + part);
      var range = stepParts[0];
      var lo, hi;
      if (range === '*') { lo = min; hi = max; }
      else if (range.indexOf('-') !== -1) {
        var bits = range.split('-'); lo = Number(bits[0]); hi = Number(bits[1]);
      } else { lo = hi = Number(range); }
      if (isNaN(lo) || isNaN(hi) || lo < min || hi > max || lo > hi) {
        throw new Error('Cron value out of range (' + min + '-' + max + '): ' + part);
      }
      for (var v = lo; v <= hi; v += step) values[v] = true;
    });
    return values;
  }
  function cronNextRuns(expression, count, from) {
    var fields = String(expression || '').trim().split(/\s+/);
    if (fields.length !== 5) throw new Error('Use a 5-field cron expression: minute hour day month weekday.');
    var minutes = parseCronField(fields[0], 0, 59);
    var hours = parseCronField(fields[1], 0, 23);
    var dom = parseCronField(fields[2], 1, 31);
    var months = parseCronField(fields[3], 1, 12);
    var dow = parseCronField(fields[4], 0, 7);
    if (dow[7]) dow[0] = true;
    var domRestricted = fields[2] !== '*', dowRestricted = fields[4] !== '*';
    var date = from ? new Date(from) : new Date();
    date.setSeconds(0, 0);
    date = new Date(date.getTime() + 60000);
    var runs = [], guard = 0;
    while (runs.length < (count || 5) && guard++ < 600000) {
      var dayOk = dom[date.getDate()], dowOk = dow[date.getDay()];
      var dateOk = domRestricted && dowRestricted ? (dayOk || dowOk) : (dayOk && dowOk);
      if (minutes[date.getMinutes()] && hours[date.getHours()] && months[date.getMonth() + 1] && dateOk) {
        runs.push(new Date(date));
      }
      date = new Date(date.getTime() + 60000);
    }
    if (!runs.length) throw new Error('No run found in the next year for this expression.');
    return runs;
  }
  function cronDescribe(expression) {
    var f = String(expression || '').trim().split(/\s+/);
    if (f.length !== 5) return '';
    var every = function (v, unit) { return v === '*' ? 'every ' + unit : v.indexOf('*/') === 0 ? 'every ' + v.slice(2) + ' ' + unit + 's' : unit + ' ' + v; };
    return 'Runs at ' + every(f[0], 'minute') + ', ' + every(f[1], 'hour') +
      ', on ' + (f[2] === '*' ? 'every day' : 'day ' + f[2]) +
      ' of ' + (f[3] === '*' ? 'every month' : 'month ' + f[3]) +
      (f[4] === '*' ? '' : ', weekday ' + f[4]) + ' (local time).';
  }

  /* ---------------- developer: color ---------------- */
  function parseColor(input) {
    var s = String(input || '').trim();
    var m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
      var hex = m[1];
      if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
      return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
    }
    m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
    if (m) return { r: +m[1], g: +m[2], b: +m[3] };
    m = s.match(/^hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i);
    if (m) return hslToRgb(+m[1], +m[2], +m[3]);
    throw new Error('Enter a color as #2563eb, rgb(37, 99, 235) or hsl(221, 83%, 53%).');
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    }).join('');
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
    var d = max - min;
    var s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    var h;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
  }
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
    if (s === 0) { var v = Math.round(l * 255); return { r: v, g: v, b: v }; }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    var hue = function (t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return { r: Math.round(hue(h + 1 / 3) * 255), g: Math.round(hue(h) * 255), b: Math.round(hue(h - 1 / 3) * 255) };
  }
  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    var h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h: Math.round(h), s: Math.round(max ? d / max * 100 : 0), v: Math.round(max * 100) };
  }
  function rgbToCmyk(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var k = 1 - Math.max(r, g, b);
    if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
    return {
      c: Math.round((1 - r - k) / (1 - k) * 100),
      m: Math.round((1 - g - k) / (1 - k) * 100),
      y: Math.round((1 - b - k) / (1 - k) * 100),
      k: Math.round(k * 100)
    };
  }
  function colorFormats(input) {
    var rgb = parseColor(input);
    var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    var hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    var cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
    return {
      hex: rgbToHex(rgb.r, rgb.g, rgb.b),
      rgb: 'rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')',
      hsl: 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)',
      hsv: 'hsv(' + hsv.h + ', ' + hsv.s + '%, ' + hsv.v + '%)',
      cmyk: 'cmyk(' + cmyk.c + '%, ' + cmyk.m + '%, ' + cmyk.y + '%, ' + cmyk.k + '%)',
      values: { rgb: rgb, hsl: hsl, hsv: hsv, cmyk: cmyk }
    };
  }

  /* ---------------- developer: CSV / JSON / XML / YAML ---------------- */
  function parseCsv(text) {
    var rows = [], row = [], field = '', quoted = false;
    var s = String(text || '').replace(/\r\n/g, '\n');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quoted) {
        if (c === '"') {
          if (s[i + 1] === '"') { field += '"'; i++; }
          else quoted = false;
        } else field += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.length > 1 || r[0] !== ''; });
  }
  function csvEscape(value) {
    var s = value == null ? '' : String(value);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvToJson(text) {
    var rows = parseCsv(text);
    if (!rows.length) return '[]';
    var headers = rows[0];
    var data = rows.slice(1).map(function (row) {
      var obj = {};
      headers.forEach(function (h, i) { obj[h] = row[i] == null ? '' : row[i]; });
      return obj;
    });
    return JSON.stringify(data, null, 2);
  }
  function jsonToCsv(text) {
    var data = JSON.parse(String(text || ''));
    if (!Array.isArray(data)) data = [data];
    var headers = [];
    data.forEach(function (row) {
      if (row && typeof row === 'object') Object.keys(row).forEach(function (k) {
        if (headers.indexOf(k) === -1) headers.push(k);
      });
    });
    if (!headers.length) throw new Error('JSON must be an object or an array of objects for CSV conversion.');
    var lines = [headers.map(csvEscape).join(',')];
    data.forEach(function (row) {
      lines.push(headers.map(function (h) {
        var v = row ? row[h] : '';
        return csvEscape(v != null && typeof v === 'object' ? JSON.stringify(v) : v);
      }).join(','));
    });
    return lines.join('\n');
  }
  function jsonToXml(text, rootName) {
    var data = JSON.parse(String(text || ''));
    var root = /^[A-Za-z_][\w.-]*$/.test(rootName || '') ? rootName : 'root';
    var render = function (value, name, indent) {
      var pad = '  '.repeat(indent);
      if (Array.isArray(value)) {
        return value.map(function (item) { return render(item, name, indent); }).join('\n');
      }
      if (value && typeof value === 'object') {
        var keys = Object.keys(value);
        if (!keys.length) return pad + '<' + name + '/>';
        return pad + '<' + name + '>\n' + keys.map(function (k) {
          var safe = /^[A-Za-z_][\w.-]*$/.test(k) ? k : 'item';
          return render(value[k], safe, indent + 1);
        }).join('\n') + '\n' + pad + '</' + name + '>';
      }
      return pad + '<' + name + '>' + escapeHtml(value == null ? '' : String(value)) + '</' + name + '>';
    };
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + render(data, root, 0);
  }
  function xmlToJson(text) {
    /* Small subset parser: elements, text, attributes as @_name.
       Not a full XML processor (no namespaces/DTD processing). */
    var s = String(text || '').replace(/<\?[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
    var pos = 0;
    function parseElement() {
      var open = s.slice(pos).match(/^<([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/);
      if (!open) throw new Error('Invalid XML near: ' + s.slice(pos, pos + 40));
      pos += open[0].length;
      var name = open[1], node = {};
      var attrRe = /([\w.:-]+)\s*=\s*"([^"]*)"|([\w.:-]+)\s*=\s*'([^']*)'/g, am;
      while ((am = attrRe.exec(open[2])) !== null) node['@_' + (am[1] || am[3])] = htmlEntitiesDecode(am[2] || am[4]);
      if (open[3] === '/') return { name: name, value: Object.keys(node).length ? node : '' };
      var textContent = '';
      while (pos < s.length) {
        if (s.startsWith('</', pos)) {
          var close = s.slice(pos).match(/^<\/([A-Za-z_][\w.:-]*)\s*>/);
          if (!close || close[1] !== name) throw new Error('Mismatched closing tag for <' + name + '>');
          pos += close[0].length;
          break;
        }
        if (s[pos] === '<') {
          var child = parseElement();
          if (node[child.name] === undefined) node[child.name] = child.value;
          else if (Array.isArray(node[child.name])) node[child.name].push(child.value);
          else node[child.name] = [node[child.name], child.value];
        } else {
          var next = s.indexOf('<', pos);
          if (next === -1) next = s.length;
          textContent += s.slice(pos, next);
          pos = next;
        }
      }
      textContent = htmlEntitiesDecode(textContent.trim());
      if (!Object.keys(node).length) return { name: name, value: textContent };
      if (textContent) node['#text'] = textContent;
      return { name: name, value: node };
    }
    var result = parseElement();
    var out = {};
    out[result.name] = result.value;
    return JSON.stringify(out, null, 2);
  }
  function yamlScalar(v) {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') {
      return /^[A-Za-z0-9 _.\/-]+$/.test(v) && !/^(true|false|null|yes|no)$/i.test(v) ? v : JSON.stringify(v);
    }
    return String(v);
  }
  function jsonToYaml(text) {
    var data = JSON.parse(String(text || ''));
    var render = function (value, indent) {
      var pad = '  '.repeat(indent);
      if (Array.isArray(value)) {
        if (!value.length) return pad + '[]';
        return value.map(function (item) {
          if (item && typeof item === 'object') {
            return pad + '-\n' + render(item, indent + 1);
          }
          return pad + '- ' + yamlScalar(item);
        }).join('\n');
      }
      if (value && typeof value === 'object') {
        var keys = Object.keys(value);
        if (!keys.length) return pad + '{}';
        return keys.map(function (k) {
          var v = value[k];
          if (v && typeof v === 'object') return pad + k + ':\n' + render(v, indent + 1);
          return pad + k + ': ' + yamlScalar(v);
        }).join('\n');
      }
      return pad + yamlScalar(value);
    };
    return render(data, 0);
  }
  function yamlToJson(text) {
    /* Subset YAML: nested maps by indentation, lists with -, scalars.
       Anchors, tags and multiline blocks are rejected honestly. */
    var lines = String(text || '').split('\n')
      .map(function (l) { return l.replace(/\t/g, '  '); })
      .filter(function (l) { return l.trim() && !/^\s*#/.test(l); });
    if (lines.some(function (l) { return /[&*][A-Za-z]|\|\s*$|>\s*$/.test(l); })) {
      throw new Error('This converter supports a YAML subset (maps, lists, scalars). Anchors and block scalars are not supported.');
    }
    var pos = 0;
    function scalar(v) {
      v = v.trim();
      if (v === 'null' || v === '~' || v === '') return null;
      if (v === 'true') return true;
      if (v === 'false') return false;
      if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
      if ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === "'" && v[v.length - 1] === "'")) {
        try { return JSON.parse(v[0] === "'" ? '"' + v.slice(1, -1).replace(/"/g, '\\"') + '"' : v); }
        catch (e) { return v.slice(1, -1); }
      }
      if (v[0] === '[' && v[v.length - 1] === ']') {
        return v.slice(1, -1).split(',').map(function (x) { return scalar(x); }).filter(function (x) { return x !== null || v.length > 2; });
      }
      return v;
    }
    function indentOf(line) { return line.match(/^ */)[0].length; }
    function parseBlock(indent) {
      if (pos >= lines.length) return null;
      if (/^\s*-\s/.test(lines[pos]) || lines[pos].trim() === '-') {
        var arr = [];
        while (pos < lines.length && indentOf(lines[pos]) === indent && /^\s*-/.test(lines[pos])) {
          var rest = lines[pos].replace(/^\s*-\s?/, '');
          if (rest && /^[\w.-]+:\s/.test(rest)) {
            /* inline first key of a map item */
            lines[pos] = ' '.repeat(indent + 2) + rest;
            arr.push(parseBlock(indent + 2));
          } else if (rest) { arr.push(scalar(rest)); pos++; }
          else { pos++; arr.push(parseBlock(indent + 2)); }
        }
        return arr;
      }
      var obj = {};
      while (pos < lines.length && indentOf(lines[pos]) === indent && !/^\s*-/.test(lines[pos])) {
        var m = lines[pos].trim().match(/^([\w.-]+):\s*(.*)$/);
        if (!m) throw new Error('Unsupported YAML line: ' + lines[pos].trim());
        pos++;
        if (m[2]) obj[m[1]] = scalar(m[2]);
        else if (pos < lines.length && indentOf(lines[pos]) > indent) obj[m[1]] = parseBlock(indentOf(lines[pos]));
        else obj[m[1]] = null;
      }
      return obj;
    }
    return JSON.stringify(parseBlock(0), null, 2);
  }

  /* ---------------- developer: markdown subset ---------------- */
  function markdownToHtml(md) {
    var lines = String(md || '').split('\n'), out = [], inList = false, inCode = false, codeBuf = [];
    var inline = function (s) {
      return escapeHtml(s)
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
    };
    lines.forEach(function (line) {
      if (/^```/.test(line)) {
        if (inCode) { out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>'); codeBuf = []; inCode = false; }
        else inCode = true;
        return;
      }
      if (inCode) { codeBuf.push(line); return; }
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      var li = line.match(/^\s*[-*]\s+(.*)$/);
      if (h) { if (inList) { out.push('</ul>'); inList = false; } out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>'); }
      else if (li) { if (!inList) { out.push('<ul>'); inList = true; } out.push('  <li>' + inline(li[1]) + '</li>'); }
      else if (line.trim()) { if (inList) { out.push('</ul>'); inList = false; } out.push('<p>' + inline(line) + '</p>'); }
    });
    if (inList) out.push('</ul>');
    if (inCode) out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
    return out.join('\n');
  }
  function htmlToMarkdown(html) {
    var s = String(html || '');
    s = s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, function (m, n, t) {
      return '\n' + '#'.repeat(Number(n)) + ' ' + t.replace(/<[^>]+>/g, '') + '\n';
    });
    s = s.replace(/<strong[^>]*>([\s\S]*?)<\/strong>|<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1$2**');
    s = s.replace(/<em[^>]*>([\s\S]*?)<\/em>|<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1$2*');
    s = s.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
    s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
    s = s.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
    s = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n');
    s = s.replace(/<[^>]+>/g, '');
    return htmlEntitiesDecode(s).replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ---------------- developer: dummy data ---------------- */
  var FIRST = ['Ayesha', 'Liam', 'Sofia', 'Noah', 'Priya', 'Mateo', 'Fatima', 'Emma', 'Yusuf', 'Olivia', 'Arjun', 'Mia', 'Hassan', 'Ava', 'Kenji', 'Zara'];
  var LAST = ['Khan', 'Smith', 'Garcia', 'Patel', 'Ahmed', 'Brown', 'Tanaka', 'Ali', 'Johnson', 'Sharma', 'Lee', 'Hussain', 'Müller', 'Rossi', 'Novak', 'Kim'];
  var CITIES = ['Lahore', 'London', 'Toronto', 'Sydney', 'Berlin', 'Austin', 'Dubai', 'Singapore', 'Amsterdam', 'Nairobi'];
  var COMPANIES = ['Northwind Labs', 'Bluepeak Studio', 'Cedar Works', 'Nova Systems', 'Atlas Digital', 'Pixel Forge'];
  function dummyData(count, format, rng) {
    var rand = rng || Math.random;
    var pick = function (arr) { return arr[Math.floor(rand() * arr.length)]; };
    var n = Math.max(1, Math.min(500, Number(count) || 10));
    var rows = [];
    for (var i = 0; i < n; i++) {
      var first = pick(FIRST), last = pick(LAST);
      rows.push({
        id: i + 1,
        name: first + ' ' + last,
        email: (first + '.' + last).toLowerCase().replace(/[^a-z.]/g, '') + (i + 1) + '@example.com',
        phone: '+1-555-' + String(100 + Math.floor(rand() * 900)) + '-' + String(1000 + Math.floor(rand() * 9000)),
        city: pick(CITIES),
        company: pick(COMPANIES),
        age: 18 + Math.floor(rand() * 50)
      });
    }
    if (format === 'csv') {
      var headers = Object.keys(rows[0]);
      return [headers.join(',')].concat(rows.map(function (r) {
        return headers.map(function (h) { return csvEscape(r[h]); }).join(',');
      })).join('\n');
    }
    if (format === 'sql') {
      return rows.map(function (r) {
        return "INSERT INTO users (id, name, email, phone, city, company, age) VALUES (" +
          r.id + ", '" + r.name.replace(/'/g, "''") + "', '" + r.email + "', '" + r.phone + "', '" +
          r.city + "', '" + r.company.replace(/'/g, "''") + "', " + r.age + ');';
      }).join('\n');
    }
    return JSON.stringify(rows, null, 2);
  }

  /* ---------------- developer: code formatter subset ---------------- */
  function formatCode(code, language, mode) {
    var s = String(code || '');
    var alias = { graphql:'javascript', typescript:'javascript', babel:'javascript', scss:'css', elixir:'javascript', plsql:'sql', yaml:'javascript', markdown:'markdown' };
    if (alias[language]) language = alias[language];
    if (language === 'markdown') {
      return s.split('\n').map(function(l){ return l.replace(/\s+$/,''); }).join('\n').replace(/\n{3,}/g,'\n\n').trim() + '\n';
    }
    if (language === 'json') {
      var parsed = JSON.parse(s);
      return mode === 'minify' ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2);
    }
    if (mode === 'minify') {
      if (language === 'css') {
        return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
          .replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
      }
      if (language === 'html' || language === 'xml') {
        return s.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
      }
      if (language === 'sql') return s.replace(/\s+/g, ' ').trim();
      /* JS minify subset: strip comments outside strings is unsafe to fake;
         collapse blank lines and trim trailing space only, labelled in UI. */
      return s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join('\n');
    }
    if (language === 'css') {
      var depth = 0, out = [];
      s.replace(/\/\*[\s\S]*?\*\//g, '').split(/([{};])/).forEach(function (part) {
        part = part.trim();
        if (!part) return;
        if (part === '}') { depth = Math.max(0, depth - 1); out.push('  '.repeat(depth) + '}'); }
        else if (part === '{') { out[out.length - 1] += ' {'; depth++; }
        else if (part === ';') { out[out.length - 1] += ';'; }
        else out.push('  '.repeat(depth) + part.replace(/\s+/g, ' '));
      });
      return out.join('\n');
    }
    if (language === 'html' || language === 'xml') {
      var tokens = s.replace(/>\s+</g, '><').trim().split(/(<[^>]+>)/).filter(Boolean);
      var level = 0, lines = [];
      tokens.forEach(function (token) {
        if (/^<\//.test(token)) level = Math.max(0, level - 1);
        lines.push('  '.repeat(level) + token.trim());
        if (/^<[A-Za-z][^>]*>$/.test(token) && !/\/>$/.test(token) && !/^<(br|hr|img|input|meta|link)\b/i.test(token)) level++;
      });
      return lines.join('\n');
    }
    if (language === 'sql') {
      return s.replace(/\s+/g, ' ').trim()
        .replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN|ON|AND|OR|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM)\b/gi,
          function (m) { return '\n' + m.toUpperCase(); })
        .replace(/^\n/, '').replace(/,\s*/g, ',\n  ');
    }
    /* JavaScript beautify subset: brace-based indentation, strings preserved
       as-is per line. Honest subset, labelled in UI. */
    var jsDepth = 0;
    return s.split('\n').map(function (line) {
      var t = line.trim();
      if (!t) return '';
      if (/^[}\])]/.test(t)) jsDepth = Math.max(0, jsDepth - 1);
      var rendered = '  '.repeat(jsDepth) + t;
      var opens = (t.match(/[{[(]/g) || []).length;
      var closes = (t.match(/[}\])]/g) || []).length;
      jsDepth = Math.max(0, jsDepth + opens - closes + (/^[}\])]/.test(t) ? 1 : 0) - (/^[}\])]/.test(t) ? 1 : 0));
      return rendered;
    }).join('\n');
  }

  var api = {
    convertCase: convertCase, slugify: slugify, cleanText: cleanText,
    dedupeLines: dedupeLines, sortLines: sortLines, findReplace: findReplace,
    addLineNumbers: addLineNumbers, removeLineBreaks: removeLineBreaks,
    repeatText: repeatText, reverseText: reverseText, wordFrequency: wordFrequency,
    diffLines: diffLines, textToMorse: textToMorse, morseToText: morseToText,
    textToBinary: textToBinary, binaryToText: binaryToText, natoAlphabet: natoAlphabet,
    textToBraille: textToBraille, brailleToText: brailleToText,
    strikethrough: strikethrough, upsideDown: upsideDown, zalgo: zalgo,
    loremIpsum: loremIpsum, base64Encode: base64Encode, base64Decode: base64Decode,
    bytesToBase64: bytesToBase64, urlEncode: urlEncode, urlDecode: urlDecode,
    htmlEntitiesEncode: htmlEntitiesEncode, htmlEntitiesDecode: htmlEntitiesDecode,
    escapeHtml: escapeHtml, md5: md5, bytesToHex: bytesToHex, uuidV4: uuidV4,
    generatePassword: generatePassword, jwtDecode: jwtDecode, base64UrlEncode: base64UrlEncode,
    jwtSigningInput: jwtSigningInput, sha224: sha224, regexTest: regexTest,
    cronNextRuns: cronNextRuns, cronDescribe: cronDescribe, parseColor: parseColor,
    colorFormats: colorFormats, parseCsv: parseCsv, csvToJson: csvToJson,
    jsonToCsv: jsonToCsv, jsonToXml: jsonToXml, xmlToJson: xmlToJson,
    jsonToYaml: jsonToYaml, yamlToJson: yamlToJson, markdownToHtml: markdownToHtml,
    htmlToMarkdown: htmlToMarkdown, dummyData: dummyData, formatCode: formatCode
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LETITEDIT_DEVTEXT = api;
})(typeof window !== 'undefined' ? window : globalThis);
