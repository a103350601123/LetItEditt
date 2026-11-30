# LetitEdit site-wide upgrade — final report

Date: 2026-11-30  
Site: https://letitedit.com/  
Repository: `C:\Users\Ismail\Documents\GitHub\LetItEditt`  
Rollback tag: `pre-upgrade-2026-11-29` → `242fb4f`

## 1. Executive summary

The upgrade is implemented and verified. The public site now has:

- 14 working browser tools, each on its own canonical URL, with unique metadata and structured data.
- 28 category pages plus a category directory. Three categories contain live tools; the other 25 use honest, unique “planned” content instead of pretending to have tools.
- A consistent white/blue SaaS presentation on content, category and tool pages, while the dark video-editor workspace and the specialised editor identities are preserved.
- A standardised four-column footer on every page: Explore, Popular tools, Company, and the legal/contact links.
- A Cloudflare-only Background Remover. The browser no longer downloads an ONNX model or runs local inference; every image is sent to the existing Cloudflare Images Worker only after explicit per-upload consent.
- Deferred Google Tag Manager, a single `<main>` landmark per page, accessible names for search controls, valid ARIA roles on canvases, AA text contrast and underlined in-article links.
- 52 sitemap pages that return 200 with a matching canonical, one H1, one main landmark, a unique title, a non-empty description of 160 characters or fewer, and the deferred GTM loader.

The final live audit (2026-11-30) crawled all 52 sitemap URLs and all 53 unique internal link destinations:

| Check | Result |
| --- | --- |
| Sitemap pages returning 200 | 52 / 52 |
| Canonical URL equals the sitemap URL | 52 / 52 |
| Exactly one `<h1>` and one `<main>` | 52 / 52 |
| Unique `<title>` | 52 / 52 |
| Non-empty meta description ≤ 160 characters | 52 / 52 |
| Deferred GTM loader present | 52 / 52 |
| Broken internal links | 0 (one Cloudflare email-obfuscation endpoint is injected at the edge and is not a site page) |
| Invalid JSON-LD blocks | 0 of 45 |
| Indexable orphan pages | 0 |

Performance improved materially on the pages the brief prioritised. Across six live mobile runs the homepage scored **74–99 with a median of 88** (the first three-run sample median was 97) versus **74 before the upgrade**; accessibility, best practices and SEO are **100/100/100**. LCP is 1.1–1.6 s and CLS is 0; the remaining variance is a cold-start Google Tag Manager long task. Desktop is **99–100**. Content and category pages are **95–100** mobile and **98–100** desktop. The tool pages are **92–98** except the deliberately heavy Video Editor, whose median is **70**.

The one material unresolved item is a Cloudflare account-level cleanup: the obsolete 98 MB model is still publicly downloadable from `models.letitedit.com`, and old asset paths remain in the edge cache until their seven-day TTL expires. The current site never references either, and both return 404 when the cache is bypassed. Deleting the R2 object and purging the zone cache require Cloudflare credentials that are not present in this environment.

## 2. Scope and method

- Source audit of 53 public HTML files (52 indexable pages plus `404.html`).
- Live crawl of all 52 sitemap URLs and every unique internal link path on 2026-11-30.
- Playwright browser tests, Vitest unit tests, production Lighthouse runs and a build-output inspection.
- No URL, canonical URL, working tool, analytics tag, or editor interface was replaced.
- No paid service, paid API or paid overage was introduced.
- URLs and canonicals were kept; the only removed files are the obsolete local background-removal model and runtime.

Limitations are stated where they apply: no Google Search Console, Bing Webmaster Tools, CrUX, PageSpeed Insights API, Keyword Planner or other licensed keyword database was available. Keyword volumes, difficulty, traffic and field Core Web Vitals are therefore **not claimed**.

## 3. Page and tool inventory

### 3.1 Totals

| Type | Count | Notes |
| --- | --- | --- |
| Public HTML pages | 53 | Includes `404.html`, which is correctly excluded from the sitemap |
| Indexable pages in `sitemap.xml` | 52 | All live and verified |
| Live tools | 14 | All tested |
| Category pages | 29 | 28 categories plus `/categories/` |
| Populated categories | 3 | Image & Photo Editing, Video Editing, Audio & Music Editing |
| Planned categories | 25 | Unique “planned” copy, no invented tools |
| Supporting pages | 9 | Home, news, blog, blog post, FAQ, about, contact, privacy, terms |
| JSON-LD blocks | 45 | All parse; 0 invalid |
| Search-index tools | 14 | No stale tools |
| `llms.txt` URLs | 52 | All resolve |

### 3.2 Live tools

