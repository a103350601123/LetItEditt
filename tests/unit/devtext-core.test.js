import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const c = require('../../js/dev-text/devtext-core.js');
const { tools } = require('../../scripts/dev-text-tools-data.js');

describe('dev/text data', () => {
  it('defines 23 source-parity tools: 10 text + 13 developer, unique slugs/titles', () => {
    expect(tools).toHaveLength(23);
    expect(tools.filter((t) => t.cat === 'text')).toHaveLength(10);
    expect(tools.filter((t) => t.cat === 'developer')).toHaveLength(13);
    expect(new Set(tools.map((t) => t.slug)).size).toBe(23);
    expect(new Set(tools.map((t) => t.title)).size).toBe(23);
    for (const t of tools) {
      expect(t.faq.length, t.slug).toBeGreaterThanOrEqual(4);
      expect(t.related.length, t.slug).toBe(3);
    }
  });
});

describe('text logic', () => {
  it('converts cases', () => {
    expect(c.convertCase('hello world', 'camel')).toBe('helloWorld');
    expect(c.convertCase('helloWorld now', 'snake')).toBe('hello_world_now');
    expect(c.convertCase('hello world', 'constant')).toBe('HELLO_WORLD');
    expect(c.convertCase('hello. next one', 'sentence')).toBe('Hello. Next one');
  });
  it('slugifies with accents and ampersands', () => {
    expect(c.slugify('10 Best Cafés & Restaurants!')).toBe('10-best-cafes-and-restaurants');
    expect(c.slugify('Hello World', '_')).toBe('hello_world');
  });
  it('morse and binary round-trip', () => {
    expect(c.textToMorse('SOS')).toBe('... --- ...');
    expect(c.morseToText('... --- ... / .... ..')).toBe('SOS HI');
    expect(c.binaryToText(c.textToBinary('héllo'))).toBe('héllo');
  });
  it('braille and nato', () => {
    expect(c.brailleToText(c.textToBraille('Hello 2026'))).toBe('Hello 2026');
    expect(c.natoAlphabet('Ab1')).toBe('Alfa Bravo One');
  });
  it('diff, frequency, dedupe, sort', () => {
    const d = c.diffLines('a\nb\nc', 'a\nx\nc\nd');
    expect(d.added).toBe(2); expect(d.removed).toBe(1);
    const f = c.wordFrequency('the cat and the dog', {});
    expect(f.rows[0]).toMatchObject({ word: 'the', count: 2 });
    expect(c.dedupeLines('a\nb\na', {}).removed).toBe(1);
    expect(c.sortLines('b\nA\n10\n2', 'az', false)).toBe('2\n10\nA\nb');
  });
  it('cleaner, find/replace, reverser, zalgo', () => {
    expect(c.cleanText('a   b 😀', { extraSpaces: true, emojis: true })).toBe('a b');
    expect(c.findReplace('Cat cat', 'cat', 'dog', { ignoreCase: true }).count).toBe(2);
    expect(c.reverseText('abc', 'chars')).toBe('cba');
    expect(c.zalgo('hi', 3, () => 0).length).toBeGreaterThan(2);
    expect(c.upsideDown('hello')).toBe('ollǝɥ');
  });
  it('lorem ipsum shapes', () => {
    expect(c.loremIpsum({ count: 5, unit: 'words' }, () => 0).split(' ')).toHaveLength(5);
    expect(c.loremIpsum({ count: 2, unit: 'list', format: 'html' }, () => 0)).toContain('<li>');
  });
});

