'use strict';

/* Content for Redesign Batch C creative tool pages (image / video-audio /
 * social). Rendered by scripts/build-creative-tools.js.
 * Category decision: 8 social tools activate the existing
 * social-media-design-tools slug as the 10th live category ("Social Media").
 * Voice Recorder joins Audio; Subtitle Generator joins Video; the rest join
 * Image & Photo. All processing is local except YouTube thumbnail fetching
 * (image loads from YouTube's public thumbnail host) — stated on that page. */

const IMAGE = { categoryName: 'Image & Photo Editing', categorySlug: 'image-photo-editing', cat: 'image' };
const AUDIO = { categoryName: 'Audio & Music Editing', categorySlug: 'audio-music-editing', cat: 'audio' };
const VIDEO = { categoryName: 'Video Editing', categorySlug: 'video-editing', cat: 'video' };
const SOCIAL = { categoryName: 'Social Media', categorySlug: 'social-media-design-tools', cat: 'social' };

function tool(def) {
  return {
    points: def.points || ['Free, no sign-up', 'Works on your phone', 'No upload — local processing', 'Instant download'],
    steps: def.steps || [
      ['1. Add your file or text', def.step1 || 'Drop a file, paste, or use the sample to see how it works. Everything stays in this browser tab.'],
      ['2. Adjust with live preview', def.step2 || 'Presets for common jobs plus manual controls. The preview updates as you change settings.'],
      ['3. Download or copy', def.step3 || 'Export the finished result in one tap. Before-and-after details are shown so you know exactly what you saved.']
    ],
    features: def.features || [
      ['Made for the exact job', def.feature1 || 'Presets and controls match what people actually search for and share, not generic settings.'],
      ['Private by construction', 'Processing runs in your browser. Files are not uploaded, stored, or sent to analytics.'],
      ['Mobile-first workspace', 'Large touch targets, stacking panels and a preview that fits your phone screen without pinching.'],
      ['Honest limits', 'Caps and browser limits are stated plainly on this page instead of failing silently.']
    ],
    faq: def.faq || [
      ['Is it really free?', 'Yes — no sign-up, no watermark, no paywall at download.'],
      ['Are my files uploaded?', 'No. Processing runs locally in this browser tab; closing the tab discards your files.'],
      ['Does it work on my phone?', 'Yes. The workspace is designed for touch first and scales up to desktop. Very large files may be limited by your phone\u2019s memory, and the tool says so clearly.'],
      ['What formats can I download?', def.faqFormat || 'The export options are shown in the workspace, with file size and dimensions reported before you save.']
    ],
    limits: def.limits || [
      ['File size', 'up to 50 MB per file so phone browsers stay responsive.'],
      ['Processing', 'local to this tab; closing it discards work in progress.']
    ],
    privacyNote: def.privacyNote || 'Everything runs in this browser tab. Your files and text are never uploaded, stored, or included in analytics events.',
    workspaceNote: def.workspaceNote || 'The workspace below runs entirely in your browser. Add a file or use the sample to start.',
    ...def
  };
}

