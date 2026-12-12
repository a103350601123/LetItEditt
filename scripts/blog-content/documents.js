'use strict';

/* Original LetitEdit blog content: documents, text and privacy topics. */

const posts = [
  {
    slug: 'edit-pdf-without-printing',
    title: 'How to Edit a PDF Without Printing or Re-Scanning It | LetitEdit',
    h1: 'How to Edit a PDF Without Printing or Re-Scanning It',
    description:
      'Change text, cover mistakes and add annotations to a PDF in your browser. Learn what a cover-and-replace edit can do and what it cannot redact.',
    date: '2026-11-29',
    category: 'PDF & Document Editing',
    tags: ['PDF editing', 'Documents', 'Privacy'],
    excerpt:
      'A practical guide to fixing a PDF without the print-sign-scan loop, including the difference between covering text and truly removing it.',
    tool: {
      name: 'PDF Editor',
      path: '/media-and-motion/pdf-editor/'
    },
    related: [
      { label: 'Count words in a PDF or Word document', path: '/blog/count-words-in-pdf/' },
      { label: 'Prepare photos for an online application', path: '/blog/prepare-photos-for-online-application/' },
      { label: 'What “runs in your browser” actually means', path: '/blog/what-runs-in-your-browser-means/' }
    ],
    blocks: [
      { p: `PDF was designed to preserve a layout, not to be easy to edit. That is why so many people still print a page, write on it, scan it and send the scan back. The result is usually worse: lower resolution, a crooked page and a file that is harder to search. For simple corrections, a browser editor can avoid that loop entirely.` },
      { p: `The <a href="/media-and-motion/pdf-editor/">PDF Editor</a> opens a PDF up to 100 MB, lets you cover existing text, add replacement text, highlight, underline, strike through, draw ink and add shapes, then exports a flattened PDF. The original file is not uploaded.` },
      { h: `What “edit” means here` },
      { p: `This is a cover-and-replace editor, not a word processor. It does not change the original text objects in place. It paints a cover over the old content and places new content on top, then flattens the result into the page. That is enough for a corrected address, a changed date, a signature block or a note on a form. It is not the right tool for rewriting a long paragraph and expecting the text to reflow.` },
      { table: {
        head: ['Task', 'Works well', 'Limitation'],
        rows: [
          ['Cover a wrong date or address', 'Yes', 'The original characters remain underneath the cover'],
          ['Add replacement text', 'Yes', 'Font matching is approximate, not the embedded original'],
          ['Highlight or underline', 'Yes', 'The mark is flattened into the page'],
          ['Draw a signature or initials', 'Yes, for a simple mark', 'A drawn mark is not a verified digital signature'],
          ['Rewrite a whole paragraph', 'Not ideal', 'No reflow; use the source document instead'],
          ['Remove sensitive text permanently', 'No', 'Use a true redaction tool that deletes the underlying text']
        ]
      } },
      { h: `Step by step` },
      { ol: [
        `Open the PDF. If it is password-protected, unlock it in a PDF reader first.`,
        `Choose the Cover tool and draw a rectangle over the text you need to hide. Sample the surrounding colour so the patch blends in.`,
        `Choose the Text tool and add the replacement text. Match the size, weight and alignment as closely as you can.`,
        `Use the annotation tools for highlights, notes, lines and arrows. Keep them inside the page margins.`,
        `Check every edited page at 100%. The export is reopened and rendered by the tool before download, but you should still inspect the final file.`,
        `Download the flattened PDF and open it in a different reader. Confirm the page count and that the edits appear in print preview.`
      ] },
      { h: `The redaction warning` },
      { p: `Covering text is not the same as removing it. A black rectangle drawn over a name may look private, but the original characters can still be selectable or extractable underneath. For a legal, medical or personnel document, use a redaction tool that deletes the text objects and strips hidden metadata. If in doubt, do not publish the file.` },
      { h: `Fonts, scans and forms` },
      { ul: [
        `The editor detects the font name and approximate size, then maps it to a standard sans, serif or monospace stack. It does not reuse the exact embedded font file.`,
        `A scanned PDF has no text layer, so there is no font to detect. You can still cover areas and add annotations.`,
        `A fillable form may keep its interactive fields. This editor is better for flattening a finished page than for building a new form.`,
        `Very large or complex PDFs take longer to render. If a page fails, try a smaller file or split the document.`
      ] },
      { callout: `Keep the original PDF. The exported file is flattened, so edits are no longer separate objects that can be moved or removed later.` },
      { h: `When to use the source document instead` },
      { p: `If you have the original Word, Google Docs or design file, edit that and export a new PDF. The result will have clean text, correct fonts and a smaller file. Use the PDF editor when the source is lost, when you received the PDF from someone else, or when the change is small and the layout must stay fixed.` }
    ],
    faq: [
      { q: 'Does the PDF editor remove the original text?', a: 'No. It covers the text and adds replacement content on top. For sensitive redaction, use a tool that deletes the underlying text objects.' },
      { q: 'Can I edit a scanned PDF?', a: 'You can cover areas and add annotations, but there is no text layer to detect or match. Run OCR first if you need selectable text.' },
      { q: 'Are the original fonts preserved?', a: 'Not exactly. The editor detects the font name and approximate size and maps it to a standard font stack.' },
      { q: 'Is my PDF uploaded?', a: 'No. The file is read and written in your browser tab. There is no server-side processing and no account.' }
    ]
  },

  {
    slug: 'count-words-in-pdf',
    title: 'How to Count Words in a PDF or Word Document | LetitEdit',
    h1: 'How to Count Words in a PDF or Word Document',
    description:
      'Count words, characters and paragraphs in a PDF, DOCX or TXT file without uploading it. Learn why different tools report different totals.',
    date: '2026-11-28',
    category: 'Text & Writing Editing',
    tags: ['Word count', 'PDF', 'Writing'],
    excerpt:
      'A word count should be simple, but PDFs, hyphenated words and East Asian text make it messy. Here is how to get a useful number and interpret it.',
    tool: {
      name: 'Word Counter & Text Analyzer',
      path: '/media-and-motion/word-counter/'
    },
    related: [
      { label: 'Edit a PDF without printing it', path: '/blog/edit-pdf-without-printing/' },
      { label: 'Text to handwriting: what it can and cannot do', path: '/blog/text-to-handwriting-guide/' },
      { label: 'Prepare photos for an online application', path: '/blog/prepare-photos-for-online-application/' }
    ],
    blocks: [
      { p: `Word counts matter when a form says “500 words maximum”, a journal says “8,000 words including references”, or a client pays by the thousand words. They are also surprisingly inconsistent. Two tools can look at the same document and disagree by dozens of words without either one being broken.` },
      { p: `The <a href="/media-and-motion/word-counter/">Word Counter &amp; Text Analyzer</a> reads TXT, Markdown, CSV, DOCX and text-based PDF files up to 30 MB, counts words, characters, sentences and paragraphs, and runs a deeper analysis of repetition and approximate parts of speech. The file stays in your browser.` },
      { h: `Why counts differ` },
      { ul: [
        `Some tools split on whitespace; others also split hyphenated compounds or URLs.`,
        `PDF extraction may merge or separate lines differently from the original document.`,
        `Headers, footers, footnotes, captions and text boxes may or may not be included.`,
        `Chinese, Japanese and Thai do not use spaces between words, so a whitespace split counts characters or runs rather than dictionary words.`,
        `Smart quotes, em dashes and non-breaking spaces can affect how tokens are separated.`
      ] },
      { h: `Count a PDF correctly` },
      { ol: [
        `Open the word counter and choose the PDF import option.`,
        `Wait for the text layer to be extracted. A scanned PDF has no selectable text and will not produce a useful count.`,
        `Check the first page and the last page. If the import includes page numbers or running headers, decide whether they belong in the count.`,
        `Select only the body text if the destination excludes references, appendices or captions.`,
        `Read the reported word count and compare it with the limit. Leave a small margin rather than submitting exactly at the ceiling.`,
        `Export the TXT or PDF report if you need a record of the analysis.`
      ] },
      { h: `What to do with a scanned PDF` },
      { p: `A scanned PDF is a set of images. The counter can only read a text layer, so run OCR first and then import the searchable PDF. OCR is not perfect: it may split words, merge columns or turn punctuation into letters. Skim the extracted text before trusting the total, especially for a legal or academic submission.` },
      { h: `Which number should you submit?` },
      { table: {
        head: ['Destination', 'Usual basis', 'Practical advice'],
        rows: [
          ['University essay', 'Body text, sometimes excluding references', 'Read the rubric; keep a copy of the count you used'],
          ['Journal article', 'Abstract and main text separately', 'Follow the journal’s own definition'],
          ['Grant application', 'Often includes everything in the form', 'Count the whole field, not just the prose'],
          ['Client invoice', 'Words delivered', 'Agree whether headings and captions count'],
          ['Social media post', 'Characters, not words', 'Use the character count, not the word count']
        ]
      } },
      { p: `If the limit is close, cut rather than gamble. A paragraph you can remove is better than a submission that is rejected by an automated form.` },
      { callout: `The parts-of-speech figures are estimates from an English lexicon, not a grammar checker. Use them to spot repetition or compare drafts, not to grade writing.` },
      { h: `A quick pre-submission check` },
      { ul: [
        `Confirm the file type the destination accepts: PDF, DOCX or plain text.`,
        `Check that the count includes or excludes the sections the instructions mention.`,
        `Search the document for placeholder text, tracked changes and comments.`,
        `Open the exported PDF and confirm the page count and the final paragraph are present.`,
        `Keep the original editable file in case the destination asks for a correction.`
      ] }
    ],
    faq: [
      { q: 'Can I count words in a scanned PDF?', a: 'Not directly. A scanned PDF has no text layer. Run OCR first, then import the searchable PDF or paste the recognised text.' },
      { q: 'Why is the count different from Microsoft Word?', a: 'Different tools define word boundaries differently. Hyphenated compounds, numbers, URLs and East Asian text are common sources of disagreement.' },
      { q: 'Does the counter upload my document?', a: 'No. The file is read and analysed in your browser tab. Nothing is sent to LetitEdit.' },
      { q: 'Can I count only part of the text?', a: 'Yes. Select a passage and choose the selected-text option to analyse only that section.' }
    ]
  },

  {
    slug: 'text-to-handwriting-guide',
    title: 'Text to Handwriting: What It Can and Cannot Do | LetitEdit',
    h1: 'Text to Handwriting: What It Can and Cannot Do',
    description:
      'Turn typed text into handwritten pages for notes, cards or assignments. Learn how the fonts, paper and PDF export work, and where the limits are.',
    date: '2026-11-27',
    category: 'Text & Writing Editing',
    tags: ['Handwriting', 'Fonts', 'PDF'],
    excerpt:
      'A realistic look at text-to-handwriting tools: open-licence fonts, multi-script layout, page rendering and the things a generated page cannot fake.',
    tool: {
      name: 'Text to Handwriting Converter',
      path: '/media-and-motion/text-to-handwriting/'
    },
    related: [
      { label: 'Count words in a PDF or Word document', path: '/blog/count-words-in-pdf/' },
      { label: 'Edit a PDF without printing it', path: '/blog/edit-pdf-without-printing/' },
      { label: 'What “runs in your browser” actually means', path: '/blog/what-runs-in-your-browser-means/' }
    ],
    blocks: [
      { p: `A text-to-handwriting converter turns typed words into a page that looks handwritten. People use it for study notes, greeting cards, prop documents, bullet journals and sometimes for assignments where handwriting is required. The output can look convincing at a glance, but it is still a generated image of text, not a person writing.` },
      { p: `The <a href="/media-and-motion/text-to-handwriting/">Text to Handwriting Converter</a> offers 122 open-licence handwriting fonts and 20 paper designs, detects left-to-right and right-to-left scripts, and exports a multi-page PDF that matches the preview. Everything is rendered on your device.` },
      { h: `What the tool actually produces` },
      { p: `The page is drawn on a canvas and embedded in the PDF as an image. It looks like the preview and prints at high resolution, but the letters are not selectable, searchable or editable in a PDF reader. If you need real text, keep the typed source or export a normal document instead.` },
      { table: {
        head: ['Use case', 'Good fit?', 'Why'],
        rows: [
          ['Study notes or a practice sheet', 'Yes', 'The page is meant to be read and printed, not searched'],
          ['A card or a prop', 'Yes', 'The visual style is the point'],
          ['A document that must be accessible', 'No', 'The text is an image and cannot be selected or read reliably by a screen reader'],
          ['An official form or signature', 'No', 'Generated handwriting is not a verified signature'],
          ['A long manuscript', 'Use with care', 'The tool stops before 60 pages and long jobs use more memory']
        ]
      } },
      { h: `Fonts, scripts and paper` },
      { ul: [
        `The catalogue uses Google Fonts families released under the SIL Open Font License or a compatible open licence.`,
        `Arabic, Urdu, Persian, Hebrew, Chinese, Japanese, Korean, Hindi, Bengali and Punjabi handwriting families are included.`,
        `The layout detects the writing direction. Right-to-left text is aligned accordingly, with a red margin where the design calls for one.`,
        `Punjabi in Gurmukhi is detected but still uses a labelled system fallback because no verified handwriting family is available.`,
        `You can upload a TTF, OTF, WOFF or WOFF2 font up to 30 MB. The file stays in the browser tab and is not saved after a reload.`,
        `Fonts are requested from Google Fonts only when you choose them; the document text is not sent with that request.`
      ] },
      { h: `A workflow that produces a clean page` },
      { ol: [
        `Paste the text or import a TXT, DOCX or text-based PDF up to 30 MB. A scanned PDF needs OCR first.`,
        `Choose a font that matches the language and the tone. A neat print hand suits notes; a loose cursive suits a card.`,
        `Set the paper, font size, spacing and margins. Preview the first page before exporting the whole document.`,
        `Check line breaks and hyphenation. A generated page can leave an awkward short line or push a heading onto its own page.`,
        `Export the PDF and open it at 100%. Confirm that the pages match the preview and that no text is clipped.`,
        `Keep the editable source text so you can change the font or fix a page without starting over.`
      ] },
      { h: `What still looks generated` },
      { p: `Real handwriting has variation, pressure changes and small inconsistencies. A font repeats the same letter shapes. At normal reading distance the result is convincing; under close inspection it is clearly a typeface. That is usually fine for a prop or a personal note, but it is not a substitute for handwriting in a setting where authenticity matters.` },
      { callout: `Do not use generated handwriting to misrepresent a signature, a medical note or an official document. The tool is for creative and personal use, not forgery.` },
      { h: `Accessibility and file size` },
      { p: `Because the PDF is image-based, it is larger than a text PDF and less accessible. If the document needs to be searchable, use a normal text export or add an accessible text version alongside it. For a long document, export in sections and check the file size before emailing it.` }
    ],
    faq: [
      { q: 'Is the exported handwriting real text?', a: 'No. It is drawn on a canvas and embedded in the PDF as page images. It prints clearly but cannot be selected or searched as text.' },
      { q: 'Are the fonts free to use?', a: 'The catalogue uses Google Fonts families released under the SIL Open Font License or a compatible open licence.' },
      { q: 'Does the tool upload my document?', a: 'No. Text and imported files are processed in the browser. Fonts are requested from Google Fonts when selected, but the document text is not sent.' },
      { q: 'Can I use my own handwriting font?', a: 'Yes. Upload a TTF, OTF, WOFF or WOFF2 file up to 30 MB. It stays in the browser tab and is not saved after a reload.' }
    ]
  },

  {
    slug: 'prepare-photos-for-online-application',
    title: 'How to Prepare Photos for an Online Application | LetitEdit',
    h1: 'How to Prepare Photos for an Online Application',
    description:
      'Get a photo ready for a visa, job, school or benefit application: correct size, file format, background and a file that survives the upload.',
    date: '2026-11-26',
    category: 'Face & Portrait Editing',
    tags: ['Applications', 'Photo preparation', 'Documents'],
    excerpt:
      'Most rejected uploads fail on a rule that was written on the form. This checklist covers size, format, background and the final verification step.',
    tool: {
      name: 'Passport Photo Maker',
      path: '/media-and-motion/passport-photo-maker/'
    },
    related: [
      { label: 'Passport photo sizes by country', path: '/blog/passport-photo-sizes-by-country/' },
      { label: 'Take a passport photo at home', path: '/blog/take-passport-photo-at-home/' },
      { label: 'Edit a PDF without printing it', path: '/blog/edit-pdf-without-printing/' }
    ],
    blocks: [
      { p: `An online application can reject a perfectly good photo for a reason that has nothing to do with how the person looks. The file may be the wrong pixel size, the head may be too small, the format may be wrong, or the background may be off-white instead of white. The form usually says what it wants; the mistake is skimming that instruction.` },
      { p: `This checklist is for the photo itself. The exact rules come from the authority handling your application, so confirm them before you submit. The tools linked here help you meet the technical requirements, not replace them.` },
      { h: `Read the four numbers` },
      { table: {
        head: ['Requirement', 'What to look for', 'Common mistake'],
        rows: [
          ['Frame size', 'Millimetres or pixels, e.g. 35 × 45 mm or 600 × 600 px', 'Using a different country’s size'],
          ['Head height', 'Chin to top of head, e.g. 25–35 mm', 'Measuring the whole photo instead'],
          ['File size', 'Maximum KB or MB, e.g. 100 KB or 2 MB', 'Submitting a full-resolution phone photo'],
          ['Format', 'JPEG, PNG or PDF, sometimes a specific extension', 'Renaming a file without changing its encoding']
        ]
      } },
      { h: `Start with a good source photo` },
      { ul: [
        `Use even, frontal light. A window works well; direct sun creates hard shadows.`,
        `Stand about 1.5–2 metres from the camera to avoid wide-angle distortion.`,
        `Use a plain, light background. Remove patterns, door frames and clutter.`,
        `Keep a neutral expression and look straight at the lens.`,
        `Do not use beauty filters or face reshaping. Many authorities reject visibly edited photos.`,
        `Keep the original, unedited file in case you need a different crop.`
      ] },
      { h: `Crop, resize, then compress` },
      { ol: [
        `Crop to the required aspect ratio. Use the <a href="/media-and-motion/passport-photo-maker/">Passport Photo Maker</a> for a standard passport or visa size; it detects the face and checks head height.`,
        `Resize to the required pixel dimensions. Do not upscale a tiny image and expect more detail.`,
        `Export a JPEG at the quality the form accepts. If the limit is tight, use the <a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a> to reduce the file size.`,
        `Reopen the downloaded file and check its dimensions and size in the file properties.`,
        `Upload the file to the form and inspect the preview before submitting.`,
        `Keep a copy of exactly what you uploaded.`
      ] },
      { h: `When the form asks for a PDF` },
      { p: `Some applications want the photo inside a PDF rather than as a separate image. Create the document with the photo at the correct physical size, then export a PDF. Avoid printing and scanning it again; that adds noise, skew and a second compression pass. If you need to correct a detail on an existing PDF, the <a href="/media-and-motion/pdf-editor/">PDF Editor</a> can cover and replace text, but it is not a redaction tool.` },
      { h: `The final check` },
      { ul: [
        `Open the file on the device you will use to upload it.`,
        `Check the dimensions, file size and format, not just the visual preview.`,
        `Look for a shadow behind the head or a background that is not evenly lit.`,
        `Confirm the head height against the official range.`,
        `Submit early enough to replace the file if the portal rejects it.`
      ] },
      { callout: `A file can be under the size limit and still fail. The frame, head height, background and expression are separate rules. Check each one before uploading.` }
    ],
    faq: [
      { q: 'Can I use a phone photo for an online application?', a: 'Often yes, if it is sharp, evenly lit, taken from a reasonable distance and cropped to the required size. Avoid selfies taken too close and heavy beauty filters.' },
      { q: 'Should I compress the photo before or after cropping?', a: 'Crop and resize first, then compress. Compressing before cropping throws away quality you may still need.' },
      { q: 'Why was my photo rejected when the file size was correct?', a: 'The frame, head height, background, expression or image quality may be wrong. Re-read every rule on the form, not just the size limit.' },
      { q: 'Can I edit the background?', a: 'Only if the authority allows a replaced background and the result still meets its colour and edge rules. A clean plain wall is safer.' }
    ]
  },

  {
    slug: 'what-runs-in-your-browser-means',
    title: 'What “Runs in Your Browser” Actually Means | LetitEdit',
    h1: 'What “Runs in Your Browser” Actually Means',
    description:
      'Browser-based tools can still use the network. Learn what local processing does and does not guarantee, and how to check a privacy claim before uploading.',
    date: '2026-11-25',
    category: 'Site notes',
    tags: ['Privacy', 'Browser tools', 'Security'],
    excerpt:
      '“No upload” is a useful claim, but it is not the same as “no network” or “no data collection”. Here is how to read the fine print without a security team.',
    tool: {
      name: 'Word Counter & Text Analyzer',
      path: '/media-and-motion/word-counter/'
    },
    related: [
      { label: 'Make a transparent PNG', path: '/blog/make-transparent-png/' },
      { label: 'Blur faces before sharing a photo', path: '/blog/blur-faces-before-sharing/' },
      { label: 'Edit a PDF without printing it', path: '/blog/edit-pdf-without-printing/' }
    ],
    blocks: [
      { p: `“Runs in your browser” sounds like a complete privacy promise. It is not. A browser tool can process a file locally and still load fonts from a CDN, send analytics events, fetch a model file, or call a third-party API for one feature. The useful question is not whether a tool is “online” or “offline”; it is what leaves the device and when.` },
      { h: `Local processing, explained` },
      { p: `Modern browsers can decode images, play audio, edit video frames, read PDFs and run neural networks without sending the file to a server. JavaScript and WebAssembly do the work inside the tab. When a tool says a file is processed locally, that usually means the file’s bytes are not transmitted to the site’s server.` },
      { p: `That is a meaningful benefit: fewer copies of your file exist, and the tool can work without an account. It does not automatically mean the page makes no network requests. The page itself, its scripts, stylesheets, fonts and any machine-learning model still have to load from somewhere.` },
      { h: `Four different claims` },
      { table: {
        head: ['Claim', 'What it usually means', 'What to check'],
        rows: [
          ['No upload', 'The file bytes stay in the tab', 'Does a specific feature say it uploads?'],
          ['No account', 'You can use it without signing in', 'Are cookies or analytics still loaded?'],
          ['Local processing', 'The edit happens on your device', 'Are fonts, models or telemetry fetched?'],
          ['Private by design', 'A broad design goal', 'Read the privacy policy and the feature notes']
        ]
      } },
      { h: `How to check a tool before using it` },
      { ol: [
        `Read the sentence next to the file picker. It should say what happens to the file, not just “secure”.`,
        `Look for a specific exception. A background remover may upload an image for one AI feature while the rest of the editor stays local.`,
        `Open the browser’s developer tools and watch the Network panel while you add a small test file. You do not need to be a developer to see a request appear.`,
        `Check whether the site loads fonts, analytics or a model from another domain. Those requests are not the same as uploading your file, but they are still network activity.`,
        `Read the privacy policy for retention, cookies and third-party processors.`,
        `For a sensitive document, disconnect from the network after the page has loaded and see whether the core feature still works.`
      ] },
      { p: `The network test is not perfect. Some tools cache a model after the first load, and some features legitimately need a connection. Use it as one piece of evidence, not a guarantee.` },
      { h: `What LetitEdit does` },
      { p: `Most LetitEdit tools process files in the browser. The AI Background Remover is the documented exception: it sends one image to Cloudflare Images only after you consent. The Text to Handwriting Converter fetches Google Fonts when you choose a font, but the document text is not sent with that request. The PDF Editor, Word Counter, image compressor, video tools and audio tools read and write files locally.` },
      { p: `The site loads Google Tag Manager after the first interaction or a long fallback timer. That is analytics, not file processing. If you need a completely offline session, block third-party scripts or use the browser’s offline mode after the page loads.` },
      { callout: `A privacy claim should name the exception. “Everything is local” is less useful than “this feature uploads one image after consent, and the rest stays in the tab”.` },
      { h: `A practical rule` },
      { p: `Match the tool to the sensitivity of the file. A meme, a screenshot or a public photo can go through almost anything. An ID card, a medical record, a signed contract or a photo of a child deserves a local tool, a trusted device and a check of the exact feature you are about to use.` }
    ],
    faq: [
      { q: 'Does “runs in your browser” mean nothing is uploaded?', a: 'Usually the file is processed locally, but the page may still load fonts, analytics or models over the network. Check the specific feature and the privacy policy.' },
      { q: 'Can I use a browser tool offline?', a: 'Sometimes. Load the page first, then disconnect and test the feature. A tool that needs a font or model from a CDN may not work fully offline.' },
      { q: 'Which LetitEdit tool uploads a file?', a: 'The AI Background Remover sends one image to Cloudflare Images only after you consent. Other tools process files in the browser, with documented exceptions such as Google Fonts requests for handwriting fonts.' },
      { q: 'Is local processing more secure?', a: 'It reduces the number of copies of your file and removes the need to trust a server with the content. It does not protect against a compromised device, a malicious browser extension or a phishing page.' }
    ]
  }
];

module.exports = posts;
