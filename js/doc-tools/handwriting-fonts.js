/* Handwriting font catalogue.
 *
 * Every family below is a real Google Fonts family under the SIL Open Font
 * License (or a compatible open licence). Fonts are requested on demand from
 * Google Fonts, one family at a time, so the page does not download the whole
 * catalogue up front. The tool checks that the font actually loaded before it
 * renders, and reports a fallback instead of pretending a missing font worked.
 *
 * The original catalogue is Latin-script handwriting. The additional families
 * cover Arabic/Urdu/Persian, Hebrew, Devanagari, Bengali, Chinese (simplified
 * and traditional), Japanese and Korean. Cyrillic was already covered by
 * several Latin handwriting families. Every script family was rendered with a
 * real sentence before being added, so display faces that look printed are not
 * included even when a foundry labels them "Handwriting". Gurmukhi and Greek
 * have no verified handwriting family yet; the UI reports that limitation and
 * never presents a printed fallback as handwriting.
 */

export const HANDWRITING_FONTS = [
  { name: 'Caveat', category: 'Natural', scripts: ['Latin', 'Cyrillic'] },
  { name: 'Caveat Brush', category: 'Casual' },
  { name: 'Dancing Script', category: 'Cursive' },
  { name: 'Pacifico', category: 'Casual', scripts: ['Latin', 'Cyrillic'] },
  { name: 'Satisfy', category: 'Casual' },
  { name: 'Indie Flower', category: 'Casual' },
  { name: 'Shadows Into Light', category: 'Neat' },
  { name: 'Shadows Into Light Two', category: 'Neat' },
  { name: 'Kalam', category: 'Natural', scripts: ['Latin', 'Devanagari'] },
  { name: 'Patrick Hand', category: 'Neat' },
  { name: 'Patrick Hand SC', category: 'Neat' },
  { name: 'Architects Daughter', category: 'Neat' },
  { name: 'Gloria Hallelujah', category: 'Casual' },
  { name: 'Permanent Marker', category: 'Casual' },
  { name: 'Rock Salt', category: 'Casual' },
  { name: 'Homemade Apple', category: 'Casual' },
  { name: 'Just Another Hand', category: 'Neat' },
  { name: 'Nothing You Could Do', category: 'Fine pen' },
  { name: 'Covered By Your Grace', category: 'Casual' },
  { name: 'Reenie Beanie', category: 'Casual' },
  { name: 'Gochi Hand', category: 'Casual' },
  { name: 'Handlee', category: 'Natural' },
  { name: 'Nanum Pen Script', category: 'Neat', scripts: ['Latin', 'Korean'] },
  { name: 'Sriracha', category: 'Natural', scripts: ['Latin', 'Thai'] },
  { name: 'Bad Script', category: 'Cursive', scripts: ['Latin', 'Cyrillic'] },
  { name: 'Marck Script', category: 'Cursive', scripts: ['Latin', 'Cyrillic'] },
  { name: 'Neucha', category: 'Natural', scripts: ['Latin', 'Cyrillic'] },
  { name: 'Pangolin', category: 'Natural', scripts: ['Latin', 'Cyrillic'] },
  { name: 'La Belle Aurore', category: 'Fine pen' },
  { name: 'Mr Dafoe', category: 'Formal' },
  { name: 'Mrs Saint Delafield', category: 'Formal' },
  { name: 'Allura', category: 'Cursive' },
  { name: 'Alex Brush', category: 'Cursive' },
  { name: 'Great Vibes', category: 'Formal' },
  { name: 'Parisienne', category: 'Cursive' },
  { name: 'Sacramento', category: 'Cursive' },
  { name: 'Tangerine', category: 'Formal' },
  { name: 'Yellowtail', category: 'Casual' },
  { name: 'Courgette', category: 'Casual' },
  { name: 'Kaushan Script', category: 'Casual' },
  { name: 'Lobster Two', category: 'Casual' },
  { name: 'Cookie', category: 'Cursive' },
  { name: 'Damion', category: 'Casual' },
  { name: 'Italianno', category: 'Formal' },
  { name: 'Pinyon Script', category: 'Formal' },
  { name: 'Qwigley', category: 'Formal' },
  { name: 'Rouge Script', category: 'Formal' },
  { name: 'Herr Von Muellerhoff', category: 'Formal' },
  { name: 'Niconne', category: 'Cursive' },
  { name: 'Style Script', category: 'Cursive' },
  { name: 'Moon Dance', category: 'Cursive' },
  { name: 'Cedarville Cursive', category: 'Neat' },
  { name: 'Coming Soon', category: 'Neat' },
  { name: 'Delius', category: 'Neat' },
  { name: 'Delius Swash Caps', category: 'Neat' },
  { name: 'Grand Hotel', category: 'Casual' },
  { name: 'League Script', category: 'Formal' },
  { name: 'Over the Rainbow', category: 'Natural' },
  { name: 'Zeyada', category: 'Fine pen' },
  { name: 'Give You Glory', category: 'Natural' },
  { name: 'Mynerve', category: 'Natural' },
  { name: 'Square Peg', category: 'Natural' },
  { name: 'Grape Nuts', category: 'Natural' },
  { name: 'Loved by the King', category: 'Fine pen' },
  { name: 'Swanky and Moo Moo', category: 'Casual' },
  { name: 'Sue Ellen Francisco', category: 'Fine pen' },
  { name: 'Waiting for the Sunrise', category: 'Fine pen' },
  { name: 'Walter Turncoat', category: 'Casual' },
  { name: 'Arizonia', category: 'Formal' },
  { name: 'Bilbo Swash Caps', category: 'Formal' },
  { name: 'Dawning of a New Day', category: 'Fine pen' },
  { name: 'Dr Sugiyama', category: 'Formal' },
  { name: 'Felipa', category: 'Formal' },
  { name: 'Meddon', category: 'Formal' },
  { name: 'Merienda', category: 'Casual' },
  { name: 'Monsieur La Doulaise', category: 'Formal' },
  { name: 'Petit Formal Script', category: 'Formal' },
  { name: 'Princess Sofia', category: 'Formal' },
  { name: 'Ruthie', category: 'Cursive' },
  { name: 'Stalemate', category: 'Formal' },
  { name: 'The Girl Next Door', category: 'Neat' },
  { name: 'Amita', category: 'Natural', scripts: ['Latin', 'Devanagari'] },
  { name: 'Meow Script', category: 'Cursive' },
  { name: 'Ms Madi', category: 'Cursive' },
  { name: 'Whisper', category: 'Cursive' },
  { name: 'Playwrite GB S', category: 'Neat' },
  { name: 'Playwrite US Modern', category: 'Neat' },
  { name: 'Edu SA Beginner', category: 'Neat' },
  { name: 'Edu TAS Beginner', category: 'Neat' },
  { name: 'Edu VIC WA NT Beginner', category: 'Neat' },
  { name: 'Edu NSW ACT Foundation', category: 'Neat' },
  { name: 'Edu QLD Beginner', category: 'Neat' },
  { name: 'Sedgwick Ave', category: 'Casual' },
  { name: 'Sedgwick Ave Display', category: 'Casual' },

  /* Script-specific additions. Every family here was checked against its
   * Google Fonts metadata (licence and subsets) and rendered with a real
   * sentence in the target language before it was added. Fonts that are
   * labelled "Handwriting" but look like printed type (Playpen Sans Arabic,
   * Playpen Sans Hebrew, Playpen Sans Deva, Baloo Paaji 2, Baloo Da 2,
   * Marhey, Lemonada, Baloo Bhaijaan 2) are deliberately excluded. */
  { name: 'Noto Nastaliq Urdu', category: 'Urdu', scripts: ['Arabic', 'Urdu', 'Persian'], license: 'OFL' },
  { name: 'Aref Ruqaa', category: 'Arabic', scripts: ['Arabic', 'Persian'], license: 'OFL' },
  { name: 'Alkalami', category: 'Arabic', scripts: ['Arabic'], license: 'OFL' },
  { name: 'Gveret Levin', category: 'Hebrew', scripts: ['Hebrew'], license: 'OFL' },
  { name: 'Solitreo', category: 'Hebrew', scripts: ['Hebrew'], license: 'OFL' },
  { name: 'Amatic SC', category: 'Hebrew', scripts: ['Latin', 'Hebrew', 'Cyrillic'], license: 'OFL' },
  { name: 'Tillana', category: 'Devanagari', scripts: ['Latin', 'Devanagari'], license: 'OFL' },
  { name: 'Dekko', category: 'Devanagari', scripts: ['Latin', 'Devanagari'], license: 'OFL' },
  { name: 'Atma', category: 'Bengali', scripts: ['Latin', 'Bengali'], license: 'OFL' },
  { name: 'Galada', category: 'Bengali', scripts: ['Latin', 'Bengali'], license: 'OFL' },
  { name: 'Ma Shan Zheng', category: 'Chinese', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Long Cang', category: 'Chinese', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Zhi Mang Xing', category: 'Chinese', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Liu Jian Mao Cao', category: 'Chinese', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Iansui', category: 'Chinese (Traditional)', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Bpmf Iansui', category: 'Chinese (Traditional)', scripts: ['Chinese'], license: 'OFL' },
  { name: 'LXGW WenKai TC', category: 'Chinese (Traditional)', scripts: ['Chinese'], license: 'OFL' },
  { name: 'Klee One', category: 'Japanese', scripts: ['Japanese'], license: 'OFL' },
  { name: 'Yomogi', category: 'Japanese', scripts: ['Japanese'], license: 'OFL' },
  { name: 'Zen Kurenaido', category: 'Japanese', scripts: ['Japanese'], license: 'OFL' },
  { name: 'Hachi Maru Pop', category: 'Japanese', scripts: ['Japanese'], license: 'OFL' },
  { name: 'Kapakana', category: 'Japanese', scripts: ['Japanese'], license: 'OFL' },
  { name: 'Gaegu', category: 'Korean', scripts: ['Korean'], license: 'OFL' },
  { name: 'Hi Melody', category: 'Korean', scripts: ['Korean'], license: 'OFL' },
  { name: 'Gamja Flower', category: 'Korean', scripts: ['Korean'], license: 'OFL' },
  { name: 'Nanum Brush Script', category: 'Korean', scripts: ['Korean'], license: 'OFL' },
  { name: 'East Sea Dokdo', category: 'Korean', scripts: ['Korean'], license: 'OFL' },
  { name: 'Playpen Sans', category: 'Natural', scripts: ['Latin', 'Cyrillic'], license: 'OFL' }
];

export const HANDWRITING_CATEGORIES = ['All', ...Array.from(new Set(HANDWRITING_FONTS.map((font) => font.category)))];

export function fontScripts(font) {
  if (!font) return ['Latin'];
  return Array.isArray(font.scripts) && font.scripts.length ? font.scripts : ['Latin'];
}

/* Representative samples used by the runtime glyph-coverage check. They are
 * deliberately short: the check only needs to prove that the selected family
 * ships the script, not every possible character. */
export const SCRIPT_SAMPLES = {
  Latin: 'Aa Bb Cc',
  Cyrillic: 'Привет',
  Greek: 'Γειά',
  Arabic: 'مرحبا',
  Urdu: 'اردو',
  Persian: 'فارسی',
  Hebrew: 'שלום',
  Devanagari: 'नमस्ते',
  Bengali: 'হ্যালো',
  Gurmukhi: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
  Chinese: '你好世界',
  Japanese: 'こんにちは',
  Korean: '안녕하세요',
  Thai: 'สวัสดี'
};

/* Preferred handwriting fallbacks per script. The first entry is also the
 * suggested font shown in the warning when the current family cannot cover the
 * pasted script. Only families that passed the visual handwriting check are
 * listed. Punjabi/Gurmukhi and Greek have no verified handwriting family yet,
 * so their lists stay empty and the UI says so instead of substituting print. */
export const SCRIPT_FALLBACK_FONTS = {
  Arabic: ['Aref Ruqaa', 'Alkalami', 'Noto Nastaliq Urdu'],
  Urdu: ['Noto Nastaliq Urdu', 'Aref Ruqaa', 'Alkalami'],
  Persian: ['Noto Nastaliq Urdu', 'Aref Ruqaa', 'Alkalami'],
  Hebrew: ['Gveret Levin', 'Solitreo', 'Amatic SC'],
  Devanagari: ['Kalam', 'Amita', 'Dekko', 'Tillana'],
  Bengali: ['Atma', 'Galada'],
  Gurmukhi: [],
  Chinese: ['Ma Shan Zheng', 'Long Cang', 'Zhi Mang Xing', 'Liu Jian Mao Cao', 'Iansui', 'LXGW WenKai TC'],
  Japanese: ['Klee One', 'Yomogi', 'Hachi Maru Pop', 'Kapakana', 'Zen Kurenaido'],
  Korean: ['Nanum Pen Script', 'Gaegu', 'Hi Melody', 'Gamja Flower', 'Nanum Brush Script', 'East Sea Dokdo'],
  Cyrillic: ['Caveat', 'Neucha', 'Bad Script', 'Marck Script', 'Playpen Sans'],
  Greek: [],
  Thai: ['Sriracha'],
  Latin: ['Caveat', 'Patrick Hand', 'Kalam']
};

/* Scripts the catalogue can draw with a verified handwriting family. The UI
 * uses this to state a real limitation rather than silently showing printed
 * system type and calling it handwriting. */
export const SCRIPT_HANDWRITING_SUPPORT = {
  Latin: true,
  Cyrillic: true,
  Greek: false,
  Arabic: true,
  Urdu: true,
  Persian: true,
  Hebrew: true,
  Devanagari: true,
  Bengali: true,
  Gurmukhi: false,
  Gujarati: false,
  Tamil: false,
  Telugu: false,
  Kannada: false,
  Malayalam: false,
  Thai: true,
  Chinese: true,
  Japanese: true,
  Korean: true
};

const SCRIPT_LANGUAGE_LABELS = {
  Latin: 'Latin-script languages',
  Cyrillic: 'Russian and other Cyrillic languages',
  Greek: 'Greek',
  Arabic: 'Arabic',
  Urdu: 'Urdu',
  Persian: 'Persian',
  Hebrew: 'Hebrew',
  Devanagari: 'Hindi and other Devanagari languages',
  Bengali: 'Bengali',
  Gurmukhi: 'Punjabi (Gurmukhi)',
  Gujarati: 'Gujarati',
  Tamil: 'Tamil',
  Telugu: 'Telugu',
  Kannada: 'Kannada',
  Malayalam: 'Malayalam',
  Thai: 'Thai',
  Chinese: 'Chinese',
  Japanese: 'Japanese',
  Korean: 'Korean'
};

export function scriptLanguageLabel(script) {
  return SCRIPT_LANGUAGE_LABELS[script] || script;
}

/* Traditional-only characters used as a lightweight variant hint. It is not a
 * full language detector; it only chooses a better default Chinese family. */
const TRADITIONAL_CHINESE = /[這們個寫應從來說學國語為與時間點裡臺灣萬與為]/;
const SIMPLIFIED_CHINESE = /[这们个写应从来说学国语为与时间点里台湾万与为]/;

export function detectChineseVariant(text) {
  const sample = String(text || '');
  let traditional = 0;
  let simplified = 0;
  for (const char of sample) {
    if (TRADITIONAL_CHINESE.test(char)) traditional += 1;
    else if (SIMPLIFIED_CHINESE.test(char)) simplified += 1;
  }
  if (traditional > simplified) return 'Traditional';
  if (simplified > traditional) return 'Simplified';
  return null;
}

/* Required scripts for font filtering. Japanese fonts include the kanji that
 * Chinese detection also reports, so Chinese is not required separately for a
 * Japanese paragraph. Latin is implicit and never filters the Latin catalogue. */
export function requiredScriptsForText(text) {
  const scripts = detectScripts(text);
  return scripts.filter((script) => script !== 'Latin' && !(script === 'Chinese' && scripts.includes('Japanese')));
}

/* A font covers a required script when its metadata names it. Japanese
 * families can also draw Chinese characters because they ship the kanji set. */
export function fontSupportsScript(font, script) {
  const scripts = fontScripts(font);
  if (scripts.includes(script)) return true;
  if (script === 'Chinese' && scripts.includes('Japanese')) return true;
  return false;
}

export function fontSupportsAny(font, scripts) {
  if (!scripts.length) return true;
  return scripts.some((script) => fontSupportsScript(font, script));
}

/* Strong script of a single character. A line is split into runs at strong
 * script changes so each run can be drawn with the handwriting family that
 * actually contains it. Spaces, digits, punctuation and symbols return null and
 * stay with the run they belong to. */
export function scriptOfChar(char) {
  const codePoint = char && char.codePointAt(0);
  if (codePoint === undefined) return null;
  if (
    (codePoint >= 0x0600 && codePoint <= 0x06ff)
    || (codePoint >= 0x0750 && codePoint <= 0x077f)
    || (codePoint >= 0x08a0 && codePoint <= 0x08ff)
    || (codePoint >= 0xfb50 && codePoint <= 0xfdff)
    || (codePoint >= 0xfe70 && codePoint <= 0xfeff)
  ) return 'Arabic';
  if (codePoint >= 0x0590 && codePoint <= 0x05ff) return 'Hebrew';
  /* The shared danda U+0964/U+0965 is neutral so it stays with the surrounding
   * Bengali or Punjabi run instead of starting a Devanagari run. */
  if ((codePoint >= 0x0900 && codePoint <= 0x0963) || (codePoint >= 0x0966 && codePoint <= 0x097f)) return 'Devanagari';
  if (codePoint >= 0x0980 && codePoint <= 0x09ff) return 'Bengali';
  if (codePoint >= 0x0a00 && codePoint <= 0x0a7f) return 'Gurmukhi';
  if (codePoint >= 0x0a80 && codePoint <= 0x0aff) return 'Gujarati';
  if (codePoint >= 0x0b80 && codePoint <= 0x0bff) return 'Tamil';
  if (codePoint >= 0x0c00 && codePoint <= 0x0c7f) return 'Telugu';
  if (codePoint >= 0x0c80 && codePoint <= 0x0cff) return 'Kannada';
  if (codePoint >= 0x0d00 && codePoint <= 0x0d7f) return 'Malayalam';
  if (codePoint >= 0x0e00 && codePoint <= 0x0e7f) return 'Thai';
  if ((codePoint >= 0x3040 && codePoint <= 0x30ff) || (codePoint >= 0x31f0 && codePoint <= 0x31ff)) return 'Japanese';
  if (
    (codePoint >= 0x3400 && codePoint <= 0x4dbf)
    || (codePoint >= 0x4e00 && codePoint <= 0x9fff)
    || (codePoint >= 0xf900 && codePoint <= 0xfaff)
    || (codePoint >= 0x20000 && codePoint <= 0x2fa1f)
  ) return 'Chinese';
  if ((codePoint >= 0x1100 && codePoint <= 0x11ff) || (codePoint >= 0x3130 && codePoint <= 0x318f) || (codePoint >= 0xac00 && codePoint <= 0xd7af)) return 'Korean';
  if (codePoint >= 0x0400 && codePoint <= 0x052f) return 'Cyrillic';
  if ((codePoint >= 0x0370 && codePoint <= 0x03ff) || (codePoint >= 0x1f00 && codePoint <= 0x1fff)) return 'Greek';
  if (
    (codePoint >= 0x0041 && codePoint <= 0x005a)
    || (codePoint >= 0x0061 && codePoint <= 0x007a)
    || (codePoint >= 0x00c0 && codePoint <= 0x024f)
  ) return 'Latin';
  return null;
}

export function scriptDirection(script) {
  return script === 'Arabic' || script === 'Hebrew' ? 'rtl' : 'ltr';
}

/* Split a line into directional script runs. Neutral characters stay with the
 * current run, which matches how bidi treats digits and punctuation between two
 * words of the same script. */
export function splitScriptRuns(text) {
  const runs = [];
  let current = null;
  for (const char of String(text || '')) {
    const script = scriptOfChar(char);
    if (!script) {
      if (current) current.text += char;
      else {
        current = { script: null, text: char };
        runs.push(current);
      }
      continue;
    }
    if (current && current.script === script) {
      current.text += char;
      continue;
    }
    current = { script, text: char };
    runs.push(current);
  }
  if (runs.length > 1 && !runs[0].script) {
    runs[1].text = runs[0].text + runs[1].text;
    runs.shift();
  }
  while (runs.length > 1 && !runs[runs.length - 1].script) {
    const tail = runs.pop();
    runs[runs.length - 1].text += tail.text;
  }
  return runs
    .filter((run) => run.text)
    .map((run) => ({ ...run, direction: scriptDirection(run.script) }));
}

const RTL_RANGES = [
  [0x0590, 0x05ff], // Hebrew
  [0x0600, 0x06ff], // Arabic
  [0x0700, 0x074f], // Syriac
  [0x0750, 0x077f], // Arabic Supplement
  [0x0780, 0x07bf], // Thaana
  [0x07c0, 0x07ff], // NKo
  [0x0800, 0x083f], // Samaritan
  [0x0840, 0x085f], // Mandaic
  [0x0860, 0x08ff], // Syriac/Arabic extensions
  [0xfb1d, 0xfdff], // Hebrew/Arabic presentation forms A
  [0xfe70, 0xfeff], // Arabic presentation forms B
  [0x10800, 0x10fff],
  [0x1e800, 0x1efff]
];

const LTR_RANGES = [
  [0x0041, 0x005a], [0x0061, 0x007a], // Basic Latin
  [0x00c0, 0x024f], // Latin-1 supplement and extended
  [0x0370, 0x03ff], // Greek
  [0x0400, 0x052f], // Cyrillic
  [0x0530, 0x058f], // Armenian
  [0x0900, 0x097f], // Devanagari
  [0x0980, 0x09ff], // Bengali
  [0x0a00, 0x0a7f], // Gurmukhi
  [0x0a80, 0x0aff], // Gujarati
  [0x0b00, 0x0b7f], // Oriya
  [0x0b80, 0x0bff], // Tamil
  [0x0c00, 0x0c7f], // Telugu
  [0x0c80, 0x0cff], // Kannada
  [0x0d00, 0x0d7f], // Malayalam
  [0x0e00, 0x0e7f], // Thai
  [0x0e80, 0x0eff], // Lao
  [0x10a0, 0x10ff], // Georgian
  [0x1100, 0x11ff], // Hangul Jamo
  [0x1e00, 0x1eff], // Latin extended additional
  [0x2e80, 0x2fff], // CJK radicals
  [0x3000, 0x303f], // CJK punctuation
  [0x3040, 0x30ff], // Hiragana / Katakana
  [0x3400, 0x4dbf], // CJK extension A
  [0x4e00, 0x9fff], // CJK unified ideographs
  [0xa000, 0xa4cf], // Yi
  [0xac00, 0xd7af], // Hangul syllables
  [0xf900, 0xfaff], // CJK compatibility
  [0x20000, 0x2fa1f] // CJK extensions
];

function inRanges(codePoint, ranges) {
  for (const [start, end] of ranges) {
    if (codePoint >= start && codePoint <= end) return true;
  }
  return false;
}

/* Only letters and combining marks vote on paragraph direction. Digits,
 * punctuation, spaces and symbols are neutral, so an English paragraph with
 * Arabic-Indic digits or an Urdu sentence with Latin numbers is not dragged in
 * the wrong direction by them. */
const STRONG_DIRECTION_CHAR = /[\p{L}\p{M}]/u;

/* Return 'ltr', 'rtl' or 'neutral'. The decision is based on the number of
 * strong directional letters, not on the presence of a single character, so a
 * mostly English paragraph with one Arabic word stays LTR and a mostly Urdu
 * paragraph with English words stays RTL. A tie falls back to the first strong
 * character, matching the Unicode paragraph-direction rule. */
export function detectDirection(text) {
  let rtl = 0;
  let ltr = 0;
  let first = null;
  for (const char of String(text || '')) {
    if (!STRONG_DIRECTION_CHAR.test(char)) continue;
    const codePoint = char.codePointAt(0);
    if (inRanges(codePoint, RTL_RANGES)) {
      rtl += 1;
      if (!first) first = 'rtl';
    } else if (inRanges(codePoint, LTR_RANGES)) {
      ltr += 1;
      if (!first) first = 'ltr';
    }
  }
  if (!rtl && !ltr) return 'neutral';
  if (rtl > ltr) return 'rtl';
  if (ltr > rtl) return 'ltr';
  return first || 'ltr';
}

/* Broad script checks. If a document contains one of these ranges the selected
 * Latin handwriting font cannot render it faithfully; the UI says so. Latin is
 * deliberately not listed here so the normal per-word spacing path still works
 * for English. */
export function detectScripts(text) {
  const sample = String(text || '');
  const found = new Set();
  if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(sample)) found.add('Arabic');
  if (/[\u0590-\u05ff]/.test(sample)) found.add('Hebrew');
  /* U+0964/U+0965 are the shared danda punctuation used by Bengali, Gurmukhi
   * and other Indic scripts. Excluding them prevents a Bengali or Punjabi
   * sentence from being misread as Devanagari just because it ends in "।". */
  if (/[\u0900-\u0963\u0966-\u097f]/.test(sample)) found.add('Devanagari');
  if (/[\u0980-\u09ff]/.test(sample)) found.add('Bengali');
  if (/[\u0a80-\u0aff]/.test(sample)) found.add('Gujarati');
  if (/[\u0a00-\u0a7f]/.test(sample)) found.add('Gurmukhi');
  if (/[\u0b80-\u0bff]/.test(sample)) found.add('Tamil');
  if (/[\u0c00-\u0c7f]/.test(sample)) found.add('Telugu');
  if (/[\u0c80-\u0cff]/.test(sample)) found.add('Kannada');
  if (/[\u0d00-\u0d7f]/.test(sample)) found.add('Malayalam');
  if (/[\u0e00-\u0e7f]/.test(sample)) found.add('Thai');
  if (/[\u3040-\u30ff]/.test(sample)) found.add('Japanese');
  if (/[\u4e00-\u9fff]/.test(sample)) found.add('Chinese');
  if (/[\uac00-\ud7af]/.test(sample)) found.add('Korean');
  if (/[\u0400-\u04ff]/.test(sample)) found.add('Cyrillic');
  if (/[\u0370-\u03ff]/.test(sample)) found.add('Greek');
  return Array.from(found);
}

