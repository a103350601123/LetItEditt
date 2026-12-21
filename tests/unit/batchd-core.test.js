import { describe, it, expect } from 'vitest';
import core from '../../js/batch-d/batchd-core.js';
const { mulberry, docTotals, randomNumbers, randomWords, wordsFromText, randomPhone, californiaAddress, digitCount, birthYear, luckyNumber, diceRoll, coinFlip, secretSanta, SHAPES, rotateMatrix, emptyBoard, collides, mergeAndClear, utmLink, driveDirectLink, extractDomains, openGraphTags, faviconUrls, aiPrompt } = core;

describe('batch D generators', () => {
  it('invoice totals with tax and discount', () => {
    expect(docTotals([{ qty: 2, rate: 50 }, { qty: 1, rate: 20 }], 10, 10)).toEqual({ subtotal: 120, discount: 12, tax: 10.8, total: 118.8 });
  });
  it('random numbers respect range, unique and sort', () => {
    const rng = mulberry(42);
    const out = randomNumbers({ min: 1, max: 10, count: 10, unique: true, sort: 'asc' }, rng);
    expect(out).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(() => randomNumbers({ min: 5, max: 1, count: 1 })).toThrow();
    expect(() => randomNumbers({ min: 1, max: 2, count: 5, unique: true })).toThrow();
  });
  it('random words and words from text', () => {
    expect(randomWords(5, mulberry(1))).toHaveLength(5);
    expect(wordsFromText('Hello, brave new world!')).toEqual(['hello', 'brave', 'new', 'world']);
  });
  it('fictional phone and California address formats', () => {
    expect(randomPhone(mulberry(3))).toMatch(/^\+1 \([2-9]\d{2}\) 555-\d{4}$/);
    expect(californiaAddress(mulberry(3))).toMatch(/, CA \d{5}$/);
  });
  it('ai prompt includes topic, style, audience', () => {
    const p = aiPrompt('baking', 'friendly', 'beginners');
    expect(p).toContain('baking'); expect(p).toContain('friendly'); expect(p).toContain('beginners');
  });
});
describe('batch D counters', () => {
  it('digit count', () => { expect(digitCount('Order 4521 has 3 items')).toEqual({ digits: 5, characters: 22, letters: 13, words: 5 }); });
  it('birth year', () => {
    expect(birthYear(25, 2026, true)).toEqual([2001]);
    expect(birthYear(25, 2026, false)).toEqual([2000, 2001]);
    expect(() => birthYear(200, 2026, true)).toThrow();
  });
  it('lucky number reduces to one digit', () => { expect(luckyNumber('abc')).toEqual({ number: 6, sum: 6 }); });
});
describe('batch D games', () => {
  it('dice and coin stay in range', () => {
    const rng = mulberry(7);
    diceRoll(20, 50, rng).forEach((r) => { expect(r).toBeGreaterThanOrEqual(1); expect(r).toBeLessThanOrEqual(20); });
    expect(['Heads', 'Tails']).toContain(coinFlip(mulberry(2)));
  });
  it('secret santa never self-pairs', () => {
    const pairs = secretSanta(['A', 'B', 'C', 'D', 'E'], mulberry(9));
    pairs.forEach((p) => expect(p.giver).not.toBe(p.receiver));
    expect(new Set(pairs.map((p) => p.receiver)).size).toBe(5);
    expect(() => secretSanta(['A', 'B'])).toThrow();
  });
  it('tetris rotate, collide and clear', () => {
    expect(rotateMatrix(SHAPES.I)).toEqual([[1], [1], [1], [1]]);
    const board = emptyBoard(10, 20);
    expect(collides(board, SHAPES.O, 0, 19)).toBe(true);
    expect(collides(board, SHAPES.O, 0, 18)).toBe(false);
    board[19] = [1, 1, 1, 1, 1, 1, 1, 1, 0, 0];
    const res = mergeAndClear(board, SHAPES.O, 8, 18, 2);
    expect(res.cleared).toBe(1);
    expect(res.board).toHaveLength(20);
  });
});
describe('batch D SEO', () => {
  it('utm link', () => {
    const url = utmLink('https://example.com/landing', { source: 'newsletter', medium: 'email', campaign: 'spring' });
    expect(url).toContain('utm_source=newsletter'); expect(url).toContain('utm_campaign=spring');
    expect(() => utmLink('not a url', {})).toThrow();
  });
  it('drive direct link', () => {
    expect(driveDirectLink('https://drive.google.com/file/d/ABC123_-xyz/view?usp=sharing')).toBe('https://drive.google.com/uc?export=download&id=ABC123_-xyz');
    expect(() => driveDirectLink('https://example.com')).toThrow();
  });
  it('domain extraction dedupes', () => {
    expect(extractDomains('see https://www.Example.com/a and example.com/b and test.org')).toEqual(['example.com', 'test.org']);
  });
  it('open graph tags escape quotes', () => {
    const tags = openGraphTags({ title: 'A "quoted" title', url: 'https://example.com' });
    expect(tags).toContain('og:title'); expect(tags).toContain('&quot;quoted&quot;');
  });
  it('favicon urls', () => {
    const r = faviconUrls('example.com');
    expect(r.direct).toBe('https://example.com/favicon.ico');
    expect(r.google).toContain('domain=example.com');
  });
});
