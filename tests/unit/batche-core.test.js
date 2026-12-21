import { describe, it, expect } from 'vitest';
import C from '../../js/batch-e/batche-core.js';

describe('Batch E text logic', () => {
  it('redacts emails, phones and words', () => {
    const out = C.redactText('Mail a@b.com or +92 300 1234567, password is x', { words: ['password'] });
    expect(out).not.toContain('a@b.com');
    expect(out).not.toContain('1234567');
    expect(out).not.toContain('password');
  });
  it('bionic reading bolds word starts', () => {
    expect(C.bionicReading('hello world')).toBe('**hel**lo **wor**ld');
  });
  it('finds adjectives', () => {
    expect(C.findAdjectives('The beautiful big house')).toContain('beautiful');
  });
  it('splits, wraps, quotes, lists, filters', () => {
    expect(C.splitText('one two three four', { mode: 'words', size: 2 })).toHaveLength(2);
    expect(C.wordWrap('aaaa bbbb cccc', 9)).toBe('aaaa bbbb\ncccc');
    expect(C.curlyQuotes('"hi" -- ok...')).toContain('“hi”');
    expect(C.textToList('a\nb', 'number')).toBe('1. a\n2. b');
    expect(C.prefixSuffix('a\nb', '- ', '', true)).toBe('- a\n- b');
    expect(C.textFilter('apple pie\nbanana', { contains: 'apple' })).toBe('apple pie');
  });
  it('parses bank statements with totals', () => {
    const r = C.bankStatement('Date,Description,Credit,Debit\n2026-12-01,Salary,1000,\n2026-12-02,Food,,200');
    expect(r.rows).toHaveLength(2);
    expect(r.totalIn).toBe(1000);
    expect(r.totalOut).toBe(200);
  });
  it('converts rich text to markdown', () => {
    expect(C.richTextToMarkdown('<h1>Hi</h1><p><strong>bold</strong></p>')).toContain('# Hi');
    expect(C.richTextToMarkdown('<p><strong>bold</strong></p>')).toContain('**bold**');
  });
});

describe('Batch E developer logic', () => {
  it('parses and sanitizes HAR', () => {
    const har = JSON.stringify({ log: { entries: [{ request: { method: 'GET', url: 'https://x.test/?token=abc', headers: [{ name: 'Authorization', value: 'Bearer s' }] }, response: { status: 200, content: { size: 10 } }, time: 5 }] } });
    expect(C.harEntries(har)[0].status).toBe(200);
    const clean = C.harSanitize(har);
    expect(clean).not.toContain('Bearer s');
    expect(clean).not.toContain('token=abc');
  });
  it('specificity, aspect, pixel width', () => {
    expect(C.cssSpecificity('#a .b c').score).toBe(111);
    expect(C.aspectPixels(16, 9, 1920)).toEqual({ width: 1920, height: 1080 });
    expect(C.pixelWidth('Hello', 16)).toBeGreaterThan(20);
  });
  it('inline css, dedupe css, svg helpers', () => {
    expect(C.inlineCss('<p class="x">hi</p>', '.x{color:red}')).toContain('style="color:red"');
    expect(C.dedupeCss('.a{color:red}.a{color:red}').removed).toBe(1);
    expect(C.extractSvgs('<svg></svg><svg></svg>')).toHaveLength(2);
    expect(C.svgToCss('<svg></svg>')).toContain('data:image/svg+xml');
    expect(C.placeholderSvg(600, 400)).toContain('600 × 400');
  });
  it('json table, charts, sql', () => {
    expect(C.jsonToTable('[{"a":1},{"a":2,"b":3}]').headers).toEqual(['a', 'b']);
    expect(C.chartDataFromCsv('M,V\nJan,10\nFeb,20').values).toEqual([10, 20]);
    expect(C.chartDataFromXml('<d><i><l>Jan</l><v>10</v></i></d>').values).toEqual([10]);
    expect(C.csvToSql('id,name\n1,Ayesha', 'users')).toContain("INSERT INTO users (id, name) VALUES (1, 'Ayesha');");
  });
});

describe('Batch E image/social logic', () => {
  it('quantize, palette, dither, pins', () => {
    expect(C.quantizeColor(200, 100, 50, 5)[0]).toBe(191);
    expect(C.nearestPalette(250, 10, 10, C.THREAD_PALETTE)).toEqual([237, 28, 36]);
    expect([0, 255]).toContain(C.ditherPixel(128, 0, 0));
    expect(C.stringArtPins(180, 720)).toHaveLength(180);
  });
  it('bold text, whatsapp, youtube ids, craft', () => {
    expect(C.boldMap('Hi', 'bold')).not.toBe('Hi');
    expect(C.whatsappLink('+92 300 1234567', 'hi there')).toBe('https://wa.me/923001234567?text=hi%20there');
    expect(C.playlistId('https://youtube.com/watch?v=x&list=PL123')).toBe('PL123');
    expect(C.videoId('https://youtu.be/abc123XYZ')).toBe('abc123XYZ');
    expect(C.craftCombine('Water', 'Fire')).toBe('Steam');
    expect(C.promptTemplate('coder', 'sorting')).toContain('senior software engineer');
  });
});