describe('developer logic', () => {
  it('base64/url/entities round-trip', () => {
    expect(c.base64Decode(c.base64Encode('héllo ✓'))).toBe('héllo ✓');
    expect(c.base64Encode('a+b/c=', true)).not.toMatch(/[+/=]/);
    expect(c.urlDecode(c.urlEncode('a b&c', true))).toBe('a b&c');
    expect(c.htmlEntitiesDecode(c.htmlEntitiesEncode('<p>&</p>'))).toBe('<p>&</p>');
  });
  it('md5 known vectors', () => {
    expect(c.md5('')).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(c.md5('abc')).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(c.md5('The quick brown fox jumps over the lazy dog')).toBe('9e107d9d372bb6826bd81d3542a419d6');
  });
  it('uuid format and password classes/entropy', () => {
    const id = c.uuidV4((n) => new Uint8Array(n).fill(7));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    let seed = 1;
    const rand = (max) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % max; };
    const pw = c.generatePassword({ length: 20, lower: true, upper: true, digits: true, symbols: true }, rand);
    expect(pw.password).toHaveLength(20);
    expect(pw.password).toMatch(/[a-z]/); expect(pw.password).toMatch(/[A-Z]/);
    expect(pw.password).toMatch(/[0-9]/); expect(pw.entropy).toBeGreaterThan(90);
  });
  it('jwt decode and expiry', () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const d = c.jwtDecode(token);
    expect(d.header.alg).toBe('HS256');
    expect(d.payload.name).toBe('John Doe');
    expect(() => c.jwtDecode('not-a-jwt')).toThrow();
  });
  it('cron next runs and validation', () => {
    const runs = c.cronNextRuns('*/15 * * * *', 2, new Date('2026-12-21T10:07:00'));
    expect(runs[0].getMinutes()).toBe(15);
    expect(runs[1].getMinutes()).toBe(30);
    expect(c.cronNextRuns('0 9 * * 1-5', 1, new Date('2026-12-25T10:00:00'))[0].getDay()).toBe(1);
    expect(() => c.cronNextRuns('99 * * * *', 1)).toThrow();
  });
  it('color conversions', () => {
    const f = c.colorFormats('#2563eb');
    expect(f.rgb).toBe('rgb(37, 99, 235)');
    expect(f.hsl).toBe('hsl(221, 83%, 53%)');
    expect(c.colorFormats('rgb(255, 0, 0)').hex).toBe('#ff0000');
    expect(() => c.colorFormats('banana')).toThrow();
  });
  it('converters round-trip', () => {
    const json = c.csvToJson('name,age\n"Ayesha, A",29\nLiam,34');
    expect(JSON.parse(json)[0].name).toBe('Ayesha, A');
    expect(c.jsonToCsv(json)).toContain('"Ayesha, A",29');
    expect(c.jsonToXml('{"a":{"b":1}}', 'root')).toContain('<b>1</b>');
    expect(JSON.parse(c.xmlToJson('<user id="7"><name>A</name><role>x</role><role>y</role></user>')).user.role).toEqual(['x', 'y']);
    const yaml = c.jsonToYaml('{"name":"x","tags":["a","b"],"nested":{"n":1}}');
    expect(JSON.parse(c.yamlToJson(yaml))).toEqual({ name: 'x', tags: ['a', 'b'], nested: { n: 1 } });
    expect(() => c.yamlToJson('a: &anchor 1')).toThrow();
  });
  it('markdown subset is XSS-safe', () => {
    const html = c.markdownToHtml('# Hi\n\n<script>alert(1)</script> **bold**');
    expect(html).toContain('<h1>Hi</h1>');
    expect(html).not.toContain('<script>');
    expect(c.htmlToMarkdown('<h1>Hi</h1><p><strong>bold</strong></p>')).toContain('# Hi');
  });
  it('formatter samples', () => {
    expect(c.formatCode('{"a":1}', 'json', 'beautify')).toContain('\n  "a": 1');
    expect(c.formatCode('a { color: red; }', 'css', 'minify')).toBe('a{color:red}');
    expect(c.formatCode('select * from users where id = 1', 'sql', 'beautify')).toContain('FROM');
    expect(c.formatCode('<div><p>hi</p></div>', 'html', 'beautify')).toContain('  <p>\n    hi\n  </p>');
  });
  it('regex and dummy data', () => {
    const m = c.regexTest('#(\\d+)', 'g', 'order #123 and #45');
    expect(m).toHaveLength(2); expect(m[0].groups[0]).toBe('123');
    const rows = JSON.parse(c.dummyData(3, 'json', () => 0));
    expect(rows).toHaveLength(3); expect(rows[0].email).toContain('@example.com');
  });
});
