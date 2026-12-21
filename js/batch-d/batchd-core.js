/* LetItEdit Batch D pure logic: generators, counters, games, device, SEO.
   Original implementation. UMD: browser global + Node for unit tests. */
(function (global) {
  'use strict';
  function mulberry(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function shuffle(rng, arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* invoice / quotation totals */
  function docTotals(items, taxPct, discountPct) {
    var subtotal = 0;
    (items || []).forEach(function (it) { subtotal += (Number(it.qty) || 0) * (Number(it.rate) || 0); });
    var discount = subtotal * (Number(discountPct) || 0) / 100;
    var taxable = subtotal - discount;
    var tax = taxable * (Number(taxPct) || 0) / 100;
    return { subtotal: round2(subtotal), discount: round2(discount), tax: round2(tax), total: round2(taxable + tax) };
  }
  function round2(n) { return Math.round(n * 100) / 100; }

  /* random numbers */
  function randomNumbers(opts, rng) {
    opts = opts || {}; rng = rng || Math.random;
    var min = Number(opts.min), max = Number(opts.max), count = Math.max(1, Math.min(1000, Number(opts.count) || 1));
    var decimals = Math.max(0, Math.min(10, Number(opts.decimals) || 0));
    if (!isFinite(min) || !isFinite(max) || max < min) throw new Error('Enter a valid range where max is at least min.');
    var out = [], seen = {};
    var span = max - min;
    var guard = 0;
    while (out.length < count && guard++ < count * 200 + 1000) {
      var v = min + rng() * (decimals ? span : span + 1);
      v = decimals ? Number(v.toFixed(decimals)) : Math.floor(v);
      if (v > max) v = max;
      if (opts.unique) { if (seen[v]) continue; seen[v] = 1; }
      out.push(v);
    }
    if (opts.unique && out.length < count) throw new Error('Range too small for that many unique numbers.');
    if (opts.sort === 'asc') out.sort(function (a, b) { return a - b; });
    if (opts.sort === 'desc') out.sort(function (a, b) { return b - a; });
    return out;
  }

  var WORDS = 'amber anchor apple arrow atlas autumn bamboo beacon birch breeze bridge brook cactus cedar cipher cliff clover cobalt comet compass coral cosmos cricket crystal cypress dahlia delta desert diamond dolphin dune eagle ember emerald falcon fern fjord flint forest garnet glacier glimmer granite grove harbor harvest hazel heron horizon indigo iris ivory jade jasmine juniper karma lagoon lantern laurel lilac linen lotus lunar magnet mango maple marble meadow meteor mint mirage misty monarch monsoon mosaic moss nectar noble nomad oasis ocean olive onyx opal orchard otter pearl pebble pepper pine pioneer plum prairie quartz quill rain raven reed reef ridge river robin rosewood ruby sable saddle sage salmon sapphire scarlet sequoia shadow shell shore sienna silver sky slate snow solar sparrow spice spruce stone stream summit sunbeam talon teal temple thistle thunder tide timber topaz trail tulip tundra umber valley vanilla velvet violet vista walnut wave whisper willow winter wisp zephyr zenith'.split(' ');
  function randomWords(count, rng) { rng = rng || Math.random; var out = []; for (var i = 0; i < Math.max(1, Math.min(500, count || 10)); i++) out.push(pick(rng, WORDS)); return out; }
  function wordsFromText(text) { return String(text || '').toLowerCase().split(/[^a-z0-9']+/).filter(function (w) { return w.length > 1; }); }

  function randomPhone(rng) { rng = rng || Math.random; function d(n) { var s = ''; for (var i = 0; i < n; i++) s += Math.floor(rng() * 10); return s; } return '+1 (' + (2 + Math.floor(rng() * 8)) + d(2) + ') 555-' + d(4); }
  var CA_CITIES = [['Los Angeles', '900'], ['San Francisco', '941'], ['San Diego', '921'], ['San Jose', '951'], ['Sacramento', '958'], ['Fresno', '937'], ['Oakland', '946'], ['Bakersfield', '933'], ['Riverside', '925'], ['Stockton', '952']];
  var STREETS = ['Palm', 'Ocean', 'Sunset', 'Mission', 'Cedar', 'Maple', 'Elm', 'Willow', 'Harbor', 'Sierra', 'Valley', 'Garden', 'Summit', 'Laguna', 'Cypress'];
  var SUFFIX = ['Street', 'Avenue', 'Boulevard', 'Drive', 'Lane', 'Road', 'Court'];
  function californiaAddress(rng) {
    rng = rng || Math.random; var c = pick(rng, CA_CITIES);
    return (100 + Math.floor(rng() * 9899)) + ' ' + pick(rng, STREETS) + ' ' + pick(rng, SUFFIX) + ', ' + c[0] + ', CA ' + c[1] + String(10 + Math.floor(rng() * 89));
  }
  var JP_A = ['sakura', 'yuki', 'hana', 'sora', 'ren', 'kai', 'mei', 'rin', 'aoi', 'haru', 'natsu', 'aki', 'mio', 'yuna', 'kaito', 'saki'];
  var JP_B = ['chan', 'kun', 'san', 'moon', 'star', 'fox', 'wave', 'leaf', 'sky', 'rain', 'snow', 'bloom'];
  function japaneseUsername(rng) { rng = rng || Math.random; return pick(rng, JP_A) + '_' + pick(rng, JP_B) + Math.floor(rng() * 100); }
  var GT_A = ['Shadow', 'Crimson', 'Silent', 'Rapid', 'Iron', 'Neon', 'Ghost', 'Storm', 'Pixel', 'Turbo', 'Cosmic', 'Rogue'];
  var GT_B = ['Wolf', 'Falcon', 'Viper', 'Knight', 'Rider', 'Sniper', 'Dragon', 'Phantom', 'Hunter', 'Blade'];
  function xboxGamertag(rng) { rng = rng || Math.random; return pick(rng, GT_A) + pick(rng, GT_B) + Math.floor(rng() * 1000); }
  var GOD_A = ['Aurelion', 'Seraphina', 'Thalor', 'Elyndra', 'Caelus', 'Nyxara', 'Orionis', 'Valkyra', 'Zephyros', 'Astraea'];
  var GOD_B = ['the Radiant', 'Stormcaller', 'of the Dawn', 'the Eternal', 'Skywarden', 'the Merciful', 'Flamekeeper', 'of Tides'];
  function godlyName(rng) { rng = rng || Math.random; return pick(rng, GOD_A) + ' ' + pick(rng, GOD_B); }
  var BIZ_A = ['Nova', 'Bright', 'Prime', 'Swift', 'Golden', 'Clear', 'Bold', 'True', 'Grand', 'Pure'];
  var BIZ_B = ['Peak', 'Bridge', 'Studio', 'Labs', 'Works', 'Nest', 'Path', 'Forge', 'Wave', 'Leaf'];
  function businessIdentity(industry, rng) {
    rng = rng || Math.random;
    var name = pick(rng, BIZ_A) + pick(rng, BIZ_B);
    var palettes = [['#2563eb', '#60a5fa', '#0f172a'], ['#059669', '#34d399', '#064e3b'], ['#7c3aed', '#c084fc', '#2e1065'], ['#ea580c', '#fb923c', '#431407'], ['#db2777', '#f472b6', '#500724']];
    var taglines = ['Built for what is next', 'Simple tools, serious results', 'Your work, made lighter', 'Crafted with care, delivered fast', 'Where ideas take shape'];
    return { name: name + (industry ? ' ' + industry : ''), tagline: pick(rng, taglines), palette: pick(rng, palettes), monogram: name.charAt(0) };
  }
  var ANIME_A = ['Yuki', 'Ren', 'Sakura', 'Kaito', 'Hina', 'Sora', 'Akira', 'Mei', 'Riku', 'Yuna'];
  var ANIME_B = ['Tanaka', 'Sato', 'Suzuki', 'Watanabe', 'Yamamoto', 'Nakamura', 'Kobayashi', 'Ito', 'Kato', 'Yoshida'];
  var ANIME_TRAIT = ['star-cartographer', 'tea-house apprentice', 'mecha mechanic', 'shrine guardian', 'sky-pirate navigator', 'library spirit keeper', 'festival drummer', 'rain-summoning painter'];
  var ANIME_POWER = ['paper origami that comes alive', 'hearing echoes of the past', 'painting doorways into walls', 'freezing a single moment', 'talking to machines', 'growing gardens from songs'];
  function animeCharacter(rng) { rng = rng || Math.random; return { name: pick(rng, ANIME_A) + ' ' + pick(rng, ANIME_B), role: pick(rng, ANIME_TRAIT), power: pick(rng, ANIME_POWER), age: 14 + Math.floor(rng() * 20) }; }
  var PICTIONARY = ['lighthouse', 'hot air balloon', 'penguin', 'waterfall', 'telescope', 'volcano', 'octopus', 'carousel', 'snowman', 'pirate ship', 'butterfly', 'campfire', 'rocket', 'castle', 'rainbow', 'guitar', 'elephant', 'pyramid', 'submarine', 'windmill'];
  function pictionaryWord(rng) { return pick(rng || Math.random, PICTIONARY); }
  function aiPrompt(topic, style, audience) {
    topic = (topic || 'your topic').trim(); style = style || 'clear and practical'; audience = audience || 'a general audience';
    return 'Act as an expert on ' + topic + '. Write for ' + audience + ' in a ' + style + ' style. ' +
      'First, give a short summary. Then cover the key points with examples, common mistakes to avoid, and a step-by-step action plan. ' +
      'End with three questions I should ask next. Keep it accurate, and say clearly when something is uncertain.';
  }

  /* counters */
  function digitCount(text) { var s = String(text || ''); var digits = (s.match(/[0-9]/g) || []).length; return { digits: digits, characters: s.length, letters: (s.match(/[A-Za-z]/g) || []).length, words: s.trim() ? s.trim().split(/\s+/).length : 0 }; }
  function birthYear(age, year, hadBirthday) { age = Number(age); year = Number(year) || new Date().getFullYear(); if (!isFinite(age) || age < 0 || age > 130) throw new Error('Enter an age between 0 and 130.'); return hadBirthday === false ? [year - age - 1, year - age] : [year - age]; }
  function luckyNumber(name) {
    var s = String(name || '').toLowerCase().replace(/[^a-z]/g, ''); if (!s) throw new Error('Enter a name.');
    var sum = 0; for (var i = 0; i < s.length; i++) sum += (s.charCodeAt(i) - 96);
    var n = sum; while (n > 9) { n = String(n).split('').reduce(function (a, c) { return a + Number(c); }, 0); }
    return { number: n, sum: sum };
  }

  /* games */
  function diceRoll(sides, count, rng) { rng = rng || Math.random; var out = []; for (var i = 0; i < Math.max(1, Math.min(20, count || 1)); i++) out.push(1 + Math.floor(rng() * sides)); return out; }
  function coinFlip(rng) { return (rng || Math.random)() < 0.5 ? 'Heads' : 'Tails'; }
  function secretSanta(names, rng) {
    rng = rng || Math.random;
    var list = (names || []).map(function (n) { return String(n).trim(); }).filter(Boolean);
    if (list.length < 3) throw new Error('Add at least 3 names.');
    if (new Set(list).size !== list.length) throw new Error('Names must be unique.');
    for (var attempt = 0; attempt < 200; attempt++) {
      var receivers = shuffle(rng, list);
      var ok = receivers.every(function (r, i) { return r !== list[i]; });
      if (ok) return list.map(function (g, i) { return { giver: g, receiver: receivers[i] }; });
    }
    throw new Error('Could not pair everyone; try again.');
  }
  /* tetris core: 10x20 board */
  var SHAPES = { I: [[1, 1, 1, 1]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1]], S: [[0, 1, 1], [1, 1, 0]], Z: [[1, 1, 0], [0, 1, 1]], J: [[1, 0, 0], [1, 1, 1]], L: [[0, 0, 1], [1, 1, 1]] };
  function rotateMatrix(m) { return m[0].map(function (_, i) { return m.map(function (row) { return row[i]; }).reverse(); }); }
  function emptyBoard(w, h) { return Array.from({ length: h || 20 }, function () { return Array(w || 10).fill(0); }); }
  function collides(board, shape, x, y) {
    for (var r = 0; r < shape.length; r++) for (var c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      var bx = x + c, by = y + r;
      if (bx < 0 || bx >= board[0].length || by >= board.length) return true;
      if (by >= 0 && board[by][bx]) return true;
    }
    return false;
  }
  function mergeAndClear(board, shape, x, y, value) {
    var b = board.map(function (row) { return row.slice(); });
    shape.forEach(function (row, r) { row.forEach(function (cell, c) { if (cell && y + r >= 0) b[y + r][x + c] = value || 1; }); });
    var kept = b.filter(function (row) { return row.some(function (c) { return !c; }); });
    var cleared = b.length - kept.length;
    while (kept.length < b.length) kept.unshift(Array(b[0].length).fill(0));
    return { board: kept, cleared: cleared };
  }

  /* SEO */
  function utmLink(base, params) {
    var url; try { url = new URL(String(base || '').trim()); } catch (e) { throw new Error('Enter a valid website URL, including https://'); }
    ['source', 'medium', 'campaign', 'term', 'content'].forEach(function (k) { var v = (params || {})[k]; if (v) url.searchParams.set('utm_' + k, String(v).trim()); });
    return url.toString();
  }
  function driveDirectLink(input) {
    var s = String(input || '').trim();
    var m = s.match(/\/file\/d\/([\w-]+)/) || s.match(/[?&]id=([\w-]+)/) || s.match(/^([\w-]{20,})$/);
    if (!m) throw new Error('Paste a Google Drive sharing link containing /file/d/…');
    return 'https://drive.google.com/uc?export=download&id=' + m[1];
  }
  function extractDomains(text) {
    var found = {}, out = [];
    var re = /(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi, m;
    while ((m = re.exec(String(text || '')))) { var d = m[1].toLowerCase(); if (!found[d]) { found[d] = 1; out.push(d); } }
    return out;
  }
  function openGraphTags(o) {
    o = o || {};
    function esc(v) { return String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
    var lines = [];
    if (o.title) lines.push('<meta property="og:title" content="' + esc(o.title) + '">');
    if (o.description) lines.push('<meta property="og:description" content="' + esc(o.description) + '">');
    if (o.url) lines.push('<meta property="og:url" content="' + esc(o.url) + '">');
    if (o.image) lines.push('<meta property="og:image" content="' + esc(o.image) + '">');
    lines.push('<meta property="og:type" content="' + esc(o.type || 'website') + '">');
    if (o.siteName) lines.push('<meta property="og:site_name" content="' + esc(o.siteName) + '">');
    lines.push('<meta name="twitter:card" content="summary_large_image">');
    if (o.title) lines.push('<meta name="twitter:title" content="' + esc(o.title) + '">');
    if (o.description) lines.push('<meta name="twitter:description" content="' + esc(o.description) + '">');
    if (o.image) lines.push('<meta name="twitter:image" content="' + esc(o.image) + '">');
    return lines.join('\n');
  }
  function faviconUrls(domain) {
    var d = extractDomains(domain)[0]; if (!d) throw new Error('Enter a domain like example.com');
    return { domain: d, direct: 'https://' + d + '/favicon.ico', google: 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(d) + '&sz=128' };
  }

  var api = { mulberry: mulberry, pick: pick, shuffle: shuffle, docTotals: docTotals, randomNumbers: randomNumbers, randomWords: randomWords, wordsFromText: wordsFromText, randomPhone: randomPhone, californiaAddress: californiaAddress, japaneseUsername: japaneseUsername, xboxGamertag: xboxGamertag, godlyName: godlyName, businessIdentity: businessIdentity, animeCharacter: animeCharacter, pictionaryWord: pictionaryWord, aiPrompt: aiPrompt, digitCount: digitCount, birthYear: birthYear, luckyNumber: luckyNumber, diceRoll: diceRoll, coinFlip: coinFlip, secretSanta: secretSanta, SHAPES: SHAPES, rotateMatrix: rotateMatrix, emptyBoard: emptyBoard, collides: collides, mergeAndClear: mergeAndClear, utmLink: utmLink, driveDirectLink: driveDirectLink, extractDomains: extractDomains, openGraphTags: openGraphTags, faviconUrls: faviconUrls };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.LETITEDIT_BATCHD = api;
})(typeof window !== 'undefined' ? window : globalThis);