| Tool | URL | Category | Primary function | SEO / accessibility state |
| --- | --- | --- | --- | --- |
| Image & Photo Editor | `/media-and-motion/image-photo-editor/` | Image & Photo Editing | Crop, resize, rotate, colour adjust, text, shapes, layers, export | Unique metadata, 1 H1, canonical, JSON-LD, 1 main; live post-deploy a11y 100, SEO 100 |
| Image Size Compressor | `/media-and-motion/image-size-compressor/` | Image & Photo Editing | Compress JPG/PNG/WebP, keep dimensions/transparency | Contrast fixed; a11y 100, SEO 100 locally |
| AI Background Remover | `/media-and-motion/background-remover/` | Image & Photo Editing | Cloudflare foreground segmentation, matte/refine, transparent PNG | Cloudflare-only copy, consent dialog, 18 E2E tests |
| Video Editor | `/media-and-motion/video-editor/` | Video Editing | Trim, text, music, filters, motion, MP4/WebM export | Dark workspace preserved; performance limitation documented in §8 |
| Video Trimmer | `/media-and-motion/video-trimmer/` | Video Editing | Exact start/end trim, MP4/WebM | Crawlable download link fixed; SEO 100 locally |
| Video Merger | `/media-and-motion/video-merger/` | Video Editing | Reorder and join clips | Contrast and crawlable link fixed; 100/100/100 locally |
| Video Cropper | `/media-and-motion/video-cropper/` | Video Editing | Custom crop and social aspect ratios | Download link fixed; full export test passes |
| Video Resizer | `/media-and-motion/video-resizer/` | Video Editing | 4K/1440p/1080p/720p/480p/custom, fit or fill | Metadata verified live |
| Video Compressor | `/media-and-motion/video-compressor/` | Video Editing | Presets or target size, MP4/WebM/MOV/M4V/MKV | Metadata verified live |
| Video Converter | `/media-and-motion/video-converter/` | Video Editing | MP4/WebM/MOV/MKV, MP3 extraction | Metadata verified live |
| Audio Trimmer | `/media-and-motion/audio-trimmer/` | Audio & Music Editing | Waveform trimming, WAV/MP3 | Download link fixed; export tests pass |
| Audio Merger | `/media-and-motion/audio-merger/` | Audio & Music Editing | Join tracks, order, gaps/crossfades, WAV/MP3 | Download link fixed; export tests pass |
| Audio Converter | `/media-and-motion/audio-converter/` | Audio & Music Editing | MP3/WAV/FLAC/M4A/AAC/OGG/Opus/AIFF, batch | Metadata verified live |
| Screen Recorder | `/media-and-motion/screen-recorder/` | Video Editing | Screen/tab/window, mic/system audio, webcam overlay | Crawlable link fixed; SEO 100 locally |

Every tool page has a unique title, description, canonical, one H1, intro, instructions, supported formats, limitations, FAQ, internal links, Open Graph tags and valid structured data. No duplicate thin tool page was added.

### 3.3 Categories

All 28 categories have a dedicated page, with an intro, an “About” section, four “What this category will cover” bullets, “How tools here will work”, an honest tool-status block, and links to the closest live tools. The 25 categories without published tools do not claim any tool exists; they label the status as planned.

The three populated categories link directly to their real tools and to related live tools. The category directory lists all 28 and the popular live tools.

### 3.4 Supporting pages

`/`, `/news/`, `/blog/`, `/blog/a-smaller-category-first-letitedit/`, `/faq/`, `/about/`, `/contact/`, `/privacy-policy/`, `/terms-of-service/`.

All are indexable, canonical, unique and linked from the header and/or footer. The blog post is the only page with a single inbound link (from `/blog/`); it is not orphaned.

## 4. Keyword research

### 4.1 Method and sources

- **Observed query suggestions:** Google Autocomplete (`suggestqueries.google.com/complete/search?client=firefox`, English), queried on 2026-11-30 for one head term and one question term per tool. These are real suggestion strings, not volume estimates.
- **On-page evidence:** current live tool titles, descriptions, headings and supported formats.
- **Unavailable data:** Google Search Console, Bing Webmaster Tools, Google Keyword Planner, Ahrefs/SEMrush and CrUX were not accessible. No search volume, keyword difficulty, CPC, traffic, ranking or trend index is stated anywhere in this report.
- **Trend verification links:** `https://trends.google.com/trends/explore?q=<term>` is the correct source to confirm any trend claim. It was not queried with licensed data, so trend direction is marked “not measured”.
- **Guidance used:** Google Search Essentials (helpful, people-first content; unique titles and descriptions) and web.dev Core Web Vitals thresholds.

Modifiers repeatedly observed in autocomplete — “free”, “online”, “no watermark”, “ai”, “100kb”, “for TikTok”, “Windows 11”, “iPhone” — are useful for copy and FAQ coverage. They are **not** evidence of rising demand.

