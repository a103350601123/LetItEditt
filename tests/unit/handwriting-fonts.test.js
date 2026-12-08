import { describe, expect, it } from 'vitest';
import {
  HANDWRITING_FONTS,
  HANDWRITING_CATEGORIES,
  SCRIPT_FALLBACK_FONTS,
  SCRIPT_HANDWRITING_SUPPORT,
  SCRIPT_SAMPLES,
  detectArabicLanguage,
  detectChineseVariant,
  detectDirection,
  detectScripts,
  detectFontScripts,
  findMissingGlyphs,
  fontSupportsAny,
  fontSupportsScript,
  readFontCoverage,
  registerFontCoverage,
  requiredScriptsForText,
  scriptOfChar,
  splitScriptRuns,
  suggestedFontForText
} from '../../js/doc-tools/handwriting-fonts.js';

const names = new Set(HANDWRITING_FONTS.map((font) => font.name));

describe('handwriting font catalogue', () => {
  it('lists 122 unique open-licence families', () => {
    expect(HANDWRITING_FONTS).toHaveLength(122);
    expect(names.size).toBe(HANDWRITING_FONTS.length);
    for (const font of HANDWRITING_FONTS) {
      expect(font.name.trim()).toBeTruthy();
      expect(font.category.trim()).toBeTruthy();
      expect(Array.isArray(font.scripts) || !font.scripts, font.name).toBe(true);
    }
  });

  it('includes the verified script handwriting families', () => {
    for (const name of [
      'Noto Nastaliq Urdu',
      'Aref Ruqaa',
      'Alkalami',
      'Gveret Levin',
      'Solitreo',
      'Amatic SC',
      'Ma Shan Zheng',
      'Long Cang',
      'Zhi Mang Xing',
      'Liu Jian Mao Cao',
      'Iansui',
      'Bpmf Iansui',
      'LXGW WenKai TC',
      'Klee One',
      'Yomogi',
      'Hachi Maru Pop',
      'Kapakana',
      'Nanum Pen Script',
      'Gaegu',
      'Gamja Flower',
      'Nanum Brush Script',
      'East Sea Dokdo',
      'Kalam',
      'Amita',
      'Dekko',
      'Tillana',
      'Atma',
      'Galada',
      'Playpen Sans'
    ]) {
      expect(names.has(name), name).toBe(true);
    }
    expect(HANDWRITING_CATEGORIES).toContain('Urdu');
    expect(HANDWRITING_CATEGORIES).toContain('Arabic');
    expect(HANDWRITING_CATEGORIES).toContain('Hebrew');
    expect(HANDWRITING_CATEGORIES).toContain('Chinese');
    expect(HANDWRITING_CATEGORIES).toContain('Chinese (Traditional)');
    expect(HANDWRITING_CATEGORIES).toContain('Japanese');
    expect(HANDWRITING_CATEGORIES).toContain('Korean');
  });

  it('does not include printed faces that were rejected in visual review', () => {
    for (const name of [
      'Noto Naskh Arabic',
      'Amiri',
      'Baloo Paaji 2',
      'Baloo Da 2',
      'Playpen Sans Arabic',
      'Playpen Sans Hebrew',
      'Playpen Sans Deva',
      'Marhey',
      'Lemonada',
      'Baloo Bhaijaan 2'
    ]) {
      expect(names.has(name), name).toBe(false);
    }
  });

  it('only suggests fallback families that exist in the catalogue', () => {
    for (const [script, fonts] of Object.entries(SCRIPT_FALLBACK_FONTS)) {
      expect(SCRIPT_SAMPLES[script], script).toBeTruthy();
      for (const font of fonts) {
        expect(names.has(font), `${script}: ${font}`).toBe(true);
      }
    }
  });

  it('marks Gurmukhi and Greek as awaiting a verified handwriting family', () => {
    expect(SCRIPT_HANDWRITING_SUPPORT.Gurmukhi).toBe(false);
    expect(SCRIPT_HANDWRITING_SUPPORT.Greek).toBe(false);
    expect(SCRIPT_FALLBACK_FONTS.Gurmukhi).toEqual([]);
    expect(SCRIPT_FALLBACK_FONTS.Greek).toEqual([]);
  });
});

