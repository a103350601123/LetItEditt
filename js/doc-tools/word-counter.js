import {
  $, $$, escapeHtml, debounce, toast, downloadText, downloadBlob, safeFileName,
  readAsText, parseDocx, extractPdfText, pdfFromCanvasPages, A4,
  splitWords, splitSentences, splitParagraphs, timestampSlug, formatBytes
} from './common.js';
import {
  PRONOUNS, AUXILIARIES, COMMON_VERBS, COMMON_ADJECTIVES, COMMON_ADVERBS,
  PREPOSITIONS, CONJUNCTIONS, DETERMINERS, PROVERBS, normaliseForProverbs
} from './word-data.js';

const els = {
  input: $('#wc-input'),
  file: $('#wc-file'),
  dropzone: $('#wc-dropzone'),
  importStatus: $('#wc-import-status'),
  analyze: $('#wc-analyze'),
  reset: $('#wc-reset'),
  sample: $('#wc-sample'),
  scope: $('#wc-scope'),
  useSelection: $('#wc-use-selection'),
  useAll: $('#wc-use-all'),
  liveStats: $('#wc-live-stats'),
  results: $('#wc-results'),
  options: $('#wc-options'),
  freqSearch: $('#wc-frequency-search'),
  freqSort: $('#wc-frequency-sort'),
  downloadTxt: $('#wc-download-txt'),
  downloadPdf: $('#wc-download-pdf'),
  progress: $('#wc-progress'),
  importNote: $('#wc-import-note'),
  fileMeta: $('#wc-file-meta')
};

const state = {
  text: '',
  scope: 'all',
  selection: { start: 0, end: 0, text: '' },
  analysis: null,
  sort: 'desc',
  search: '',
  importedName: ''
};

const numberFormat = new Intl.NumberFormat('en-US');

function formatNumber(value) {
  return numberFormat.format(Math.max(0, Math.round(value)));
}

function readingMinutes(words) {
  return Math.max(1, Math.round(words / 200));
}

function speakingMinutes(words) {
  return Math.max(1, Math.round(words / 130));
}

function computeLiveStats(text) {
  const words = splitWords(text).length;
  const sentences = splitSentences(text).length;
  const paragraphs = splitParagraphs(text).length;
  const lines = text ? text.split(/\r?\n/).length : 0;
  return {
    words,
    characters: text.length,
    charactersNoSpaces: text.replace(/\s/g, '').length,
    sentences,
    paragraphs,
    lines,
    reading: readingMinutes(words),
    speaking: speakingMinutes(words)
  };
}

function statCard(value, label, accent = false) {
  return `<div class="doc-stat${accent ? ' doc-stat-accent' : ''}"><strong>${value}</strong><span>${escapeHtml(label)}</span></div>`;
}

function renderLiveStats() {
  if (!els.liveStats) return;
  const stats = computeLiveStats(state.text);
  els.liveStats.innerHTML = [
    statCard(formatNumber(stats.words), 'Words', true),
    statCard(formatNumber(stats.characters), 'Characters'),
    statCard(formatNumber(stats.charactersNoSpaces), 'Without spaces'),
    statCard(formatNumber(stats.sentences), 'Sentences'),
    statCard(formatNumber(stats.paragraphs), 'Paragraphs'),
    statCard(formatNumber(stats.lines), 'Lines'),
    statCard(`${formatNumber(stats.reading)} min`, 'Reading time'),
    statCard(`${formatNumber(stats.speaking)} min`, 'Speaking time')
  ].join('');
}

function updateScopeUI() {
  if (!els.scope) return;
  if (state.scope === 'selection' && state.selection.text.trim()) {
    els.scope.innerHTML = `<span class="doc-chip is-active">Selection · ${formatNumber(splitWords(state.selection.text).length)} words</span>`;
    if (els.useSelection) els.useSelection.setAttribute('aria-pressed', 'true');
    if (els.useAll) els.useAll.setAttribute('aria-pressed', 'false');
  } else {
    els.scope.innerHTML = '';
    if (els.useSelection) els.useSelection.setAttribute('aria-pressed', 'false');
    if (els.useAll) els.useAll.setAttribute('aria-pressed', 'true');
  }
}