### 4.2 Per-tool research

| Tool | Primary intent | Secondary terms | Long-tail observed | Question observed | User problem | Commercial opportunity (no paid service added) |
| --- | --- | --- | --- | --- | --- | --- |
| Image & Photo Editor | photo editor online | free photo editor, online photo editor, edit photo in browser | photo editor online free, online hd, free ai, passport size | how to edit a photo; how to edit a photo on iPhone | Quick crop/retouch/export without installing desktop software | Passport-photo and product-photo presets; “edit a photo without Photoshop” guides; small-business image cleanup |
| Image Size Compressor | compress image | compress image size, compress JPG, reduce image size | to 100kb, 200kb, 50kb, 20kb, 500kb, 2mb | how to compress image to 100kb online | Portals and forms reject files over a KB limit | Target-size presets and per-portal guides (visa, job, marketplace); batch workflow for sellers |
| AI Background Remover | background remover | remove background, background remover free, transparent PNG | online free, image, PNG, for signature | how to remove background from image (Canva, Photoshop, Word, iPhone) | Clean cutouts for products, portraits and documents without a design suite | E-commerce packshots, ID/passport photos, profile pictures; consent-first privacy positioning. Autocomplete shows “background remover video” demand, but this tool is image-only and does not claim video |
| Video Editor | video editor online | free video editor, no watermark, browser editor | free no watermark, ai, free for PC | how to edit a video (CapCut, laptop, Canva, YouTube) | Simple text/music/filters without a desktop editor | Template-driven social edits and tutorials. The editor is intentionally feature-rich and therefore heavier than the utility tools |
| Video Trimmer | trim video online | cut video, trim MP4, trim video free | online free without watermark, in VLC, download | how to trim a video in VLC / CapCut / Mac | Remove an unwanted middle or ends precisely | Keyframe-accurate trimming, format guides and messaging-app size limits |
| Video Merger | merge videos | merge videos online, join clips, combine MP4 | online free without watermark, clips online free | how to merge videos in CapCut / iPhone / phone | Join clips in the right order without a desktop editor | Story sequences and crossfades; reorder-first workflow; creator tutorials |
| Video Cropper | crop video | crop video online, video cropper, crop MP4 | online free no watermark, for TikTok, in VLC | how to crop a video for TikTok | Wrong aspect ratio for social platforms | TikTok/Reels/Shorts presets and safe-zone guides; vertical-first workflows |
| Video Resizer | resize video | resize video online, change resolution, scale video | online free, without losing quality, for YouTube Shorts | how to resize video in CapCut / Premiere | Resolution mismatch or device/player limits | 4K→1080p explainers, fit/fill guides, upload-limit workflows |
| Video Compressor | compress video | reduce video size, compress MP4, video compressor | online free, without losing quality, to 25mb | how to compress video without losing quality | Upload caps on WhatsApp, Discord, email and forms | Target-size mode already exists; platform-limit guides and bulk creator workflow |
| Video Converter | video converter | convert video to MP4, video to MP3, MP4 to WebM | converter to MP4, to MP3, free download | how to convert video to MP4 on iPhone / Mac | Incompatible formats and devices | Device presets and audio extraction. “Free download for PC” is desktop-software intent and is not what this browser tool offers |
| Audio Trimmer | trim audio | cut audio, trim MP3, audio cutter | online free, MP3, file online | how to trim audio in Audacity / iPhone | Ringtones, clips and podcast segments | Ringtone-length presets, fades, tutorial content |
| Audio Merger | merge audio | join audio files, combine MP3, audio merger | files online free, clips, audio and video online free | how to merge audio files in Audacity | Join tracks or podcast segments | Crossfade/gap controls and podcast intro workflows. Audio+video merging is a separate intent this tool does not claim |
| Audio Converter | audio converter | convert audio to MP3, WAV to MP3, M4A to MP3 | online, from video, MP3 | how to convert audio to MP3 on Mac / iPhone | Codec/device compatibility | Format matrix, batch conversion and bitrate guides |
| Screen Recorder | screen recorder | record screen online, screen recorder with audio, tab recorder | for PC, extension, with audio on Windows 11 | how to record screen with audio on Windows 11 / Mac | Quick demos and troubleshooting without installing an app | Browser-based privacy, webcam overlay and education/tutorial use. “APK” is mobile-app intent and is not served |

### 4.3 Prioritisation

1. Pages with a live tool and a clear format/size question: Image Size Compressor, Video Compressor, Video Converter, Audio Converter.
2. High-commercial-intent visual tools: Background Remover, Image Editor, Video Cropper/Resizer.
3. Supporting guides only where the tool really performs the task. No page was created for a tool that is not live.
4. Re-measure in Search Console after 4–8 weeks; do not promise rankings.

## 5. SEO results