/* Distinguish the three languages that share the Arabic script for font
 * suggestions. This is a hint, not a full language identifier. */
export function detectArabicLanguage(text) {
  const sample = String(text || '');
  if (!/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(sample)) return null;
  if (/[\u0679\u0688\u0691\u06ba\u06be\u06c1\u06d2\u06c3\u06af\u06a9]/.test(sample)) return 'Urdu';
  if (/[\u067e\u0686\u0698\u06af\u06cc\u06a9]/.test(sample)) return 'Persian';
  return 'Arabic';
}

export function suggestedFontForText(text) {
  const scripts = detectScripts(text);
  if (scripts.includes('Arabic')) {
    const language = detectArabicLanguage(text) || 'Arabic';
    return SCRIPT_FALLBACK_FONTS[language]?.[0] || 'Aref Ruqaa';
  }
  /* Japanese text contains kanji, so Chinese detection also fires. Prefer the
   * kana-aware Japanese family before choosing a Chinese one. */
  if (scripts.includes('Japanese')) return SCRIPT_FALLBACK_FONTS.Japanese[0];
  if (scripts.includes('Korean')) return SCRIPT_FALLBACK_FONTS.Korean[0];
  if (scripts.includes('Chinese')) {
    const variant = detectChineseVariant(text);
    return variant === 'Traditional' ? 'Iansui' : 'Ma Shan Zheng';
  }
  for (const script of scripts) {
    const list = SCRIPT_FALLBACK_FONTS[script];
    if (list && list.length) return list[0];
  }
  return null;
}

