/* LetItEdit brand data: category hues, tool icon mapping and directory data.
   Single source reused by js/brand.js (cards, search, favorites, shell).
   Icons are original 24px stroke paths drawn by brand.js. */
(function (global) {
  'use strict';
  var data = {
 "categories": [
  {
   "id": "image",
   "name": "Image & Photo",
   "full": "Image & Photo Editing",
   "color": "#2563eb",
   "tint": "#eff6ff",
   "icon": "image",
   "path": "/categories/image-photo-editing/",
   "count": 19
  },
  {
   "id": "video",
   "name": "Video",
   "full": "Video Editing",
   "color": "#7c3aed",
   "tint": "#f5f3ff",
   "icon": "video",
   "path": "/categories/video-editing/",
   "count": 11
  },
  {
   "id": "audio",
   "name": "Audio",
   "full": "Audio & Music Editing",
   "color": "#db2777",
   "tint": "#fdf2f8",
   "icon": "audio",
   "path": "/categories/audio-music-editing/",
   "count": 6
  },
  {
   "id": "face",
   "name": "Face & Portrait",
   "full": "Face & Portrait Editing",
   "color": "#ea580c",
   "tint": "#fff7ed",
   "icon": "face",
   "path": "/categories/face-portrait-editing/",
   "count": 3
  },
  {
   "id": "animation",
   "name": "Animation",
   "full": "Animation & Motion Graphics",
   "color": "#0891b2",
   "tint": "#ecfeff",
   "icon": "motion",
   "path": "/categories/animation-motion-graphics/",
   "count": 1
  },
  {
   "id": "pdf",
   "name": "PDF & Documents",
   "full": "PDF & Document Editing",
   "color": "#dc2626",
   "tint": "#fef2f2",
   "icon": "doc",
   "path": "/categories/pdf-document-editing/",
   "count": 6
  },
  {
   "id": "text",
   "name": "Text & Writing",
   "full": "Text & Writing Editing",
   "color": "#059669",
   "tint": "#ecfdf5",
   "icon": "text",
   "path": "/categories/text-writing-editing/",
   "count": 12
  },
  {
   "id": "utility",
   "name": "QR & Utilities",
   "full": "QR, Barcode & Utility Design",
   "color": "#4f46e5",
   "tint": "#eef2ff",
   "icon": "qr",
   "path": "/categories/qr-barcode-utility-design/",
   "count": 2
  },
  {
   "id": "developer",
   "name": "Developer",
   "full": "Developer Tools",
   "color": "#0f766e",
   "tint": "#f0fdfa",
   "icon": "code",
   "path": "/categories/web-code-editing/",
   "count": 13
  },
  {
   "id": "social",
   "name": "Social Media",
   "full": "Social Media Design Tools",
   "color": "#ec4899",
   "tint": "#fdf2f8",
   "icon": "share",
   "path": "/categories/social-media-design-tools/",
   "count": 4
  }
 ],
 "tools": [
  {
   "slug": "voice-enhancer",
   "name": "AI Voice Enhancer",
   "path": "/media-and-motion/voice-enhancer/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "wave",
   "desc": "Reduce background noise and clarify spoken audio with the RNNoise neural network running locally in the browser.…"
  },
  {
   "slug": "audio-converter",
   "name": "Audio Converter",
   "path": "/media-and-motion/audio-converter/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "convert",
   "desc": "Convert audio in your browser: M4A, Opus, OGG, WAV, FLAC to MP3 and more. Batch convert, choose bitrate and sample…"
  },
  {
   "slug": "audio-merger",
   "name": "Audio Merger",
   "path": "/media-and-motion/audio-merger/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "merge",
   "desc": "Merge audio files online for free. Combine MP3, WAV, M4A, AAC, OGG or FLAC tracks in your browser, reorder them,…"
  },
  {
   "slug": "audio-trimmer",
   "name": "Audio Trimmer",
   "path": "/media-and-motion/audio-trimmer/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "scissors",
   "desc": "Trim audio in your browser for free. Drag start and end handles on the waveform, preview the selection and…"
  },
  {
   "slug": "image-photo-editor",
   "name": "Image & Photo Editor",
   "path": "/media-and-motion/image-photo-editor/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "image",
   "desc": "Edit photos online with LetitEdit. Crop, resize, compress, rotate, adjust colours, add text and shapes, apply…"
  },
  {
   "slug": "image-size-compressor",
   "name": "Image Size Compressor",
   "path": "/media-and-motion/image-size-compressor/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "compress",
   "desc": "Compress JPG, PNG and WebP images in your browser. Reduce file size, keep dimensions and transparency, and…"
  },
  {
   "slug": "background-remover",
   "name": "AI Background Remover",
   "path": "/media-and-motion/background-remover/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "sparkle",
   "desc": "Remove image backgrounds with Cloudflare AI. Keep hair detail, add transparent, white, colour or studio…"
  },
  {
   "slug": "image-resizer",
   "name": "Image Resizer",
   "path": "/media-and-motion/image-resizer/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "resize",
   "desc": "Resize images to exact pixel sizes for social media, forms and documents. Batch processing with ZIP download,…"
  },
  {
   "slug": "image-converter",
   "name": "Image Converter",
   "path": "/media-and-motion/image-converter/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "convert",
   "desc": "Convert images between JPG, PNG and WebP in batch with quality control, transparency background choice and ZIP…"
  },
  {
   "slug": "heic-to-jpg",
   "name": "HEIC to JPG Converter",
   "path": "/media-and-motion/heic-to-jpg/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "image",
   "desc": "Convert HEIC/HEIF iPhone photos to JPG or PNG in batch using native browser decoding, with ZIP download and honest…"
  },
  {
   "slug": "image-to-video",
   "name": "Image to Video Generator",
   "path": "/media-and-motion/image-to-video/",
   "cat": "video",
   "catName": "Video",
   "icon": "motion",
   "desc": "Turn photos into a video with music in your browser. Choose a Reels, TikTok, Shorts, feed, square or YouTube size,…"
  },
  {
   "slug": "screen-recorder",
   "name": "Screen Recorder",
   "path": "/media-and-motion/screen-recorder/",
   "cat": "video",
   "catName": "Video",
   "icon": "record",
   "desc": "Record your screen on desktop, or webcam-only and voice-only on any device including phones. Local preview and…"
  },
  {
   "slug": "video-compressor",
   "name": "Video Compressor",
   "path": "/media-and-motion/video-compressor/",
   "cat": "video",
   "catName": "Video",
   "icon": "compress",
   "desc": "Compress video to an exact MB target for Discord, WhatsApp or email, or by quality mode. Re-encoded MP4 or WebM…"
  },
  {
   "slug": "video-converter",
   "name": "Video Converter",
   "path": "/media-and-motion/video-converter/",
   "cat": "video",
   "catName": "Video",
   "icon": "convert",
   "desc": "Convert video to MP4, WebM, MOV or MKV, or extract MP3 audio in your browser. Choose codec, resolution, quality…"
  },
  {
   "slug": "video-cropper",
   "name": "Video Cropper",
   "path": "/media-and-motion/video-cropper/",
   "cat": "video",
   "catName": "Video",
   "icon": "crop",
   "desc": "Crop videos online for free. Select custom crop areas or use aspect ratio presets for YouTube, Instagram and…"
  },
  {
   "slug": "video-editor",
   "name": "Video Editor",
   "path": "/media-and-motion/video-editor/",
   "cat": "video",
   "catName": "Video",
   "icon": "video",
   "desc": "A simple, touch-first video editor in your browser. Upload a video, pick a moment, add text, music, filters or…"
  },
  {
   "slug": "video-merger",
   "name": "Video Merger",
   "path": "/media-and-motion/video-merger/",
   "cat": "video",
   "catName": "Video",
   "icon": "merge",
   "desc": "Merge multiple videos online for free. Upload, reorder and combine video clips into one file with adjustable…"
  },
  {
   "slug": "video-resizer",
   "name": "Video Resizer",
   "path": "/media-and-motion/video-resizer/",
   "cat": "video",
   "catName": "Video",
   "icon": "resize",
   "desc": "Resize videos online for free. Change a video to 4K, 1440p, 1080p, 720p, 480p or a custom resolution with fit or…"
  },
  {
   "slug": "video-trimmer",
   "name": "Video Trimmer",
   "path": "/media-and-motion/video-trimmer/",
   "cat": "video",
   "catName": "Video",
   "icon": "scissors",
   "desc": "Trim videos online for free. Select exact start and end times, preview your video and download the trimmed result.…"
  },
  {
   "slug": "face-blur",
   "name": "Face Blur",
   "path": "/media-and-motion/face-blur/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "eye-off",
   "desc": "Blur or pixelate faces in a photo in your browser. Detect several faces at once, adjust the strength, add a missed…"
  },
  {
   "slug": "portrait-background-blur",
   "name": "Portrait Background Blur",
   "path": "/media-and-motion/portrait-background-blur/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "face",
   "desc": "Blur the background of a portrait in your browser. Local person segmentation keeps the subject sharp, with…"
  },
  {
   "slug": "background-replacer",
   "name": "Background Replacer",
   "path": "/media-and-motion/background-replacer/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "layers",
   "desc": "Replace a photo background in your browser. Cut out the subject with local segmentation, then add a colour,…"
  },
  {
   "slug": "animated-text-generator",
   "name": "Animated Text Generator",
   "path": "/media-and-motion/animated-text-generator/",
   "cat": "animation",
   "catName": "Animation",
   "icon": "type",
   "desc": "Create animated text in your browser with multiple layers, 131 presets, 140 fonts and 34 templates. Export GIF,…"
  },
  {
   "slug": "pdf-editor",
   "name": "PDF Editor",
   "path": "/media-and-motion/pdf-editor/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "pen",
   "desc": "Edit a PDF in your browser. Cover text and add replacement text, highlight, underline, strike, draw freehand ink…"
  },
  {
   "slug": "pdf-merger",
   "name": "PDF Merger",
   "path": "/media-and-motion/pdf-merger/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "merge",
   "desc": "Merge multiple PDF files into one document in your browser. Reorder files, keep selectable text and download the…"
  },
  {
   "slug": "pdf-splitter",
   "name": "PDF Splitter",
   "path": "/media-and-motion/pdf-splitter/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "scissors",
   "desc": "Split a PDF by page ranges, extract selected pages into one PDF, or save every page as its own PDF in a ZIP. Runs…"
  },
  {
   "slug": "pdf-compressor",
   "name": "PDF Compressor",
   "path": "/media-and-motion/pdf-compressor/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "compress",
   "desc": "Compress a PDF to a target size such as 100KB, 200KB, 500KB or 1MB in your browser. Efficient re-save keeps…"
  },
  {
   "slug": "pdf-organizer",
   "name": "PDF Organizer",
   "path": "/media-and-motion/pdf-organizer/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "layers",
   "desc": "Reorder, rotate and delete PDF pages in your browser with thumbnails and touch-friendly controls. Download a…"
  },
  {
   "slug": "word-counter",
   "name": "Word Counter & Text Analyzer",
   "path": "/media-and-motion/word-counter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "text",
   "desc": "Count words, characters, sentences and paragraphs as you type, or import TXT, DOCX and PDF files. Analyse selected…"
  },
  {
   "slug": "text-to-handwriting",
   "name": "Text to Handwriting Converter",
   "path": "/media-and-motion/text-to-handwriting/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "pen",
   "desc": "Turn typed text into handwriting on lined, grid, dotted or blank paper. Choose from 108 handwriting fonts and 20…"
  },
  {
   "slug": "mp4-to-mp3",
   "name": "MP4 to MP3 Converter",
   "path": "/media-and-motion/mp4-to-mp3/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "audio",
   "desc": "Extract audio from MP4, MOV, WebM or MKV video to MP3, WAV or M4A in your browser. Bitrate and trim controls, no…"
  },
  {
   "slug": "video-to-gif",
   "name": "Video to GIF Maker",
   "path": "/media-and-motion/video-to-gif/",
   "cat": "video",
   "catName": "Video",
   "icon": "motion",
   "desc": "Turn a short video clip into an animated GIF in your browser. Trim start and duration, set fps and width, preview…"
  },
  {
   "slug": "qr-code-generator",
   "name": "QR Code Generator",
   "path": "/media-and-motion/qr-code-generator/",
   "cat": "utility",
   "catName": "QR & Utilities",
   "icon": "qr",
   "desc": "Create static QR codes for URLs, Wi-Fi, contact cards, WhatsApp, email and SMS in your browser. No expiry, no…"
  },
  {
   "slug": "resume-builder",
   "name": "Resume Builder",
   "path": "/media-and-motion/resume-builder/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "doc",
   "desc": "ATS-friendly resume builder with three templates and free real-text PDF and DOCX export. No sign-up, data stays in…"
  },
  {
   "slug": "json-formatter",
   "name": "JSON Formatter & Validator",
   "path": "/media-and-motion/json-formatter/",
   "cat": "utility",
   "catName": "QR & Utilities",
   "icon": "code",
   "desc": "Format, validate, minify and sort JSON locally with line and column error locations. No upload."
  },
  {
   "slug": "case-converter",
   "name": "Case Converter",
   "path": "/media-and-motion/case-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "type",
   "desc": "Free Case Converter: convert text between UPPER, lower, Title, camelCase, snake_case and more. Local browser processing, no sign-up."
  },
  {
   "slug": "lorem-ipsum-generator",
   "name": "Lorem Ipsum Generator",
   "path": "/media-and-motion/lorem-ipsum-generator/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "text",
   "desc": "Free Lorem Ipsum Generator: generate placeholder paragraphs, sentences, words or list items. Local browser processing, no sign-up."
  },
  {
   "slug": "text-cleaner",
   "name": "Text Cleaner & Formatter",
   "path": "/media-and-motion/text-cleaner/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "sparkle",
   "desc": "Free Text Cleaner & Formatter: remove extra spaces, blank lines, emojis, punctuation and HTML tags. Local browser processing, no sign-up."
  },
  {
   "slug": "find-and-replace",
   "name": "Find and Replace Text",
   "path": "/media-and-motion/find-and-replace/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "search",
   "desc": "Free Find and Replace Text: find and replace text with optional case-insensitivity and regex. Local browser processing, no sign-up."
  },
  {
   "slug": "morse-code-translator",
   "name": "Morse Code Translator",
   "path": "/media-and-motion/morse-code-translator/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "wave",
   "desc": "Free Morse Code Translator: translate text to Morse code and back, with audio playback. Local browser processing, no sign-up."
  },
  {
   "slug": "slug-generator",
   "name": "Slug Generator",
   "path": "/media-and-motion/slug-generator/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "pen",
   "desc": "Free Slug Generator: turn titles into clean URL slugs with hyphens or underscores. Local browser processing, no sign-up."
  },
  {
   "slug": "text-reverser",
   "name": "Text Reverser",
   "path": "/media-and-motion/text-reverser/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "convert",
   "desc": "Free Text Reverser: reverse text by characters, words or lines. Local browser processing, no sign-up."
  },
  {
   "slug": "word-frequency-counter",
   "name": "Word Frequency Counter",
   "path": "/media-and-motion/word-frequency-counter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "chart",
   "desc": "Free Word Frequency Counter: count word frequency and keyword density with a ranked table. Local browser processing, no sign-up."
  },
  {
   "slug": "remove-line-breaks",
   "name": "Remove Line Breaks",
   "path": "/media-and-motion/remove-line-breaks/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "text",
   "desc": "Free Remove Line Breaks: join wrapped lines into flowing paragraphs or a single line. Local browser processing, no sign-up."
  },
  {
   "slug": "strikethrough-text-generator",
   "name": "Strikethrough Text Generator",
   "path": "/media-and-motion/strikethrough-text-generator/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "type",
   "desc": "Free Strikethrough Text Generator: create strikethrough, underline and slash-through Unicode text. Local browser processing, no sign-up."
  },
  {
   "slug": "base64-encoder-decoder",
   "name": "Base64 Encoder & Decoder",
   "path": "/media-and-motion/base64-encoder-decoder/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "code",
   "desc": "Free Base64 Encoder & Decoder: encode text or files to Base64 and decode them back, URL-safe included. Local browser processing, no sign-up."
  },
  {
   "slug": "url-encoder-decoder",
   "name": "URL Encoder & Decoder",
   "path": "/media-and-motion/url-encoder-decoder/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "code",
   "desc": "Free URL Encoder & Decoder: percent-encode and decode URLs and query strings safely. Local browser processing, no sign-up."
  },
  {
   "slug": "html-entities-encoder-decoder",
   "name": "HTML Entities Encoder & Decoder",
   "path": "/media-and-motion/html-entities-encoder-decoder/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "code",
   "desc": "Free HTML Entities Encoder & Decoder: escape and unescape HTML entities, named or numeric. Local browser processing, no sign-up."
  },
  {
   "slug": "hash-generator",
   "name": "Hash Generator",
   "path": "/media-and-motion/hash-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "shield",
   "desc": "Free Hash Generator: generate SHA-1/256/384/512 and MD5 hashes, with optional HMAC. Local browser processing, no sign-up."
  },
  {
   "slug": "uuid-generator",
   "name": "UUID Generator",
   "path": "/media-and-motion/uuid-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "badge",
   "desc": "Free UUID Generator: generate random version-4 UUIDs in bulk. Local browser processing, no sign-up."
  },
  {
   "slug": "password-generator",
   "name": "Strong Password Generator",
   "path": "/media-and-motion/password-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "shield",
   "desc": "Free Strong Password Generator: generate strong random passwords with an entropy meter. Local browser processing, no sign-up."
  },
  {
   "slug": "jwt-decoder",
   "name": "JWT Decoder & Verifier",
   "path": "/media-and-motion/jwt-decoder/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "shield",
   "desc": "Free JWT Decoder & Verifier: decode JWT header and payload, check expiry, verify HS256 signatures. Local browser processing, no sign-up."
  },
  {
   "slug": "color-converter",
   "name": "Color Converter",
   "path": "/media-and-motion/color-converter/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "sparkle",
   "desc": "Free Color Converter: convert colors between HEX, RGB, HSL, HSV and CMYK. Local browser processing, no sign-up."
  },
  {
   "slug": "box-shadow-generator",
   "name": "Box Shadow Generator",
   "path": "/media-and-motion/box-shadow-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "layers",
   "desc": "Free Box Shadow Generator: design CSS box shadows with offset, blur, spread and opacity. Local browser processing, no sign-up."
  },
  {
   "slug": "css-grid-generator",
   "name": "CSS Grid Generator",
   "path": "/media-and-motion/css-grid-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "layers",
   "desc": "Free CSS Grid Generator: build CSS grid layouts visually with columns, rows and gap. Local browser processing, no sign-up."
  },
  {
   "slug": "flexbox-generator",
   "name": "Flexbox Generator",
   "path": "/media-and-motion/flexbox-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "layers",
   "desc": "Free Flexbox Generator: design flexbox layouts with direction, justify, align and gap. Local browser processing, no sign-up."
  },
  {
   "slug": "dummy-data-generator",
   "name": "Dummy Data Generator",
   "path": "/media-and-motion/dummy-data-generator/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "doc",
   "desc": "Free Dummy Data Generator: generate realistic fake users as JSON, CSV or SQL inserts. Local browser processing, no sign-up."
  },
  {
   "slug": "code-formatter",
   "name": "Code Formatter & Minifier",
   "path": "/media-and-motion/code-formatter/",
   "cat": "developer",
   "catName": "Developer",
   "icon": "code",
   "desc": "Free Code Formatter & Minifier: beautify or minify JSON, HTML, CSS, JavaScript, XML and SQL. Local browser processing, no sign-up."
  },
  {
   "slug": "photo-collage-maker",
   "name": "Photo Collage Maker",
   "path": "/media-and-motion/photo-collage-maker/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "grid",
   "desc": "Create photo collages from 2–9 photos with layouts, spacing, corner radius and background controls. Local processing, no upload."
  },
  {
   "slug": "add-text-to-photo",
   "name": "Add Text to Photo",
   "path": "/media-and-motion/add-text-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "type",
   "desc": "Add styled text to photos with fonts, colour, outline, shadow and drag positioning. Full-resolution download, local processing."
  },
  {
   "slug": "add-logo-watermark",
   "name": "Add Logo / Watermark to Photo",
   "path": "/media-and-motion/add-logo-watermark/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "layers",
   "desc": "Add a logo or watermark to photos in batch with position, size and opacity controls. ZIP download, local processing."
  },
  {
   "slug": "image-blur-pixelate",
   "name": "Blur / Pixelate Image",
   "path": "/media-and-motion/image-blur-pixelate/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "eye-off",
   "desc": "Brush-blur or pixelate selected areas of an image, or the whole photo, with strength control. Local processing, no upload."
  },
  {
   "slug": "rotate-flip-image",
   "name": "Rotate & Flip Image",
   "path": "/media-and-motion/rotate-flip-image/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "convert",
   "desc": "Rotate images by 90/180/custom angles and flip horizontally or vertically, in batch with ZIP download. Local processing."
  },
  {
   "slug": "favicon-generator",
   "name": "Favicon Generator",
   "path": "/media-and-motion/favicon-generator/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "badge",
   "desc": "Generate ICO and PNG favicons in all standard sizes from one image, with HTML snippet and ZIP download. Local processing."
  },
  {
   "slug": "screenshot-beautifier",
   "name": "Screenshot Beautifier",
   "path": "/media-and-motion/screenshot-beautifier/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "image",
   "desc": "Beautify screenshots with gradient backgrounds, padding, rounded corners, shadow and title bar. Local processing."
  },
  {
   "slug": "black-and-white-converter",
   "name": "Black & White / Sepia / Invert",
   "path": "/media-and-motion/black-and-white-converter/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "convert",
   "desc": "Convert images to grayscale, sepia or inverted colours in batch with ZIP download. Local processing."
  },
  {
   "slug": "image-to-ascii",
   "name": "Image to ASCII Art",
   "path": "/media-and-motion/image-to-ascii/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "text",
   "desc": "Convert images to ASCII art with charset, width and invert controls. Copy text or download TXT/PNG, locally."
  },
  {
   "slug": "draw-whiteboard",
   "name": "Draw Online / Whiteboard",
   "path": "/media-and-motion/draw-whiteboard/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "pen",
   "desc": "Touch-friendly online whiteboard with pen, eraser, colours, undo and PNG export. No sign-up, local processing."
  },
  {
   "slug": "add-border-to-image",
   "name": "Add Border to Image",
   "path": "/media-and-motion/add-border-to-image/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "crop",
   "desc": "Add borders and rounded corners to images in batch with width and colour controls. ZIP download, local processing."
  },
  {
   "slug": "photo-merger",
   "name": "Photo Merger",
   "path": "/media-and-motion/photo-merger/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "merge",
   "desc": "Merge up to 6 photos horizontally, vertically or in a grid with spacing control. Local processing, no upload."
  },
  {
   "slug": "ocr-image-to-text",
   "name": "OCR — Image to Text",
   "path": "/media-and-motion/ocr-image-to-text/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "search",
   "desc": "On-device OCR with Tesseract: extract English and Urdu text from images, with confidence score and copy/download. Images never upload."
  },
  {
   "slug": "voice-recorder",
   "name": "Voice Recorder",
   "path": "/media-and-motion/voice-recorder/",
   "cat": "audio",
   "catName": "Audio",
   "icon": "mic",
   "desc": "Record voice with live waveform, trim ends, download MP3/WebM. Local processing, no upload."
  },
  {
   "slug": "subtitle-generator",
   "name": "Subtitle Generator (SRT / VTT)",
   "path": "/media-and-motion/subtitle-generator/",
   "cat": "video",
   "catName": "Video",
   "icon": "caption",
   "desc": "Manual subtitle editor with video preview, cue timing, and SRT/WebVTT import/export. Local processing."
  },
  {
   "slug": "youtube-thumbnail-downloader",
   "name": "YouTube Thumbnail Downloader",
   "path": "/media-and-motion/youtube-thumbnail-downloader/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "video",
   "desc": "Preview and download YouTube thumbnails in all public sizes from a URL or video ID."
  },
  {
   "slug": "instagram-font-generator",
   "name": "Instagram Font Generator",
   "path": "/media-and-motion/instagram-font-generator/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "sparkle",
   "desc": "Generate fancy Unicode font styles for Instagram bios and captions with tap-to-copy."
  },
  {
   "slug": "social-post-formatter",
   "name": "Social Post Formatter",
   "path": "/media-and-motion/social-post-formatter/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "share",
   "desc": "Format social posts with preserved line breaks and character counts for Instagram, LinkedIn and X."
  },
  {
   "slug": "twitter-character-counter",
   "name": "X / Twitter Character Counter",
   "path": "/media-and-motion/twitter-character-counter/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "text",
   "desc": "Weighted X/Twitter character counter with URL and wide-character rules, live remaining count."
  }
 ],
 "flagship": [
  "video-editor",
  "image-photo-editor",
  "pdf-editor",
  "resume-builder",
  "background-remover",
  "screen-recorder"
 ],
 "popular": [
  "image-size-compressor",
  "background-remover",
  "video-editor",
  "pdf-merger",
  "qr-code-generator",
  "resume-builder",
  "image-photo-editor"
 ],
 "newTools": [
  "photo-collage-maker",
  "ocr-image-to-text",
  "voice-recorder",
  "subtitle-generator",
  "youtube-thumbnail-downloader",
  "instagram-font-generator",
  "screenshot-beautifier"
 ]
};
  global.LETITEDIT_BRAND = data;
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
})(typeof window !== 'undefined' ? window : globalThis);
