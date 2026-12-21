'use strict';
/* Batch F: separate exact WebUtility source pages (beautifiers, minifiers,
   hash and case converters) + Handwriting to Font. Original wording.
   Verified against SOURCE-INVENTORY.md 2026-12-21. These share the proven
   Code Formatter / Hash / Case workspace with language/algorithm presets,
   with unique titles, content and FAQ per page. */
const cats = {
  text: ['Text & Writing', 'text-writing-editing'],
  developer: ['Developer Tools', 'web-code-editing']
};
/* [slug, name, cat, icon, job, limit, kind] kind: devtext | handwriting */
const raw = [
  ['html-beautifier','HTML Beautifier','developer','code','beautify messy HTML with clean indentation, or minify it','Indentation is structural; inline scripts and styles keep their own formatting.','devtext'],
  ['css-beautifier','CSS Beautifier','developer','code','beautify compressed CSS into readable rules, or minify it','Comments are removed during formatting.','devtext'],
  ['javascript-beautifier','JavaScript Beautifier','developer','code','beautify JavaScript with brace-based indentation, or compact blank lines','A safe subset formatter: it re-indents lines without rewriting your code or touching strings.','devtext'],
  ['json-beautifier','JSON Beautifier','developer','code','beautify JSON with two-space indentation, or minify it to one line','Invalid JSON is reported with the parser error; nothing is guessed.','devtext'],
  ['graphql-beautifier','GraphQL Beautifier','developer','code','beautify GraphQL queries and schemas with clean indentation','Brace-based indentation subset; field order and arguments are preserved.','devtext'],
  ['xml-beautifier','XML Beautifier','developer','code','beautify XML with nested indentation, or minify it','Attributes stay on their element line.','devtext'],
  ['typescript-beautifier','TypeScript Beautifier','developer','code','beautify TypeScript interfaces and code with clean indentation','Brace-based indentation subset; types are preserved exactly.','devtext'],
  ['scss-beautifier','SCSS Beautifier','developer','code','beautify SCSS with nested-rule indentation, or minify it','Comments are removed during formatting.','devtext'],
  ['babel-beautifier','Babel Beautifier','developer','code','beautify modern JavaScript (ES6+/Babel syntax) with clean indentation','Brace-based indentation subset; template literals are preserved per line.','devtext'],
  ['markdown-beautifier','Markdown Beautifier','developer','text','tidy Markdown spacing: collapse extra blank lines and trailing spaces','Content and heading levels are never changed.','devtext'],
  ['yaml-beautifier','YAML Beautifier','developer','code','tidy YAML indentation and spacing without changing values','Conservative tidy-up only; anchors and multiline strings are preserved as written.','devtext'],
  ['elixir-beautifier','Elixir Code Beautifier','developer','code','beautify Elixir modules and functions with clean indentation','Brace/do-block indentation subset; run mix format for canonical project style.','devtext'],
  ['plsql-beautifier','PL/SQL Beautifier','developer','code','beautify PL/SQL and SQL queries with keyword line breaks','Keyword-based formatting subset; check complex PL/SQL blocks before use.','devtext'],
  ['css-minifier','CSS Minifier','developer','scissors','minify CSS by removing comments and whitespace for faster pages','Safe minification: values and selectors are not rewritten.','devtext'],
  ['html-minifier','HTML Minifier','developer','scissors','minify HTML by collapsing whitespace between tags','Whitespace inside pre and textarea content should be checked after minifying.','devtext'],
  ['sha-224-hash-generator','SHA-224 Hash Generator','developer','hash','generate a SHA-224 hash of any text instantly','SHA-224 is computed locally. Hashes are one-way and not encryption.','devtext'],
  ['sha-256-hash-generator','SHA-256 Hash Generator','developer','hash','generate a SHA-256 hash, with optional HMAC key','Computed with Web Crypto locally. Not for password storage.','devtext'],
  ['sha-384-hash-generator','SHA-384 Hash Generator','developer','hash','generate a SHA-384 hash, with optional HMAC key','Computed with Web Crypto locally.','devtext'],
  ['sha-512-hash-generator','SHA-512 Hash Generator','developer','hash','generate a SHA-512 hash, with optional HMAC key','Computed with Web Crypto locally.','devtext'],
  ['sha-1-hash-generator','SHA-1 Hash Generator','developer','hash','generate a SHA-1 hash for legacy checksums','SHA-1 is broken for security use; only for legacy compatibility.','devtext'],
  ['md5-hash-generator','MD5 Hash Generator with Salt','developer','hash','generate an MD5 hash with an optional salt before or after your text','MD5 is legacy and fast — never use it for passwords.','devtext'],
  ['camel-case-converter','Camel Case Converter','developer','type','convert any text to camelCase for variables and keys','Words are split on spaces, dashes, underscores and capitals.','devtext'],
  ['constant-case-converter','Constant Case Converter','developer','type','convert any text to CONSTANT_CASE for constants and env vars','Words are split on spaces, dashes, underscores and capitals.','devtext'],
  ['dot-case-converter','Dot Case Converter','developer','type','convert any text to dot.case for config keys','Words are split on spaces, dashes, underscores and capitals.','devtext'],
  ['snake-case-converter','Snake Case Converter','developer','type','convert any text to snake_case for Python, SQL and filenames','Words are split on spaces, dashes, underscores and capitals.','devtext'],
  ['ap-case-converter','AP Case Converter','text','type','convert headlines to AP title case, keeping small words lowercase','Follows AP style: articles, conjunctions and short prepositions stay lowercase unless first or last.','devtext'],
  ['handwriting-to-font-converter','Handwriting to Font Converter','text','draw','draw each letter in your own handwriting and export a letter sheet, SVG sprite and stroke data','Honest scope: this exports your handwriting as a letter sheet, SVG and JSON stroke data. It does not generate an installable TTF/OTF font file — that needs font-engineering tools.','handwriting']
];
const tools = raw.map(([slug, name, cat, icon, job, limit, kind]) => {
  const [categoryName, categorySlug] = cats[cat];
  const sameCat = raw.filter(r => r[2] === cat && r[0] !== slug).slice(0, 3).map(r => r[0]);
  return {
    slug, name, cat, catName: categoryName, categoryName, categorySlug, icon, job, limit, kind,
    title: name + ' — Free Online | LetitEdit',
    h1: name,
    meta: 'Free ' + name.toLowerCase() + ' online: ' + job + '. No sign-up, works on phone and desktop.',
    lede: 'Use the free ' + name + ' to ' + job + ' — instantly in your browser, with no sign-up and no watermark.',
    description: job[0].toUpperCase() + job.slice(1) + '.',
    keywords: [name.toLowerCase(), slug.replace(/-/g, ' '), categoryName.toLowerCase()],
    related: sameCat
  };
});
module.exports = { cats, tools };