function captureSelection() {
  if (!els.input) return;
  const start = els.input.selectionStart || 0;
  const end = els.input.selectionEnd || 0;
  if (end > start) {
    state.selection = { start, end, text: els.input.value.slice(start, end) };
  } else {
    state.selection = { start, end, text: '' };
    if (state.scope === 'selection') state.scope = 'all';
  }
  updateScopeUI();
}

function activeText() {
  if (state.scope === 'selection') {
    const live = currentSelectionText();
    if (live.trim()) return live;
    state.scope = 'all';
    updateScopeUI();
    toast('No text is selected, so the whole document was analysed.', 'info');
  }
  return state.text;
}

function currentSelectionText() {
  if (!els.input) return '';
  const start = els.input.selectionStart || 0;
  const end = els.input.selectionEnd || 0;
  if (end > start) return els.input.value.slice(start, end);
  return state.selection.text || '';
}

function classifyWords(text) {
  const tokens = splitWords(text);
  const counts = {
    pronouns: 0, verbs: 0, nouns: 0, adjectives: 0, adverbs: 0,
    prepositions: 0, conjunctions: 0, determiners: 0, other: 0
  };
  const examples = { pronouns: [], verbs: [], nouns: [], adjectives: [], adverbs: [], prepositions: [], conjunctions: [], determiners: [] };
  const addExample = (key, word) => {
    if (examples[key] && examples[key].length < 8 && !examples[key].includes(word)) examples[key].push(word);
  };
  for (const raw of tokens) {
    const word = raw.toLowerCase();
    if (PRONOUNS.has(word)) { counts.pronouns += 1; addExample('pronouns', word); continue; }
    if (AUXILIARIES.has(word) || COMMON_VERBS.has(word)) { counts.verbs += 1; addExample('verbs', word); continue; }
    if (COMMON_ADVERBS.has(word) || (word.length > 4 && word.endsWith('ly'))) { counts.adverbs += 1; addExample('adverbs', word); continue; }
    if (COMMON_ADJECTIVES.has(word) || (word.length > 5 && /(ful|less|ous|ive|able|ible|ish)$/.test(word))) {
      counts.adjectives += 1; addExample('adjectives', word); continue;
    }
    if (PREPOSITIONS.has(word)) { counts.prepositions += 1; addExample('prepositions', word); continue; }
    if (CONJUNCTIONS.has(word)) { counts.conjunctions += 1; addExample('conjunctions', word); continue; }
    if (DETERMINERS.has(word)) { counts.determiners += 1; addExample('determiners', word); continue; }
    if (/^\d+$/.test(word)) { counts.other += 1; continue; }
    if (/(tion|sion|ment|ness|ity|ship|ance|ence|ism|ist|er|or)$/.test(word) || word.length > 2) {
      counts.nouns += 1; addExample('nouns', word);
    } else {
      counts.other += 1;
    }
  }
  return { counts, examples };
}

function frequency(text) {
  const map = new Map();
  for (const raw of splitWords(text)) {
    const word = raw.toLowerCase();
    map.set(word, (map.get(word) || 0) + 1);
  }
  return map;
}