| Item | Before | After |
| --- | --- | --- |
| Indexable pages | 52 | 52 (URLs preserved) |
| Duplicate titles/descriptions | 0 | 0 |
| Canonical present and matching | 53 public pages | 52/52 sitemap pages verified live |
| Meta descriptions ≤160 chars | Mixed; several overlong | 52/52; longest 158 |
| One H1 per page | Mostly | 52/52 |
| One `<main>` landmark | Not consistent | 52/52 |
| JSON-LD | 45 blocks | 45 blocks, 0 invalid |
| Sitemap | 52 URLs | 52 URLs, 0 stale |
| Broken internal links | 0 in source | 0 live |
| Orphan indexable pages | 0 | 0 |
| `llms.txt` | 52 URLs | 52 URLs, all resolve |
| 404 page | Present, noindex | Present, noindex, excluded from sitemap |
| Old-model references in pages | Yes, local-model workflow | None; Cloudflare-only copy everywhere |

Titles are unique. Nine are 61–67 characters, so a few may be truncated in narrow SERPs; they remain descriptive and were not shortened further because each already contains the primary intent and the brand.

Open Graph and Twitter metadata are present on every page. The homepage and tool pages carry the correct `WebSite`, `SoftwareApplication`, `BreadcrumbList` and `FAQPage` nodes as applicable.

## 6. Design, categories and internal linking

### 6.1 First pass (2026-11-29)

- **White SaaS presentation:** applied to content pages, the 28 category pages, the category directory and tool marketing sections. The dark video-editor workspace keeps its own identity; the image editor, audio tools and recorder keep their specialised controls.
- **Category pages:** 25 planned pages have unique copy and honest status; 3 populated pages list real tools. No category claims a tool that does not exist.
- **Footer:** standardised on every page with Explore, Popular tools, Company (About, Contact, Privacy Policy, Terms of Service) and the bottom legal links. No invented company claims, addresses or testimonials were added.
- **Internal linking:** homepage → categories → tool pages → related tools. All 14 tool cards point to the correct URL. The search index lists all 14 tools and no removed tool. The link graph has 52 indexable pages, 0 orphans, and the blog post has one inbound link from `/blog/`.
- **Navigation and search:** header, mobile menu, category directory and search were retested; desktop search buttons have the accessible name “Search”.
- **Cards:** category and tool cards were checked to open their stated destinations, not placeholders.

### 6.2 Visible redesign pass (2026-11-30)

Production review showed that the first pass had not visibly reached the individual category and tool pages: category heroes were still plain headings over a flat background, tool cards were text rows, and tool pages kept a thin hero and a single text column. The second pass changes the rendered layout, not just colours.

**Shared layer.** `css/saas.css` is loaded after the existing theme and per-tool styles on all 29 category pages (including the directory) and all 14 tool pages, so it can set the new rhythm without rewriting any tool. It adds no dependency, request or font.

**Category pages (29).**
- A deep navy-to-blue gradient hero with a subtle grid, a category snapshot panel (live tools, planned tools, free/no-account) and two actions. Planned categories say plainly that no tool is published yet.
- A two-column grid of real tool cards: 48 px gradient icon tile, tool name, description and an explicit “Open tool →” action. Planned categories keep honest coverage cards instead of fake tools.
- Coverage points became check cards; guide and sidebar cards gained a consistent border, radius and shadow; related categories became bordered rows.
- A closing CTA band links back to the directory and to a live tool.
- The directory keeps its search and group jump links inside the new hero and uses the same card treatment.

**Tool pages (14).**
- A light blue gradient hero with a pill eyebrow, chip-style capability points and a decorative browser/app window that previews the real workflow (drop zone, progress line, privacy facts). The art is `aria-hidden` and hidden below 900 px.
- Single-page tool panels now sit on a deeper shadow with an internal window chrome strip (“… workspace — Ready”); the dark video-editor and image-editor workspaces keep their own shells.
- Guide content: headings get an accent bar, ordered how-to lists become numbered step cards, FAQs become bordered panels, and sidebar cards get a top accent.
- The Video Editor sidebar's related tools and format lists were spaced correctly (they previously ran together: “Video TrimmerMake one quick cut.”).

**Preserved.** All tool JavaScript, URLs, canonicals, structured data, analytics events, headers, the dark editor workspaces and the Cloudflare-only Background Remover flow are unchanged. The new layer is CSS plus hero/workspace wrappers and link labels.

## 7. Performance

### 7.1 Method

- Production runs used Lighthouse 13.6.0 against `https://letitedit.com` with headless Chrome, mobile emulation and the default throttling profile, and desktop preset for desktop runs.
- Local runs used the same Lighthouse version against the Playwright static server on `127.0.0.1:4173`.
- Two or three runs were made where the page was part of the priority set; medians are reported. Single runs are labelled as such.
- Lab data only. CrUX/field data and the PageSpeed Insights API were unavailable, so no field Core Web Vitals claim is made.

