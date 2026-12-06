/* Handwriting font catalogue.
 *
 * Every family below is a real Google Fonts family under the SIL Open Font
 * License (or a compatible open licence). Fonts are requested on demand from
 * Google Fonts, one family at a time, so the page does not download the whole
 * catalogue up front. The tool checks that the font actually loaded before it
 * renders, and reports a fallback instead of pretending a missing font worked.
 *
 * All families in this list are Latin-script handwriting faces. The tool warns
 * when the input contains a script that the selected family cannot cover.
 */

export const HANDWRITING_FONTS = [
  { name: 'Caveat', category: 'Natural' },
  { name: 'Caveat Brush', category: 'Casual' },
  { name: 'Dancing Script', category: 'Cursive' },
  { name: 'Pacifico', category: 'Casual' },
  { name: 'Satisfy', category: 'Casual' },
  { name: 'Indie Flower', category: 'Casual' },
  { name: 'Shadows Into Light', category: 'Neat' },
  { name: 'Shadows Into Light Two', category: 'Neat' },
  { name: 'Kalam', category: 'Natural' },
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
  { name: 'Nanum Pen Script', category: 'Neat' },
  { name: 'Sriracha', category: 'Natural' },
  { name: 'Bad Script', category: 'Cursive' },
  { name: 'Marck Script', category: 'Cursive' },
  { name: 'Neucha', category: 'Natural' },
  { name: 'Pangolin', category: 'Natural' },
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
  { name: 'Amita', category: 'Natural' },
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
  { name: 'Sedgwick Ave Display', category: 'Casual' }
];

export const HANDWRITING_CATEGORIES = ['All', ...Array.from(new Set(HANDWRITING_FONTS.map((font) => font.category)))];

/* Broad script checks. If a document contains one of these ranges the selected
 * Latin handwriting font cannot render it faithfully; the UI says so. */
export function detectScripts(text) {
  const sample = String(text || '');
  const found = new Set();
  if (/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff]/.test(sample)) found.add('Arabic');
  if (/[\u0590-\u05ff]/.test(sample)) found.add('Hebrew');
  if (/[\u0900-\u097f]/.test(sample)) found.add('Devanagari');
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
