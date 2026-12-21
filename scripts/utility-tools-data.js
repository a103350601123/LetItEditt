'use strict';

/* Content for the five Group 5 utility toolkit pages.
 * Rendered by scripts/build-utility-tools.js into media-and-motion/<slug>/.
 * Exact-job targeting, honest limits, no invented search volumes.
 * Category decision: QR, JSON and the two calculators activate the
 * existing "QR, Barcode & Utility Design" category as the 8th live
 * category (four real tools justify it; a single tool would not).
 * The Resume Builder joins PDF & Document Editing, where document
 * creation intent already lives. All five tools run locally. */

const QR_CATEGORY = { categoryName: 'QR, Barcode & Utility Design', categorySlug: 'qr-barcode-utility-design' };
const PDF_CATEGORY = { categoryName: 'PDF & Document Editing', categorySlug: 'pdf-document-editing' };

const tools = [
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    icon: '🔳',
    ...QR_CATEGORY,
    title: 'QR Code Generator — Wi-Fi, vCard, WhatsApp, No Expiry | LetitEdit',
    meta: 'Create static QR codes for a URL, Wi-Fi network, contact card, WhatsApp chat, email or SMS. Generated in your browser, no expiry, no tracking, download PNG or SVG.',
    h1: 'Create a QR code that never expires — no sign-up',
    lede: 'Make QR codes for your shop Wi-Fi, business card, menu link or WhatsApp number. The code is static — the content is encoded in the pattern itself, with no redirect server — so it cannot expire, cannot be switched off, and scans are not tracked. Everything is generated in this browser tab; your Wi-Fi password is never sent anywhere.',
    points: ['URL, Wi-Fi, vCard, WhatsApp', 'Static — no expiry or tracking', 'PNG + SVG download', 'Generated locally, no upload'],
    keywords: ['qr code generator', 'wifi qr code generator', 'vcard qr code', 'whatsapp qr code', 'qr code generator no expiry', 'static qr code', 'free qr code maker'],
    description: 'Generate static QR codes for URLs, Wi-Fi, vCard contacts, WhatsApp, email and SMS in your browser. No expiry, no tracking, PNG and SVG download.',
    workspaceNote: 'The code updates as you type and is generated entirely in this browser tab. Nothing — including a Wi-Fi password — is sent to LetitEdit or any QR service.',
    privacyNote: 'QR generation runs locally with an encoder bundled with this site. A Wi-Fi QR code contains your network password in readable form: anyone who scans or photographs it can read the password, so only share it where you would share the password itself.',
    steps: [
      ['1. Choose a type', 'URL, plain text, Wi-Fi, contact card (vCard), WhatsApp, email, SMS or phone call. Each type shows only the fields it needs.'],
      ['2. Style it safely', 'Pick a size, error-correction level and colours. The tool warns when contrast is too low for reliable scanning.'],
      ['3. Download PNG or SVG', 'PNG for print and sharing, SVG for crisp scaling at any size. Test-scan with your phone before printing a batch.']
    ],
    features: [
      ['Static means no expiry', 'Dynamic QR services route scans through their server and can expire, paywall or track them. These codes encode the destination directly, so they keep working as long as the destination does.'],
      ['Wi-Fi without typing passwords', 'Guests scan once and join. The password is encoded in the code itself — convenient, and exactly why you should treat a printed Wi-Fi code like the password written down.'],
      ['Contact cards that save themselves', 'The vCard type stores name, phone, email, company and website in the standard format phones offer to save as a contact.'],
      ['WhatsApp click-to-chat', 'Encode a wa.me link with an optional pre-filled message for shop counters, packaging and business cards.'],
      ['Scannability guardrails', 'Contrast is measured as you pick colours, the quiet zone is always included, and higher error correction keeps codes readable when printed small or slightly damaged.'],
      ['Private by construction', 'No external QR API is called. The encoder is part of this page, so codes work offline once loaded and nothing you type leaves the tab.']
    ],
    faq: [
      ['Do these QR codes expire?', 'No. They are static codes: the URL, Wi-Fi details or contact data are encoded in the pattern itself. There is no redirect server that could expire, charge you or track scans. The code works until the destination itself changes.'],
      ['Is my Wi-Fi password sent to a server?', 'No — generation happens in your browser. But understand what a Wi-Fi QR code is: the password is stored inside it in readable form, so anyone who scans it can see and reuse the password. Only display it where that is acceptable.'],
      ['Which error-correction level should I choose?', 'M suits most uses. Choose Q or H for print that may get scuffed, folded or partially covered; choose L for the smallest, simplest pattern when the code will be large and clean. Higher levels make the pattern denser.'],
      ['Why does the tool warn about my colours?', 'Scanners need strong contrast between dark and light modules. Light colours on white, or two similar colours, scan unreliably. Dark modules on a light background with a contrast ratio above about 4:1 is the safe zone.'],
      ['PNG or SVG?', 'PNG is ready to print or share at the size you choose. SVG scales to any size without blurring, which suits signage and design tools. Both contain the identical code.'],
      ['How much text can a code hold?', 'This generator makes codes up to version 10 — roughly 200–270 bytes at medium error correction, less at high. URLs, Wi-Fi details and contact cards fit comfortably; long paragraphs do not, and the tool says so plainly instead of producing an unreadable code.']
    ],
    limits: [
      ['Capacity', 'up to version 10 codes (about 271 bytes at level L, 213 at M, 151 at Q, 119 at H). Longer content is rejected with the exact byte count.'],
      ['Static only', 'no scan tracking, no editable destinations, no analytics — by design. If you need those, you need a dynamic QR service and its trade-offs.'],
      ['Wi-Fi codes', 'contain the password in readable form. Treat printed copies like the password itself.'],
      ['Scanning', 'depends on print size, contrast and camera quality. Always test-scan before printing in quantity.']
    ],
    related: ['resume-builder', 'json-formatter', 'age-calculator', 'cgpa-calculator']
  },
  {
    slug: 'resume-builder',
    name: 'Resume Builder',
    icon: '📄',
    ...PDF_CATEGORY,
    title: 'Free Resume Builder — ATS PDF & DOCX, No Sign-Up | LetitEdit',
    meta: 'Build an ATS-friendly resume in your browser with three clean templates. Export real-text PDF and DOCX free, no sign-up, no watermark, data stays on your device.',
    h1: 'Build your resume free — PDF and DOCX, no sign-up',
    lede: 'Fill in sections on your phone or computer, watch the preview update, and download a real-text PDF or Word document — free at the download step, not paywalled like most builders. Your details autosave only in this browser, are never uploaded, and you can export or erase them at any time.',
    points: ['3 ATS-friendly templates', 'Real-text PDF + DOCX', 'No sign-up, no watermark', 'Autosaves on your device only'],
    keywords: ['free resume builder', 'ats friendly resume builder', 'resume builder pdf', 'cv maker no sign up', 'resume builder download word', 'free cv builder no watermark'],
    description: 'ATS-friendly resume builder with three templates, mobile section editing, and free real-text PDF and DOCX export. No sign-up, data stays in your browser.',
    workspaceNote: 'Your resume autosaves in this browser only (localStorage) so a refresh does not lose work. Nothing is uploaded. On a shared device, use “Clear all data” when you finish.',
    privacyNote: 'Resume content is stored only in this browser\u2019s local storage on this device and is never sent to LetitEdit. Anyone with access to this browser profile could reopen it, so clear it on shared computers. JSON export lets you keep your own backup.',
    steps: [
      ['1. Fill in sections', 'Contact, summary, experience, education, skills, projects and languages. Add, remove and reorder entries; start from the sample if you want a head start.'],
      ['2. Pick a template', 'Three single-column, ATS-friendly designs with brand-colour accents. The preview shows exactly what exports.'],
      ['3. Download PDF or DOCX', 'Real selectable text in both formats — not a screenshot — so applicant tracking systems and recruiters can read every word.']
    ],
    features: [
      ['Actually free at download', 'No account, no watermark, no “pay to remove our logo”. The PDF and DOCX you download are finished documents.'],
      ['Real text, ATS-readable', 'Single-column layouts, standard section headings and selectable text in both exports. No tables, text boxes or rasterised pages for parsers to choke on.'],
      ['Mobile-first editing', 'Sections stack into comfortable touch-sized fields, entries reorder with arrow buttons, and the preview scales to your screen.'],
      ['Your data stays yours', 'Autosave is local to this browser, JSON import/export keeps a portable backup, and one button erases everything.'],
      ['Honest page handling', 'Content flows onto a second page when it must, and the tool warns when your resume runs long instead of silently shrinking text to unreadable sizes.'],
      ['Same content everywhere', 'Preview, PDF and DOCX are generated from the same sections, so what you proofread is what an employer receives.']
    ],
    faq: [
      ['Is the resume builder really free?', 'Yes — building, PDF download and DOCX download are free, with no sign-up and no watermark. That is the point of this tool.'],
      ['Will applicant tracking systems read it?', 'The templates use a single column, standard headings (Summary, Experience, Education, Skills) and real selectable text, which is what ATS parsers handle best. No tool can guarantee a particular employer\u2019s system, and anyone promising an “ATS score” is guessing — but nothing here blocks parsing.'],
      ['Where is my resume data stored?', 'Only in this browser\u2019s local storage on this device, so refreshes do not lose work. It is never uploaded. Export JSON for a backup, and use “Clear all data” on shared devices.'],
      ['PDF or DOCX — which should I send?', 'PDF keeps layout identical everywhere and suits most applications. Send DOCX when a posting asks for Word, or when you want to keep editing in Word or Google Docs.'],
      ['Can I import an existing resume?', 'You can import a JSON file previously exported from this builder. Importing PDF/DOCX resumes reliably is a different, error-prone job, so it is not faked here — paste your text into the sections instead.'],
      ['How long should my resume be?', 'One page suits most early-career applications; two is fine with substantial experience. The builder warns past two pages rather than shrinking fonts, because unreadable text helps no one.']
    ],
    limits: [
      ['Templates', 'three single-column designs. Deliberately no multi-column, photo or icon-heavy layouts, which parse poorly in ATS software.'],
      ['Length', 'content flows to additional pages; past two pages you get a warning, not smaller text.'],
      ['Storage', 'autosave uses this browser\u2019s local storage only. Clearing browser data erases it — export JSON to keep a backup.'],
      ['Import', 'JSON from this builder only; PDF/DOCX resume import is not offered rather than done badly.'],
      ['PDF fonts', 'PDF export uses a standard Latin font, so non-Latin scripts (for example Urdu or Chinese names) may fail in PDF export; DOCX and the preview handle Unicode fully.']
    ],
    related: ['pdf-merger', 'pdf-compressor', 'word-counter', 'qr-code-generator']
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter & Validator',
    icon: '{ }',
    ...QR_CATEGORY,
    title: 'JSON Formatter & Validator — Format, Minify, Fix Errors | LetitEdit',
    meta: 'Format, validate and minify JSON in your browser with line and column error locations. Sort keys, open files, copy or download. Nothing is uploaded.',
    h1: 'Format and validate JSON — errors pinpointed by line',
    lede: 'Paste or open JSON to beautify it with 2- or 4-space indentation, minify it for production, sort keys for clean diffs, or find exactly where invalid JSON breaks — line, column and a plain-English reason. Your data never leaves this tab, which matters when it contains keys or customer records.',
    points: ['Format, minify, sort keys', 'Line + column error location', 'Open, copy, download', 'Local only — safe for secrets'],
    keywords: ['json formatter', 'json validator', 'format json online', 'json beautifier', 'minify json', 'fix broken json', 'json lint'],
    description: 'Format, validate, minify and sort JSON locally with line/column error diagnostics. Open files, copy or download results, no upload.',
    workspaceNote: 'Parsing and formatting run in this browser tab. Paste API responses or config files freely — nothing is sent anywhere.',
    privacyNote: 'JSON often contains tokens, keys and personal data, so this tool is local by construction: no upload, no storage, and closing the tab discards the content.',
    steps: [
      ['1. Paste or open JSON', 'Drop a .json file or paste text. Validation runs as you type.'],
      ['2. Format, minify or sort', 'Choose indentation, optionally sort object keys A–Z, or minify to a single line.'],
      ['3. Copy or download', 'Copy the result or save it as a .json file, with size and line statistics shown.']
    ],
    features: [
      ['Errors with an address', 'Invalid JSON reports the line and column of the first problem and explains it in plain English — single quotes, unquoted keys, trailing commas and missing brackets included.'],
      ['Sort keys for clean diffs', 'Alphabetical key sorting at every nesting level makes config files and API snapshots diff cleanly in version control.'],
      ['Format and minify both ways', 'Beautify with 2 or 4 spaces for reading; minify for payloads and embeds. Statistics show bytes, lines and top-level shape.'],
      ['Files welcome', 'Open .json files from your device and download the processed result with a sensible filename.'],
      ['Safe for sensitive payloads', 'Everything runs locally, so tokens and customer data in your JSON are never transmitted or stored.'],
      ['Honest limits', 'Very large files are capped with a clear message instead of freezing the tab.']
    ],
    faq: [
      ['Why is my JSON invalid?', 'The usual culprits are single quotes instead of double quotes, unquoted keys, trailing commas, comments, or a missing closing bracket. The validator points at the first problem with its line and column so you can fix them one at a time.'],
      ['Is my JSON uploaded?', 'No. Parsing, formatting and validation run in this browser tab, and nothing is stored. Closing the tab discards the content.'],
      ['What does sort keys do?', 'It orders object keys alphabetically at every level, which makes two versions of a config or API response diff cleanly. Array order is preserved, because array order is meaningful.'],
      ['Can it repair broken JSON automatically?', 'It pinpoints and explains errors rather than guessing silently — automatic repair can change meaning (for example by dropping a value). Fix the flagged line and re-validate; most files need one or two small corrections.'],
      ['How large a file can I format?', 'Up to about 5 MB of text. Beyond that, a desktop editor or command-line tool such as jq is the right instrument, and the tool says so instead of hanging.']
    ],
    limits: [
      ['Input size', 'about 5 MB of JSON text, to keep the tab responsive.'],
      ['Repair', 'errors are located and explained, not silently auto-fixed.'],
      ['Duplicate keys', 'standard JSON parsing keeps the last value, as browsers and most parsers do.']
    ],
    related: ['qr-code-generator', 'word-counter', 'age-calculator', 'cgpa-calculator']
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    icon: '🎂',
    ...QR_CATEGORY,
    title: 'Age Calculator — Exact Age, Days & Next Birthday | LetitEdit',
    meta: 'Calculate exact age in years, months and days from a date of birth, plus total days, day of week born, age on any date and days to the next birthday.',
    h1: 'Calculate exact age from date of birth',
    lede: 'Enter a date of birth to get the exact age in years, months and days — the figure job, school and government forms ask for — plus total days lived, the weekday you were born, your age on any chosen date, and a countdown to the next birthday.',
    points: ['Years, months, days exact', 'Age on any date', 'Next birthday countdown', 'Leap years handled'],
    keywords: ['age calculator', 'exact age calculator', 'age from date of birth', 'how old am i', 'age on date calculator', 'days until birthday'],
    description: 'Exact age calculator: years, months and days from date of birth, total days and weeks, weekday born, age on a given date, next birthday countdown.',
    workspaceNote: 'Dates are calculated on your device with date-only math, so time zones never shift the result by a day.',
    privacyNote: 'Your date of birth is never sent or stored. The calculation runs in this tab and is discarded when you leave.',
    steps: [
      ['1. Enter date of birth', 'Pick the date or type it. Future dates are rejected with a clear message.'],
      ['2. Choose the “as of” date', 'Today by default, or any date — an application deadline, exam date or eligibility cutoff.'],
      ['3. Read the exact age', 'Years, months and days, totals, weekday born and the next-birthday countdown update instantly.']
    ],
    features: [
      ['Form-ready exact age', 'Years, months and days computed the way forms expect, not a rounded decimal.'],
      ['Age on any date', 'Check eligibility on a future cutoff date or age at a past event without mental arithmetic.'],
      ['Leap years done right', '29 February birthdays, century rules and month lengths are handled explicitly, with the convention stated on the page.'],
      ['Totals and weekday', 'Total days and weeks lived, total months, and the day of the week you were born.'],
      ['Next birthday countdown', 'Exact days remaining and the age you will turn.'],
      ['Private', 'Date of birth stays in this tab; nothing is transmitted or saved.']
    ],
    faq: [
      ['How is exact age calculated?', 'Full years first, then full calendar months from the last birthday, then remaining days. Month lengths and leap years are taken from the real calendar, not 30-day approximations.'],
      ['What if I was born on 29 February?', 'In non-leap years the years count treats the birthday as reached on 1 March, a common legal convention, while the next-birthday date is shown as 28 February so a celebration date always exists. Both are stated so form-filling stays unambiguous.'],
      ['Can I calculate age on a future date?', 'Yes — set the “as of” date to the application or eligibility deadline and the exact age on that date is shown.'],
      ['Why can results differ by a day from other calculators?', 'Tools that use timestamps and time zones can shift results depending on where you are. This calculator uses date-only calendar math, so the same dates always give the same answer.'],
      ['Is my date of birth stored?', 'No. It is used for the calculation in this tab only and never sent or saved.']
    ],
    limits: [
      ['Dates only', 'time of birth is not used; age changes at the start of the birthday date.'],
      ['29 February', 'years use the 1 March convention in non-leap years; the countdown targets 28 February. Check your form\u2019s own rule if it states one.'],
      ['Range', 'any valid calendar date; future birth dates are rejected.']
    ],
    related: ['cgpa-calculator', 'qr-code-generator', 'json-formatter', 'resume-builder']
  },
  {
    slug: 'cgpa-calculator',
    name: 'CGPA Calculator',
    icon: '🎓',
    ...QR_CATEGORY,
    title: 'CGPA Calculator — Credits, Grades & Percentage | LetitEdit',
    meta: 'Calculate CGPA from credit hours and grades on 4.0 or 5.0 scales, with letter grades, percentage approximation and a marks percentage mode. Free, no sign-up.',
    h1: 'Calculate your CGPA from credits and grades',
    lede: 'Add each course with its credit hours and grade — points or letter grades — and get the credit-weighted CGPA instantly, on a 4.0 or 5.0 scale. A marks mode converts obtained/total marks to a percentage for school and board results.',
    points: ['4.0 and 5.0 scales', 'Letter grades or points', 'Credit-weighted, instant', 'Marks percentage mode'],
    keywords: ['cgpa calculator', 'gpa calculator', 'cgpa to percentage', 'marks percentage calculator', 'credit hour gpa calculator'],
    description: 'Credit-weighted CGPA calculator for 4.0 and 5.0 scales with letter grades, percentage approximation with formula shown, and marks percentage mode.',
    workspaceNote: 'Rows can be saved in this browser only if you choose; nothing is uploaded either way.',
    privacyNote: 'Grades are calculated in this tab. Optional saving uses this browser\u2019s local storage only, with a clear button beside it.',
    steps: [
      ['1. Pick your scale', '4.0 or 5.0, matching your institution. Letter grades map to points on the chosen scale.'],
      ['2. Add courses', 'Credit hours plus grade points or a letter grade per row. Add or remove rows freely.'],
      ['3. Read your CGPA', 'Credit-weighted result, total credits and an approximate percentage with its formula shown.']
    ],
    features: [
      ['Credit-weighted correctly', 'Each course counts in proportion to its credit hours — the step simple averages get wrong.'],
      ['Points or letters', 'Enter grade points directly or pick A+ to F; the mapping for the chosen scale is shown.'],
      ['Percentage with the formula', 'The common (CGPA ÷ scale) × 100 approximation is displayed with its working and a warning that institutions differ.'],
      ['Marks mode included', 'Obtained/total marks to percentage for school, board and test results, in the same tool.'],
      ['Optional local saving', 'Keep your rows in this browser for next semester, or clear them in one tap. Nothing leaves the device.'],
      ['Instant and free', 'Results update as you type; no sign-up, no upload.']
    ],
    faq: [
      ['How is CGPA calculated?', 'Multiply each course\u2019s grade points by its credit hours, add those products, and divide by total credit hours. The calculator does exactly this and shows total credits so you can sanity-check the inputs.'],
      ['How do I convert CGPA to percentage?', 'A common approximation is (CGPA ÷ scale maximum) × 100, shown with the formula. Institutions genuinely differ — some use ×9.5, ×10 or grade-band tables — so use your university\u2019s official conversion for transcripts and applications.'],
      ['Which scale should I choose?', 'The one your institution grades on: 4.0 is most common in Pakistan and the US; some institutions use 5.0. Letter-grade points differ slightly between universities, so entering points directly is most accurate when you have them.'],
      ['Can I calculate one semester\u2019s GPA?', 'Yes — enter only that semester\u2019s courses. For overall CGPA, enter every course, or combine semester GPAs weighted by their credits.'],
      ['Are my grades saved or uploaded?', 'Never uploaded. Saving rows is optional and uses this browser\u2019s local storage only, with a clear button.']
    ],
    limits: [
      ['Percentage conversion', 'an approximation with formula shown; your institution\u2019s official table governs official use.'],
      ['Letter mapping', 'a common mapping per scale; universities vary, so direct grade points are most accurate.'],
      ['Rows', 'up to 60 courses per calculation, far beyond a normal degree plan.']
    ],
    related: ['age-calculator', 'resume-builder', 'json-formatter', 'qr-code-generator']
  }
];

module.exports = { tools };