### 7.2 Mobile — production, after the upgrade

| Page | Valid runs | Performance | LCP | TBT | CLS | A11y / BP / SEO |
| --- | --- | --- | --- | --- | --- | --- |
| Homepage | 6 | 74, 75, 79, 97, 99, 99 → **median 88** | 1.1–1.6 s | 20–1,230 ms | 0 | 100 / 100 / 100 |
| `/categories/image-photo-editing/` | 2 | 95, 96 → **median 96** | 1.5–2.1 s | 0–210 ms | 0 | 100 / 100 / 100 |
| `/media-and-motion/background-remover/` | 2 | 95, 92 → **median 94** | 1.1 s | 260–350 ms | 0 | 100 / 100 / 100 |
| `/about/` | 2 | 97, 97 → **median 97** | 1.4–2.0 s | 0–200 ms | 0 | 100 / 100 / 100 |
| Image & Photo Editor | 1 clean post-deploy (earlier local 86–87) | **92** | 1.9 s | 260 ms | 0 | 100 / 100 / 100 |
| Image Size Compressor | 2 | 90, 98 → **94** | 1.2–1.6 s | 160–350 ms | 0 | 100 / 100 / 100 |
| Video Editor | 4 | 64, 69, 71, 78 → **median 70** | 1.0–5.6 s | 850–2,480 ms | 0 | 100 / 100 / 100 |
| Video Trimmer | 2 | 68 (outlier), 97 | 1.5–1.7 s | 170–2,040 ms | 0 | 100 / 100 / 100 |
| Video Merger | 2 | 98, 97 → **97.5** | 1.5–1.6 s | 70–130 ms | 0 | 100 / 100 / 100 |
| Video Converter | 1 | **98** | 1.7 s | 110 ms | 0 | 100 / 100 / 100 |
| Audio Converter | 1 | **93** | 1.4 s | 300 ms | 0 | 100 / 100 / 100 |
| Screen Recorder | 2 | 93, 95 → **94** | 1.1–1.2 s | 240–300 ms | 0 | 100 / 100 / 100 |

The first three homepage runs were 75, 97 and 99 (median 97). Expanding to six runs exposed a bimodal pattern: two runs scored 74–79 with a 0.88–1.23 s cold-start GTM long task, and four scored 79–99 with 20–880 ms. LCP stayed at 1.1–1.6 s and CLS at 0 in every run; the score loss is entirely TBT. The three-run median of 97 is therefore real but optimistic; the six-run median of 88 is the more honest figure.

A separate set of post-deploy validation runs was made while the full E2E suite was running. Their performance values are not comparable, but they confirmed accessibility 100, best practices 100 and SEO 100 on all six pages.

The post-deploy accessibility/SEO results were:

| Page | Accessibility | Best practices | SEO |
| --- | --- | --- | --- |
| Image Size Compressor | 100 | 100 | 100 |
| Video Merger | 100 | 100 | 100 |
| Video Trimmer | 100 | 100 | 100 |
| Screen Recorder | 100 | 100 | 100 |
| Image & Photo Editor | 100 | 100 | 100 |
| Video Editor | 100 | 100 | 100 |

### 7.3 Desktop — production, after the upgrade

| Page | Runs | Performance | LCP | TBT | CLS | A11y / BP / SEO |
| --- | --- | --- | --- | --- | --- | --- |
| Homepage | 99 (one invalid 0 run) | **99** | 0.6 s | 0 ms | 0 | 100 / 100 / 100 |
| Image & Photo Editing category | 98, 100 | **99** | 0.6–0.8 s | 0 ms | 0 | 100 / 100 / 100 |
| Background Remover | 99, 100 | **99.5** | 0.5–0.6 s | 0 ms | 0 | 100 / 100 / 100 |

### 7.4 Local medians (regression check)

| Page | Mobile | Desktop |
| --- | --- | --- |
| Homepage | 95–98 (median 97) | 100 |
| Image & Photo Editing category | 100 | 100 |
| Background Remover | 99 | 100 |
| Image & Photo Editor | 86–87 | 100 |
| About | 100 | 100 |
| Blog post | 98–100 | 100 |

Local performance is depressed by the uncompressed static server and GTM; it is a regression check, not a production forecast.

### 7.5 Before/after