describe('script compatibility helpers', () => {
  it('filters by the scripts actually present in the text', () => {
    expect(requiredScriptsForText('Plain English')).toEqual([]);
    expect(requiredScriptsForText('یہ اردو ہے')).toEqual(['Arabic']);
    expect(requiredScriptsForText('こんにちは世界')).toEqual(['Japanese']);
    expect(requiredScriptsForText('这是一个中文测试')).toEqual(['Chinese']);
  });

  it('treats Japanese families as covering Chinese characters', () => {
    const klee = HANDWRITING_FONTS.find((font) => font.name === 'Klee One');
    const maShan = HANDWRITING_FONTS.find((font) => font.name === 'Ma Shan Zheng');
    expect(fontSupportsScript(klee, 'Chinese')).toBe(true);
    expect(fontSupportsScript(maShan, 'Japanese')).toBe(false);
    expect(fontSupportsAny(maShan, ['Arabic'])).toBe(false);
    expect(fontSupportsAny(klee, ['Japanese', 'Chinese'])).toBe(true);
  });

  it('detects simplified and traditional Chinese hints', () => {
    expect(detectChineseVariant('这是一个中文测试')).toBe('Simplified');
    expect(detectChineseVariant('這是一個中文測試')).toBe('Traditional');
    expect(detectChineseVariant('Hello')).toBeNull();
  });
});

describe('detectDirection', () => {
  const cases = [
    ['English text stays left to right', 'Handwriting preview in English.', 'ltr'],
    ['Urdu', 'یہ اردو میں لکھا ہوا ایک نمونہ ہے۔', 'rtl'],
    ['Arabic', 'هذا نص عربي للاختبار.', 'rtl'],
    ['Persian', 'این یک متن فارسی برای آزمایش است.', 'rtl'],
    ['Hebrew', 'זהו טקסט בדיקה בעברית.', 'rtl'],
    ['Chinese', '这是一个中文手写测试。', 'ltr'],
    ['Traditional Chinese', '這是一個中文手寫測試。', 'ltr'],
    ['Japanese', 'これは日本語の手書きテストです。', 'ltr'],
    ['Korean', '이것은 한국어 손글씨 테스트입니다.', 'ltr'],
    ['Hindi', 'यह हिंदी में एक हस्तलेखन परीक्षण है।', 'ltr'],
    ['Bengali', 'এটি বাংলায় একটি হস্তলিপি পরীক্ষা।', 'ltr'],
    ['Punjabi', 'ਇਹ ਪੰਜਾਬੀ ਵਿੱਚ ਇੱਕ ਹੱਥ ਲਿਖਤ ਟੈਸਟ ਹੈ।', 'ltr'],
    ['Russian', 'Это тест рукописного текста на русском языке.', 'ltr'],
    ['English with one Urdu word', 'This is English with one Urdu word کتاب included.', 'ltr'],
    ['Urdu with one English word', 'یہ اردو جملہ ہے جس میں English شامل ہے۔', 'rtl']
  ];

  for (const [label, text, expected] of cases) {
    it(`${label} is ${expected}`, () => {
      expect(detectDirection(text)).toBe(expected);
    });
  }

  it('treats digits and punctuation as neutral', () => {
    expect(detectDirection('12345 67890 !!! ...')).toBe('neutral');
    expect(detectDirection('١٢٣٤٥ ٦٧٨٩')).toBe('neutral');
    expect(detectDirection('English ١٢٣٤٥')).toBe('ltr');
    expect(detectDirection('اردو 12345')).toBe('rtl');
  });

  it('returns neutral for empty input', () => {
    expect(detectDirection('')).toBe('neutral');
    expect(detectDirection(null)).toBe('neutral');
  });
});