const tools = [
  tool({
    slug: 'photo-collage-maker', name: 'Photo Collage Maker', icon: '🧩', ...IMAGE,
    title: 'Photo Collage Maker — 2 to 9 Photos, Free Online | LetitEdit',
    meta: 'Make a photo collage from 2 to 9 photos with grid, row and column layouts, spacing, rounded corners and background colour. Free, no upload, works on your phone.',
    h1: 'Make a photo collage from 2 to 9 photos',
    lede: 'Combine holiday snaps, product shots or family photos into one clean collage. Choose a layout, spacing and background, reorder photos, and download a high-resolution image — locally, without uploading your photos anywhere.',
    keywords: ['photo collage maker', 'collage maker online', 'combine photos into collage', 'photo grid maker', 'collage maker free no sign up'],
    description: 'Create photo collages from 2–9 photos with layouts, spacing, corner radius and background controls. Local processing, no upload.',
    related: ['photo-merger', 'image-resizer', 'add-text-to-photo', 'screenshot-beautifier']
  }),
  tool({
    slug: 'add-text-to-photo', name: 'Add Text to Photo', icon: '🔤', ...IMAGE,
    title: 'Add Text to Photo Online — Fonts, Outline, Shadow | LetitEdit',
    meta: 'Add text to a photo with font choices, size, colour, outline and shadow. Drag to position, download full resolution. Free, no upload, mobile friendly.',
    h1: 'Add text to your photo, exactly where you want it',
    lede: 'Captions, quotes, watermarks, birthday messages and sale banners: type your text, style it with fonts, outline and shadow, drag it into place on touch or desktop, and download at full resolution.',
    keywords: ['add text to photo', 'text on image online', 'add caption to photo', 'photo text editor', 'write on picture online'],
    description: 'Add styled text to photos with fonts, colour, outline, shadow and drag positioning. Full-resolution download, local processing.',
    related: ['add-logo-watermark', 'photo-collage-maker', 'image-photo-editor']
  }),
  tool({
    slug: 'add-logo-watermark', name: 'Add Logo / Watermark to Photo', icon: '💧', ...IMAGE,
    title: 'Add Logo Watermark to Photos — Batch, Position, Opacity | LetitEdit',
    meta: 'Place your logo or watermark on one photo or a whole batch. Position, size and opacity controls with ZIP download. Free, local, no upload.',
    h1: 'Watermark your photos with your logo',
    lede: 'Protect product photos, portfolio shots and social posts. Upload your logo once, place it in a corner or centre, set size and opacity, and apply it to a single photo or a batch with ZIP download.',
    keywords: ['add logo to photo', 'watermark photos online', 'add watermark batch', 'logo on image online', 'photo watermark maker'],
    description: 'Add a logo or watermark to photos in batch with position, size and opacity controls. ZIP download, local processing.',
    related: ['add-text-to-photo', 'image-resizer', 'photo-collage-maker']
  }),
  tool({
    slug: 'image-blur-pixelate', name: 'Blur / Pixelate Image', icon: '🌫️', ...IMAGE,
    title: 'Blur Image Online — Brush Blur & Pixelate Faces | LetitEdit',
    meta: 'Blur or pixelate parts of an image with a touch brush, or blur the whole photo. Hide faces, plates and documents. Free, local, no upload.',
    h1: 'Blur faces, plates and private details',
    lede: 'Paint blur or pixelation over exactly the parts that should not be shared — faces, number plates, addresses, screenshots — with a finger-friendly brush, or apply the effect to the whole image.',
    keywords: ['blur image online', 'pixelate image', 'blur face in photo', 'censor image online', 'blur part of picture'],
    description: 'Brush-blur or pixelate selected areas of an image, or the whole photo, with strength control. Local processing, no upload.',
    related: ['face-blur', 'image-photo-editor', 'add-text-to-photo', 'screenshot-beautifier']
  }),
  tool({
    slug: 'rotate-flip-image', name: 'Rotate & Flip Image', icon: '🔄', ...IMAGE,
    title: 'Rotate Image Online — 90°, Custom Angle, Flip, Batch | LetitEdit',
    meta: 'Rotate images 90, 180 or any custom angle and flip horizontally or vertically. Batch rotate with ZIP download. Free, local, no upload.',
    h1: 'Rotate or flip images — one or a batch',
    lede: 'Fix sideways phone photos, straighten a horizon with a custom angle, or mirror an image for design work. Batch mode applies the same rotation to many photos at once.',
    keywords: ['rotate image online', 'flip image online', 'rotate photo 90 degrees', 'mirror image online', 'batch rotate images'],
    description: 'Rotate images by 90/180/custom angles and flip horizontally or vertically, in batch with ZIP download. Local processing.',
    related: ['image-resizer', 'image-converter', 'photo-merger', 'image-photo-editor']
  }),
  tool({
    slug: 'favicon-generator', name: 'Favicon Generator', icon: '🌐', ...IMAGE,
    title: 'Favicon Generator — ICO & PNG Sizes 16 to 512 | LetitEdit',
    meta: 'Generate a complete favicon set from one image: ICO plus PNG sizes 16, 32, 48, 64, 128, 180, 192 and 512 in a ZIP, with HTML snippet. Free, local.',
    h1: 'Generate every favicon size from one image',
    lede: 'Upload a logo, use an emoji or letters, draw on the canvas, or load an image URL, then download a complete favicon package: multi-size ICO, PNGs for browsers, Apple touch icon and PWA, plus the HTML to paste into your site.',
    keywords: ['favicon generator', 'ico generator', 'favicon from image', 'apple touch icon generator', 'pwa icon generator'],
    description: 'Generate ICO and PNG favicons in all standard sizes from one image, with HTML snippet and ZIP download. Local processing.',
    related: ['image-resizer', 'qr-code-generator', 'image-converter', 'add-border-to-image']
  }),
  tool({
    slug: 'screenshot-beautifier', name: 'Screenshot Beautifier', icon: '🖼️', ...IMAGE,
    title: 'Screenshot Beautifier — Gradient, Shadow, Rounded Corners | LetitEdit',
    meta: 'Turn plain screenshots into presentation-ready images with gradient backgrounds, padding, rounded corners, shadow and a title bar. Free, local.',
    h1: 'Make screenshots look presentation-ready',
    lede: 'Add gradient backgrounds, breathing-room padding, rounded corners, a soft shadow and a browser-style title bar — the polished look product pages and social posts use.',
    keywords: ['screenshot beautifier', 'beautify screenshot online', 'screenshot background gradient', 'pretty screenshot maker'],
    description: 'Beautify screenshots with gradient backgrounds, padding, rounded corners, shadow and title bar. Local processing.',
    related: ['add-border-to-image', 'photo-collage-maker', 'social-post-formatter']
  }),
  tool({
    slug: 'black-and-white-converter', name: 'Black & White / Sepia / Invert', icon: '◐', ...IMAGE,
    title: 'Black and White Image Converter — Sepia & Invert, Batch | LetitEdit',
    meta: 'Convert photos to black and white, sepia or inverted colours, in batch with ZIP download. Free, local, no upload.',
    h1: 'Convert photos to black & white, sepia or inverted',
    lede: 'Classic monochrome for documents and art, warm sepia for vintage prints, or full colour inversion for negatives and effects — applied to one photo or a batch.',
    keywords: ['black and white image converter', 'grayscale image online', 'sepia filter online', 'invert image colors', 'photo to black and white'],
    description: 'Convert images to grayscale, sepia or inverted colours in batch with ZIP download. Local processing.',
    related: ['image-converter', 'image-blur-pixelate', 'image-to-ascii', 'image-photo-editor']
  }),
  tool({
    slug: 'image-to-ascii', name: 'Image to ASCII Art', icon: '🔡', ...IMAGE,
    title: 'Image to ASCII Art Converter — Copy Text or PNG | LetitEdit',
    meta: 'Turn any image into ASCII art with character sets, width control and invert. Copy the text or download TXT/PNG. Free, local, no upload.',
    h1: 'Turn a photo into ASCII art',
    lede: 'Convert images into text art made of characters or block shades. Control width and charset, invert for dark backgrounds, then copy the art or download it as text or PNG.',
    keywords: ['image to ascii art', 'ascii art generator', 'photo to ascii', 'ascii converter online'],
    description: 'Convert images to ASCII art with charset, width and invert controls. Copy text or download TXT/PNG, locally.',
    related: ['black-and-white-converter', 'image-converter', 'draw-whiteboard']
  }),
  tool({
    slug: 'draw-whiteboard', name: 'Draw Online / Whiteboard', icon: '✏️', ...IMAGE,
    title: 'Draw Online — Free Whiteboard, Touch Drawing, PNG | LetitEdit',
    meta: 'Draw online with pen, eraser, colours and undo on a touch-friendly whiteboard. Export PNG free, no sign-up, works on phone and tablet.',
    h1: 'Draw, sketch and annotate on a clean whiteboard',
    lede: 'A fast sketchpad for ideas, diagrams, signatures practice and quick explanations. Pen and eraser, colours, stroke sizes, undo and clear — export a PNG when you are done.',
    keywords: ['draw online', 'online whiteboard', 'drawing pad online', 'sketch online free', 'digital whiteboard'],
    description: 'Touch-friendly online whiteboard with pen, eraser, colours, undo and PNG export. No sign-up, local processing.',
    related: ['add-text-to-photo', 'image-to-ascii', 'photo-collage-maker']
  }),
  tool({
    slug: 'add-border-to-image', name: 'Add Border to Image', icon: '🖼️', ...IMAGE,
    title: 'Add Border to Image Online — Width, Colour, Radius | LetitEdit',
    meta: 'Add borders and frames to images with width, colour and rounded-corner controls, in batch with ZIP download. Free, local, no upload.',
    h1: 'Add a clean border or frame to your images',
    lede: 'White borders for Instagram, brand-colour frames for product photos, rounded corners for presentations — applied to one image or a batch, with exact pixel control.',
    keywords: ['add border to image', 'image frame maker', 'photo border online', 'rounded corners image', 'white border instagram'],
    description: 'Add borders and rounded corners to images in batch with width and colour controls. ZIP download, local processing.',
    related: ['screenshot-beautifier', 'image-resizer', 'photo-collage-maker', 'favicon-generator']
  }),
  tool({
    slug: 'photo-merger', name: 'Photo Merger', icon: '🧵', ...IMAGE,
    title: 'Merge Photos Online — Side by Side, Vertical, Grid | LetitEdit',
    meta: 'Merge up to 6 photos into one image horizontally, vertically or in a grid, with spacing control. Free, local, no upload.',
    h1: 'Merge photos side by side into one image',
    lede: 'Before-and-after shots, comparison images and simple strips: join up to six photos horizontally, vertically or in a grid at full quality.',
    keywords: ['merge photos online', 'combine photos side by side', 'join images online', 'photo merger', 'before after photo maker'],
    description: 'Merge up to 6 photos horizontally, vertically or in a grid with spacing control. Local processing, no upload.',
    related: ['photo-collage-maker', 'image-resizer', 'add-text-to-photo', 'rotate-flip-image']
  }),
  tool({
    slug: 'ocr-image-to-text', name: 'OCR — Image to Text', icon: '🔍', ...IMAGE,
    title: 'OCR Image to Text — English & Urdu, No Upload | LetitEdit',
    meta: 'Extract text from images with on-device OCR (Tesseract). English and Urdu, confidence shown, copy or download text. Model downloads once, images never upload.',
    h1: 'Extract text from an image — privately, on your device',
    lede: 'Photograph a document, screenshot or sign and pull the text out with Tesseract OCR running in your browser. English and Urdu are supported; the recognition model downloads once (about 9 MB) and is cached, and your image itself is never uploaded.',
    points: ['English + Urdu OCR', 'On-device Tesseract engine', 'Confidence score shown', 'Copy or download .txt'],
    keywords: ['ocr online', 'image to text converter', 'extract text from image', 'urdu ocr online', 'photo to text', 'ocr no upload'],
    description: 'On-device OCR with Tesseract: extract English and Urdu text from images, with confidence score and copy/download. Images never upload.',
    workspaceNote: 'First use downloads the OCR engine and language data (about 9 MB for English) from this site and caches it in your browser. Your image is processed locally and never uploaded.',
    privacyNote: 'OCR runs in a worker in this browser tab using the self-hosted Tesseract engine. The image never leaves your device; only the engine/model files are downloaded from LetitEdit on first use.',
    limits: [
      ['First-use download', 'about 9 MB (engine + English data), cached afterwards. Urdu data adds about 1 MB when selected.'],
      ['Accuracy', 'clean printed text works best. Handwriting, tables and low-contrast photos will have errors — confidence is shown so you can judge.'],
      ['Image size', 'very large images are scaled for recognition; tiny text may need a closer crop.']
    ],
    faqFormat: 'Recognised text can be copied or downloaded as a .txt file, with mean confidence shown.',
    related: ['word-counter', 'text-cleaner']
  }),

  tool({
    slug: 'voice-recorder', name: 'Voice Recorder', icon: '🎙️', ...AUDIO,
    title: 'Online Voice Recorder — Record, Trim, Download MP3 | LetitEdit',
    meta: 'Record voice in your browser with live waveform and timer, trim the ends, and download MP3 or WebM. Free, no sign-up, recordings stay on your device.',
    h1: 'Record your voice right in the browser',
    lede: 'Voice notes, podcast intros, pronunciation practice and quick memos: record with your microphone, watch the waveform, trim silence from the ends, and download MP3 or WebM — nothing is uploaded.',
    keywords: ['online voice recorder', 'record voice online', 'mic recorder online', 'voice recorder mp3'],
    description: 'Record voice with live waveform, trim ends, download MP3/WebM. Local processing, no upload.',
    privacyNote: 'Microphone access is used only while recording, in this tab. Recordings are created and stored locally until you download or discard them.',
    related: ['audio-trimmer', 'voice-enhancer', 'audio-converter', 'screen-recorder']
  }),
  tool({
    slug: 'subtitle-generator', name: 'Subtitle Generator (SRT / VTT)', icon: '💬', ...VIDEO,
    title: 'Subtitle Generator — Create SRT & VTT Captions Online | LetitEdit',
    meta: 'Create and edit subtitles with a caption timeline editor. Import SRT/VTT, add cues while watching your video, export SRT or WebVTT. Free, local.',
    h1: 'Create subtitles for your video — SRT and VTT export',
    lede: 'Load your video, draft captions with browser speech recognition or add cues at the playhead, edit timing and text, export SRT/WebVTT, or burn captions into a WebM video.',
    points: ['Auto-caption draft (microphone)', 'Import + export SRT/VTT', 'Burn-in WebM export', 'Video preview with playhead'],
    keywords: ['subtitle generator', 'srt generator online', 'create subtitles online', 'vtt editor', 'caption maker'],
    description: 'Subtitle editor with speech-recognition caption draft, SRT/WebVTT import/export and burn-in WebM export.',
    limits: [
      ['Auto-caption draft', 'browser speech recognition listens to your microphone (Chrome/Edge); audio may be processed by the browser vendor. Always correct the draft.'],
      ['Burn-in', 'records in real time to WebM with captions drawn into the pixels; keep the tab open until the video ends.']
    ],
    related: ['video-trimmer', 'mp4-to-mp3', 'video-editor', 'voice-recorder']
  }),

  tool({
    slug: 'youtube-thumbnail-downloader', name: 'YouTube Thumbnail Downloader', icon: '▶️', ...SOCIAL,
    title: 'YouTube Thumbnail Downloader — HD Thumbnail from URL | LetitEdit',
    meta: 'Download YouTube video thumbnails in maximum, SD, HQ and smaller sizes from a video URL or ID. Free, instant, no sign-up.',
    h1: 'Download a YouTube thumbnail in HD',
    lede: 'Paste a YouTube video link to preview and download its thumbnail in every public size, from maximum resolution down to small. Useful for your own videos, references and presentations.',
    keywords: ['youtube thumbnail downloader', 'download youtube thumbnail hd', 'yt thumbnail grabber', 'youtube thumbnail url'],
    description: 'Preview and download YouTube thumbnails in all public sizes from a URL or video ID.',
    privacyNote: 'The thumbnail image loads from YouTube\u2019s public image host (i.ytimg.com) in your browser. Only the video ID you paste is used to build that address.',
    limits: [
      ['Rights', 'thumbnails belong to their creators. Download your own or use with permission/fair use; this tool does not grant rights.'],
      ['Maximum size', '1280×720 exists only when the creator uploaded a large thumbnail; smaller sizes always exist.']
    ],
    related: ['image-resizer', 'social-post-formatter']
  }),
  tool({
    slug: 'instagram-font-generator', name: 'Instagram Font Generator', icon: '✨', ...SOCIAL,
    title: 'Instagram Font Generator — Fancy Fonts, Copy & Paste | LetitEdit',
    meta: 'Turn plain text into fancy Unicode fonts for Instagram bios and captions — bold, script, circled and more. Tap to copy. Free, no sign-up.',
    h1: 'Fancy fonts for Instagram bios and captions',
    lede: 'Type your text and get a grid of styled Unicode fonts — bold, italic, script, fraktur, circled, small caps and more. Tap any style to copy it straight into your bio or caption.',
    keywords: ['instagram font generator', 'fancy text generator', 'cool fonts for instagram', 'stylish text copy paste'],
    description: 'Generate fancy Unicode font styles for Instagram bios and captions with tap-to-copy.',
    related: ['social-post-formatter']
  }),
  tool({
    slug: 'social-post-formatter', name: 'Social Post Formatter', icon: '📱', ...SOCIAL,
    title: 'Social Post Formatter — Instagram Line Breaks, LinkedIn, X | LetitEdit',
    meta: 'Format posts with line breaks that survive Instagram, clean LinkedIn paragraphs and tidy X posts, with character counts. Free, no sign-up.',
    h1: 'Format posts so line breaks survive posting',
    lede: 'Instagram eats blank lines and LinkedIn collapses spacing. Format your caption here first — preserved breaks for Instagram, clean paragraphs for LinkedIn, tidy spacing for X — then copy and paste.',
    keywords: ['instagram line break generator', 'social media post formatter', 'linkedin post formatter', 'caption formatter'],
    description: 'Format social posts with preserved line breaks and character counts for Instagram, LinkedIn and X.',
    related: ['instagram-font-generator', 'twitter-character-counter']
  }),
  tool({
    slug: 'twitter-character-counter', name: 'X / Twitter Character Counter', icon: '🐦', ...SOCIAL,
    title: 'Twitter Character Counter — Weighted Count, 280 Limit | LetitEdit',
    meta: 'Count X/Twitter characters the weighted way: URLs count as 23, CJK and emoji count double. See remaining characters live. Free, no sign-up.',
    h1: 'Count X characters the way X counts them',
    lede: 'A plain character count misleads on X: links always count as 23 and many characters count double. Draft your post here and watch the weighted count and remaining space live.',
    keywords: ['twitter character counter', 'x character count', 'tweet length checker', '280 character counter'],
    description: 'Weighted X/Twitter character counter with URL and wide-character rules, live remaining count.',
    limits: [['Approximation', 'weighting follows X\u2019s published rules (URLs = 23, wide ranges = 2). X can change rules; the composer in X is final.']],
    related: ['social-post-formatter', 'word-counter']
  }),
];

module.exports = { tools };