- Pre-upgrade live homepage mobile: **74** Performance, LCP 1.7 s, TBT 1.24 s, CLS 0, a11y/BP/SEO 100.
- Baseline commit `242fb4f` mobile: **76 / 96 / 100 / 66**.
- After: homepage median **88 / 100 / 100 / 100** over six runs (range 74–99; the first three-run sample median was 97), category **96 / 100 / 100 / 100**, desktop **99–100**.
- Phase-1 local baseline (before the redesign) was 67–68 mobile and 43–47 desktop, with a11y 96. The current local medians are 97–100 mobile and 100 desktop, with a11y 100 on the measured pages.

### 7.6 What changed and what remains

Fixed:
- GTM moved from a blocking head script to a deferred loader that starts 2 seconds after `load` using `requestIdleCallback` with a timeout. Queued `dataLayer` events are preserved.
- Single `<main>` landmark and one accessible search control per page.
- Canvas CLS eliminated with explicit sizing; measured CLS is 0.
- Download controls now expose a real href for the crawlable-anchor audit, while the tools still replace it with the generated blob URL.
- Muted text on pale-blue preset cards darkened from `#64748b` to `#5b6a80` (4.37:1 → 5.05:1).

Still limiting:
- **Video Editor mobile median 70** (64, 69, 71, 78). The page eagerly loads its module graph, including `vendor/mediabunny/mediabunny.min.mjs` (≈196 KB), then evaluates it before the hero canvas paints. The total page weight is small (≈332 KiB); the cost is the sequential module chain and main-thread work (≈2.3 s). Fixing this needs lazy editor initialisation or a static first-paint poster. That is a larger change to a working editor and was not forced into this upgrade.
- **Homepage TBT variance.** Two of six runs scored 74–79 because GTM's cold-start container created a 0.88–1.23 s long task; four scored 79–99. The deferral removed the persistent pre-upgrade 1.2 s block but not every cold-start task. Next step: load GTM on first interaction with a long fallback, or accept the variance; both change analytics timing, so this was left as a measured decision for the owner.
- **Video Trimmer outlier.** One run scored 68 with a 2.0 s “Unattributable” long task after the GTM bootstrap; the final isolated run scored 97 with 170 ms TBT. Monitor with three runs before changing GTM; the clean result is the more representative one.
- `home.css` remains render-blocking on the homepage. It is small and Brotli-compressed in production; inlining was rejected to avoid FOUC.

## 8. Accessibility

Automated results:

- Lighthouse accessibility **100** on every measured page after the contrast fix.
- One `<main id="main-content">` per page, with skip links targeting it. The homepage uses a `#main-content` wrapper around its `<main>`; the landmark count is one.
- Desktop search buttons have `aria-label="Search"`.
- Interactive canvases use `role="application"`; preview canvases use `role="img"` with labels.
- Primary editor buttons explicitly keep white text; in-article links are underlined.
- Contrast: the two flagged preset-card `<small>` elements now pass AA; the global muted token was also lifted to 5.5:1 on white.
- Keyboard, focus-visible, form labels, dialog semantics and the Background Remover consent dialog were exercised by E2E tests.

This is automated WCAG 2.2 AA evidence, not a manual screen-reader or expert audit. No claim of full conformance is made.

## 9. Background Remover: Cloudflare-only verification

| Check | Evidence |
| --- | --- |
| No local inference | `js/background-remover/worker.js`, `model-config.mjs`, `integrity.js`, `vendor/onnxruntime` and `vendor/background-removal` are deleted |
| No model asset in the build | Build output has 0 `.onnx` files, no `model-config.mjs`, no `vendor/onnxruntime`, no `vendor/background-removal` |
| Browser request path | `app.js` posts to `/api/background-removal`; no ONNX/WebGPU/WASM model code remains |
| Worker path | `functions/api/background-removal.js` proxies to the `BGR_WORKER` service binding; the Worker calls Cloudflare Images with `segment=foreground` |
| Live engine | Earlier live POST returned `200 image/png` with `Cache-Control: no-store` and `x-bgr-engine: cloudflare` |
| Guards | `415` unsupported type, `400` invalid request, `403` forbidden origin, `405` method not allowed |
| Consent | Per-image dialog; upload starts only after “Send to Cloudflare” |
| Cancellation/progress/errors | Preserved in the rewritten `app.js`; quota `429` maps to a stop-and-explain message |
| Quota | Free plan, 5,000 transformations/month, no paid overage configured. Actual month-to-date usage is not readable without a Cloudflare API token |
| COEP/COOP | Removed from `_headers`; no cross-origin isolation requirement remains |
| Old artifacts | `models.letitedit.com/model_fp16.onnx` still returns 200 (98,484,532 bytes) from R2. It is not referenced by any page. Old paths such as `/js/background-remover/model-config.mjs` return 404 with a cache-buster, proving the origin is clean; the plain URL still hits an edge-cached copy until its seven-day TTL expires |

The 18-test BGR suite covers consent, validation, success, cancellation, errors, `429`, export and the absence of model requests.

## 10. Testing

