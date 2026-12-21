/* LetItEdit dev/text toolkit UI framework (Redesign Batch B).
   Shared brand-shell workspace: toolbar, controls, live output, stats,
   preview, copy/download/clear/sample/paste. All local, XSS-safe rendering. */
(function () {
  'use strict';
  var C = window.LETITEDIT_DEVTEXT;
  var host = document.getElementById('devtext-tool-app');
  if (!host || !C) return;
  var slug = host.getAttribute('data-devtext-tool');

  function esc(s) { return C.escapeHtml(String(s == null ? '' : s)); }
  function statsFor(text) {
    var s = String(text || '');
    var lines = s ? s.split('\n').length : 0;
    var words = s.trim() ? s.trim().split(/\s+/).length : 0;
    var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many); };
    return plural(s.length, 'character', 'characters') + ' · ' +
      plural(lines, 'line', 'lines') + ' · ' + plural(words, 'word', 'words');
  }
  var sel = function (id, label, options, value) {
    return { id: id, label: label, type: 'select', options: options, value: value || options[0][0] };
  };
  var num = function (id, label, value, min, max) {
    return { id: id, label: label, type: 'number', value: value, min: min, max: max };
  };
  var txt = function (id, label, value, placeholder) {
    return { id: id, label: label, type: 'text', value: value || '', placeholder: placeholder || '' };
  };
  var chk = function (id, label, value) { return { id: id, label: label, type: 'checkbox', value: !!value }; };
  var rng = function (id, label, value, min, max) {
    return { id: id, label: label, type: 'range', value: value, min: min, max: max };
  };
  var col = function (id, label, value) { return { id: id, label: label, type: 'color', value: value }; };

  var TOOLS = {
    /* ---------- TEXT ---------- */
    'case-converter': {
      sample: 'the quick brown fox jumps over the lazy dog',
      controls: [sel('mode', 'Convert to', [['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['camel', 'camelCase'], ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case'], ['constant', 'CONSTANT_CASE'], ['dot', 'dot.case'], ['alternating', 'aLtErNaTiNg'], ['inverse', 'iNVERSE cASE']], 'title')],
      compute: function (input, o) { return C.convertCase(input, o.mode); }
    },
    'lorem-ipsum-generator': {
      generator: true, sample: '',
      controls: [num('count', 'Amount', 3, 1, 200),
        sel('unit', 'Unit', [['paragraphs', 'Paragraphs'], ['sentences', 'Sentences'], ['words', 'Words'], ['list', 'List items']]),
        sel('format', 'Format', [['plain', 'Plain text'], ['html', 'HTML']]),
        chk('start', 'Start with “Lorem ipsum…”', true)],
      compute: function (input, o) {
        return C.loremIpsum({ count: o.count, unit: o.unit, format: o.format, startWithLorem: o.start });
      }
    },
    'text-cleaner': {
      sample: 'Hello   world! 😀\n\n\nThis   has  extra   spaces, emojis 🎉 and punctuation!!!',
      controls: [chk('extraSpaces', 'Remove extra spaces', true), chk('blankLines', 'Collapse blank lines', true),
        chk('emojis', 'Remove emojis'), chk('punctuation', 'Remove punctuation'),
        chk('numbers', 'Remove numbers'), chk('htmlTags', 'Strip HTML tags'), chk('trimLines', 'Trim each line')],
      compute: function (input, o) { return C.cleanText(input, o); }
    },
    'remove-duplicate-lines': {
      sample: 'apple\nbanana\napple\ncherry\nbanana\napple',
      controls: [chk('ignoreCase', 'Ignore case'), chk('trim', 'Ignore surrounding spaces', true)],
      compute: function (input, o) {
        var r = C.dedupeLines(input, o);
        return { output: r.text, stats: r.kept + ' lines kept · ' + r.removed + ' duplicates removed' };
      }
    },
    'sort-lines': {
      sample: 'banana\nApple\ncherry\napple\n10 items\n2 items',
      controls: [sel('mode', 'Sort by', [['az', 'A to Z'], ['za', 'Z to A'], ['length', 'Line length'], ['reverse', 'Reverse order'], ['shuffle', 'Shuffle']]),
        chk('dedupe', 'Remove duplicates first')],
      compute: function (input, o) { return C.sortLines(input, o.mode, o.dedupe); }
    },
    'find-and-replace': {
      sample: 'The cat sat. The cat slept. A CAT purred.',
      controls: [txt('find', 'Find', 'cat'), txt('replace', 'Replace with', 'dog'),
        chk('ignoreCase', 'Ignore case', true), chk('regex', 'Regular expression')],
      compute: function (input, o) {
        var r = C.findReplace(input, o.find, o.replace, o);
        return { output: r.text, stats: r.count + ' replacement' + (r.count === 1 ? '' : 's') + ' made' };
      }
    },
    'text-diff-checker': {
      secondInput: true, secondLabel: 'Changed text',
      sample: 'Line one\nLine two\nLine three\nLine four',
      sample2: 'Line one\nLine 2 changed\nLine three\nLine five added',
      controls: [],
      compute: function (input, o, ctx) {
        var r = C.diffLines(input, ctx.second);
        var html = r.rows.map(function (row) {
          var sign = row.type === 'add' ? '+ ' : row.type === 'del' ? '− ' : '  ';
          return '<div class="dt-diff dt-diff-' + row.type + '">' + esc(sign + row.text) + '</div>';
        }).join('');
        return {
          output: r.rows.map(function (row) {
            return (row.type === 'add' ? '+ ' : row.type === 'del' ? '- ' : '  ') + row.text;
          }).join('\n'),
          preview: html,
          stats: r.added + ' lines added · ' + r.removed + ' lines removed'
        };
      }
    },
    'morse-code-translator': {
      sample: 'SOS help is on the way',
      controls: [sel('mode', 'Direction', [['encode', 'Text → Morse'], ['decode', 'Morse → Text']])],
      extraAction: { label: '▶ Play Morse audio', run: function (ctx) { playMorse(ctx.output); } },
      compute: function (input, o) { return o.mode === 'encode' ? C.textToMorse(input) : C.morseToText(input); }
    },
    'binary-translator': {
      sample: 'Hello!',
      controls: [sel('mode', 'Direction', [['encode', 'Text → Binary'], ['decode', 'Binary → Text']])],
      compute: function (input, o) { return o.mode === 'encode' ? C.textToBinary(input) : C.binaryToText(input); }
    },
    'slug-generator': {
      sample: '10 Best Cafés & Restaurants in Lahore!',
      controls: [sel('sep', 'Separator', [['-', 'Hyphen -'], ['_', 'Underscore _']])],
      compute: function (input, o) {
        return input.split('\n').map(function (line) { return C.slugify(line, o.sep); }).join('\n');
      }
    },
    'text-reverser': {
      sample: 'Reverse this text please',
      controls: [sel('mode', 'Reverse by', [['chars', 'Characters'], ['words', 'Words'], ['lines', 'Lines']])],
      compute: function (input, o) { return C.reverseText(input, o.mode); }
    },
    'word-frequency-counter': {
      sample: 'the cat and the dog and the bird. The cat slept, the dog ran.',
      controls: [num('limit', 'Top words', 20, 1, 200), num('minLength', 'Minimum word length', 1, 1, 20)],
      compute: function (input, o) {
        var r = C.wordFrequency(input, o);
        return {
          output: r.rows.map(function (row) {
            return row.word + ' — ' + row.count + ' (' + row.density.toFixed(2) + '%)';
          }).join('\n'),
          stats: r.total + ' total words · ' + r.unique + ' unique words'
        };
      }
    },
    'repeat-text-generator': {
      sample: 'Practice makes progress. ',
      controls: [num('times', 'Repeat count', 10, 1, 10000),
        sel('sep', 'Separator', [['newline', 'New line'], ['space', 'Space'], ['none', 'None'], ['comma', 'Comma']])],
      compute: function (input, o) {
        var sep = o.sep === 'newline' ? '\n' : o.sep === 'space' ? ' ' : o.sep === 'comma' ? ', ' : '';
        return C.repeatText(input, o.times, sep);
      }
    },
    'remove-line-breaks': {
      sample: 'This sentence was\nwrapped across\nseveral lines.\n\nA new paragraph\nstarts here.',
      controls: [sel('mode', 'Mode', [['space', 'Join with spaces'], ['paragraphs', 'Keep paragraphs'], ['none', 'Remove all breaks']])],
      compute: function (input, o) { return C.removeLineBreaks(input, o.mode); }
    },
    'add-line-numbers': {
      sample: 'First line\nSecond line\nThird line',
      controls: [num('start', 'Start at', 1, 0, 100000),
        sel('sep', 'Style', [['dot', '1. text'], ['paren', '1) text'], ['colon', '1: text'], ['dash', '1 - text']])],
      compute: function (input, o) {
        var sep = { dot: '. ', paren: ') ', colon: ': ', dash: ' - ' }[o.sep];
        return C.addLineNumbers(input, o.start, sep);
      }
    },
    'strikethrough-text-generator': {
      sample: 'This text is crossed out',
      controls: [sel('style', 'Style', [['strike', 'Strikethrough'], ['underline', 'Underline'], ['slash', 'Slash through']])],
      compute: function (input, o) { return C.strikethrough(input, o.style); }
    },
    'upside-down-text': {
      sample: 'Turn this upside down',
      controls: [],
      compute: function (input) { return C.upsideDown(input); }
    },
    'zalgo-text-generator': {
      sample: 'He comes',
      controls: [rng('intensity', 'Chaos intensity', 5, 1, 15)],
      compute: function (input, o) { return C.zalgo(input, o.intensity); }
    },
    'nato-phonetic-alphabet': {
      sample: 'LetitEdit 2026',
      controls: [],
      compute: function (input) { return C.natoAlphabet(input); }
    },
    'braille-translator': {
      sample: 'Hello 2026',
      controls: [sel('mode', 'Direction', [['encode', 'Text → Braille'], ['decode', 'Braille → Text']])],
      compute: function (input, o) { return o.mode === 'encode' ? C.textToBraille(input) : C.brailleToText(input); }
    },

    /* ---------- DEVELOPER ---------- */
    'base64-encoder-decoder': {
      sample: 'Hello, LetitEdit!',
      fileInput: true,
      controls: [sel('mode', 'Direction', [['encode', 'Encode to Base64'], ['decode', 'Decode from Base64']]),
        chk('urlSafe', 'URL-safe (no padding)')],
      compute: function (input, o) {
        return o.mode === 'encode' ? C.base64Encode(input, o.urlSafe) : C.base64Decode(input);
      }
    },
    'url-encoder-decoder': {
      sample: 'https://letitedit.com/search?q=hello world&lang=ur',
      controls: [sel('mode', 'Direction', [['encode', 'Encode'], ['decode', 'Decode']]),
        chk('component', 'Encode whole component (encodeURIComponent)', true)],
      compute: function (input, o) {
        return o.mode === 'encode' ? C.urlEncode(input, o.component) : C.urlDecode(input);
      }
    },
    'html-entities-encoder-decoder': {
      sample: '<p class="intro">Tom & Jerry — café</p>',
      controls: [sel('mode', 'Direction', [['encode', 'Encode entities'], ['decode', 'Decode entities']]),
        chk('numeric', 'Numeric entities for non-ASCII')],
      compute: function (input, o) {
        return o.mode === 'encode' ? C.htmlEntitiesEncode(input, o.numeric) : C.htmlEntitiesDecode(input);
      }
    },
    'hash-generator': {
      sample: 'password123',
      controls: [sel('algo', 'Algorithm', [['SHA-256', 'SHA-256'], ['SHA-224', 'SHA-224'], ['SHA-1', 'SHA-1'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512'], ['MD5', 'MD5 (legacy, not for passwords)']]),
        txt('hmacKey', 'HMAC key (optional, SHA only)', '', 'Leave empty for a plain hash')],
      compute: async function (input, o) {
        if (o.algo === 'SHA-224') {
          if (o.hmacKey) throw new Error('HMAC is available for SHA-256/384/512/1 here; clear the key for SHA-224.');
          return C.sha224(input);
        }
        if (o.algo === 'MD5') {
          if (o.hmacKey) throw new Error('HMAC is available for SHA algorithms here; clear the key for MD5.');
          return C.md5(input);
        }
        var data = new TextEncoder().encode(input);
        if (o.hmacKey) {
          var key = await crypto.subtle.importKey('raw', new TextEncoder().encode(o.hmacKey),
            { name: 'HMAC', hash: o.algo }, false, ['sign']);
          return C.bytesToHex(await crypto.subtle.sign('HMAC', key, data));
        }
        return C.bytesToHex(await crypto.subtle.digest(o.algo, data));
      }
    },
    'uuid-generator': {
      generator: true, sample: '',
      controls: [num('count', 'How many', 5, 1, 500), chk('upper', 'Uppercase'), chk('hyphens', 'Include hyphens', true)],
      compute: function (input, o) {
        var out = [];
        for (var i = 0; i < o.count; i++) {
          var id = C.uuidV4();
          if (!o.hyphens) id = id.replace(/-/g, '');
          out.push(o.upper ? id.toUpperCase() : id);
        }
        return out.join('\n');
      }
    },
    'password-generator': {
      generator: true, sample: '',
      controls: [rng('length', 'Length', 20, 8, 64), num('count', 'How many', 5, 1, 100),
        chk('lower', 'Lowercase a-z', true), chk('upper', 'Uppercase A-Z', true),
        chk('digits', 'Digits 0-9', true), chk('symbols', 'Symbols !@#', true)],
      compute: function (input, o) {
        var rows = [], first = null;
        for (var i = 0; i < o.count; i++) {
          var r = C.generatePassword(o);
          if (!first) first = r;
          rows.push(r.password);
        }
        return { output: rows.join('\n'),
          stats: 'Strength: ' + first.strength + ' · about ' + first.entropy + ' bits of entropy · generated with crypto.getRandomValues, never sent anywhere' };
      }
    },
    'jwt-decoder': {
      sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
      controls: [sel('mode', 'Mode', [['decode', 'Decode / verify token'], ['encode', 'Encode / sign payload (HS256)']]), txt('secret', 'HS256 secret (verify or sign)', '', 'Stays in your browser; never sent')],
      compute: async function (input, o) {
        if (o.mode === 'encode') {
          if (!o.secret) throw new Error('Enter an HS256 secret to sign the token. It stays in your browser.');
          var signingInput = C.jwtSigningInput(input.trim() || '{}');
          var signKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(o.secret),
            { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
          var sigBytes = new Uint8Array(await crypto.subtle.sign('HMAC', signKey, new TextEncoder().encode(signingInput)));
          return { output: signingInput + '.' + C.base64UrlEncode(sigBytes),
            stats: 'Signed locally with HS256. Anyone with the secret can verify — and forge — tokens, so keep it private.' };
        }
        var decoded = C.jwtDecode(input);
        var lines = [
          'HEADER', JSON.stringify(decoded.header, null, 2), '',
          'PAYLOAD', JSON.stringify(decoded.payload, null, 2), '',
          'Issued at: ' + (decoded.issuedAt || 'not set'),
          'Expires: ' + (decoded.expiresAt || 'not set') +
            (decoded.expired === null ? '' : decoded.expired ? '  (EXPIRED)' : '  (still valid)'),
          'Signature present: ' + (decoded.signaturePresent ? 'yes' : 'no')
        ];
        if (o.secret) {
          if (decoded.header.alg !== 'HS256') throw new Error('Verification here supports HS256 only; this token uses ' + decoded.header.alg + '.');
          var parts = input.trim().split('.');
          var key = await crypto.subtle.importKey('raw', new TextEncoder().encode(o.secret),
            { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
          var sig = parts[2].replace(/-/g, '+').replace(/_/g, '/');
          while (sig.length % 4) sig += '=';
          var sigBytes = Uint8Array.from(atob(sig), function (c) { return c.charCodeAt(0); });
          var ok = await crypto.subtle.verify('HMAC', key, sigBytes,
            new TextEncoder().encode(parts[0] + '.' + parts[1]));
          lines.push('HS256 signature: ' + (ok ? 'VALID for this secret' : 'INVALID for this secret'));
        } else {
          lines.push('Signature not verified — decoding only reads the token. Add the HS256 secret to verify.');
        }
        return lines.join('\n');
      }
    },
    'regex-tester': {
      sample: 'Order #1234 shipped on 2026-12-21, order #5678 pending.',
      controls: [txt('pattern', 'Pattern', '#(\\d+)'), txt('flags', 'Flags', 'g'),
        txt('replace', 'Replace with (optional)', '', 'e.g. ID-$1')],
      compute: function (input, o) {
        var matches = C.regexTest(o.pattern, o.flags, input);
        var lines = matches.map(function (m, i) {
          return (i + 1) + '. "' + m.match + '" at index ' + m.index +
            (m.groups.length ? ' · groups: ' + m.groups.map(function (g) { return g == null ? '∅' : '"' + g + '"'; }).join(', ') : '');
        });
        var preview = '', last = 0;
        matches.forEach(function (m) {
          preview += esc(input.slice(last, m.index)) + '<mark>' + esc(m.match) + '</mark>';
          last = m.index + m.match.length;
        });
        preview += esc(input.slice(last));
        var out = lines.length ? lines.join('\n') : 'No matches.';
        if (o.replace) {
          var flags = o.flags.indexOf('g') === -1 ? o.flags + 'g' : o.flags;
          out += '\n\nREPLACED:\n' + input.replace(new RegExp(o.pattern, flags), o.replace);
        }
        return { output: out, preview: '<div class="dt-preview-text">' + preview + '</div>',
          stats: matches.length + ' match' + (matches.length === 1 ? '' : 'es') };
      }
    },
    'cron-expression-generator': {
      generator: true, sample: '',
      controls: [
        sel('preset', 'Preset', [['custom', 'Custom fields below'], ['every15', 'Every 15 minutes'], ['hourly', 'Every hour'], ['daily9', 'Daily at 09:00'], ['weekdays9', 'Weekdays at 09:00'], ['weekly', 'Mondays at 09:00'], ['monthly', '1st of month at midnight']], 'every15'),
        txt('minute', 'Minute (0-59)', '*/15'), txt('hour', 'Hour (0-23)', '*'),
        txt('dom', 'Day of month (1-31)', '*'), txt('month', 'Month (1-12)', '*'),
        txt('dow', 'Day of week (0-6, Sun=0)', '*')],
      compute: function (input, o) {
        var presets = { every15: '*/15 * * * *', hourly: '0 * * * *', daily9: '0 9 * * *',
          weekdays9: '0 9 * * 1-5', weekly: '0 9 * * 1', monthly: '0 0 1 * *' };
        var expr = o.preset === 'custom'
          ? [o.minute, o.hour, o.dom, o.month, o.dow].join(' ') : presets[o.preset];
        var runs = C.cronNextRuns(expr, 5);
        return {
          output: expr + '\n\n' + C.cronDescribe(expr) + '\n\nNext 5 runs (your local time):\n' +
            runs.map(function (d) { return '• ' + d.toLocaleString(); }).join('\n'),
          stats: 'Expression: ' + expr
        };
      }
    },
    'color-converter': {
      sample: '#2563eb',
      controls: [col('picker', 'Pick a color', '#2563eb')],
      compute: function (input, o, ctx) {
        var source = ctx.changedControl === 'picker' ? o.picker : (input || o.picker);
        var f = C.colorFormats(source);
        return {
          output: ['HEX   ' + f.hex, 'RGB   ' + f.rgb, 'HSL   ' + f.hsl, 'HSV   ' + f.hsv, 'CMYK  ' + f.cmyk].join('\n'),
          preview: '<div class="dt-swatch" style="background:' + esc(f.hex) + '"><span>' + esc(f.hex) + '</span></div>',
          syncInput: ctx.changedControl === 'picker' ? f.hex : null
        };
      }
    },
    'gradient-generator': {
      generator: true, sample: '',
      controls: [col('from', 'Start color', '#2563eb'), col('to', 'End color', '#db2777'),
        rng('angle', 'Angle (deg)', 135, 0, 360),
        sel('type', 'Type', [['linear', 'Linear'], ['radial', 'Radial']])],
      compute: function (input, o) {
        var css = o.type === 'radial'
          ? 'background: radial-gradient(circle, ' + o.from + ', ' + o.to + ');'
          : 'background: linear-gradient(' + o.angle + 'deg, ' + o.from + ', ' + o.to + ');';
        return { output: css, preview: '<div class="dt-gradient-preview" style="' + esc(css) + '"></div>' };
      }
    },
    'box-shadow-generator': {
      generator: true, sample: '',
      controls: [rng('x', 'Horizontal offset', 0, -50, 50), rng('y', 'Vertical offset', 10, -50, 50),
        rng('blur', 'Blur radius', 24, 0, 100), rng('spread', 'Spread', 0, -20, 50),
        col('color', 'Shadow color', '#0f172a'), rng('opacity', 'Opacity %', 25, 0, 100),
        chk('inset', 'Inset shadow')],
      compute: function (input, o) {
        var rgb = C.parseColor(o.color);
        var rgba = 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + (o.opacity / 100) + ')';
        var css = 'box-shadow: ' + (o.inset ? 'inset ' : '') + o.x + 'px ' + o.y + 'px ' + o.blur + 'px ' + o.spread + 'px ' + rgba + ';';
        return { output: css,
          preview: '<div class="dt-shadow-stage"><div class="dt-shadow-box" style="' + esc(css) + '"></div></div>' };
      }
    },
    'border-radius-generator': {
      generator: true, sample: '',
      controls: [rng('tl', 'Top-left', 24, 0, 100), rng('tr', 'Top-right', 24, 0, 100),
        rng('br', 'Bottom-right', 24, 0, 100), rng('bl', 'Bottom-left', 24, 0, 100)],
      compute: function (input, o) {
        var css = 'border-radius: ' + o.tl + 'px ' + o.tr + 'px ' + o.br + 'px ' + o.bl + 'px;';
        return { output: css,
          preview: '<div class="dt-shadow-stage"><div class="dt-radius-box" style="' + esc(css) + '"></div></div>' };
      }
    },
    'css-grid-generator': {
      generator: true, sample: '',
      controls: [num('cols', 'Columns', 3, 1, 12), num('rows', 'Rows', 2, 1, 12),
        rng('gap', 'Gap (px)', 12, 0, 64)],
      compute: function (input, o) {
        var css = '.grid {\n  display: grid;\n  grid-template-columns: repeat(' + o.cols + ', 1fr);\n' +
          '  grid-template-rows: repeat(' + o.rows + ', 1fr);\n  gap: ' + o.gap + 'px;\n}';
        var cells = '';
        for (var i = 0; i < o.cols * o.rows; i++) cells += '<div class="dt-grid-cell">' + (i + 1) + '</div>';
        return { output: css, preview: '<div class="dt-grid-preview" style="grid-template-columns:repeat(' +
          o.cols + ',1fr);gap:' + o.gap + 'px">' + cells + '</div>' };
      }
    },
    'flexbox-generator': {
      generator: true, sample: '',
      controls: [sel('direction', 'Direction', [['row', 'Row'], ['column', 'Column'], ['row-reverse', 'Row reverse'], ['column-reverse', 'Column reverse']]),
        sel('justify', 'Justify content', [['flex-start', 'Start'], ['center', 'Center'], ['flex-end', 'End'], ['space-between', 'Space between'], ['space-around', 'Space around'], ['space-evenly', 'Space evenly']], 'space-between'),
        sel('align', 'Align items', [['stretch', 'Stretch'], ['flex-start', 'Start'], ['center', 'Center'], ['flex-end', 'End'], ['baseline', 'Baseline']], 'center'),
        rng('gap', 'Gap (px)', 12, 0, 64), chk('wrap', 'Wrap items')],
      compute: function (input, o) {
        var css = '.flex {\n  display: flex;\n  flex-direction: ' + o.direction +
          ';\n  justify-content: ' + o.justify + ';\n  align-items: ' + o.align +
          ';\n  gap: ' + o.gap + 'px;' + (o.wrap ? '\n  flex-wrap: wrap;' : '') + '\n}';
        var cells = [1, 2, 3, 4].map(function (n) { return '<div class="dt-grid-cell">' + n + '</div>'; }).join('');
        return { output: css, preview: '<div class="dt-flex-preview" style="flex-direction:' + esc(o.direction) +
          ';justify-content:' + esc(o.justify) + ';align-items:' + esc(o.align) + ';gap:' + o.gap + 'px' +
          (o.wrap ? ';flex-wrap:wrap' : '') + '">' + cells + '</div>' };
      }
    },
    'dummy-data-generator': {
      generator: true, sample: '',
      controls: [num('count', 'Rows', 10, 1, 500),
        sel('format', 'Format', [['json', 'JSON'], ['csv', 'CSV'], ['sql', 'SQL inserts']])],
      compute: function (input, o) { return C.dummyData(o.count, o.format); }
    },
    'json-to-csv': {
      sample: '[{"name":"Ayesha","age":29,"city":"Lahore"},{"name":"Liam","age":34,"city":"London"}]',
      fileInput: true, controls: [],
      compute: function (input) { return C.jsonToCsv(input); }
    },
    'csv-to-json': {
      sample: 'name,age,city\nAyesha,29,Lahore\nLiam,34,London',
      fileInput: true, controls: [],
      compute: function (input) { return C.csvToJson(input); }
    },
    'json-to-xml': {
      sample: '{"user":{"name":"Ayesha","age":29,"roles":["admin","editor"]}}',
      controls: [txt('root', 'Root element', 'root')],
      compute: function (input, o) { return C.jsonToXml(input, o.root); }
    },
    'xml-to-json': {
      sample: '<user id="7"><name>Ayesha</name><age>29</age><role>admin</role><role>editor</role></user>',
      controls: [],
      compute: function (input) { return C.xmlToJson(input); }
    },
    'json-to-yaml': {
      sample: '{"name":"LetitEdit","tools":89,"categories":["text","developer"],"free":true}',
      controls: [],
      compute: function (input) { return C.jsonToYaml(input); }
    },
    'yaml-to-json': {
      sample: 'name: LetitEdit\ntools: 89\ncategories:\n  - text\n  - developer\nfree: true',
      controls: [],
      compute: function (input) { return C.yamlToJson(input); }
    },
    'markdown-to-html': {
      sample: '# Hello\n\nThis is **bold** and *italic* with a [link](https://letitedit.com).\n\n- One\n- Two',
      controls: [],
      compute: function (input) {
        var html = C.markdownToHtml(input);
        return { output: html, preview: '<div class="dt-preview-text">' + html + '</div>' };
      }
    },
    'html-to-markdown': {
      sample: '<h1>Hello</h1><p>This is <strong>bold</strong> and <a href="https://letitedit.com">a link</a>.</p><ul><li>One</li><li>Two</li></ul>',
      controls: [],
      compute: function (input) { return C.htmlToMarkdown(input); }
    },
    'code-formatter': {
      sample: '{"name":"LetitEdit","tools":89,"free":true}',
      fileInput: true,
      controls: [sel('language', 'Language', [['json', 'JSON'], ['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['xml', 'XML'], ['sql', 'SQL']]),
        sel('mode', 'Action', [['beautify', 'Beautify'], ['minify', 'Minify']])],
      compute: function (input, o) { return C.formatCode(input, o.language, o.mode); }
    }
  };

  function playMorse(morse) {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var t = ctx.currentTime + 0.05, unit = 0.09;
      String(morse || '').split('').forEach(function (c) {
        var dur = c === '.' ? unit : c === '-' ? unit * 3 : 0;
        if (dur) {
          var osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.frequency.value = 600;
          gain.gain.setValueAtTime(0.15, t);
          gain.gain.setValueAtTime(0.0001, t + dur);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(t); osc.stop(t + dur);
          t += dur + unit;
        } else if (c === ' ') t += unit * 2;
        else if (c === '/') t += unit * 4;
      });
    } catch (e) { /* audio unavailable */ }
  }


  /* Batch F: separate exact source pages sharing this workspace with presets.
     Beautifiers/minifiers/hash/case pages from the source inventory. */
  (function addPresetPages() {
    var beautifiers = {
      'html-beautifier': ['html', '<div class="card"><h2>Hello</h2><p>World</p></div>'],
      'css-beautifier': ['css', '.card{color:#2563eb;padding:16px}.card h2{margin:0}'],
      'javascript-beautifier': ['javascript', 'function greet(name) {\nif (name) {\nreturn "Hello " + name;\n}\nreturn "Hello";\n}'],
      'json-beautifier': ['json', '{"name":"LetitEdit","free":true,"tools":198}'],
      'graphql-beautifier': ['graphql', 'query {\nuser(id: 1) {\nname\nemail\n}\n}'],
      'xml-beautifier': ['xml', '<catalog><book><title>Tools</title><price>0</price></book></catalog>'],
      'typescript-beautifier': ['typescript', 'interface User {\nname: string;\nage: number;\n}'],
      'scss-beautifier': ['scss', '.card{color:#2563eb;.title{font-weight:700}}'],
      'babel-beautifier': ['babel', 'const greet = (name) => {\nreturn `Hello ${name}`;\n};'],
      'markdown-beautifier': ['markdown', '# Title\n\n\n\nSome text with trailing spaces   \n\n- one\n- two'],
      'yaml-beautifier': ['yaml', 'name: LetitEdit\nfree: true\ntools:\n  - image\n  - pdf'],
      'elixir-beautifier': ['elixir', 'defmodule Greeter do\ndef hello(name) do\n"Hello " <> name\nend\nend'],
      'plsql-beautifier': ['plsql', 'select id, name from users where active = 1 order by name;']
    };
    Object.keys(beautifiers).forEach(function (pageSlug) {
      var lang = beautifiers[pageSlug][0];
      TOOLS[pageSlug] = {
        sample: beautifiers[pageSlug][1], fileInput: true,
        controls: [sel('mode', 'Action', [['beautify', 'Beautify'], ['minify', 'Minify']])],
        compute: function (input, o) { return C.formatCode(input, lang, o.mode); }
      };
    });
    [['css-minifier', 'css', '.card { color: #2563eb; padding: 16px; }'],
     ['html-minifier', 'html', '<div class="card">\n  <h2>Hello</h2>\n  <p>World</p>\n</div>']].forEach(function (row) {
      TOOLS[row[0]] = {
        sample: row[2], fileInput: true,
        controls: [sel('mode', 'Action', [['minify', 'Minify'], ['beautify', 'Beautify']])],
        compute: function (input, o) { return C.formatCode(input, row[1], o.mode); }
      };
    });
    [['sha-224-hash-generator', 'SHA-224'], ['sha-256-hash-generator', 'SHA-256'],
     ['sha-384-hash-generator', 'SHA-384'], ['sha-512-hash-generator', 'SHA-512'],
     ['sha-1-hash-generator', 'SHA-1']].forEach(function (row) {
      TOOLS[row[0]] = {
        sample: 'password123',
        controls: [txt('hmacKey', 'HMAC key (optional)', '', 'Leave empty for a plain hash')],
        compute: async function (input, o) {
          if (row[1] === 'SHA-224') {
            if (o.hmacKey) throw new Error('HMAC is not offered for SHA-224 here; clear the key.');
            return C.sha224(input);
          }
          var data = new TextEncoder().encode(input);
          if (o.hmacKey) {
            var key = await crypto.subtle.importKey('raw', new TextEncoder().encode(o.hmacKey),
              { name: 'HMAC', hash: row[1] }, false, ['sign']);
            return C.bytesToHex(await crypto.subtle.sign('HMAC', key, data));
          }
          return C.bytesToHex(await crypto.subtle.digest(row[1], data));
        }
      };
    });
    TOOLS['md5-hash-generator'] = {
      sample: 'password123',
      controls: [txt('salt', 'Salt (optional)', '', 'Appended before hashing'),
        sel('saltPos', 'Salt position', [['after', 'After text'], ['before', 'Before text']])],
      compute: function (input, o) {
        var salted = o.saltPos === 'before' ? o.salt + input : input + o.salt;
        return { output: C.md5(salted),
          stats: 'MD5 is legacy and fast — never use it for passwords. Use a password hashing function instead.' };
      }
    };
    [['camel-case-converter', 'camel'], ['constant-case-converter', 'constant'],
     ['dot-case-converter', 'dot'], ['snake-case-converter', 'snake'],
     ['ap-case-converter', 'ap']].forEach(function (row) {
      TOOLS[row[0]] = {
        sample: row[1] === 'ap' ? 'the lord of the rings: the fellowship of the ring' : 'the quick brown fox jumps over the lazy dog',
        controls: [],
        compute: function (input) { return C.convertCase(input, row[1]); }
      };
    });
  })();

  var config = TOOLS[slug];
  if (!config) { host.innerHTML = '<p class="doc-hint">This tool is loading…</p>'; return; }

  /* ---------- build UI ---------- */
  var controlsHtml = (config.controls || []).map(function (c) {
    if (c.type === 'checkbox') {
      return '<label class="dt-check"><input type="checkbox" data-control="' + c.id + '"' +
        (c.value ? ' checked' : '') + '> <span>' + esc(c.label) + '</span></label>';
    }
    if (c.type === 'select') {
      return '<label class="dt-field"><span>' + esc(c.label) + '</span><select data-control="' + c.id + '">' +
        c.options.map(function (opt) {
          return '<option value="' + esc(opt[0]) + '"' + (opt[0] === c.value ? ' selected' : '') + '>' + esc(opt[1]) + '</option>';
        }).join('') + '</select></label>';
    }
    if (c.type === 'range') {
      return '<label class="dt-field"><span>' + esc(c.label) + ' <output data-range-out="' + c.id + '">' + c.value + '</output></span>' +
        '<input type="range" data-control="' + c.id + '" min="' + c.min + '" max="' + c.max + '" value="' + c.value + '"></label>';
    }
    if (c.type === 'color') {
      return '<label class="dt-field"><span>' + esc(c.label) + '</span>' +
        '<input type="color" data-control="' + c.id + '" value="' + esc(c.value) + '"></label>';
    }
    return '<label class="dt-field"><span>' + esc(c.label) + '</span>' +
      '<input type="' + c.type + '" data-control="' + c.id + '" value="' + esc(c.value) + '"' +
      (c.min != null ? ' min="' + c.min + '"' : '') + (c.max != null ? ' max="' + c.max + '"' : '') +
      (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') + '></label>';
  }).join('');

  host.innerHTML =
    '<div class="dt-toolbar" role="toolbar" aria-label="Tool actions">' +
      (config.generator ? '<button type="button" class="dt-btn dt-btn-primary" data-action="generate">Generate</button>' : '') +
      (config.sample ? '<button type="button" class="dt-btn" data-action="sample">Sample</button>' : '') +
      (!config.generator ? '<button type="button" class="dt-btn" data-action="paste">Paste</button>' : '') +
      (config.fileInput ? '<label class="dt-btn dt-file">Open file<input type="file" data-action="file" hidden></label>' : '') +
      (config.extraAction ? '<button type="button" class="dt-btn" data-action="extra">' + esc(config.extraAction.label) + '</button>' : '') +
      '<span class="dt-toolbar-spacer"></span>' +
      '<button type="button" class="dt-btn" data-action="copy">Copy result</button>' +
      '<button type="button" class="dt-btn" data-action="download">Download</button>' +
      '<button type="button" class="dt-btn dt-btn-ghost" data-action="clear">Clear</button>' +
    '</div>' +
    (controlsHtml ? '<div class="dt-controls">' + controlsHtml + '</div>' : '') +
    '<div class="dt-panels' + (config.generator ? ' dt-panels-single' : '') + '">' +
      (config.generator ? '' :
        '<label class="dt-panel"><span class="dt-panel-label">Input</span>' +
        '<textarea data-role="input" rows="9" spellcheck="false" placeholder="Type or paste here…"></textarea></label>') +
      (config.secondInput ?
        '<label class="dt-panel"><span class="dt-panel-label">' + esc(config.secondLabel || 'Second input') + '</span>' +
        '<textarea data-role="second" rows="9" spellcheck="false" placeholder="Type or paste here…"></textarea></label>' : '') +
      '<label class="dt-panel"><span class="dt-panel-label">Result</span>' +
        '<textarea data-role="output" rows="9" readonly spellcheck="false" placeholder="Result appears here live…"></textarea></label>' +
    '</div>' +
    '<div class="dt-preview" data-role="preview" hidden></div>' +
    '<p class="dt-stats" data-role="stats" role="status"></p>' +
    '<p class="dt-error" data-role="error" role="alert" hidden></p>' +
    '<p class="dt-privacy">Runs locally in your browser — input is never uploaded or stored.</p>';

  var inputEl = host.querySelector('[data-role="input"]');
  var secondEl = host.querySelector('[data-role="second"]');
  var outputEl = host.querySelector('[data-role="output"]');
  var previewEl = host.querySelector('[data-role="preview"]');
  var statsEl = host.querySelector('[data-role="stats"]');
  var errorEl = host.querySelector('[data-role="error"]');
  var lastChangedControl = null;
  var runToken = 0;

  function readControls() {
    var opts = {};
    host.querySelectorAll('[data-control]').forEach(function (el) {
      var id = el.getAttribute('data-control');
      if (el.type === 'checkbox') opts[id] = el.checked;
      else if (el.type === 'number' || el.type === 'range') opts[id] = Number(el.value);
      else opts[id] = el.value;
    });
    return opts;
  }

  async function run() {
    var token = ++runToken;
    var input = inputEl ? inputEl.value : '';
    try {
      var result = await config.compute(input, readControls(), {
        second: secondEl ? secondEl.value : '',
        changedControl: lastChangedControl,
        output: outputEl.value
      });
      if (token !== runToken) return;
      var output = typeof result === 'string' ? result : result.output;
      outputEl.value = output == null ? '' : output;
      if (result && result.syncInput && inputEl) inputEl.value = result.syncInput;
      if (result && result.preview) {
        previewEl.innerHTML = result.preview;
        previewEl.hidden = false;
      } else {
        previewEl.innerHTML = '';
        previewEl.hidden = true;
      }
      statsEl.textContent = (result && result.stats) ? result.stats : statsFor(outputEl.value);
      errorEl.hidden = true;
      errorEl.textContent = '';
    } catch (err) {
      if (token !== runToken) return;
      errorEl.textContent = err && err.message ? err.message : 'Something went wrong with that input.';
      errorEl.hidden = false;
      statsEl.textContent = '';
    }
    lastChangedControl = null;
  }

  host.addEventListener('input', function (event) {
    var el = event.target;
    if (el.matches && el.matches('[data-control]')) {
      lastChangedControl = el.getAttribute('data-control');
      var out = host.querySelector('[data-range-out="' + lastChangedControl + '"]');
      if (out) out.textContent = el.value;
    }
    run();
  });
  host.addEventListener('change', function (event) {
    if (event.target.matches && event.target.matches('[data-action="file"]')) {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      if (slug === 'base64-encoder-decoder') {
        file.arrayBuffer().then(function (buf) {
          if (inputEl) inputEl.value = file.name + ' (' + file.size + ' bytes)';
          outputEl.value = C.bytesToBase64(new Uint8Array(buf), readControls().urlSafe);
          statsEl.textContent = file.name + ' encoded · ' + outputEl.value.length + ' Base64 characters';
        });
      } else {
        file.text().then(function (text) {
          if (inputEl) inputEl.value = text;
          run();
        });
      }
      return;
    }
    run();
  });
  host.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('[data-action]') : null;
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    if (action === 'sample') {
      if (inputEl) inputEl.value = config.sample || '';
      if (secondEl) secondEl.value = config.sample2 || '';
      run();
    } else if (action === 'generate') {
      run();
    } else if (action === 'paste') {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (text) {
          if (inputEl) inputEl.value = text;
          run();
        }).catch(function () {
          errorEl.textContent = 'Clipboard paste was blocked by the browser — press Ctrl+V in the input box instead.';
          errorEl.hidden = false;
        });
      }
    } else if (action === 'copy') {
      var done = function () { statsEl.textContent = 'Result copied to clipboard.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(outputEl.value).then(done).catch(function () {
          outputEl.select(); document.execCommand('copy'); done();
        });
      } else { outputEl.select(); document.execCommand('copy'); done(); }
    } else if (action === 'download') {
      var blob = new Blob([outputEl.value], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = slug + '-result.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    } else if (action === 'clear') {
      if (inputEl) inputEl.value = '';
      if (secondEl) secondEl.value = '';
      outputEl.value = '';
      previewEl.hidden = true;
      statsEl.textContent = '';
      errorEl.hidden = true;
      if (inputEl) inputEl.focus();
    } else if (action === 'extra' && config.extraAction) {
      config.extraAction.run({ output: outputEl.value, input: inputEl ? inputEl.value : '' });
    }
  });

  if (config.sample && inputEl) inputEl.value = config.sample;
  if (config.sample2 && secondEl) secondEl.value = config.sample2;
  run();
})();