describe('detectScripts', () => {
  it('identifies the scripts used by the priority languages', () => {
    expect(detectScripts('یہ اردو ہے')).toContain('Arabic');
    expect(detectScripts('هذا عربي')).toContain('Arabic');
    expect(detectScripts('این فارسی است')).toContain('Arabic');
    expect(detectScripts('זה עברית')).toContain('Hebrew');
    expect(detectScripts('नमस्ते')).toContain('Devanagari');
    expect(detectScripts('হ্যালো')).toContain('Bengali');
    expect(detectScripts('ਸਤ ਸ੍ਰੀ ਅਕਾਲ')).toContain('Gurmukhi');
    expect(detectScripts('你好世界')).toContain('Chinese');
    expect(detectScripts('こんにちは')).toContain('Japanese');
    expect(detectScripts('안녕하세요')).toContain('Korean');
    expect(detectScripts('Привет')).toContain('Cyrillic');
  });

  it('does not treat the shared Indic danda as Devanagari', () => {
    expect(detectScripts('ਇਹ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖਿਆ ਇੱਕ ਨਮੂਨਾ ਹੈ।')).toEqual(['Gurmukhi']);
    expect(detectScripts('এটি বাংলায় লেখা একটি নমুনা।')).toEqual(['Bengali']);
  });

  it('returns an empty list for plain Latin text', () => {
    expect(detectScripts('Plain English 123')).toEqual([]);
  });
});

describe('detectArabicLanguage', () => {
  it('distinguishes Urdu, Persian and Arabic hints', () => {
    expect(detectArabicLanguage('یہ اردو ہے')).toBe('Urdu');
    expect(detectArabicLanguage('این فارسی است')).toBe('Persian');
    expect(detectArabicLanguage('هذا عربي')).toBe('Arabic');
    expect(detectArabicLanguage('Plain English')).toBeNull();
  });
});

describe('script runs', () => {
  it('maps individual characters to their strong script', () => {
    expect(scriptOfChar('A')).toBe('Latin');
    expect(scriptOfChar('ا')).toBe('Arabic');
    expect(scriptOfChar('א')).toBe('Hebrew');
    expect(scriptOfChar('अ')).toBe('Devanagari');
    expect(scriptOfChar('這')).toBe('Chinese');
    expect(scriptOfChar('あ')).toBe('Japanese');
    expect(scriptOfChar('한')).toBe('Korean');
    expect(scriptOfChar('Б')).toBe('Cyrillic');
    expect(scriptOfChar('ก')).toBe('Thai');
    expect(scriptOfChar('1')).toBeNull();
    expect(scriptOfChar(' ')).toBeNull();
  });

  it('does not treat the shared danda as Devanagari', () => {
    expect(scriptOfChar('।')).toBeNull();
    expect(scriptOfChar('॥')).toBeNull();
  });

  it('splits a mixed line into direction-tagged runs', () => {
    const runs = splitScriptRuns('English یہ اردو है। 123');
    expect(runs.map((run) => run.script)).toEqual(['Latin', 'Arabic', 'Devanagari']);
    expect(runs.map((run) => run.direction)).toEqual(['ltr', 'rtl', 'ltr']);
    expect(runs[0].text).toBe('English ');
    expect(runs[1].text).toBe('یہ اردو ');
    expect(runs[2].text).toBe('है। 123');
  });

  it('keeps a single-script line as one run', () => {
    expect(splitScriptRuns('Just English text.')).toHaveLength(1);
    expect(splitScriptRuns('یہ اردو ہے۔')).toHaveLength(1);
    expect(splitScriptRuns('123 !?')).toHaveLength(1);
    expect(splitScriptRuns('')).toHaveLength(0);
  });
});

describe('suggestedFontForText', () => {
  it('suggests a covering handwriting family for the detected script', () => {
    expect(suggestedFontForText('یہ اردو ہے')).toBe('Noto Nastaliq Urdu');
    expect(suggestedFontForText('این فارسی است')).toBe('Noto Nastaliq Urdu');
    expect(suggestedFontForText('هذا عربي')).toBe('Aref Ruqaa');
    expect(suggestedFontForText('זה עברית')).toBe('Gveret Levin');
    expect(suggestedFontForText('这是一个中文测试')).toBe('Ma Shan Zheng');
    expect(suggestedFontForText('這是一個中文測試')).toBe('Iansui');
    expect(suggestedFontForText('これは日本語です')).toBe('Klee One');
    expect(suggestedFontForText('안녕하세요')).toBe('Nanum Pen Script');
    expect(suggestedFontForText('नमस्ते')).toBe('Kalam');
    expect(suggestedFontForText('হ্যালো')).toBe('Atma');
    expect(suggestedFontForText('ਸਤ ਸ੍ਰੀ ਅਕਾਲ')).toBeNull();
    expect(suggestedFontForText('Привет')).toBe('Caveat');
  });

  it('returns null for Latin-only text', () => {
    expect(suggestedFontForText('Plain English 123')).toBeNull();
  });
});