/* ------------------------------------------------------------------------- */
/* Runtime glyph coverage                                                     */
/* ------------------------------------------------------------------------- */

let coverageCanvas = null;
let coverageContext = null;
const coverageCache = new Map();

function getCoverageContext() {
  if (!coverageContext) {
    coverageCanvas = document.createElement('canvas');
    coverageCanvas.width = 48;
    coverageCanvas.height = 48;
    coverageContext = coverageCanvas.getContext('2d', { willReadFrequently: true });
  }
  return coverageContext;
}

/* A family name that is guaranteed not to exist. Both probes put it before the
 * same final monospace family, so when the tested family lacks a glyph the two
 * fallback chains are identical. Without this sentinel the browser can choose
 * different system fallbacks for `"family", monospace` and `monospace`, which
 * made a Latin-only font look as if it covered Chinese. */
const MISSING_FAMILY = '__LetitEditMissingFont__';

function renderGlyph(family, char) {
  const ctx = getCoverageContext();
  coverageCanvas.width = 48;
  coverageCanvas.height = 48;
  ctx.clearRect(0, 0, 48, 48);
  const safeFamily = family ? String(family).replace(/["\\]/g, '') : '';
  /* A canvas font shorthand must start with a size. Without it the assignment
   * is ignored and both samples use the default font, which made every glyph
   * look missing. */
  ctx.font = `48px ${safeFamily ? `"${safeFamily}", ` : ''}"${MISSING_FAMILY}", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#000';
  ctx.fillText(char, 4, 4);
  return ctx.getImageData(0, 0, 48, 48).data;
}

function samePixels(a, b) {
  for (let index = 0; index < a.length; index += 4) {
    if (a[index] !== b[index] || a[index + 1] !== b[index + 1] || a[index + 2] !== b[index + 2] || a[index + 3] !== b[index + 3]) {
      return false;
    }
  }
  return true;
}

/* Compare each unique character drawn in the selected family with the same
 * character drawn in a deliberately missing family (which falls back to
 * monospace). Identical pixels mean the selected family substituted the glyph,
 * so it is reported as missing. This works for CJK where width comparison would
 * be fooled by full-width metrics. Uploaded fonts use their real character map
 * instead (see readFontCoverage) because canvas fallback pixels are not a
 * reliable coverage signal. */
export function findMissingGlyphs(family, text, limit = 120) {
  const uploaded = uploadedCoverage.has(family) ? uploadedCoverage.get(family) : undefined;
  const seen = new Set();
  const missing = [];
  let checked = 0;
  for (const char of String(text || '')) {
    /* Whitespace, combining marks and invisible format characters cannot be
     * judged on their own: a standalone mark may draw nothing or a dotted
     * circle even when the font shapes it correctly in a word. */
    if (/\s/.test(char) || /\p{M}/u.test(char) || /\p{Cf}/u.test(char)) continue;
    if (seen.has(char)) continue;
    seen.add(char);
    if (checked >= limit) break;
    checked += 1;
    let isMissing;
    if (uploaded !== undefined) {
      /* null means the file format could not be read (WOFF2 uses Brotli,
       * which browsers do not expose). Report it as unverified instead of
       * inventing a coverage answer. */
      isMissing = uploaded ? !uploaded.has(char.codePointAt(0)) : false;
    } else {
      const key = `${family || ''}\u0000${char}`;
      isMissing = coverageCache.get(key);
      if (isMissing === undefined) {
        isMissing = samePixels(renderGlyph(family, char), renderGlyph('', char));
        coverageCache.set(key, isMissing);
      }
    }
    if (isMissing) missing.push(char);
  }
  return { missing, checked, unknown: uploaded === null };
}

export function clearCoverageCache(family) {
  if (!family) {
    coverageCache.clear();
    return;
  }
  const prefix = `${family}\u0000`;
  for (const key of coverageCache.keys()) {
    if (key.startsWith(prefix)) coverageCache.delete(key);
  }
}

/* Probe a family with one short sample per script. Catalogue fonts have no
 * readable file in the page, so they keep the canvas probe. Uploaded fonts are
 * resolved from their parsed character map, which is exact. */
export function detectFontScripts(family, limit = 12) {
  if (uploadedCoverage.has(family)) {
    const codepoints = uploadedCoverage.get(family);
    if (!codepoints) return [];
    const supported = [];
    for (const [script, sample] of Object.entries(SCRIPT_SAMPLES)) {
      if (!sample) continue;
      const chars = [...sample].filter((char) => !/\s/.test(char) && !/\p{M}/u.test(char) && !/\p{Cf}/u.test(char));
      if (chars.length && chars.every((char) => codepoints.has(char.codePointAt(0)))) {
        supported.push(script);
      }
    }
    return supported;
  }
  const supported = [];
  for (const [script, sample] of Object.entries(SCRIPT_SAMPLES)) {
    if (!sample) continue;
    const { missing } = findMissingGlyphs(family, sample, limit);
    if (!missing.length) supported.push(script);
  }
  return supported;
}

/* ------------------------------------------------------------------------- */
/* Uploaded font character maps                                               */
/* ------------------------------------------------------------------------- */

/* family -> Set<codePoint> for a parsed font file, or null when the format
 * could not be read. Keeping this registry next to the coverage helpers lets
 * the selector, the warning and the renderer agree on what the upload contains. */
const uploadedCoverage = new Map();

export function registerFontCoverage(family, codepoints) {
  if (!family) return;
  uploadedCoverage.set(family, codepoints instanceof Set ? codepoints : null);
}

export function clearFontCoverage(family) {
  if (!family) {
    uploadedCoverage.clear();
    return;
  }
  uploadedCoverage.delete(family);
}

function tagAt(view, offset) {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3)
  );
}

function addCmapFormat0(view, offset, out) {
  const count = Math.min(256, view.byteLength - offset - 6);
  for (let code = 0; code < count; code += 1) {
    if (view.getUint8(offset + 6 + code)) out.add(code);
  }
}

function addCmapFormat4(view, offset, out) {
  const segCount = view.getUint16(offset + 6) / 2;
  const endOffset = offset + 14;
  const startOffset = endOffset + segCount * 2 + 2;
  const deltaOffset = startOffset + segCount * 2;
  const rangeOffset = deltaOffset + segCount * 2;
  for (let seg = 0; seg < segCount; seg += 1) {
    const end = view.getUint16(endOffset + seg * 2);
    const start = view.getUint16(startOffset + seg * 2);
    if (start === 0xffff) continue;
    const delta = view.getInt16(deltaOffset + seg * 2);
    const range = view.getUint16(rangeOffset + seg * 2);
    for (let code = start; code <= end; code += 1) {
      let glyph;
      if (range === 0) {
        glyph = (code + delta) & 0xffff;
      } else {
        const address = rangeOffset + seg * 2 + range + (code - start) * 2;
        if (address + 2 > view.byteLength) break;
        glyph = view.getUint16(address);
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph !== 0) out.add(code);
    }
  }
}

function addCmapFormat6(view, offset, out) {
  const first = view.getUint16(offset + 6);
  const count = view.getUint16(offset + 8);
  for (let index = 0; index < count; index += 1) {
    if (view.getUint16(offset + 10 + index * 2)) out.add(first + index);
  }
}

function addCmapFormat12(view, offset, out) {
  const groups = view.getUint32(offset + 12);
  for (let index = 0; index < groups; index += 1) {
    const group = offset + 16 + index * 12;
    if (group + 12 > view.byteLength) break;
    const start = view.getUint32(group);
    const end = view.getUint32(group + 4);
    if (!view.getUint32(group + 8)) continue;
    for (let code = start; code <= end; code += 1) out.add(code);
  }
}

function collectCmap(view) {
  const codepoints = new Set();
  if (view.byteLength < 4) return codepoints;
  const count = view.getUint16(2);
  const seen = new Set();
  for (let index = 0; index < count; index += 1) {
    const record = 4 + index * 8;
    if (record + 8 > view.byteLength) break;
    const offset = view.getUint32(record + 4);
    if (!offset || offset >= view.byteLength) continue;
    const key = `${view.getUint16(record)}:${view.getUint16(record + 2)}:${offset}`;
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      const format = view.getUint16(offset);
      if (format === 0) addCmapFormat0(view, offset, codepoints);
      else if (format === 4) addCmapFormat4(view, offset, codepoints);
      else if (format === 6) addCmapFormat6(view, offset, codepoints);
      else if (format === 12) addCmapFormat12(view, offset, codepoints);
    } catch {
      /* A damaged subtable is skipped; the other encodings may still work. */
    }
  }
  return codepoints;
}

function sfntCmapView(view) {
  const numTables = view.getUint16(4);
  for (let index = 0; index < numTables; index += 1) {
    const record = 12 + index * 16;
    if (record + 16 > view.byteLength) break;
    if (tagAt(view, record) !== 'cmap') continue;
    const offset = view.getUint32(record + 8);
    const length = view.getUint32(record + 12);
    if (!length || offset + length > view.byteLength) return null;
    return new DataView(view.buffer, view.byteOffset + offset, length);
  }
  return null;
}

async function woofCmapView(view) {
  const numTables = view.getUint16(12);
  for (let index = 0; index < numTables; index += 1) {
    const record = 44 + index * 20;
    if (record + 20 > view.byteLength) break;
    if (tagAt(view, record) !== 'cmap') continue;
    const offset = view.getUint32(record + 4);
    const compLength = view.getUint32(record + 8);
    const origLength = view.getUint32(record + 12);
    if (!origLength || offset + compLength > view.byteLength) return null;
    if (compLength === origLength) {
      return new DataView(view.buffer, view.byteOffset + offset, origLength);
    }
    if (typeof DecompressionStream !== 'function') return null;
    const compressed = new Uint8Array(view.buffer, view.byteOffset + offset, compLength);
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'));
    const inflated = await new Response(stream).arrayBuffer();
    return new DataView(inflated);
  }
  return null;
}

/* Read the real character map of an uploaded font from its bytes. TTF, OTF and
 * WOFF are supported. WOFF2 compresses every table with Brotli, which browsers
 * do not expose to JavaScript, so it returns null (coverage unverified) rather
 * than a guessed answer. */
export async function readFontCoverage(buffer) {
  if (!buffer) return null;
  try {
    const view = new DataView(buffer);
    if (view.byteLength < 12) return null;
    const magic = view.getUint32(0);
    if (magic === 0x774f4632) return null; // 'wOF2' — Brotli-compressed
    let cmap = null;
    if (magic === 0x774f4646) cmap = await woofCmapView(view); // 'wOFF'
    else if (
      magic === 0x00010000 || magic === 0x4f54544f
      || magic === 0x74727565 || magic === 0x74797031
    ) {
      cmap = sfntCmapView(view);
    } else {
      return null;
    }
    if (!cmap) return null;
    const codepoints = collectCmap(cmap);
    return codepoints.size ? codepoints : null;
  } catch {
    return null;
  }
}
