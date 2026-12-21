'use strict';

/* Content for the six Group 2 PDF toolkit pages.
 * Rendered by scripts/build-pdf-tools.js into media-and-motion/<slug>/.
 * Exact-job targeting, honest limits, no invented search volumes. */

const tools = [
  {
    slug: 'pdf-merger',
    name: 'PDF Merger',
    icon: '🗂️',
    title: 'Merge PDF Files Online Free — No Upload | LetitEdit',
    meta: 'Merge PDF files into one document in your browser. Reorder files, keep selectable text, no upload, no account and no page limit tricks.',
    h1: 'Merge PDF files online, without uploading them',
    lede: 'Combine invoices, chapters, scans or application documents into a single PDF. Add your files, set the order with the arrow buttons, and download one merged document. Pages are copied exactly — text stays selectable and nothing leaves your device.',
    points: ['Reorder before merging', 'Selectable text kept', 'Up to 50 files', 'No upload, no account'],
    keywords: ['merge pdf', 'merge pdf online', 'combine pdf files', 'pdf merger', 'merge pdf free', 'join pdf files', 'merge pdf without uploading'],
    description: 'Merge multiple PDF files into one document in your browser. Reorder files, keep selectable text and download the combined PDF. No upload and no account.',
    steps: [
      ['1. Add your PDFs', 'Choose up to 50 PDF files, or drop them onto the page. Each file shows its page count and size so you can check you picked the right documents.'],
      ['2. Set the order', 'Use the up and down buttons — easy on a phone — or drag rows on desktop. Pages appear in the merged file in exactly this order.'],
      ['3. Merge and download', 'The merged PDF is built locally with pdf-lib. Original pages are copied, not photographed, so text, links and quality are preserved.']
    ],
    features: [
      ['Pages copied, not rasterized', 'Merging copies the original page objects. Selectable text stays selectable, scanned pages stay sharp, and file size stays close to the sum of the inputs.'],
      ['Order you control', 'Application forms often need a cover letter first and certificates after. Reordering is one tap per file, with page counts visible before you commit.'],
      ['Private by design', 'Files are read and written in this browser tab. There is no upload step, no server queue and no copy kept anywhere.'],
      ['Honest limits', 'Up to 50 files, 100 MB per file and 500 pages total. Password-protected PDFs must be unlocked by their owner first — this tool cannot remove passwords.'],
      ['Works on mobile', 'Large touch targets, stacking file rows and a single clear Merge button. Large merges are limited by your phone memory, and the tool says so before failing.'],
      ['Free, no watermark', 'No account, no trial, no watermark and no “2 files per hour” limit. The merged PDF is yours.']
    ],
    faq: [
      ['Is merging PDFs here really free?', 'Yes. There is no account, watermark or per-day limit. The only limits are technical ones that protect your browser: 50 files, 100 MB each, 500 pages total.'],
      ['Are my PDFs uploaded?', 'No. Files are read and merged entirely in this browser tab using pdf-lib. Closing the tab discards everything.'],
      ['Will text stay selectable after merging?', 'Yes. Pages are copied as PDF page objects, not converted to images, so text, fonts and links are preserved.'],
      ['Can I merge password-protected PDFs?', 'Not directly. Unlock each file in a PDF reader with its password first, then merge the unlocked copies. This tool does not remove passwords.'],
      ['What order will the pages be in?', 'Exactly the order of the file list, top to bottom, and each file keeps its internal page order. Reorder with the arrow buttons before merging.'],
      ['Why did a file fail to open?', 'It may be corrupt, encrypted, larger than 100 MB, or not a real PDF. The error message says which. Opening it in a PDF reader and saving a fresh copy usually fixes corrupt files.']
    ]
  },
  {
    slug: 'pdf-splitter',
    name: 'PDF Splitter',
    icon: '✂️',
    title: 'Split PDF Online Free — Extract Pages, No Upload | LetitEdit',
    meta: 'Split a PDF by page ranges or into single pages in your browser. Extract pages like 1-3, 5 into a new PDF. No upload, no account.',
    h1: 'Split a PDF and extract the pages you need',
    lede: 'Pull one chapter out of a manual, separate signed pages from a contract, or break a document into single-page PDFs. Enter ranges like 1-3, 5, 8- and download the result — locally, with text intact.',
    points: ['Ranges like 1-3, 5', 'Single-page ZIP mode', 'Page thumbnails', 'No upload, no account'],
    keywords: ['split pdf', 'split pdf online', 'extract pdf pages', 'pdf splitter', 'split pdf free', 'separate pdf pages'],
    description: 'Split a PDF by page ranges, extract selected pages into one PDF, or save every page as its own PDF in a ZIP. Runs locally in your browser with no upload.',
    steps: [
      ['1. Open your PDF', 'Choose a PDF up to 100 MB. Page thumbnails appear so you can see exactly which pages you are keeping.'],
      ['2. Choose how to split', 'Extract selected pages into one PDF, save each range as its own PDF, or split every page into separate files bundled as a ZIP.'],
      ['3. Enter pages and download', 'Type ranges like 1-3, 5, 8- . Invalid entries are explained in plain language instead of failing silently.']
    ],
    features: [
      ['Three split modes', 'One extracted PDF for “just these pages”, one PDF per range for chapters, or one PDF per page for archiving and form uploads.'],
      ['Ranges validated as you type', 'Page 0, reversed ranges and pages beyond the end of the document produce clear messages naming the problem entry.'],
      ['Thumbnails before you commit', 'See the first 100 pages as thumbnails so “page 5” is a page you have actually looked at, not a guess.'],
      ['Text stays selectable', 'Split pages are copied as PDF objects. Nothing is rasterized, so search and copy keep working in the output.'],
      ['Private by design', 'The document is read and written in this tab. No upload, no account, no copy kept.'],
      ['Honest limits', 'Up to 100 MB and 500 pages; single-page mode supports 200 pages at a time. Encrypted PDFs must be unlocked by their owner first.']
    ],
    faq: [
      ['How do I extract pages 2 to 5?', 'Choose “Extract pages into one PDF”, type 2-5, and split. Add more entries with commas, for example 2-5, 9, 12- to also keep page 9 and everything from page 12 onward.'],
      ['Can I split a PDF into single pages?', 'Yes. Choose “Every page as its own PDF” and you will get a ZIP with one PDF per page, named in order. This mode supports up to 200 pages at a time.'],
      ['Are my files uploaded?', 'No. Splitting happens entirely in your browser. The PDF never leaves your device.'],
      ['Will the split PDFs keep selectable text?', 'Yes. Pages are copied, not photographed, so text and quality are preserved exactly.'],
      ['Can I split a password-protected PDF?', 'Not directly. Unlock it in a PDF reader with its password first, then split the unlocked copy.'],
      ['What if I type a wrong range?', 'The tool names the entry that is wrong — for example a page beyond the end of the document — and does not produce a broken file. Fix the entry and split again.']
    ]
  },
  {
    slug: 'pdf-compressor',
    name: 'PDF Compressor',
    icon: '🗜️',
    title: 'Compress PDF to 100KB, 200KB or 1MB Online Free | LetitEdit',
    meta: 'Compress a PDF to a target size like 100KB, 200KB or 1MB in your browser. Keeps text when possible and labels image rebuilds honestly. No upload.',
    h1: 'Compress a PDF to an exact target size',
    lede: 'A form rejects your PDF at 2 MB and wants 200 KB. Pick the target, and this tool first re-saves efficiently to keep selectable text — and only rebuilds pages as compressed images if the target truly requires it, saying so clearly.',
    points: ['100KB / 200KB / 500KB / 1MB presets', 'Keeps text when possible', 'Honest method label', 'No upload, no account'],
    keywords: ['compress pdf', 'compress pdf to 100kb', 'compress pdf to 200kb', 'reduce pdf size', 'pdf compressor', 'compress pdf online free', 'shrink pdf for upload'],
    description: 'Compress a PDF to a target size such as 100KB, 200KB, 500KB or 1MB in your browser. Efficient re-save keeps selectable text; image rebuilds are clearly labelled. No upload.',
    steps: [
      ['1. Open your PDF', 'Choose a PDF up to 100 MB. You will see its current size before choosing a target.'],
      ['2. Pick a target size', 'Use a preset — 100 KB, 200 KB, 500 KB, 1 MB — or type the exact limit your form or email allows.'],
      ['3. Compress and check', 'The result shows before and after sizes, whether the target was met, and exactly which method was used.']
    ],
    features: [
      ['Target-first, not quality-guessing', 'Most compressors ask for “high/medium/low” and hope. Here you state the limit you must fit and the tool works backwards from it.'],
      ['Text kept whenever possible', 'The first tier re-saves the PDF efficiently with object streams. Fonts, vectors and selectable text survive untouched.'],
      ['Image rebuild, clearly labelled', 'If the target is below what text-keeping allows, pages can be rebuilt as compressed images. The result panel states this in plain words — it is never called lossless.'],
      ['Before/after proof', 'Original size, final size, target and method are shown together. If the target could not be reached, the tool says so instead of pretending.'],
      ['Private by design', 'Compression runs in this browser tab with pdf-lib and PDF.js. Sensitive documents are never uploaded.'],
      ['Honest limits', 'Up to 100 MB; image rebuild supports 200 pages. Some PDFs are already optimal and cannot shrink without losing the text layer.']
    ],
    faq: [
      ['Can you compress my PDF to exactly 100 KB?', 'The tool aims at or under your target. Whether 100 KB is reachable depends on the document: a few text pages usually fit with text kept; a 40-page scan may need the image rebuild and still miss. The result always reports the real final size.'],
      ['Will my text stay selectable?', 'In Auto and Keep-text modes, yes — unless Auto has to fall back to rebuilding pages as images, which the result panel labels clearly. Choose “Keep text” to forbid rasterizing entirely.'],
      ['Why is my compressed PDF barely smaller?', 'It was probably already saved efficiently, or it is mostly compressed images. The tool compares outputs and offers the smaller one; if nothing helps, it says so.'],
      ['Are my PDFs uploaded?', 'No. All compression happens locally in your browser.'],
      ['What target should I pick for email or forms?', 'Use the limit stated by the form or mailbox. Common ones are 100 KB, 200 KB, 500 KB and 1 MB, which is why those presets exist. 1 KB here means 1,000 bytes, so results also fit 1,024-byte counting.'],
      ['Can I compress a password-protected PDF?', 'Not directly. Unlock it in a PDF reader with its password first, then compress the unlocked copy.']
    ]
  },
  {
    slug: 'jpg-to-pdf',
    name: 'JPG to PDF Converter',
    icon: '🖼️',
    title: 'JPG to PDF Converter Online Free — No Upload | LetitEdit',
    meta: 'Convert JPG, PNG and WebP images to a PDF in your browser. Reorder images, choose A4, Letter or fit-image pages, set margins. No upload, no account.',
    h1: 'Convert JPG images to a PDF',
    lede: 'Turn photos of documents, receipts, homework or ID pages into one tidy PDF. Add JPG, PNG or WebP images, set the page order, choose A4, Letter or borderless fit-image pages, and download.',
    points: ['JPG, PNG and WebP', 'A4 / Letter / fit-image', 'Reorder pages', 'No upload, no account'],
    keywords: ['jpg to pdf', 'jpg to pdf converter', 'image to pdf', 'convert jpg to pdf', 'png to pdf', 'photos to pdf'],
    description: 'Convert JPG, PNG and WebP images into a PDF in your browser. Reorder images, choose A4, Letter or fit-image page size, orientation and margins. No upload.',
    steps: [
      ['1. Add your images', 'Choose up to 100 JPG, PNG or WebP images. Thumbnails and dimensions confirm you picked the right files.'],
      ['2. Order and page setup', 'Reorder with arrow buttons, then choose A4, US Letter or fit-image pages, orientation and margin. One image becomes one page.'],
      ['3. Create and download', 'The PDF is built locally. JPG and PNG data is embedded without re-encoding, so quality does not drop.']
    ],
    features: [
      ['No quality loss for JPG/PNG', 'Images are embedded as-is rather than re-encoded. A sharp document photo stays sharp in the PDF.'],
      ['Page size that matches the job', 'A4 for most of the world, US Letter where required, or fit-image for borderless pages that match each photo exactly.'],
      ['Auto orientation', 'Landscape photos get landscape pages automatically, or force portrait/landscape for a uniform document.'],
      ['Margins under control', 'None, small, normal or large margins, with each image centred and never stretched out of proportion.'],
      ['Private by design', 'ID photos and document scans are converted in this tab. Nothing is uploaded to a server.'],
      ['Honest limits', 'Up to 100 images, 50 MB each. WebP images are converted to JPG first because PDF cannot embed WebP directly.']
    ],
    faq: [
      ['Can I put several images in one PDF?', 'Yes — add up to 100 images and each becomes one page, in the order you set with the arrow buttons.'],
      ['Will the PDF be A4?', 'If you choose A4, yes. You can also choose US Letter, or fit-image pages with no white border. Orientation can be automatic per image.'],
      ['Does converting reduce image quality?', 'JPG and PNG files are embedded without re-encoding, so no. WebP files are converted to high-quality JPG first, which can change the data slightly.'],
      ['Are my images uploaded?', 'No. Conversion happens entirely in your browser, which matters for ID and document photos.'],
      ['Can I convert PNG and WebP too?', 'Yes. JPG, PNG and WebP are accepted. HEIC photos from iPhones should be exported as JPG first.'],
      ['Why is my PDF file large?', 'It contains your original images at full quality. To shrink it afterwards, run it through the PDF Compressor with a target size.']
    ]
  },
  {
    slug: 'pdf-to-jpg',
    name: 'PDF to JPG Converter',
    icon: '📸',
    title: 'PDF to JPG Converter Online Free — No Upload | LetitEdit',
    meta: 'Convert PDF pages to JPG or PNG images in your browser. Pick pages, resolution up to 300 DPI and quality; multiple pages download as a ZIP. No upload.',
    h1: 'Convert PDF pages to JPG images',
    lede: 'Need a page as an image for a form, a slide or a message? Render any pages of a PDF to JPG or PNG at up to 300 DPI, locally in your browser, and download one image or a ZIP of them all.',
    points: ['JPG or PNG', '72–300 DPI', 'Page ranges', 'No upload, no account'],
    keywords: ['pdf to jpg', 'pdf to jpg converter', 'convert pdf to image', 'pdf to png', 'pdf pages to images'],
    description: 'Convert PDF pages to JPG or PNG images in your browser. Choose pages, resolution from 72 to 300 DPI and JPG quality; multiple pages download as a ZIP. No upload.',
    steps: [
      ['1. Open your PDF', 'Choose a PDF up to 100 MB. Thumbnails show every page so you can pick the right ones.'],
      ['2. Choose pages and quality', 'Leave pages empty for all, or enter ranges like 1-3, 5. Pick JPG for smaller files or PNG for sharper text, and a resolution.'],
      ['3. Convert and download', 'Pages are rendered locally with PDF.js. One page downloads as an image; several download as a ZIP.']
    ],
    features: [
      ['Real rendering, not screenshots', 'Pages are rendered by PDF.js at the resolution you choose, so text and lines stay crisp at 200–300 DPI.'],
      ['JPG or PNG, your choice', 'JPG for photos and small uploads, flattened on white. PNG when text sharpness matters more than file size.'],
      ['Only the pages you need', 'Range input like 1-3, 5 avoids converting a 200-page manual when you need one diagram.'],
      ['ZIP for batches', 'Multiple pages arrive as one ZIP with ordered file names, ready to share or archive.'],
      ['Private by design', 'Rendering happens in this tab. Confidential PDFs are never uploaded.'],
      ['Honest limits', 'Up to 100 MB and 200 pages per conversion. 300 DPI images are large and slower on phones — 150 DPI suits most documents.']
    ],
    faq: [
      ['What resolution should I choose?', '150 DPI suits documents and forms, 200–300 DPI suits print, and 72 DPI is enough for quick screen sharing. Higher DPI means larger files and slower rendering.'],
      ['JPG or PNG?', 'JPG is much smaller and fine for photos and scans. PNG keeps text edges sharper, which helps for diagrams and small print.'],
      ['Can I convert only some pages?', 'Yes. Enter ranges like 1-3, 5, or leave the field empty to convert every page.'],
      ['Are my PDFs uploaded?', 'No. Pages are rendered locally in your browser with PDF.js.'],
      ['Why do I get a ZIP file?', 'When you convert more than one page, the images are bundled into a single ZIP so you download once. A single page downloads as a plain image.'],
      ['Can I convert a password-protected PDF?', 'Not directly. Unlock it in a PDF reader with its password first, then convert the unlocked copy.']
    ]
  },
  {
    slug: 'pdf-organizer',
    name: 'PDF Organizer',
    icon: '🧩',
    title: 'Organize PDF Pages Online Free — Reorder, Rotate, Delete | LetitEdit',
    meta: 'Reorder, rotate and delete PDF pages in your browser with page thumbnails. Touch-friendly controls, selectable text kept, no upload and no account.',
    h1: 'Organize PDF pages: reorder, rotate, delete',
    lede: 'Fix a scan that came out backwards, rotate sideways pages upright, and remove blank or duplicate pages before you send the document. Thumbnails show every page; the original file is never changed.',
    points: ['Page thumbnails', 'Reorder, rotate, delete', 'Text stays selectable', 'No upload, no account'],
    keywords: ['organize pdf', 'reorder pdf pages', 'rotate pdf pages', 'delete pdf pages', 'arrange pdf pages online'],
    description: 'Reorder, rotate and delete PDF pages in your browser with thumbnails and touch-friendly controls. Download a reorganized PDF with selectable text kept. No upload.',
    steps: [
      ['1. Open your PDF', 'Choose a PDF up to 100 MB. Every page appears as a thumbnail card in its current order.'],
      ['2. Arrange the pages', 'Move pages earlier or later with arrow buttons (or drag on desktop), rotate sideways pages, and delete blanks. Deleted pages can be restored.'],
      ['3. Download the result', 'The reorganized PDF is built locally. Pages are copied, so text stays selectable and quality is unchanged.']
    ],
    features: [
      ['See every page', 'Thumbnails for the first 100 pages make wrong order and blank pages obvious before you download anything.'],
      ['Touch-first controls', 'Large arrow, rotate and delete buttons work comfortably on phones; drag-and-drop is available on desktop too.'],
      ['Rotate properly', 'Rotation is written into the PDF page itself, so every viewer and printer shows the page upright.'],
      ['Delete with undo', 'Deleted pages stay visible, marked, until you download — restore any of them with one tap. Reset restores the original order.'],
      ['Text stays selectable', 'Pages are copied as PDF objects, never photographed, so search and copy keep working.'],
      ['Private by design', 'Organizing happens in this browser tab. No upload, no account, original file untouched.']
    ],
    faq: [
      ['Can I reorder pages on my phone?', 'Yes. Each page card has large up and down buttons designed for touch. Drag-and-drop also works with a mouse.'],
      ['Does rotating change the page permanently?', 'In the downloaded copy, yes — rotation is stored in the PDF so all viewers agree. Your original file is never modified.'],
      ['What if I delete the wrong page?', 'Deleted pages remain visible and marked until download. Tap Restore to bring one back, or Reset order to start over.'],
      ['Are my PDFs uploaded?', 'No. Everything runs locally in your browser.'],
      ['Will text stay selectable?', 'Yes. Pages are copied exactly; only order, rotation and deletions change.'],
      ['Can I organize a password-protected PDF?', 'Not directly. Unlock it in a PDF reader with its password first, then organize the unlocked copy.']
    ]
  }
];

module.exports = { tools };