/* Build a minimal sfnt container so the coverage parser can be tested without
 * shipping a font binary in the repository. */
function sfntBuffer(cmapTable) {
  const header = 12 + 16;
  const buffer = new ArrayBuffer(header + cmapTable.length);
  const view = new DataView(buffer);
  view.setUint32(0, 0x00010000);
  view.setUint16(4, 1);
  view.setUint16(6, 16);
  view.setUint32(12, 0x636d6170); // 'cmap'
  view.setUint32(20, header);
  view.setUint32(24, cmapTable.length);
  new Uint8Array(buffer, header).set(cmapTable);
  return buffer;
}

function cmapFormat12(groups) {
  const subtable = new Uint8Array(16 + groups.length * 12);
  const sub = new DataView(subtable.buffer);
  sub.setUint16(0, 12);
  sub.setUint32(4, subtable.length);
  sub.setUint32(12, groups.length);
  groups.forEach(([start, end, glyph], index) => {
    const offset = 16 + index * 12;
    sub.setUint32(offset, start);
    sub.setUint32(offset + 4, end);
    sub.setUint32(offset + 8, glyph);
  });
  const table = new Uint8Array(12 + subtable.length);
  const view = new DataView(table.buffer);
  view.setUint16(2, 1);
  view.setUint16(4, 3);
  view.setUint16(6, 10);
  view.setUint32(8, 12);
  table.set(subtable, 12);
  return table;
}

function cmapFormat4(code, glyph) {
  const subtable = new Uint8Array(32);
  const sub = new DataView(subtable.buffer);
  sub.setUint16(0, 4);
  sub.setUint16(2, subtable.length);
  sub.setUint16(6, 4); // two segments
  sub.setUint16(14, code);
  sub.setUint16(16, 0xffff);
  sub.setUint16(20, code);
  sub.setUint16(22, 0xffff);
  sub.setInt16(24, glyph - code);
  sub.setInt16(26, 1);
  const table = new Uint8Array(12 + subtable.length);
  const view = new DataView(table.buffer);
  view.setUint16(2, 1);
  view.setUint16(4, 3);
  view.setUint16(6, 1);
  view.setUint32(8, 12);
  table.set(subtable, 12);
  return table;
}

describe('uploaded font coverage', () => {
  it('reads a full Unicode cmap (format 12)', async () => {
    const codepoints = await readFontCoverage(sfntBuffer(cmapFormat12([[0x4e00, 0x4e02, 1]])));
    expect(codepoints).toBeInstanceOf(Set);
    expect([...codepoints].sort((a, b) => a - b)).toEqual([0x4e00, 0x4e01, 0x4e02]);
  });

  it('reads a BMP cmap (format 4)', async () => {
    const codepoints = await readFontCoverage(sfntBuffer(cmapFormat4(0x41, 3)));
    expect(codepoints.has(0x41)).toBe(true);
    expect(codepoints.has(0x42)).toBe(false);
  });

  it('returns null for WOFF2 and damaged data instead of guessing', async () => {
    const woff2 = new ArrayBuffer(16);
    new DataView(woff2).setUint32(0, 0x774f4632);
    expect(await readFontCoverage(woff2)).toBeNull();
    expect(await readFontCoverage(new ArrayBuffer(4))).toBeNull();
    expect(await readFontCoverage(null)).toBeNull();
  });

  it('uses the parsed map for the missing-glyph warning', () => {
    const latin = 'AaBbCc'.split('').map((char) => char.codePointAt(0));
    registerFontCoverage('Test Upload', new Set(latin));
    expect(detectFontScripts('Test Upload')).toEqual(['Latin']);
    const result = findMissingGlyphs('Test Upload', 'A好');
    expect(result.missing).toEqual(['好']);
    expect(result.unknown).toBe(false);

    registerFontCoverage('Test Unverified', null);
    const unverified = findMissingGlyphs('Test Unverified', 'A好');
    expect(unverified.missing).toEqual([]);
    expect(unverified.unknown).toBe(true);
    expect(detectFontScripts('Test Unverified')).toEqual([]);
  });
});