| Suite | Result |
| --- | --- |
| Unit (`vitest`, `tests/unit/pages-functions.test.js`) | **17 / 17 passed** |
| Background Remover E2E | **18 / 18 passed** |
| Full E2E after the final commit | **342 / 342 passed** (15.2 min) |
| Homepage + navigation/search after GTM deferral | **27 / 27 passed** |
| SEO “indexable” sweep after metadata updates | **9 / 9 passed** |
| Screen Recorder dedicated-page test | **1 / 1 passed** |
| Download/export tests across six tools | **5 / 5 passed** |
| Audio export tests (MP3/WAV) | **3 / 3 passed** |
| Live crawl | 52/52 pages 200, 0 metadata issues, 0 broken internal links |

Failures found and fixed during the upgrade:
- Stale metadata assertions after titles/descriptions were tightened (audio converter, video compressor, video converter, video resizer, screen recorder).
- Link-count assertions that assumed exactly one card link after the footer “Popular tools” column was added.
- GTM tests that counted containers before the deferred loader ran.
- BGR `[data-tool]` selector applied `aria-pressed` to a canvas; narrowed to `button[data-tool]`.
- Contrast on two preset-card labels (4.37:1) and crawlable-anchor SEO on six hidden download controls.

A final full E2E run was started after the last CSS/HTML changes: **342 / 342 passed** in 15.2 minutes. This is the authoritative suite result for commit `b667a52`.

## 11. Build, security and repository hygiene

- Build: `node scripts/build-pages.js` → `dist`, **132 files, 5.79 MiB**, largest file `vendor/heic2any.min.js` (1.29 MiB, loaded only for HEIC input).
- 0 `.onnx` model files; no stale background-removal vendor or config assets; no obsolete worker.
- `_headers` keeps HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` and CSP report-only; COEP/COOP and model-specific rules are gone.
- No secrets, private keys, API tokens or debug credentials found in the built output or source.
- `git diff --check` reports no whitespace errors.
- `dist` is gitignored; the build output is not a deployment.
- Commit sequence: `6dffdc5` (Cloudflare BGR + site upgrade), `3099dfe` (a11y/GTM), `8257308` (test expectations), `b667a52` (download links/contrast).
- Rollback tag `pre-upgrade-2026-11-29` points to `242fb4f`.

## 12. Git and deployment status

- Local `main` was at `b667a52` when this report was written; the tree was clean.
- `origin/main` resolves to `b667a52` (verified with `git ls-remote`). The live site serves the `b667a52` CSS token and the new href on all six download controls, so the Pages deployment is verified, not assumed.
- Production was verified at the `3099dfe` content level: the live pages contain the deferred GTM loader, the 14-tool homepage, the Cloudflare-only Background Remover, the planned category copy, the `aria-label="Search"` controls and the shortened metadata. `8257308` is tests only, so production content matched it.
- The Cloudflare Pages project is `letitedit`, branch `main`, build `npm run build` → `dist`. A push to `main` is the deployment path.
- The Background Remover Worker is deployed and returns `x-bgr-engine: cloudflare`; its version recorded earlier was `48f5cc70-36ef-4db5-9515-d53ab1ebe74a`.
- No Cloudflare API token, Wrangler OAuth config or `default.toml` is present. Manual dashboard deploys, R2 deletion and zone cache purges cannot be performed from this environment.
- No Cloudflare credentials were printed, stored or committed.

## 13. Remaining issues and exact next actions

1. **Delete the obsolete public model.** `https://models.letitedit.com/model_fp16.onnx` is still downloadable (98,484,532 bytes, Last-Modified 2026-11-27). It is unused by the current site. Action: delete the object/bucket exposure in the Cloudflare R2 dashboard (or with an API token that has R2 edit rights). This cannot be done from the repository.
2. **Purge the zone cache for obsolete paths.** `https://letitedit.com/js/background-remover/model-config.mjs` and `/vendor/onnxruntime/*` still return edge-cached 200s; adding a random query string returns 404. Action: Cloudflare dashboard → Caching → Purge Everything (or purge those URLs), or wait for the seven-day `s-maxage` TTL. Requires zone-cache permission.
3. **Video Editor mobile performance.** LCP 5.6 s because the editor’s module graph loads and evaluates before the hero canvas paints. Action: static first-paint poster or lazy editor bootstrap on interaction, then re-measure three runs.
4. **Video Trimmer TBT variance.** One run showed 2.0 s of “Unattributable” long task after the deferred GTM start. Action: three-run median; consider interaction-triggered GTM if confirmed.
5. **Image & Photo Editor Lighthouse.** One production run hit a Chrome interstitial; earlier runs were 86–87. Action: re-run away from network interstitials.
6. **Field data and keyword volumes.** CrUX/PSI field data, Search Console/Bing queries and licensed keyword volumes were unavailable. The keyword table intentionally contains no invented numbers. Action: connect Search Console/Bing and a licensed keyword source, then record country/date/volume.
7. **Manual accessibility audit.** Automated checks pass, but no screen-reader or expert WCAG audit was possible. Action: manual keyboard and screen-reader pass on the homepage, one editor, the BGR consent dialog and the category pages.
8. **Titles at 61–67 characters.** Nine titles may truncate in some SERPs. Action: A/B trim after Search Console impression/CTR data is available.
9. **DMARC and DNS hardening.** Not part of this code change; no DNS access. The live apex/`www` canonical behaviour is correct (`www` redirects to the apex in the verified response).
10. **No full-suite gap.** The final full E2E run is green (342/342) at the same commit that production serves.

