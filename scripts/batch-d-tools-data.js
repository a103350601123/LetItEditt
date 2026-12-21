'use strict';
/* Batch D: exact WebUtility source tools (generators, counters, games,
   device testers, website & SEO). Original wording. Verified against
   SOURCE-INVENTORY.md / source sitemap 2026-12-21. */
const categories = [
  { id: 'generators', name: 'Generators', full: 'Generators', slug: 'generators', color: '#b45309', tint: '#fffbeb', icon: 'spark', blurb: 'Invoices, quotations, random names, numbers, words and identities — generated instantly in your browser.' },
  { id: 'counters', name: 'Counters & Calculators', full: 'Counters & Calculators', slug: 'counters-calculators', color: '#0e7490', tint: '#ecfeff', icon: 'count', blurb: 'Tally, prayer and automatic counters plus small everyday calculators that work with one tap.' },
  { id: 'games', name: 'Games & Fun', full: 'Games & Fun', slug: 'games-fun', color: '#be185d', tint: '#fdf2f8', icon: 'game', blurb: 'Dice, coins, a spinning wheel, Tetris-style blocks and other quick browser games — no download, no sign-up.' },
  { id: 'device', name: 'Device Testers', full: 'Device Testers', slug: 'device-testers', color: '#334155', tint: '#f1f5f9', icon: 'device', blurb: 'Test your keyboard, mouse, vibration, display and location right in the browser.' },
  { id: 'seo', name: 'Website & SEO', full: 'Website & SEO Tools', slug: 'website-seo-tools', color: '#15803d', tint: '#f0fdf4', icon: 'globe', blurb: 'Open Graph previews, UTM links, domain extraction, favicons and QR tools for website owners.' }
];
/* [slug, name, categoryId, icon, job, limit] */
const raw = [
  ['invoice-generator', 'Invoice Generator', 'generators', 'doc', 'create a clean invoice with items, tax and discount, then download it as a PDF', 'PDF export uses your browser print dialog; choose “Save as PDF”.'],
  ['quotation-generator', 'Quotation Generator', 'generators', 'doc', 'create a professional quotation with items, tax and discount, then download it as a PDF', 'PDF export uses your browser print dialog; choose “Save as PDF”.'],
  ['business-identity-generator', 'Business Identity Generator', 'generators', 'spark', 'generate a business name, tagline, monogram and color palette for a new brand idea', 'Ideas are starting points — check trademark and domain availability before using a name.'],
  ['random-number-generator', 'Advanced Random Number Generator', 'generators', 'dice', 'generate random numbers in any range, with decimals, unique values and sorting', 'Uses your browser random generator; not suitable for cryptography or gambling audits.'],
  ['random-word-generator', 'Random Word Generator', 'generators', 'text', 'generate random English words for games, prompts, passwords ideas and brainstorming', 'Words come from a built-in everyday vocabulary list.'],
  ['random-word-from-text-generator', 'Random Word Generator from Text', 'generators', 'text', 'pick random words from your own pasted text', 'Words are picked with repeats allowed, exactly as they appear in your text.'],
  ['random-name-drawing-generator', 'Random Name Drawing Generator', 'generators', 'draw', 'draw a fair random winner from a list of names', 'The draw happens on your device; screenshot the result if you need proof.'],
  ['random-phone-number-generator', 'Random Phone Number Generator', 'generators', 'phone', 'generate fictional phone numbers for forms, mockups and testing', 'Numbers use the fictional 555 range so they do not belong to real people.'],
  ['california-street-address-generator', 'California Street Address Generator', 'generators', 'pin', 'generate fictional California street addresses for testing and mockups', 'Addresses are invented combinations and may not exist; never use them as a real address.'],
  ['japanese-username-generator', 'Japanese Username Generator', 'generators', 'user', 'generate cute Japanese-style usernames for games and social profiles', 'Check availability on the platform where you want to use the name.'],
  ['xbox-gamertag-generator', 'Xbox Gamertag Generator', 'generators', 'game', 'generate Xbox-style gamertag ideas', 'Check availability in your Xbox account; this tool is not affiliated with Microsoft.'],
  ['godly-name-generator', 'Godly Name Generator', 'generators', 'spark', 'generate majestic god and goddess names for stories and games', 'Names are original combinations for creative use.'],
  ['flag-maker', 'Flag Maker', 'generators', 'flag', 'design your own flag with stripes, a cross or a circle and download it as PNG', 'Exports a 900 × 600 PNG.'],
  ['pictionary-word-generator', 'Pictionary Word Generator', 'generators', 'draw', 'get a random word to draw for Pictionary and guessing games', 'Words are everyday objects that are fun to draw.'],
  ['random-anime-character-generator', 'Random Anime Character Generator', 'generators', 'spark', 'generate an original anime character with a name, role and power', 'Characters are original combinations, not from any existing series.'],
  ['random-art-drawing-generator', 'Random Art Drawing Generator', 'generators', 'draw', 'generate random abstract art and download it as PNG', 'Every click creates a new one-of-one piece.'],
  ['ai-prompt-generator', 'AI Prompt Generator', 'generators', 'spark', 'turn a topic into a clear, ready-to-paste prompt for AI chat tools', 'The prompt is a template you can edit; results depend on the AI tool you paste it into.'],
  ['tally-counter', 'Tally Counter', 'counters', 'count', 'count anything with big tap targets and keyboard support', 'The count lives in this tab; refreshing resets it.'],
  ['automatic-counter', 'Automatic Counter', 'counters', 'count', 'count up automatically at any speed and step size', 'Runs while this tab is open; browsers may slow timers in background tabs.'],
  ['digit-counter', 'Digit Counter', 'counters', 'count', 'count digits, letters, words and characters in any text', 'Counts update live as you type or paste.'],
  ['naam-japa-counter', 'Naam Japa Counter', 'counters', 'count', 'count naam japa repetitions toward a 108 mala', 'Tap once per repetition; the count stays on your device.'],
  ['radha-naam-jap-counter', 'Radha Naam Jap Counter', 'counters', 'count', 'count Radha naam jap toward a 108 mala', 'Tap once per repetition; the count stays on your device.'],
  ['rosary-prayer-counter', 'Rosary Prayer Counter', 'counters', 'count', 'count rosary prayers toward 53 Hail Marys', 'Tap once per prayer; the count stays on your device.'],
  ['birth-year-calculator', 'Calculate Year of Birth by Age', 'counters', 'calendar', 'work out a birth year from an age', 'Without knowing if the birthday happened this year, two years are possible.'],
  ['lucky-number-calculator', 'Lucky Number Calculator by Name', 'counters', 'spark', 'find a lucky number from a name using letter values', 'For entertainment only — letter values are added and reduced to one digit.'],
  ['spin-the-wheel', 'Spin The Wheel', 'games', 'wheel', 'spin a wheel to pick a random winner from your entries', 'Entries stay on your device; the result is chosen by the spin.'],
  ['dice-roller', 'Dice Roller', 'games', 'dice', 'roll one or more six-sided dice', 'Uses your browser random generator.'],
  ['d20-dice-roller', 'D20 Dice Roller', 'games', 'dice', 'roll a twenty-sided die for tabletop games', 'Uses your browser random generator.'],
  ['dnd-dice-roller', 'DnD Dice Roller', 'games', 'dice', 'roll D4 to D100 dice with modifiers for tabletop role-playing', 'Uses your browser random generator.'],
  ['d2-dice-roller', 'D2 Dice Roller', 'games', 'dice', 'roll a two-sided die — a fair 1 or 2', 'Uses your browser random generator.'],
  ['heads-or-tails-coin-flip', 'Heads or Tails Coin Flip', 'games', 'coin', 'flip a coin and settle a decision', 'Uses your browser random generator; tallies are kept while you play.'],
  ['flip-indian-coin', 'Flip an Indian Coin', 'games', 'coin', 'flip an Indian rupee coin — heads or tails', 'Uses your browser random generator; tallies are kept while you play.'],
  ['secret-santa-generator', 'Secret Santa Generator', 'games', 'gift', 'pair everyone for Secret Santa so nobody draws themselves', 'Share each pairing privately; pairings are generated on your device.'],
  ['typing-hacker', 'Typing Hacker', 'games', 'code', 'type anything and watch hacker-style code appear on screen', 'Purely for fun — nothing is hacked and no code runs.'],
  ['missile-interceptor-game', 'Missile Interceptor Game', 'games', 'game', 'intercept incoming missiles and protect the city', 'Tap or click to launch an interceptor blast.'],
  ['mouse-simulator', 'Computer Mouse Simulator', 'games', 'mouse', 'simulate mouse movement and clicks in a safe practice pad', 'Shows pointer position, moves and taps inside the pad.'],
  ['keyboard-simulator', 'Keyboard Simulator', 'games', 'keyboard', 'type with an on-screen keyboard', 'Works with touch, mouse or stylus.'],
  ['tetris-game', 'Tetris', 'games', 'game', 'play the classic falling-blocks game in your browser', 'Original implementation of the falling-blocks genre; keyboard and touch controls included.'],
  ['keyboard-tester', 'Keyboard Tester', 'device', 'keyboard', 'test every key on your keyboard and see its code', 'Some system keys (like the Windows key) are handled by your operating system.'],
  ['mouse-tester', 'Mouse Tester', 'device', 'mouse', 'test mouse buttons, double-click, scroll and movement', 'Test inside the pad; right-click menu is disabled there.'],
  ['phone-vibration-tester', 'Phone Vibration Tester', 'device', 'phone', 'test your phone vibration motor with different patterns', 'Vibration works mainly in Chrome on Android; iPhone browsers do not expose it.'],
  ['display-type-checker', 'What Is My Display Type', 'device', 'device', 'see your screen resolution, pixel ratio, color depth and gamut', 'Values are reported by your browser and may be rounded for privacy.'],
  ['location-checker', 'Location Checker', 'device', 'pin', 'check your current GPS location and accuracy', 'Location is requested only when you tap, and coordinates stay on this page.'],
  ['open-graph-preview', 'Open Graph Data Preview & Generator', 'seo', 'globe', 'preview how a page looks when shared and generate its Open Graph meta tags', 'Preview is an approximation of social cards; platforms may crop images differently.'],
  ['utm-link-generator', 'UTM Link Generator', 'seo', 'link', 'build campaign URLs with UTM parameters for analytics', 'Use lowercase, consistent values so reports stay clean.'],
  ['google-drive-direct-download', 'Google Drive Direct Download Link Generator', 'seo', 'link', 'turn a Drive sharing link into a direct download link', 'The file must be shared as “Anyone with the link” for others to download it.'],
  ['domain-extractor', 'Domain Extractor from Webpage', 'seo', 'globe', 'extract every unique domain from pasted text, HTML or link lists', 'Extraction happens locally; nothing is fetched from the web.'],
  ['favicon-extractor', 'Favicon Extractor', 'seo', 'image', 'find and preview the favicon of any website', 'Icons load from the site itself and a public favicon service; respect logo rights.'],
  ['qr-code-scanner', 'QR Code Scanner Online', 'seo', 'qr', 'scan a QR code with your camera or from an image', 'Needs a browser with a built-in barcode detector (Chrome); frames never leave your device.'],
  ['url-to-qr-code', 'URL to QR Code', 'seo', 'qr', 'turn any URL into a downloadable QR code', 'Longer URLs make denser codes; test the scan before printing.']
];
const byId = {};
categories.forEach((c) => { byId[c.id] = c; });
const tools = raw.map(([slug, name, cat, icon, job, limit]) => {
  const category = byId[cat];
  return {
    slug, name, icon, job, limit,
    cat, catName: category.name, categoryName: category.full, categorySlug: category.slug,
    title: name + ' — Free Online, No Sign-Up | LetitEdit',
    meta: 'Use the free ' + name + ' to ' + job + '. Runs in your browser, no sign-up, works on phone and desktop.',
    h1: name + ' — free, instant, private',
    lede: 'The ' + name + ' lets you ' + job + ', right in this browser tab. No account, no download and nothing to install — open it, use it, and share the result.',
    description: 'Free ' + name + ': ' + job + '. Local browser processing, no sign-up.',
    keywords: [name.toLowerCase(), 'free ' + name.toLowerCase(), name.toLowerCase() + ' online'],
    related: raw.filter((r) => r[2] === cat && r[0] !== slug).slice(0, 3).map((r) => r[0])
  };
});
module.exports = { categories, tools };
