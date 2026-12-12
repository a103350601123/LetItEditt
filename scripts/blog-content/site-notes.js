'use strict';

/* Original LetitEdit site notes. The first entry is the original launch post,
 * updated so it describes the site as it is now instead of claiming the tool
 * library is still removed. */

const posts = [
  {
    slug: 'a-smaller-category-first-letitedit',
    title: 'A Smaller, Category-First LetitEdit — and What Came Next | LetitEdit',
    h1: 'A Smaller, Category-First LetitEdit — and What Came Next',
    description:
      'Why the old tool library was removed, how the site was rebuilt around categories, and where the live browser tools and guides stand now.',
    date: '2026-11-21',
    updated: '2026-12-12',
    category: 'Site notes',
    tags: ['Site update', 'Product', 'Transparency'],
    excerpt:
      'An updated launch note: the site was rebuilt category-first, the unfinished tools were removed, and a smaller set of tested tools and original guides has since returned.',
    tool: {
      name: 'Image Size Compressor',
      path: '/media-and-motion/image-size-compressor/'
    },
    related: [
      { label: 'What “runs in your browser” actually means', path: '/blog/what-runs-in-your-browser-means/' },
      { label: 'Edit a PDF without printing it', path: '/blog/edit-pdf-without-printing/' },
      { label: 'Compress images without losing quality', path: '/blog/compress-images-without-losing-quality/' }
    ],
    blocks: [
      { p: `This post was first published when LetitEdit was reduced to a content site. At the time, the previous tool library had been removed and the category pages were the main way to explore the site. That is no longer the whole picture, so the article has been updated rather than left to mislead anyone who finds it in search.` },
      { h: `What changed in November` },
      { p: `The earlier tool library included pages that were incomplete, inconsistent or no longer maintained. Keeping them online made the site harder to understand and harder to trust. The tool pages, runtimes and generated data were removed, and the site was rebuilt around clear categories.` },
      { p: `The removal was deliberate. A smaller site with accurate pages is more useful than a large site where half the buttons lead to unfinished work.` },
      { h: `Why categories came first` },
      { p: `A category page can explain what a tool is for, what belongs in that part of the library and which related tasks exist. That structure makes it easier to add a tool only when it is ready, instead of inventing a page for every idea. It also gives readers a place to browse when the exact tool they need is not live yet.` },
      { p: `The category directory now covers images, video, audio, faces, documents, design, code, data and more. Some categories still contain no live tool. Those pages remain available for navigation but are marked noindex so search engines do not treat a roadmap as a finished product.` },
      { h: `What came back` },
      { p: `A smaller set of tools has since returned. Each live tool has a working workspace, documented formats and limits, and a privacy note that says what happens to the file. The current library includes image compression and editing, background removal, passport photos, face blur, video trimming and compression, audio trimming and merging, PDF editing, word counting and text-to-handwriting.` },
      { ul: [
        `The <a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a> reduces JPG, PNG and WebP files without uploading them.`,
        `The <a href="/media-and-motion/video-trimmer/">Video Trimmer</a> and <a href="/media-and-motion/video-compressor/">Video Compressor</a> process video in the browser.`,
        `The <a href="/media-and-motion/pdf-editor/">PDF Editor</a> covers and replaces text and exports a flattened, reopen-verified PDF.`,
        `The <a href="/media-and-motion/text-to-handwriting/">Text to Handwriting Converter</a> renders multi-script handwriting pages and exports a PDF.`
      ] },
      { h: `How the pages are checked` },
      { p: `A live tool is not published just because the interface looks finished. The page must state its real formats and limits, the processing behaviour must match the privacy note, and the export must be tested. Some tools use automated browser tests; others are checked with representative files and a visual inspection of the output.` },
      { p: `That does not make every tool perfect. Browser codec support varies, large files can exhaust memory, and a scanned PDF has no text layer to edit. The pages try to say so before you spend time on a file that cannot work.` },
      { h: `What readers can do now` },
      { p: `Use the <a href="/categories/">category directory</a> to find a live tool, the <a href="/how-to/">how-to guides</a> for a specific task, or the <a href="/blog/">blog</a> for the longer explanation behind a format or workflow. If a page is wrong or a tool fails on a file it claims to support, the <a href="/contact/">contact page</a> is the right place to report it.` },
      { callout: `This article was updated on 2026-12-12. The original launch note described a content-only site; that was accurate then, but it is not an accurate description of the site today.` }
    ],
    faq: [
      { q: 'Were all the old tools deleted?', a: 'The previous tool library was removed. A smaller set of tested tools has since returned, and each live tool is listed in the category directory.' },
      { q: 'Why are some category pages not indexed?', a: 'A category without a live tool is useful for navigation but is not a finished product page. Those pages use noindex,follow so search engines can still follow links without treating the category as substantive.' },
      { q: 'How can I report a problem?', a: 'Use the contact page and include the tool, the file type, the browser and what happened. Do not send a sensitive file unless it is necessary to reproduce the issue.' }
    ]
  }
];

module.exports = posts;