## 14. Appendix — every sitemap URL

### Home and supporting pages (9)

```
https://letitedit.com/
https://letitedit.com/news/
https://letitedit.com/blog/
https://letitedit.com/blog/a-smaller-category-first-letitedit/
https://letitedit.com/faq/
https://letitedit.com/about/
https://letitedit.com/contact/
https://letitedit.com/privacy-policy/
https://letitedit.com/terms-of-service/
```

### Tools (14)

```
https://letitedit.com/media-and-motion/image-photo-editor/
https://letitedit.com/media-and-motion/image-size-compressor/
https://letitedit.com/media-and-motion/background-remover/
https://letitedit.com/media-and-motion/audio-trimmer/
https://letitedit.com/media-and-motion/audio-merger/
https://letitedit.com/media-and-motion/audio-converter/
https://letitedit.com/media-and-motion/video-trimmer/
https://letitedit.com/media-and-motion/video-merger/
https://letitedit.com/media-and-motion/video-cropper/
https://letitedit.com/media-and-motion/video-resizer/
https://letitedit.com/media-and-motion/video-compressor/
https://letitedit.com/media-and-motion/video-converter/
https://letitedit.com/media-and-motion/video-editor/
https://letitedit.com/media-and-motion/screen-recorder/
```

### Categories (29 including the directory)

```
https://letitedit.com/categories/
https://letitedit.com/categories/image-photo-editing/
https://letitedit.com/categories/video-editing/
https://letitedit.com/categories/audio-music-editing/
https://letitedit.com/categories/pdf-document-editing/
https://letitedit.com/categories/text-writing-editing/
https://letitedit.com/categories/graphic-design-creative-editing/
https://letitedit.com/categories/web-code-editing/
https://letitedit.com/categories/diagram-presentation-productivity-design/
https://letitedit.com/categories/qr-barcode-utility-design/
https://letitedit.com/categories/face-portrait-editing/
https://letitedit.com/categories/ai-image-enhancement-restoration/
https://letitedit.com/categories/3d-design-model-editing/
https://letitedit.com/categories/animation-motion-graphics/
https://letitedit.com/categories/font-typography-editing/
https://letitedit.com/categories/color-gradient-tools/
https://letitedit.com/categories/logo-branding-tools/
https://letitedit.com/categories/social-media-design-tools/
https://letitedit.com/categories/screenshot-screen-image-editing/
https://letitedit.com/categories/data-visualization-infographic-editing/
https://letitedit.com/categories/ebook-publishing-tools/
https://letitedit.com/categories/email-newsletter-design/
https://letitedit.com/categories/sound-effects-voice-design/
https://letitedit.com/categories/cad-technical-drawing/
https://letitedit.com/categories/signature-document-annotation/
https://letitedit.com/categories/ui-ux-website-design-tools/
https://letitedit.com/categories/print-marketing-material-design/
https://letitedit.com/categories/metadata-file-information-editing/
https://letitedit.com/categories/digital-drawing-illustration/
```

`404.html` is intentionally not in the sitemap.

## 15. Final verification log

- Build: 132 files, 5.79 MiB; 0 `.onnx`; no model/runtime assets.
- Live crawl: 52/52 pages 200; 0 metadata, canonical, H1, main or GTM issues; 0 broken internal links.
- Unit: 17/17.
- Targeted E2E after the final edits: indexable 9/9, screen recorder 1/1, downloads 5/5, audio exports 3/3.
- Final full E2E: 342/342 passed in 15.2 minutes.
- Deployment: `origin/main` = `b667a52`; live production serves the `b667a52` changes (`--muted: #5b6a80`, download `href` on all six controls, deferred GTM, 14-tool homepage).

If the Cloudflare credentials remain unavailable, the only outstanding infrastructure action is: delete the R2 object `model_fp16.onnx` exposed at `models.letitedit.com` and purge the zone cache for the obsolete `/js/background-remover/*` and `/vendor/onnxruntime/*` paths.