function punctuationCounts(text) {
  const patterns = [
    ['Commas', /,/g], ['Full stops', /\./g], ['Question marks', /\?/g], ['Exclamation marks', /!/g],
    ['Colons', /:/g], ['Semicolons', /;/g], ['Apostrophes', /['’]/g], ['Quotation marks', /["“”]/g],
    ['Hyphens', /-/g], ['Dashes', /[—–]/g], ['Parentheses', /[()]/g], ['Brackets', /[\[\]]/g],
    ['Slashes', /\//g], ['Ampersands', /&/g], ['At signs', /@/g], ['Percent signs', /%/g],
    ['Ellipses', /…|\.\.\./g]
  ];
  return patterns.map(([label, pattern]) => {
    const matches = text.match(pattern);
    return { label, count: matches ? matches.length : 0 };
  });
}

function numberInfo(text) {
  const numbers = text.match(/\b\d+(?:[.,]\d+)*\b/g) || [];
  const datePattern = /\b(?:\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}|\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{2,4}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2},?\s+\d{2,4})\b/gi;
  const dates = text.match(datePattern) || [];
  const unique = new Set(numbers);
  return { total: numbers.length, unique: unique.size, dates: dates.length, samples: Array.from(unique).slice(0, 12) };
}

function findProverbs(text) {
  const normalised = ` ${normaliseForProverbs(text)} `;
  const found = [];
  for (const proverb of PROVERBS) {
    const needle = ` ${normaliseForProverbs(proverb)} `;
    let index = normalised.indexOf(needle);
    let count = 0;
    while (index !== -1 && count < 20) {
      count += 1;
      index = normalised.indexOf(needle, index + needle.length);
    }
    if (count) found.push({ proverb, count });
  }
  return found.sort((a, b) => b.count - a.count || a.proverb.localeCompare(b.proverb));
}

function buildAnalysis(text) {
  const stats = computeLiveStats(text);
  const freq = frequency(text);
  const sorted = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const repeated = sorted.filter(([, count]) => count > 1);
  const unique = sorted.length;
  const pos = classifyWords(text);
  return {
    stats,
    frequency: sorted,
    repeated,
    unique,
    pos,
    punctuation: punctuationCounts(text),
    numbers: numberInfo(text),
    proverbs: findProverbs(text),
    analysedAt: new Date(),
    scope: state.scope,
    scopeWords: stats.words
  };
}

function renderResults() {
  const analysis = state.analysis;
  if (!els.results) return;
  if (!analysis) {
    els.results.innerHTML = `
      <div class="doc-empty">
        <span class="doc-empty-icon" aria-hidden="true">📊</span>
        <strong>No analysis yet</strong>
        <p>Type or paste text, then choose <em>Analyse text</em>. Live counts above update as you type; the full report adds frequency, part-of-speech estimates, punctuation and proverb detection.</p>
      </div>`;
    return;
  }

  const { stats, frequency: freq, repeated, unique, pos, punctuation, numbers, proverbs } = analysis;
  const freqRows = filteredFrequency(freq).slice(0, 80).map(([word, count]) => `
    <tr><td>${escapeHtml(word)}</td><td class="num">${formatNumber(count)}</td></tr>`).join('');
  const posRows = [
    ['Pronouns', pos.counts.pronouns, pos.examples.pronouns],
    ['Verbs (estimate)', pos.counts.verbs, pos.examples.verbs],
    ['Nouns (estimate)', pos.counts.nouns, pos.examples.nouns],
    ['Adjectives (estimate)', pos.counts.adjectives, pos.examples.adjectives],
    ['Adverbs (estimate)', pos.counts.adverbs, pos.examples.adverbs],
    ['Prepositions', pos.counts.prepositions, pos.examples.prepositions],
    ['Conjunctions', pos.counts.conjunctions, pos.examples.conjunctions],
    ['Determiners', pos.counts.determiners, pos.examples.determiners]
  ].map(([label, count, examples]) => `
    <tr><td>${label}</td><td class="num">${formatNumber(count)}</td><td class="doc-muted">${escapeHtml(examples.join(', ')) || '—'}</td></tr>`).join('');
  const punctuationRows = punctuation.map((item) => `<tr><td>${escapeHtml(item.label)}</td><td class="num">${formatNumber(item.count)}</td></tr>`).join('');
  const proverbList = proverbs.length
    ? proverbs.map((item) => `<li>“${escapeHtml(item.proverb)}” <span class="doc-muted">· ${item.count}×</span></li>`).join('')
    : '<li class="doc-muted">No known proverb or saying from the built-in English list was found.</li>';

  els.results.innerHTML = `
    <div class="doc-panel">
      <div class="doc-panel-head">
        <h2>Analysis summary</h2>
        <span class="doc-chip">${analysis.scope === 'selection' ? 'Selected text' : 'Entire text'} · ${formatNumber(analysis.scopeWords)} words</span>
      </div>
      <div class="doc-panel-body doc-stack">
        <div class="doc-stat-grid">
          ${statCard(formatNumber(stats.words), 'Words', true)}
          ${statCard(formatNumber(unique), 'Unique words')}
          ${statCard(formatNumber(repeated.length), 'Repeated words')}
          ${statCard(formatNumber(stats.sentences), 'Sentences')}
          ${statCard(formatNumber(stats.paragraphs), 'Paragraphs')}
          ${statCard(`${formatNumber(stats.reading)} min`, 'Reading time')}
          ${statCard(`${formatNumber(stats.speaking)} min`, 'Speaking time')}
          ${statCard(formatNumber(stats.charactersNoSpaces), 'No-space characters')}
        </div>
        <div class="doc-notice">
          <span aria-hidden="true">ⓘ</span>
          <span>Part-of-speech counts are English lexicon and suffix estimates, not a trained grammar model. They are useful for trends, not for grading grammar. Proverb detection matches a curated list of common English sayings.</span>
        </div>
      </div>
    </div>

    <div class="doc-panel">
      <div class="doc-panel-head">
        <h2>Word frequency</h2>
        <span class="doc-small doc-muted">${formatNumber(freq.length)} unique forms</span>
      </div>
      <div class="doc-panel-body doc-stack">
        <div class="doc-row">
          <div class="doc-field" style="flex:1 1 180px">
            <label class="doc-label" for="wc-frequency-search">Search the list</label>
            <input class="doc-input doc-input-small" id="wc-frequency-search" type="search" placeholder="Find a word" value="${escapeHtml(state.search)}">
          </div>
          <div class="doc-field" style="flex:0 1 170px">
            <label class="doc-label" for="wc-frequency-sort">Sort</label>
            <select class="doc-select doc-input-small" id="wc-frequency-sort">
              <option value="desc"${state.sort === 'desc' ? ' selected' : ''}>Highest frequency</option>
              <option value="asc"${state.sort === 'asc' ? ' selected' : ''}>Lowest frequency</option>
              <option value="alpha"${state.sort === 'alpha' ? ' selected' : ''}>Alphabetical</option>
            </select>
          </div>
        </div>
        <div class="doc-table-wrap" style="max-height:340px;overflow:auto">
          <table class="doc-table">
            <thead><tr><th>Word</th><th class="num">Count</th></tr></thead>
            <tbody>${freqRows || '<tr><td colspan="2" class="doc-muted">No words to list.</td></tr>'}</tbody>
          </table>
        </div>
        <p class="doc-hint">Showing up to 80 forms. Repeated words: ${formatNumber(repeated.length)}. Words used once: ${formatNumber(freq.filter(([, count]) => count === 1).length)}.</p>
      </div>
    </div>

    <div class="doc-panel">
      <div class="doc-panel-head"><h2>Parts of speech (estimate)</h2></div>
      <div class="doc-panel-body">
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead><tr><th>Category</th><th class="num">Count</th><th>Examples</th></tr></thead>
            <tbody>${posRows}</tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="doc-panel">
      <div class="doc-panel-head"><h2>Punctuation and numbers</h2></div>
      <div class="doc-panel-body doc-grid doc-grid-2">
        <div class="doc-table-wrap">
          <table class="doc-table">
            <thead><tr><th>Punctuation</th><th class="num">Count</th></tr></thead>
            <tbody>${punctuationRows}</tbody>
          </table>
        </div>
        <div class="doc-stack">
          <div class="doc-stat-grid">
            ${statCard(formatNumber(numbers.total), 'Number tokens', true)}
            ${statCard(formatNumber(numbers.unique), 'Unique numbers')}
            ${statCard(formatNumber(numbers.dates), 'Date-like values')}
          </div>
          <div class="doc-notice"><span aria-hidden="true">🔢</span><span>Numbers found: ${numbers.samples.length ? escapeHtml(numbers.samples.join(', ')) : 'none'}.</span></div>
        </div>
      </div>
    </div>

    <div class="doc-panel">
      <div class="doc-panel-head"><h2>Proverbs and sayings</h2></div>
      <div class="doc-panel-body">
        <ul class="doc-list">${proverbList}</ul>
      </div>
    </div>`;

  const search = $('#wc-frequency-search');
  const sort = $('#wc-frequency-sort');
  search?.addEventListener('input', debounce(() => {
    state.search = search.value;
    renderResults();
    $('#wc-frequency-search')?.focus();
  }, 180));
  sort?.addEventListener('change', () => {
    state.sort = sort.value;
    renderResults();
  });
}

function filteredFrequency(freq) {
  const needle = state.search.trim().toLowerCase();
  let rows = needle ? freq.filter(([word]) => word.includes(needle)) : freq.slice();
  if (state.sort === 'alpha') rows.sort((a, b) => a[0].localeCompare(b[0]));
  else if (state.sort === 'asc') rows.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  else rows.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return rows;
}

function runAnalysis() {
  const text = activeText();
  if (!splitWords(text).length) {
    toast('Add some text before analysing.', 'error');
    els.input?.focus();
    return;
  }
  state.analysis = buildAnalysis(text);
  renderResults();
  toast('Analysis updated.', 'success');
  els.results?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setText(text, { fromFile = false } = {}) {
  state.text = text;
  if (els.input) els.input.value = text;
  state.scope = 'all';
  state.selection = { start: 0, end: 0, text: '' };
  updateScopeUI();
  renderLiveStats();
  if (!fromFile) state.importedName = '';
  updateFileMeta();
}

function updateFileMeta() {
  if (!els.fileMeta) return;
  els.fileMeta.textContent = state.importedName
    ? `Loaded: ${state.importedName} · ${formatNumber(state.text.length)} characters`
    : '';
}

function setImportStatus(message, kind = 'info') {
  if (!els.importStatus) return;
  els.importStatus.className = `doc-notice${kind === 'warn' ? ' doc-notice-warn' : kind === 'error' ? ' doc-notice-danger' : kind === 'success' ? ' doc-notice-success' : ''}`;
  els.importStatus.innerHTML = `<span aria-hidden="true">${kind === 'error' ? '⚠' : kind === 'success' ? '✓' : 'ⓘ'}</span><span>${escapeHtml(message)}</span>`;
  els.importStatus.hidden = false;
}

async function handleFile(file) {
  if (!file) return;
  const name = file.name || 'file';
  const ext = name.toLowerCase().split('.').pop();
  if (file.size > 30 * 1024 * 1024) {
    setImportStatus(`“${name}” is ${formatBytes(file.size)}. Files over 30 MB are not loaded in the browser tool.`, 'error');
    return;
  }
  try {
    if (ext === 'txt' || ext === 'md' || ext === 'csv' || file.type.startsWith('text/')) {
      const text = await readAsText(file);
      setText(text, { fromFile: true });
      state.importedName = name;
      updateFileMeta();
      setImportStatus(`Imported ${name} (${formatBytes(file.size)}). Paragraphs and line breaks were preserved.`, 'success');
    } else if (ext === 'docx') {
      setImportStatus('Reading the Word document…');
      const parsed = await parseDocx(file);
      if (!parsed.text.trim()) throw new Error('The Word document contains no readable text.');
      setText(parsed.text, { fromFile: true });
      state.importedName = name;
      updateFileMeta();
      setImportStatus(`Imported ${name}. ${formatNumber(parsed.paragraphs.length)} text blocks were read. Formatting is simplified to paragraphs and headings.`, 'success');
    } else if (ext === 'pdf') {
      setImportStatus('Reading the PDF text layer…');
      const extracted = await extractPdfText(file);
      if (extracted.characters < 10) {
        setImportStatus('No selectable text was found in this PDF. It is probably a scanned or image-only document, which needs OCR before it can be counted. The existing text was left unchanged.', 'warn');
        return;
      }
      setText(extracted.text, { fromFile: true });
      state.importedName = name;
      updateFileMeta();
      setImportStatus(`Imported ${name}: ${extracted.numPages} page(s), ${formatNumber(extracted.characters)} characters of selectable text. Scanned pages may be incomplete.`, 'success');
    } else if (ext === 'doc') {
      setImportStatus('Legacy .doc files are not parsed in the browser. Save the file as .docx or paste the text instead.', 'warn');
    } else {
      setImportStatus(`“${name}” is not a supported text format. Use TXT, DOCX or a text-based PDF.`, 'error');
    }
  } catch (error) {
    setImportStatus(error.message || 'The file could not be read.', 'error');
  }
}

function resetAll() {
  setText('');
  state.analysis = null;
  state.search = '';
  state.sort = 'desc';
  state.importedName = '';
  if (els.importStatus) els.importStatus.hidden = true;
  if (els.file) els.file.value = '';
  updateFileMeta();
  renderResults();
  toast('The counter was cleared.');
}

function reportLines() {
  const analysis = state.analysis;
  if (!analysis) return [];
  const lines = [];
  lines.push('LetitEdit — Word Counter & Text Analyzer report');
  lines.push(`Generated: ${analysis.analysedAt.toLocaleString()}`);
  lines.push(`Scope: ${analysis.scope === 'selection' ? 'Selected text' : 'Entire text'}`);
  lines.push('');
  lines.push('SUMMARY');
  lines.push(`Words: ${analysis.stats.words}`);
  lines.push(`Characters (with spaces): ${analysis.stats.characters}`);
  lines.push(`Characters (without spaces): ${analysis.stats.charactersNoSpaces}`);
  lines.push(`Sentences: ${analysis.stats.sentences}`);
  lines.push(`Paragraphs: ${analysis.stats.paragraphs}`);
  lines.push(`Lines: ${analysis.stats.lines}`);
  lines.push(`Reading time: ${analysis.stats.reading} min`);
  lines.push(`Speaking time: ${analysis.stats.speaking} min`);
  lines.push(`Unique words: ${analysis.unique}`);
  lines.push(`Repeated words: ${analysis.repeated.length}`);
  lines.push('');
  lines.push('PARTS OF SPEECH (ESTIMATE)');
  lines.push(`Pronouns: ${analysis.pos.counts.pronouns}`);
  lines.push(`Verbs: ${analysis.pos.counts.verbs}`);
  lines.push(`Nouns: ${analysis.pos.counts.nouns}`);
  lines.push(`Adjectives: ${analysis.pos.counts.adjectives}`);
  lines.push(`Adverbs: ${analysis.pos.counts.adverbs}`);
  lines.push(`Prepositions: ${analysis.pos.counts.prepositions}`);
  lines.push(`Conjunctions: ${analysis.pos.counts.conjunctions}`);
  lines.push(`Determiners: ${analysis.pos.counts.determiners}`);
  lines.push('');
  lines.push('WORD FREQUENCY');
  analysis.frequency.slice(0, 200).forEach(([word, count]) => lines.push(`${word}: ${count}`));
  lines.push('');
  lines.push('PUNCTUATION');
  analysis.punctuation.forEach((item) => lines.push(`${item.label}: ${item.count}`));
  lines.push('');
  lines.push('NUMBERS');
  lines.push(`Number tokens: ${analysis.numbers.total}`);
  lines.push(`Unique numbers: ${analysis.numbers.unique}`);
  lines.push(`Date-like values: ${analysis.numbers.dates}`);
  lines.push('');
  lines.push('PROVERBS AND SAYINGS');
  if (analysis.proverbs.length) analysis.proverbs.forEach((item) => lines.push(`"${item.proverb}" (${item.count})`));
  else lines.push('No known proverb from the built-in English list was found.');
  return lines;
}

function downloadTxtReport() {
  if (!state.analysis) { toast('Run an analysis first.', 'error'); return; }
  const text = reportLines().join('\n');
  downloadText(text, `letitedit-word-analysis-${timestampSlug()}.txt`);
  toast('TXT report downloaded.', 'success');
}

/* Canvas report layout, so Unicode text is preserved exactly. */
function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function downloadPdfReport() {
  if (!state.analysis) { toast('Run an analysis first.', 'error'); return; }
  if (els.progress) els.progress.hidden = false;
  const analysis = state.analysis;
  const width = 1240;
  const height = 1754;
  const margin = 92;
  const canvases = [];
  let canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  let ctx = canvas.getContext('2d');
  let y = margin;

  const startPage = (first = false) => {
    if (!first) canvases.push(canvas);
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    y = margin;
    if (!first) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 30px Segoe UI, Arial, sans-serif';
      ctx.fillText('Word analysis report', margin, y);
      y += 40;
    }
  };

  const ensureSpace = (needed) => {
    if (y + needed > height - margin) startPage();
  };

  startPage(true);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, width, 12);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 46px Segoe UI, Arial, sans-serif';
  ctx.fillText('Word Counter & Text Analyzer', margin, y + 36);
  y += 72;
  ctx.fillStyle = '#5b6a80';
  ctx.font = '400 22px Segoe UI, Arial, sans-serif';
  ctx.fillText(`Generated ${analysis.analysedAt.toLocaleString()}`, margin, y);
  y += 34;
  ctx.fillText(`Scope: ${analysis.scope === 'selection' ? 'selected text' : 'entire text'} · ${formatNumber(analysis.stats.words)} words`, margin, y);
  y += 44;
  ctx.strokeStyle = '#dbeafe';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(margin, y);
  ctx.lineTo(width - margin, y);
  ctx.stroke();
  y += 36;

  const heading = (label) => {
    ensureSpace(52);
    ctx.fillStyle = '#1e40af';
    ctx.font = '700 24px Segoe UI, Arial, sans-serif';
    ctx.fillText(label, margin, y);
    y += 34;
  };
  const textLine = (label, value) => {
    ensureSpace(30);
    ctx.fillStyle = '#334155';
    ctx.font = '400 20px Segoe UI, Arial, sans-serif';
    ctx.fillText(label, margin, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 20px Segoe UI, Arial, sans-serif';
    ctx.fillText(String(value), margin + 330, y);
    y += 28;
  };

  heading('Summary');
  textLine('Words', formatNumber(analysis.stats.words));
  textLine('Characters with spaces', formatNumber(analysis.stats.characters));
  textLine('Characters without spaces', formatNumber(analysis.stats.charactersNoSpaces));
  textLine('Sentences', formatNumber(analysis.stats.sentences));
  textLine('Paragraphs', formatNumber(analysis.stats.paragraphs));
  textLine('Lines', formatNumber(analysis.stats.lines));
  textLine('Reading time', `${analysis.stats.reading} min`);
  textLine('Speaking time', `${analysis.stats.speaking} min`);
  textLine('Unique words', formatNumber(analysis.unique));
  textLine('Repeated words', formatNumber(analysis.repeated.length));
  y += 16;

  heading('Parts of speech (English estimate)');
  textLine('Pronouns', formatNumber(analysis.pos.counts.pronouns));
  textLine('Verbs', formatNumber(analysis.pos.counts.verbs));
  textLine('Nouns', formatNumber(analysis.pos.counts.nouns));
  textLine('Adjectives', formatNumber(analysis.pos.counts.adjectives));
  textLine('Adverbs', formatNumber(analysis.pos.counts.adverbs));
  textLine('Prepositions', formatNumber(analysis.pos.counts.prepositions));
  textLine('Conjunctions', formatNumber(analysis.pos.counts.conjunctions));
  textLine('Determiners', formatNumber(analysis.pos.counts.determiners));
  y += 16;

  heading('Word frequency');
  const freq = analysis.frequency.slice(0, 200);
  const colWidth = (width - margin * 2) / 3;
  ctx.font = '400 19px Segoe UI, Arial, sans-serif';
  const rowsPerCol = Math.ceil(freq.length / 3);
  const startY = y;
  freq.forEach(([word, count], index) => {
    const col = Math.floor(index / rowsPerCol);
    const row = index % rowsPerCol;
    const x = margin + col * colWidth;
    const lineY = startY + row * 26;
    if (lineY > height - margin - 10) return;
    ctx.fillStyle = '#334155';
    ctx.fillText(word.slice(0, 26), x, lineY);
    ctx.fillStyle = '#2563eb';
    ctx.font = '700 19px Segoe UI, Arial, sans-serif';
    ctx.fillText(String(count), x + colWidth - 54, lineY);
    ctx.font = '400 19px Segoe UI, Arial, sans-serif';
  });
  y = Math.min(height - margin, startY + rowsPerCol * 26) + 24;

  heading('Punctuation');
  const punctuation = analysis.punctuation;
  const pCol = (width - margin * 2) / 2;
  const pRows = Math.ceil(punctuation.length / 2);
  const pStart = y;
  punctuation.forEach((item, index) => {
    const col = Math.floor(index / pRows);
    const row = index % pRows;
    const x = margin + col * pCol;
    const lineY = pStart + row * 28;
    ensureSpace(0);
    ctx.fillStyle = '#334155';
    ctx.font = '400 19px Segoe UI, Arial, sans-serif';
    ctx.fillText(item.label, x, lineY);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 19px Segoe UI, Arial, sans-serif';
    ctx.fillText(String(item.count), x + pCol - 60, lineY);
  });
  y = pStart + pRows * 28 + 20;

  heading('Numbers and dates');
  textLine('Number tokens', formatNumber(analysis.numbers.total));
  textLine('Unique numbers', formatNumber(analysis.numbers.unique));
  textLine('Date-like values', formatNumber(analysis.numbers.dates));
  if (analysis.numbers.samples.length) {
    ensureSpace(60);
    ctx.fillStyle = '#5b6a80';
    ctx.font = '400 18px Segoe UI, Arial, sans-serif';
    wrapLines(ctx, `Samples: ${analysis.numbers.samples.join(', ')}`, width - margin * 2).forEach((line) => {
      ctx.fillText(line, margin, y);
      y += 24;
    });
  }
  y += 16;

  heading('Proverbs and sayings');
  if (analysis.proverbs.length) {
    for (const item of analysis.proverbs) {
      ensureSpace(56);
      ctx.fillStyle = '#334155';
      ctx.font = '400 19px Segoe UI, Arial, sans-serif';
      const lines = wrapLines(ctx, `“${item.proverb}” — ${item.count} occurrence${item.count === 1 ? '' : 's'}`, width - margin * 2);
      lines.forEach((line) => { ctx.fillText(line, margin, y); y += 24; });
      y += 8;
    }
  } else {
    ensureSpace(30);
    ctx.fillStyle = '#5b6a80';
    ctx.font = '400 19px Segoe UI, Arial, sans-serif';
    ctx.fillText('No known proverb from the built-in English list was found.', margin, y);
    y += 28;
  }

  canvases.push(canvas);
  if (els.progress) {
    const fill = $('.doc-progress-fill', els.progress);
    if (fill) fill.style.width = '70%';
  }
  try {
    const bytes = await pdfFromCanvasPages(canvases, { title: 'Word analysis report', author: 'LetitEdit' });
    downloadBlob(new Blob([bytes], { type: 'application/pdf' }), `letitedit-word-analysis-${timestampSlug()}.pdf`);
    toast('PDF report downloaded.', 'success');
  } catch (error) {
    toast(error.message || 'The PDF report could not be created.', 'error');
  } finally {
    if (els.progress) {
      const fill = $('.doc-progress-fill', els.progress);
      if (fill) fill.style.width = '100%';
      setTimeout(() => { els.progress.hidden = true; }, 800);
    }
  }
}

function init() {
  if (!els.input) return;
  renderLiveStats();
  renderResults();
  updateScopeUI();

  els.input.addEventListener('input', debounce(() => {
    state.text = els.input.value;
    if (state.scope === 'selection') {
      const selection = currentSelectionText();
      if (selection.trim()) state.selection.text = selection;
      else { state.scope = 'all'; updateScopeUI(); }
    }
    renderLiveStats();
  }, 120));

  els.input.addEventListener('mouseup', captureSelection);
  els.input.addEventListener('keyup', captureSelection);
  els.input.addEventListener('select', captureSelection);
  els.input.addEventListener('touchend', captureSelection);

  els.useSelection?.addEventListener('click', () => {
    const text = currentSelectionText();
    if (!text.trim()) {
      toast('Select part of the text first, then choose “Selected text”.', 'error');
      return;
    }
    state.selection = { start: els.input.selectionStart, end: els.input.selectionEnd, text };
    state.scope = 'selection';
    updateScopeUI();
    toast('The next analysis will use the selected text only.', 'success');
  });
  els.useAll?.addEventListener('click', () => {
    state.scope = 'all';
    updateScopeUI();
  });
  els.analyze?.addEventListener('click', runAnalysis);
  els.reset?.addEventListener('click', resetAll);
  els.sample?.addEventListener('click', () => {
    setText(`Good writing is clear, direct and easy to follow. Clear writing helps readers understand an idea without extra effort.

A useful first draft focuses on the message. A second pass removes repetition, shortens long sentences and replaces vague words with precise ones. Reading the text aloud often reveals rhythm problems that silent reading hides.

This sample contains repeated words, punctuation, numbers such as 42 and 2026, and a familiar saying: practice makes perfect. Use it to explore the analysis controls before loading your own document.`);
    toast('Sample text loaded. Try the analysis controls.', 'success');
  });

  els.file?.addEventListener('change', () => {
    handleFile(els.file.files?.[0]);
    els.file.value = '';
  });
  if (els.dropzone) {
    els.dropzone.addEventListener('click', () => els.file?.click());
    els.dropzone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); els.file?.click(); }
    });
    els.dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      els.dropzone.classList.add('is-dragover');
    });
    els.dropzone.addEventListener('dragleave', () => els.dropzone.classList.remove('is-dragover'));
    els.dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      els.dropzone.classList.remove('is-dragover');
      const file = event.dataTransfer?.files?.[0];
      if (file) handleFile(file);
    });
  }

  els.downloadTxt?.addEventListener('click', downloadTxtReport);
  els.downloadPdf?.addEventListener('click', downloadPdfReport);

  const sample = els.input.value;
  if (sample) {
    state.text = sample;
    renderLiveStats();
  }
}

init();
