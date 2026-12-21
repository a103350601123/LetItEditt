'use strict';
/* Batch E: exact WebUtility source tools. Original wording.
   Verified against SOURCE-INVENTORY.md 2026-12-21. */
const cats = {
  text: ['Text & Writing', 'text-writing-editing'],
  developer: ['Developer Tools', 'web-code-editing'],
  image: ['Image & Photo', 'image-photo-editing'],
  video: ['Video', 'video-editing'],
  social: ['Social Media', 'social-media-design-tools'],
  generators: ['Generators', 'generators'],
  games: ['Games & Fun', 'games-fun'],
  device: ['Device Testers', 'device-testers']
};
/* [slug, name, cat, icon, job, limit] */
const raw = [
  // Text & Writing
  ['bank-statement-converter','Bank Statement Converter','text','doc','convert a bank statement CSV or pasted transactions into a clean table with totals and a downloadable CSV','Works with CSV exports and plain-text lines in “date description amount” form. PDF statements must be exported to CSV by your bank first.'],
  ['redact-text-online','Redact Text Online','text','shield','black out emails, phone numbers and chosen words before sharing text','Redaction replaces characters with blocks in the copied text. Always re-read the result before sharing.'],
  ['bionic-reading-converter','Bionic Reading Converter','text','text','bold the first half of every word to guide your eyes while reading','Output uses markdown-style bold markers you can paste anywhere; the preview shows the effect.'],
  ['find-adjectives','Find the Adjectives in the Sentence','text','search','highlight and list the adjectives in any sentence or paragraph','Uses a built-in adjective list plus common endings; unusual adjectives may be missed.'],
  ['rich-text-to-markdown','Rich Text to Markdown Converter','text','convert','paste rich text or HTML and convert it to clean Markdown','Handles headings, bold, italic, links and lists. Complex tables and nested layouts are simplified.'],
  ['dictation-online','Dictation Online','text','mic','speak and watch your words become text you can copy or download','Uses your browser speech recognition (Chrome/Edge). Audio may be processed by the browser vendor service.'],
  ['spanish-dictation-online','Spanish Dictation Online','text','mic','dictate in Spanish and get clean Spanish text','Uses your browser speech recognition with Spanish (es-ES). Chrome/Edge recommended.'],
  ['split-text-online','Split Text Online','text','scissors','split long text into parts by characters, words or lines','Parts are shown separately with copy buttons for each part.'],
  ['word-wrap-online','Word Wrap Online','text','text','wrap text to a fixed line width for emails, code comments and plain-text files','Long words longer than the width stay on their own line.'],
  ['straight-to-curly-quotes','Straight Quotes to Curly Quotes','text','type','convert straight quotes, dashes and ellipses into proper typographic characters','Apostrophes inside words become curly; check quoted code before using in programming.'],
  ['text-to-list-converter','Text to List Converter','text','layers','turn lines into a bulleted, numbered, checklist or HTML list','Splits on new lines, commas or semicolons.'],
  ['add-prefix-or-suffix','Add Prefix or Suffix','text','type','add a prefix, suffix or both to every line of text','Empty lines can be skipped with one toggle.'],
  ['prefix-suffix-generator','Prefix & Suffix Generator Online','text','sparkle','generate numbered or lettered prefixes and suffixes for every line','Sequences support numbers, letters and custom text.'],
  ['text-filter-online','Text Filter Online','text','search','keep only lines that contain, exclude or start with your keywords','Filtering is case-insensitive and instant.'],
  // Developer
  ['har-viewer','HAR Viewer','developer','chart','open a HAR file and inspect every request with status, time and size','The file is parsed locally; nothing is uploaded. Very large HAR files may be slow.'],
  ['har-sanitizer','HAR Sanitizer','developer','shield','remove cookies, tokens and passwords from a HAR file before sharing it','Redacts known secret headers and URL parameters. Always inspect before sharing.'],
  ['code-to-image-converter','Code to Image Converter','developer','image','turn code into a beautiful shareable image with syntax colors','Exports a PNG rendered on your device.'],
  ['large-csv-viewer-editor','Large CSV File Viewer and Editor','developer','grid','view, search, edit and download large CSV files in the browser','Renders in pages of rows so big files stay responsive; editing is cell-by-cell.'],
  ['css-specificity-calculator','CSS Specificity Calculator','developer','code','calculate the specificity score of any CSS selector','Follows the standard ID/class/element counting rules.'],
  ['programming-bug-generator','Programming Bug Generator','developer','sparkle','get a random classic programming bug with its symptom and fix','For learning and fun — real bugs still need debugging.'],
  ['git-simulator-online','Git Simulator Online','developer','code','practice common Git commands in a safe simulated terminal','Simulation only; no real repository is touched.'],
  ['pixel-width-calculator','Pixel Width Calculator for Text','developer','type','estimate how wide text will render in pixels at any font size','An estimate based on average character widths; real fonts vary.'],
  ['external-css-to-inline-css','Convert External CSS to Inline CSS','developer','code','inline your stylesheet rules into HTML style attributes for email','Supports class, ID and element selectors; media queries cannot be inlined.'],
  ['aspect-ratio-to-pixel-converter','Aspect Ratio to Pixel Converter','developer','resize','convert an aspect ratio and one side into exact pixel dimensions','Results are rounded to whole pixels.'],
  ['remove-duplicate-css','Remove Duplicate CSS','developer','scissors','remove duplicate CSS rules and repeated declarations','Keeps the last value of each property, matching browser behavior.'],
  ['svg-extractor','SVG Extractor','developer','image','extract every inline SVG from pasted HTML and download them','Finds inline <svg> elements only, not external files.'],
  ['svg-to-css-converter','SVG To CSS Converter','developer','code','convert SVG markup into a CSS background-image data URI','Best for small icons; large SVGs make long CSS.'],
  ['image-placeholder-generator','Image Placeholder Generator','developer','image','generate placeholder images in any size and color for mockups','Downloads SVG or PNG; no external placeholder service needed.'],
  ['image-to-data-uri-converter','Image To Data URI Converter','developer','convert','convert an image into a Base64 data URI for HTML and CSS','Data URIs grow files by about a third; best for small images.'],
  ['image-to-html-link-generator','Image To HTML Link Generator','developer','link','turn an image into a ready-to-paste HTML img tag with data URI','The image is embedded as Base64, so the tag works anywhere.'],
  ['image-to-base64-encoder','Image to Base64 Encoder','developer','hash','encode any image file to a Base64 string','Large images produce very long strings.'],
  ['html-editor','HTML Editor','developer','code','write HTML with a live preview and download the result','Preview is sandboxed; scripts in your HTML do not run.'],
  ['json-to-table-converter','JSON to Table Converter','developer','grid','convert a JSON array into a readable table and CSV','Nested objects are shown as JSON text in their cell.'],
  ['csv-to-chart','CSV to Chart','developer','chart','turn CSV data into a bar, line or pie chart image','First column is labels, second column is values.'],
  ['xml-to-chart','XML to Chart','developer','chart','turn simple XML label/value pairs into a chart image','Expects repeating label and value elements.'],
  ['csv-to-insert-sql','CSV to Insert SQL','developer','code','convert CSV rows into SQL INSERT statements','Check column types before running in production.'],
  // Image & Photo
  ['string-art-generator','String Art Generator','image','draw','turn a photo into string-art lines between pins around a circle','A stylized approximation; more lines means more detail and slower rendering.'],
  ['paint-by-numbers-generator','Paint by Numbers Generator','image','palette','convert a photo into a numbered paint-by-numbers template','Exports the numbered template as PNG.'],
  ['cross-stitch-pattern-maker','Cross Stitch Pattern Maker','image','grid','convert a photo into a cross-stitch grid with thread colors','Grid size is adjustable; colors use a standard thread palette.'],
  ['bead-pattern-maker','Bead Pattern Maker','image','grid','convert a photo into a bead pattern grid','Best with simple, high-contrast images.'],
  ['brick-mosaic-maker','Brick Mosaic Maker','image','grid','convert a photo into a brick mosaic made of colored studs','Exports a PNG you can use as a building guide.'],
  ['crt-monitor-effect','CRT Monitor Effect','image','image','give any photo a retro CRT monitor look with scanlines and glow','Effect is rendered locally on canvas.'],
  ['image-dithering','Image Dithering','image','image','apply classic ordered dithering to any image','Black-and-white and color-level modes included.'],
  ['add-happy-birthday-text-to-photo','Add Happy Birthday Text to Photo','image','badge','add festive Happy Birthday text to a photo','Text position, size and color are adjustable.'],
  ['add-signature-to-photo','Add Signature to Photo','image','signature','draw or type a signature and place it on a photo','Your signature never leaves your device.'],
  ['add-sticker-to-photo','Add Sticker to Photo','image','smile','add fun emoji stickers to a photo and drag them into place','Stickers are rendered from your device emoji font.'],
  ['add-christmas-hat-to-photo','Add Christmas Hat to Photo','image','badge','put a Santa hat on any photo and drag it into place','Drag, resize and rotate the hat before downloading.'],
  ['add-emoji-to-photo','Add Emoji To Photo','image','smile','add big emoji overlays to a photo','Pick from popular emoji or type your own.'],
  ['add-name-and-date-on-photo','Add Name and Date on Photo','image','type','stamp a name and date onto a photo for documents and records','Useful for exam and application photos.'],
  ['image-to-svg-converter','Image To SVG Code Converter','image','convert','convert an image into SVG code made of colored shapes','Best for logos and simple graphics; photos become large files.'],
  ['image-to-qr-code','Image To QR Code','image','qr','decode a QR code from an image and show its content','Uses your browser barcode detector where available.'],
  // Video & Audio
  ['audio-video-transcription','Audio & Video Transcription','video','caption','transcribe speech to text with timestamps you can copy or download','Uses browser speech recognition for live dictation, or paste/import captions. Fully automatic file transcription needs a model download and is not faked here.'],
  ['video-background-remover','Video Background Remover','video','video','remove or blur a video background using chroma key or blur','Works best with a solid background color; exports WebM. Processing is local and can be slow on phones.'],
  ['remove-text-from-video','Remove Text from Video','video','scissors','cover burned-in text or logos in a video with a blur region','Covers the region with blur; it does not reconstruct the original pixels. Exports WebM.'],
  ['add-music-to-photo','Add Music to Photo','video','audio','combine a photo and an audio file into a shareable video','Exports WebM with your photo and music.'],
  ['youtube-playlist-id-extractor','YouTube Playlist ID Extractor','video','link','extract the playlist ID from any YouTube playlist URL','Works with playlist, watch and share URLs.'],
  ['youtube-lookup','Youtube Lookup','video','search','look up a YouTube video title, author and thumbnail from its URL','Uses YouTube public oEmbed data; requires internet.'],
  // Social Media
  ['bold-text-generator','Bold Text Generator','social','type','generate bold, italic and fancy Unicode text for social posts','Unicode styles work on most platforms; some screen readers read them poorly.'],
  ['facebook-bold-text','Facebook Bold Text','social','type','make bold text that works in Facebook posts and comments','Uses Unicode bold characters Facebook displays as bold.'],
  ['twitter-font-generator','Twitter Font Generator','social','type','generate stylish fonts for X (Twitter) posts and bios','Check character limits — fancy letters still count.'],
  ['free-fire-bold-text-generator','Free Fire Bold Text Generator','social','game','generate bold stylish names for Free Fire profiles','Check the name fits the in-game character limit.'],
  ['reddit-text-formatter','Reddit Text Formatter','social','text','format text with Reddit markdown: bold, italic, spoilers and quotes','Output is ready to paste into Reddit.'],
  ['whatsapp-link-generator','WhatsApp Link Generator','social','share','create a wa.me chat link with a pre-filled message','Include country code without plus or spaces.'],
  ['instagram-post-editor','Instagram Post Editor','social','image','write and preview an Instagram caption with line breaks and hashtags','Preview is an approximation of the Instagram layout.'],
  ['linkedin-post-editor','LinkedIn Post Editor','social','doc','write and preview a LinkedIn post with formatting','Preview approximates the LinkedIn feed.'],
  ['linkedin-text-formatter','LinkedIn Text Formatter','social','type','make bold and italic Unicode text for LinkedIn posts','Unicode formatting displays on LinkedIn without markdown.'],
  // Generators / Games / Device
  ['chatgpt-prompt-generator','ChatGPT Prompt Generator','generators','sparkle','turn a topic into a strong ready-to-paste ChatGPT prompt','Template-based; edit before sending.'],
  ['chatgpt-prompt-generator-for-coders','ChatGPT Prompt Generator for Coders','generators','code','generate coding prompts with requirements and test steps','Template-based; add your stack details.'],
  ['poe-prompt-generator','Poe Prompt Generator','generators','sparkle','generate clear prompts for Poe AI chat','Template-based; edit before sending.'],
  ['infinite-craft','Infinite Craft','games','sparkle','combine elements to discover new ones, starting from water, fire, earth and air','A small original recipe set — discover combinations and grow your collection.'],
  ['internet-provider-detector','Internet Provider Detector','device','globe','detect your public IP address and internet provider','Only runs when you tap detect; it queries a public IP lookup service and shows the result.']
];
const tools = raw.map(([slug, name, cat, icon, job, limit]) => {
  const [categoryName, categorySlug] = cats[cat];
  const sameCat = raw.filter(r => r[2] === cat && r[0] !== slug).slice(0, 3).map(r => r[0]);
  return {
    slug, name, cat, catName: categoryName, categoryName, categorySlug, icon, job, limit,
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
