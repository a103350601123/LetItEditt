import { describe, it, expect } from 'vitest';
import {
  buildQrPayload, escapeQrField, encodeQr, qrToSvg, qrByteCapacity, contrastRatio,
  parseDateOnly, exactAge, dayOfWeekName, daysFromCivil,
  computeCgpa, marksPercentage,
  formatJson, jsonErrorLocation, sortJsonKeys,
  normalizeResume, resumeSections, resumeDocxParts, escapeXml, sampleResume
} from '../../js/utility-tools/utility-core.js';

describe('QR payload builders', () => {
  it('escapes structural characters in Wi-Fi fields', () => {
    expect(escapeQrField('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
    expect(buildQrPayload('wifi', { ssid: 'Home;Net', password: 'p@ss:word', security: 'WPA' }))
      .toBe('WIFI:T:WPA;S:Home\\;Net;P:p@ss\\:word;;');
    expect(buildQrPayload('wifi', { ssid: 'Cafe', security: 'nopass', hidden: true }))
      .toBe('WIFI:T:nopass;S:Cafe;H:true;;');
    expect(() => buildQrPayload('wifi', { ssid: '', password: 'x' })).toThrow(/SSID/);
    expect(() => buildQrPayload('wifi', { ssid: 'x', security: 'WPA', password: '' })).toThrow(/password/);
  });

  it('builds vCard, WhatsApp, email, SMS and URL payloads', () => {
    const vcard = buildQrPayload('vcard', { name: 'Ayesha Khan', phone: '+92 300 1234567', email: 'a@example.com' });
    expect(vcard).toContain('BEGIN:VCARD');
    expect(vcard).toContain('FN:Ayesha Khan');
    expect(vcard).toContain('END:VCARD');
    expect(buildQrPayload('whatsapp', { phone: '+92 300 1234567', message: 'Hello there' }))
      .toBe('https://wa.me/923001234567?text=Hello%20there');
    expect(buildQrPayload('whatsapp', { phone: '0044 20 7946 0958' }))
      .toBe('https://wa.me/442079460958');
    expect(buildQrPayload('email', { email: 'a@example.com', subject: 'Hi there' }))
      .toBe('mailto:a@example.com?subject=Hi%20there');
    expect(buildQrPayload('sms', { phone: '+1 555 010 2030', message: 'Yo' }))
      .toBe('SMSTO:+15550102030:Yo');
    expect(buildQrPayload('url', { url: 'letitedit.com' })).toBe('https://letitedit.com');
    expect(() => buildQrPayload('whatsapp', { phone: '123' })).toThrow(/country code/);
  });

  it('measures colour contrast for scannability warnings', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
    expect(contrastRatio('#0f172a', '#ffffff')).toBeGreaterThan(10);
    expect(contrastRatio('#60a5fa', '#eff6ff')).toBeLessThan(3);
  });
});

describe('QR encoder', () => {
  it('encodes small payloads at version 1 with finder patterns', () => {
    const { modules, version, size } = encodeQr('HELLO', 'M');
    expect(version).toBe(1);
    expect(size).toBe(21);
    /* Finder pattern corners and timing. */
    expect(modules[0][0]).toBe(true);
    expect(modules[0][6]).toBe(true);
    expect(modules[1][1]).toBe(false);
    expect(modules[3][3]).toBe(true);
    expect(modules[6][8]).toBe(true); /* timing, even column */
    expect(modules[6][9]).toBe(false);
    expect(modules[size - 8][8]).toBe(true); /* dark module */
  });

  it('places valid format information for the chosen mask', () => {
    const { modules, mask } = encodeQr('https://letitedit.com', 'M');
    /* Reassemble first format copy (row, col) placement. */
    let bits = 0;
    const positions = [
      [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8],
      [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]
    ];
    positions.forEach(([r, c], i) => { if (modules[r][c]) bits |= (1 << i); });
    /* Unmask and check BCH: data bits are EC level M (00) + mask. */
    const unmasked = bits ^ 0x5412;
    expect(unmasked >>> 10).toBe(mask); /* M indicator is 00 */
    let rem = unmasked >>> 10;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    expect(unmasked & 0x3ff).toBe(rem);
  });

  it('grows version with payload and rejects overflow honestly', () => {
    expect(qrByteCapacity(10, 'M')).toBe(213);
    expect(qrByteCapacity(10, 'L')).toBe(271);
    const big = encodeQr('x'.repeat(200), 'M');
    expect(big.version).toBe(10);
    expect(big.size).toBe(57);
    expect(() => encodeQr('x'.repeat(300), 'H')).toThrow(/bytes/);
    expect(() => encodeQr('', 'M')).toThrow(/Nothing to encode/);
  });

  it('renders SVG with quiet zone and colours', () => {
    const { modules } = encodeQr('https://letitedit.com', 'Q');
    const svg = qrToSvg(modules, { foreground: '#0f172a', background: '#ffffff' });
    expect(svg).toContain('<svg');
    expect(svg).toContain('#0f172a');
    expect(svg).toContain('<path');
  });
});

describe('age calculator', () => {
  const d = (s) => parseDateOnly(s);

  it('computes exact years, months and days', () => {
    const age = exactAge(d('1990-06-15'), d('2026-12-21'));
    expect([age.years, age.months, age.days]).toEqual([36, 6, 6]);
    expect(age.bornWeekday).toBe('Friday');
    expect(age.nextBirthday).toEqual({ year: 2027, month: 6, day: 15 });
    expect(age.turningAge).toBe(37);
  });

  it('handles leap-day birthdays', () => {
    const before = exactAge(d('2000-02-29'), d('2026-02-28'));
    expect(before.years).toBe(25); /* 1 Mar convention */
    expect(exactAge(d('2000-02-29'), d('2026-02-27')).nextBirthday)
      .toEqual({ year: 2026, month: 2, day: 28 });
    const after = exactAge(d('2000-02-29'), d('2026-03-01'));
    expect(after.years).toBe(26);
    const leap = exactAge(d('2000-02-29'), d('2028-02-29'));
    expect([leap.years, leap.months, leap.days]).toEqual([28, 0, 0]);
  });

  it('counts total days without timezone drift', () => {
    expect(daysFromCivil(d('1970-01-01'))).toBe(0);
    expect(dayOfWeekName(d('1970-01-01'))).toBe('Thursday');
    expect(exactAge(d('2026-12-21'), d('2026-12-21')).totalDays).toBe(0);
    expect(exactAge(d('2025-12-21'), d('2026-12-21')).totalDays).toBe(365);
    expect(exactAge(d('2023-12-21'), d('2024-12-21')).totalDays).toBe(366);
  });

  it('rejects future and invalid dates', () => {
    expect(() => exactAge(d('2030-01-01'), d('2026-12-21'))).toThrow(/future/);
    expect(parseDateOnly('2026-02-30')).toBeNull();
    expect(parseDateOnly('21-12-2026')).toBeNull();
    expect(parseDateOnly('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });
});

describe('CGPA calculator', () => {
  it('weights by credit hours', () => {
    const result = computeCgpa([
      { credits: 3, points: 'A' },
      { credits: 3, points: 'B+' },
      { credits: 2, points: 'A-' }
    ], '4.0');
    expect(result.cgpa).toBeCloseTo((3 * 4 + 3 * 3.3 + 2 * 3.7) / 8, 10);
    expect(result.totalCredits).toBe(8);
    expect(result.percentageApprox).toBeCloseTo((result.cgpa / 4) * 100, 10);
  });

  it('supports points, 5.0 scale and rejects empty input', () => {
    expect(computeCgpa([{ credits: 4, points: 3.5 }], '4.0').cgpa).toBe(3.5);
    expect(computeCgpa([{ credits: 2, points: 'A' }], '5.0').cgpa).toBe(5);
    expect(() => computeCgpa([], '4.0')).toThrow(/at least one course/);
    expect(() => computeCgpa([{ credits: 0, points: 'A' }], '4.0')).toThrow(/at least one course/);
  });

  it('calculates marks percentage with validation', () => {
    expect(marksPercentage(425, 550)).toBeCloseTo(77.2727, 3);
    expect(() => marksPercentage(600, 550)).toThrow(/greater than total/);
    expect(() => marksPercentage(10, 0)).toThrow(/greater than zero/);
  });
});

describe('JSON formatter', () => {
  it('formats, minifies and sorts keys', () => {
    const formatted = formatJson('{"b":1,"a":{"d":4,"c":3}}', { indent: 2, sortKeys: true });
    expect(formatted.ok).toBe(true);
    expect(formatted.output).toBe('{\n  "a": {\n    "c": 3,\n    "d": 4\n  },\n  "b": 1\n}');
    expect(formatJson('{ "a": [1, 2] }', { minify: true }).output).toBe('{"a":[1,2]}');
    expect(sortJsonKeys({ b: [{ d: 1, c: 2 }] })).toEqual({ b: [{ c: 2, d: 1 }] });
  });

  it('locates errors by line and column', () => {
    const single = jsonErrorLocation("{\n  'a': 1\n}");
    expect(single.line).toBe(2);
    expect(single.message).toMatch(/Single quotes/);
    const trailing = jsonErrorLocation('{"a": 1,}');
    expect(trailing).not.toBeNull();
    expect(trailing.line).toBe(1);
    const unquoted = jsonErrorLocation('{a: 1}');
    expect(unquoted.column).toBe(2);
    expect(jsonErrorLocation('{"a": [1, 2, {"b": null}]}')).toBeNull();
    expect(formatJson('not json').ok).toBe(false);
  });
});

describe('resume builder data', () => {
  it('normalises imports and drops unknown fields', () => {
    const resume = normalizeResume({
      template: 'bogus',
      contact: { name: 'Test Person', evil: 'x' },
      experience: [{ role: 'Dev', company: 'Co', period: '2020', bullets: 'Did things', extra: 1 }],
      skills: 'JS, CSS'
    });
    expect(resume.template).toBe('classic');
    expect(resume.contact.name).toBe('Test Person');
    expect(resume.contact.evil).toBeUndefined();
    expect(resume.experience[0].extra).toBeUndefined();
    expect(normalizeResume(null).contact.name).toBe('');
    expect(normalizeResume('junk').experience).toHaveLength(1);
  });

  it('builds identical sections for preview, PDF and DOCX', () => {
    const sections = resumeSections(sampleResume());
    expect(sections.map((s) => s.heading)).toEqual(
      ['Summary', 'Experience', 'Education', 'Skills', 'Projects', 'Languages']);
    expect(sections[1].entries[0].bullets.length).toBeGreaterThan(1);
  });

  it('escapes XML in DOCX parts', () => {
    expect(escapeXml('a & b <c> "d"')).toBe('a &amp; b &lt;c&gt; &quot;d&quot;');
    const resume = sampleResume();
    resume.contact.name = 'A & B <Test>';
    const parts = resumeDocxParts(resume);
    expect(Object.keys(parts)).toEqual(
      ['[Content_Types].xml', '_rels/.rels', 'word/document.xml']);
    expect(parts['word/document.xml']).toContain('A &amp; B &lt;Test&gt;');
    expect(parts['word/document.xml']).not.toContain('A & B <Test>');
    expect(parts['word/document.xml']).toContain('EXPERIENCE');
  });
});
