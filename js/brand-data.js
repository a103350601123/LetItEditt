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
   "count": 34
  },
  {
   "id": "video",
   "name": "Video",
   "full": "Video Editing",
   "color": "#7c3aed",
   "tint": "#f5f3ff",
   "icon": "video",
   "path": "/categories/video-editing/",
   "count": 17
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
   "count": 28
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
   "count": 60
  },
  {
   "id": "social",
   "name": "Social Media",
   "full": "Social Media Design Tools",
   "color": "#ec4899",
   "tint": "#fdf2f8",
   "icon": "share",
   "path": "/categories/social-media-design-tools/",
   "count": 13
  },
  {
   "id": "generators",
   "name": "Generators",
   "full": "Generators",
   "color": "#b45309",
   "tint": "#fffbeb",
   "icon": "spark",
   "path": "/categories/generators/",
   "count": 20
  },
  {
   "id": "counters",
   "name": "Counters & Calculators",
   "full": "Counters & Calculators",
   "color": "#0e7490",
   "tint": "#ecfeff",
   "icon": "count",
   "path": "/categories/counters-calculators/",
   "count": 8
  },
  {
   "id": "games",
   "name": "Games & Fun",
   "full": "Games & Fun",
   "color": "#be185d",
   "tint": "#fdf2f8",
   "icon": "game",
   "path": "/categories/games-fun/",
   "count": 14
  },
  {
   "id": "device",
   "name": "Device Testers",
   "full": "Device Testers",
   "color": "#334155",
   "tint": "#f1f5f9",
   "icon": "device",
   "path": "/categories/device-testers/",
   "count": 6
  },
  {
   "id": "seo",
   "name": "Website & SEO",
   "full": "Website & SEO Tools",
   "color": "#15803d",
   "tint": "#f0fdf4",
   "icon": "globe",
   "path": "/categories/website-seo-tools/",
   "count": 7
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
  },
  {
   "slug": "invoice-generator",
   "name": "Invoice Generator",
   "path": "/media-and-motion/invoice-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "doc",
   "desc": "Free Invoice Generator: create a clean invoice with items, tax and discount, then download it as a PDF. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "quotation-generator",
   "name": "Quotation Generator",
   "path": "/media-and-motion/quotation-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "doc",
   "desc": "Free Quotation Generator: create a professional quotation with items, tax and discount, then download it as a PDF. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "business-identity-generator",
   "name": "Business Identity Generator",
   "path": "/media-and-motion/business-identity-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "spark",
   "desc": "Free Business Identity Generator: generate a business name, tagline, monogram and color palette for a new brand idea. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-number-generator",
   "name": "Advanced Random Number Generator",
   "path": "/media-and-motion/random-number-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "dice",
   "desc": "Free Advanced Random Number Generator: generate random numbers in any range, with decimals, unique values and sorting. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-word-generator",
   "name": "Random Word Generator",
   "path": "/media-and-motion/random-word-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "text",
   "desc": "Free Random Word Generator: generate random English words for games, prompts, passwords ideas and brainstorming. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-word-from-text-generator",
   "name": "Random Word Generator from Text",
   "path": "/media-and-motion/random-word-from-text-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "text",
   "desc": "Free Random Word Generator from Text: pick random words from your own pasted text. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-name-drawing-generator",
   "name": "Random Name Drawing Generator",
   "path": "/media-and-motion/random-name-drawing-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "draw",
   "desc": "Free Random Name Drawing Generator: draw a fair random winner from a list of names. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-phone-number-generator",
   "name": "Random Phone Number Generator",
   "path": "/media-and-motion/random-phone-number-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "phone",
   "desc": "Free Random Phone Number Generator: generate fictional phone numbers for forms, mockups and testing. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "california-street-address-generator",
   "name": "California Street Address Generator",
   "path": "/media-and-motion/california-street-address-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "pin",
   "desc": "Free California Street Address Generator: generate fictional California street addresses for testing and mockups. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "japanese-username-generator",
   "name": "Japanese Username Generator",
   "path": "/media-and-motion/japanese-username-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "user",
   "desc": "Free Japanese Username Generator: generate cute Japanese-style usernames for games and social profiles. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "xbox-gamertag-generator",
   "name": "Xbox Gamertag Generator",
   "path": "/media-and-motion/xbox-gamertag-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "game",
   "desc": "Free Xbox Gamertag Generator: generate Xbox-style gamertag ideas. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "godly-name-generator",
   "name": "Godly Name Generator",
   "path": "/media-and-motion/godly-name-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "spark",
   "desc": "Free Godly Name Generator: generate majestic god and goddess names for stories and games. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "flag-maker",
   "name": "Flag Maker",
   "path": "/media-and-motion/flag-maker/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "flag",
   "desc": "Free Flag Maker: design your own flag with stripes, a cross or a circle and download it as PNG. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "pictionary-word-generator",
   "name": "Pictionary Word Generator",
   "path": "/media-and-motion/pictionary-word-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "draw",
   "desc": "Free Pictionary Word Generator: get a random word to draw for Pictionary and guessing games. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-anime-character-generator",
   "name": "Random Anime Character Generator",
   "path": "/media-and-motion/random-anime-character-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "spark",
   "desc": "Free Random Anime Character Generator: generate an original anime character with a name, role and power. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "random-art-drawing-generator",
   "name": "Random Art Drawing Generator",
   "path": "/media-and-motion/random-art-drawing-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "draw",
   "desc": "Free Random Art Drawing Generator: generate random abstract art and download it as PNG. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "ai-prompt-generator",
   "name": "AI Prompt Generator",
   "path": "/media-and-motion/ai-prompt-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "spark",
   "desc": "Free AI Prompt Generator: turn a topic into a clear, ready-to-paste prompt for AI chat tools. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "tally-counter",
   "name": "Tally Counter",
   "path": "/media-and-motion/tally-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Tally Counter: count anything with big tap targets and keyboard support. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "automatic-counter",
   "name": "Automatic Counter",
   "path": "/media-and-motion/automatic-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Automatic Counter: count up automatically at any speed and step size. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "digit-counter",
   "name": "Digit Counter",
   "path": "/media-and-motion/digit-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Digit Counter: count digits, letters, words and characters in any text. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "naam-japa-counter",
   "name": "Naam Japa Counter",
   "path": "/media-and-motion/naam-japa-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Naam Japa Counter: count naam japa repetitions toward a 108 mala. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "radha-naam-jap-counter",
   "name": "Radha Naam Jap Counter",
   "path": "/media-and-motion/radha-naam-jap-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Radha Naam Jap Counter: count Radha naam jap toward a 108 mala. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "rosary-prayer-counter",
   "name": "Rosary Prayer Counter",
   "path": "/media-and-motion/rosary-prayer-counter/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "count",
   "desc": "Free Rosary Prayer Counter: count rosary prayers toward 53 Hail Marys. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "birth-year-calculator",
   "name": "Calculate Year of Birth by Age",
   "path": "/media-and-motion/birth-year-calculator/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "calendar",
   "desc": "Free Calculate Year of Birth by Age: work out a birth year from an age. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "lucky-number-calculator",
   "name": "Lucky Number Calculator by Name",
   "path": "/media-and-motion/lucky-number-calculator/",
   "cat": "counters",
   "catName": "Counters & Calculators",
   "icon": "spark",
   "desc": "Free Lucky Number Calculator by Name: find a lucky number from a name using letter values. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "spin-the-wheel",
   "name": "Spin The Wheel",
   "path": "/media-and-motion/spin-the-wheel/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "wheel",
   "desc": "Free Spin The Wheel: spin a wheel to pick a random winner from your entries. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "dice-roller",
   "name": "Dice Roller",
   "path": "/media-and-motion/dice-roller/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "dice",
   "desc": "Free Dice Roller: roll one or more six-sided dice. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "d20-dice-roller",
   "name": "D20 Dice Roller",
   "path": "/media-and-motion/d20-dice-roller/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "dice",
   "desc": "Free D20 Dice Roller: roll a twenty-sided die for tabletop games. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "dnd-dice-roller",
   "name": "DnD Dice Roller",
   "path": "/media-and-motion/dnd-dice-roller/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "dice",
   "desc": "Free DnD Dice Roller: roll D4 to D100 dice with modifiers for tabletop role-playing. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "d2-dice-roller",
   "name": "D2 Dice Roller",
   "path": "/media-and-motion/d2-dice-roller/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "dice",
   "desc": "Free D2 Dice Roller: roll a two-sided die — a fair 1 or 2. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "heads-or-tails-coin-flip",
   "name": "Heads or Tails Coin Flip",
   "path": "/media-and-motion/heads-or-tails-coin-flip/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "coin",
   "desc": "Free Heads or Tails Coin Flip: flip a coin and settle a decision. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "flip-indian-coin",
   "name": "Flip an Indian Coin",
   "path": "/media-and-motion/flip-indian-coin/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "coin",
   "desc": "Free Flip an Indian Coin: flip an Indian rupee coin — heads or tails. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "secret-santa-generator",
   "name": "Secret Santa Generator",
   "path": "/media-and-motion/secret-santa-generator/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "gift",
   "desc": "Free Secret Santa Generator: pair everyone for Secret Santa so nobody draws themselves. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "typing-hacker",
   "name": "Typing Hacker",
   "path": "/media-and-motion/typing-hacker/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "code",
   "desc": "Free Typing Hacker: type anything and watch hacker-style code appear on screen. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "missile-interceptor-game",
   "name": "Missile Interceptor Game",
   "path": "/media-and-motion/missile-interceptor-game/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "game",
   "desc": "Free Missile Interceptor Game: intercept incoming missiles and protect the city. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "mouse-simulator",
   "name": "Computer Mouse Simulator",
   "path": "/media-and-motion/mouse-simulator/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "mouse",
   "desc": "Free Computer Mouse Simulator: simulate mouse movement and clicks in a safe practice pad. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "keyboard-simulator",
   "name": "Keyboard Simulator",
   "path": "/media-and-motion/keyboard-simulator/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "keyboard",
   "desc": "Free Keyboard Simulator: type with an on-screen keyboard. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "tetris-game",
   "name": "Tetris",
   "path": "/media-and-motion/tetris-game/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "game",
   "desc": "Free Tetris: play the classic falling-blocks game in your browser. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "keyboard-tester",
   "name": "Keyboard Tester",
   "path": "/media-and-motion/keyboard-tester/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "keyboard",
   "desc": "Free Keyboard Tester: test every key on your keyboard and see its code. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "mouse-tester",
   "name": "Mouse Tester",
   "path": "/media-and-motion/mouse-tester/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "mouse",
   "desc": "Free Mouse Tester: test mouse buttons, double-click, scroll and movement. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "phone-vibration-tester",
   "name": "Phone Vibration Tester",
   "path": "/media-and-motion/phone-vibration-tester/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "phone",
   "desc": "Free Phone Vibration Tester: test your phone vibration motor with different patterns. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "display-type-checker",
   "name": "What Is My Display Type",
   "path": "/media-and-motion/display-type-checker/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "device",
   "desc": "Free What Is My Display Type: see your screen resolution, pixel ratio, color depth and gamut. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "location-checker",
   "name": "Location Checker",
   "path": "/media-and-motion/location-checker/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "pin",
   "desc": "Free Location Checker: check your current GPS location and accuracy. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "open-graph-preview",
   "name": "Open Graph Data Preview & Generator",
   "path": "/media-and-motion/open-graph-preview/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "globe",
   "desc": "Free Open Graph Data Preview & Generator: preview how a page looks when shared and generate its Open Graph meta tags. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "utm-link-generator",
   "name": "UTM Link Generator",
   "path": "/media-and-motion/utm-link-generator/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "link",
   "desc": "Free UTM Link Generator: build campaign URLs with UTM parameters for analytics. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "google-drive-direct-download",
   "name": "Google Drive Direct Download Link Generator",
   "path": "/media-and-motion/google-drive-direct-download/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "link",
   "desc": "Free Google Drive Direct Download Link Generator: turn a Drive sharing link into a direct download link. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "domain-extractor",
   "name": "Domain Extractor from Webpage",
   "path": "/media-and-motion/domain-extractor/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "globe",
   "desc": "Free Domain Extractor from Webpage: extract every unique domain from pasted text, HTML or link lists. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "favicon-extractor",
   "name": "Favicon Extractor",
   "path": "/media-and-motion/favicon-extractor/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "image",
   "desc": "Free Favicon Extractor: find and preview the favicon of any website. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "qr-code-scanner",
   "name": "QR Code Scanner Online",
   "path": "/media-and-motion/qr-code-scanner/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "qr",
   "desc": "Free QR Code Scanner Online: scan a QR code with your camera or from an image. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "url-to-qr-code",
   "name": "URL to QR Code",
   "path": "/media-and-motion/url-to-qr-code/",
   "cat": "seo",
   "catName": "Website & SEO",
   "icon": "qr",
   "desc": "Free URL to QR Code: turn any URL into a downloadable QR code. Local browser processing, no sign-up.",
   "isNew": true
  },
  {
   "slug": "bank-statement-converter",
   "name": "Bank Statement Converter",
   "path": "/media-and-motion/bank-statement-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "doc",
   "desc": "Convert a bank statement CSV or pasted transactions into a clean table with totals and a downloadable CSV.",
   "isNew": true
  },
  {
   "slug": "redact-text-online",
   "name": "Redact Text Online",
   "path": "/media-and-motion/redact-text-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "shield",
   "desc": "Black out emails, phone numbers and chosen words before sharing text.",
   "isNew": true
  },
  {
   "slug": "bionic-reading-converter",
   "name": "Bionic Reading Converter",
   "path": "/media-and-motion/bionic-reading-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "text",
   "desc": "Bold the first half of every word to guide your eyes while reading.",
   "isNew": true
  },
  {
   "slug": "find-adjectives",
   "name": "Find the Adjectives in the Sentence",
   "path": "/media-and-motion/find-adjectives/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "search",
   "desc": "Highlight and list the adjectives in any sentence or paragraph.",
   "isNew": true
  },
  {
   "slug": "rich-text-to-markdown",
   "name": "Rich Text to Markdown Converter",
   "path": "/media-and-motion/rich-text-to-markdown/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "convert",
   "desc": "Paste rich text or HTML and convert it to clean Markdown.",
   "isNew": true
  },
  {
   "slug": "dictation-online",
   "name": "Dictation Online",
   "path": "/media-and-motion/dictation-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "mic",
   "desc": "Speak and watch your words become text you can copy or download.",
   "isNew": true
  },
  {
   "slug": "spanish-dictation-online",
   "name": "Spanish Dictation Online",
   "path": "/media-and-motion/spanish-dictation-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "mic",
   "desc": "Dictate in Spanish and get clean Spanish text.",
   "isNew": true
  },
  {
   "slug": "split-text-online",
   "name": "Split Text Online",
   "path": "/media-and-motion/split-text-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "scissors",
   "desc": "Split long text into parts by characters, words or lines.",
   "isNew": true
  },
  {
   "slug": "word-wrap-online",
   "name": "Word Wrap Online",
   "path": "/media-and-motion/word-wrap-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "text",
   "desc": "Wrap text to a fixed line width for emails, code comments and plain-text files.",
   "isNew": true
  },
  {
   "slug": "straight-to-curly-quotes",
   "name": "Straight Quotes to Curly Quotes",
   "path": "/media-and-motion/straight-to-curly-quotes/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "type",
   "desc": "Convert straight quotes, dashes and ellipses into proper typographic characters.",
   "isNew": true
  },
  {
   "slug": "text-to-list-converter",
   "name": "Text to List Converter",
   "path": "/media-and-motion/text-to-list-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "layers",
   "desc": "Turn lines into a bulleted, numbered, checklist or HTML list.",
   "isNew": true
  },
  {
   "slug": "add-prefix-or-suffix",
   "name": "Add Prefix or Suffix",
   "path": "/media-and-motion/add-prefix-or-suffix/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "type",
   "desc": "Add a prefix, suffix or both to every line of text.",
   "isNew": true
  },
  {
   "slug": "prefix-suffix-generator",
   "name": "Prefix & Suffix Generator Online",
   "path": "/media-and-motion/prefix-suffix-generator/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "sparkle",
   "desc": "Generate numbered or lettered prefixes and suffixes for every line.",
   "isNew": true
  },
  {
   "slug": "text-filter-online",
   "name": "Text Filter Online",
   "path": "/media-and-motion/text-filter-online/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "search",
   "desc": "Keep only lines that contain, exclude or start with your keywords.",
   "isNew": true
  },
  {
   "slug": "har-viewer",
   "name": "HAR Viewer",
   "path": "/media-and-motion/har-viewer/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "chart",
   "desc": "Open a HAR file and inspect every request with status, time and size.",
   "isNew": true
  },
  {
   "slug": "har-sanitizer",
   "name": "HAR Sanitizer",
   "path": "/media-and-motion/har-sanitizer/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "shield",
   "desc": "Remove cookies, tokens and passwords from a HAR file before sharing it.",
   "isNew": true
  },
  {
   "slug": "code-to-image-converter",
   "name": "Code to Image Converter",
   "path": "/media-and-motion/code-to-image-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "image",
   "desc": "Turn code into a beautiful shareable image with syntax colors.",
   "isNew": true
  },
  {
   "slug": "large-csv-viewer-editor",
   "name": "Large CSV File Viewer and Editor",
   "path": "/media-and-motion/large-csv-viewer-editor/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "grid",
   "desc": "View, search, edit and download large CSV files in the browser.",
   "isNew": true
  },
  {
   "slug": "css-specificity-calculator",
   "name": "CSS Specificity Calculator",
   "path": "/media-and-motion/css-specificity-calculator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Calculate the specificity score of any CSS selector.",
   "isNew": true
  },
  {
   "slug": "programming-bug-generator",
   "name": "Programming Bug Generator",
   "path": "/media-and-motion/programming-bug-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "sparkle",
   "desc": "Get a random classic programming bug with its symptom and fix.",
   "isNew": true
  },
  {
   "slug": "git-simulator-online",
   "name": "Git Simulator Online",
   "path": "/media-and-motion/git-simulator-online/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Practice common Git commands in a safe simulated terminal.",
   "isNew": true
  },
  {
   "slug": "pixel-width-calculator",
   "name": "Pixel Width Calculator for Text",
   "path": "/media-and-motion/pixel-width-calculator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "type",
   "desc": "Estimate how wide text will render in pixels at any font size.",
   "isNew": true
  },
  {
   "slug": "external-css-to-inline-css",
   "name": "Convert External CSS to Inline CSS",
   "path": "/media-and-motion/external-css-to-inline-css/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Inline your stylesheet rules into HTML style attributes for email.",
   "isNew": true
  },
  {
   "slug": "aspect-ratio-to-pixel-converter",
   "name": "Aspect Ratio to Pixel Converter",
   "path": "/media-and-motion/aspect-ratio-to-pixel-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "resize",
   "desc": "Convert an aspect ratio and one side into exact pixel dimensions.",
   "isNew": true
  },
  {
   "slug": "remove-duplicate-css",
   "name": "Remove Duplicate CSS",
   "path": "/media-and-motion/remove-duplicate-css/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "scissors",
   "desc": "Remove duplicate CSS rules and repeated declarations.",
   "isNew": true
  },
  {
   "slug": "svg-extractor",
   "name": "SVG Extractor",
   "path": "/media-and-motion/svg-extractor/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "image",
   "desc": "Extract every inline SVG from pasted HTML and download them.",
   "isNew": true
  },
  {
   "slug": "svg-to-css-converter",
   "name": "SVG To CSS Converter",
   "path": "/media-and-motion/svg-to-css-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Convert SVG markup into a CSS background-image data URI.",
   "isNew": true
  },
  {
   "slug": "image-placeholder-generator",
   "name": "Image Placeholder Generator",
   "path": "/media-and-motion/image-placeholder-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "image",
   "desc": "Generate placeholder images in any size and color for mockups.",
   "isNew": true
  },
  {
   "slug": "image-to-data-uri-converter",
   "name": "Image To Data URI Converter",
   "path": "/media-and-motion/image-to-data-uri-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "convert",
   "desc": "Convert an image into a Base64 data URI for HTML and CSS.",
   "isNew": true
  },
  {
   "slug": "image-to-html-link-generator",
   "name": "Image To HTML Link Generator",
   "path": "/media-and-motion/image-to-html-link-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "link",
   "desc": "Turn an image into a ready-to-paste HTML img tag with data URI.",
   "isNew": true
  },
  {
   "slug": "image-to-base64-encoder",
   "name": "Image to Base64 Encoder",
   "path": "/media-and-motion/image-to-base64-encoder/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Encode any image file to a Base64 string.",
   "isNew": true
  },
  {
   "slug": "html-editor",
   "name": "HTML Editor",
   "path": "/media-and-motion/html-editor/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Write HTML with a live preview and download the result.",
   "isNew": true
  },
  {
   "slug": "json-to-table-converter",
   "name": "JSON to Table Converter",
   "path": "/media-and-motion/json-to-table-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "grid",
   "desc": "Convert a JSON array into a readable table and CSV.",
   "isNew": true
  },
  {
   "slug": "csv-to-chart",
   "name": "CSV to Chart",
   "path": "/media-and-motion/csv-to-chart/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "chart",
   "desc": "Turn CSV data into a bar, line or pie chart image.",
   "isNew": true
  },
  {
   "slug": "xml-to-chart",
   "name": "XML to Chart",
   "path": "/media-and-motion/xml-to-chart/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "chart",
   "desc": "Turn simple XML label/value pairs into a chart image.",
   "isNew": true
  },
  {
   "slug": "csv-to-insert-sql",
   "name": "CSV to Insert SQL",
   "path": "/media-and-motion/csv-to-insert-sql/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Convert CSV rows into SQL INSERT statements.",
   "isNew": true
  },
  {
   "slug": "string-art-generator",
   "name": "String Art Generator",
   "path": "/media-and-motion/string-art-generator/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "draw",
   "desc": "Turn a photo into string-art lines between pins around a circle.",
   "isNew": true
  },
  {
   "slug": "paint-by-numbers-generator",
   "name": "Paint by Numbers Generator",
   "path": "/media-and-motion/paint-by-numbers-generator/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "palette",
   "desc": "Convert a photo into a numbered paint-by-numbers template.",
   "isNew": true
  },
  {
   "slug": "cross-stitch-pattern-maker",
   "name": "Cross Stitch Pattern Maker",
   "path": "/media-and-motion/cross-stitch-pattern-maker/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "grid",
   "desc": "Convert a photo into a cross-stitch grid with thread colors.",
   "isNew": true
  },
  {
   "slug": "bead-pattern-maker",
   "name": "Bead Pattern Maker",
   "path": "/media-and-motion/bead-pattern-maker/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "grid",
   "desc": "Convert a photo into a bead pattern grid.",
   "isNew": true
  },
  {
   "slug": "brick-mosaic-maker",
   "name": "Brick Mosaic Maker",
   "path": "/media-and-motion/brick-mosaic-maker/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "grid",
   "desc": "Convert a photo into a brick mosaic made of colored studs.",
   "isNew": true
  },
  {
   "slug": "crt-monitor-effect",
   "name": "CRT Monitor Effect",
   "path": "/media-and-motion/crt-monitor-effect/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "image",
   "desc": "Give any photo a retro CRT monitor look with scanlines and glow.",
   "isNew": true
  },
  {
   "slug": "image-dithering",
   "name": "Image Dithering",
   "path": "/media-and-motion/image-dithering/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "image",
   "desc": "Apply classic ordered dithering to any image.",
   "isNew": true
  },
  {
   "slug": "add-happy-birthday-text-to-photo",
   "name": "Add Happy Birthday Text to Photo",
   "path": "/media-and-motion/add-happy-birthday-text-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "badge",
   "desc": "Add festive Happy Birthday text to a photo.",
   "isNew": true
  },
  {
   "slug": "add-signature-to-photo",
   "name": "Add Signature to Photo",
   "path": "/media-and-motion/add-signature-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "signature",
   "desc": "Draw or type a signature and place it on a photo.",
   "isNew": true
  },
  {
   "slug": "add-sticker-to-photo",
   "name": "Add Sticker to Photo",
   "path": "/media-and-motion/add-sticker-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "smile",
   "desc": "Add fun emoji stickers to a photo and drag them into place.",
   "isNew": true
  },
  {
   "slug": "add-christmas-hat-to-photo",
   "name": "Add Christmas Hat to Photo",
   "path": "/media-and-motion/add-christmas-hat-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "badge",
   "desc": "Put a Santa hat on any photo and drag it into place.",
   "isNew": true
  },
  {
   "slug": "add-emoji-to-photo",
   "name": "Add Emoji To Photo",
   "path": "/media-and-motion/add-emoji-to-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "smile",
   "desc": "Add big emoji overlays to a photo.",
   "isNew": true
  },
  {
   "slug": "add-name-and-date-on-photo",
   "name": "Add Name and Date on Photo",
   "path": "/media-and-motion/add-name-and-date-on-photo/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "type",
   "desc": "Stamp a name and date onto a photo for documents and records.",
   "isNew": true
  },
  {
   "slug": "image-to-svg-converter",
   "name": "Image To SVG Code Converter",
   "path": "/media-and-motion/image-to-svg-converter/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "convert",
   "desc": "Convert an image into SVG code made of colored shapes.",
   "isNew": true
  },
  {
   "slug": "image-to-qr-code",
   "name": "Image To QR Code",
   "path": "/media-and-motion/image-to-qr-code/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "qr",
   "desc": "Decode a QR code from an image and show its content.",
   "isNew": true
  },
  {
   "slug": "audio-video-transcription",
   "name": "Audio & Video Transcription",
   "path": "/media-and-motion/audio-video-transcription/",
   "cat": "video",
   "catName": "Video",
   "icon": "caption",
   "desc": "Transcribe speech to text with timestamps you can copy or download.",
   "isNew": true
  },
  {
   "slug": "video-background-remover",
   "name": "Video Background Remover",
   "path": "/media-and-motion/video-background-remover/",
   "cat": "video",
   "catName": "Video",
   "icon": "video",
   "desc": "Remove or blur a video background using chroma key or blur.",
   "isNew": true
  },
  {
   "slug": "remove-text-from-video",
   "name": "Remove Text from Video",
   "path": "/media-and-motion/remove-text-from-video/",
   "cat": "video",
   "catName": "Video",
   "icon": "scissors",
   "desc": "Cover burned-in text or logos in a video with a blur region.",
   "isNew": true
  },
  {
   "slug": "add-music-to-photo",
   "name": "Add Music to Photo",
   "path": "/media-and-motion/add-music-to-photo/",
   "cat": "video",
   "catName": "Video",
   "icon": "audio",
   "desc": "Combine a photo and an audio file into a shareable video.",
   "isNew": true
  },
  {
   "slug": "youtube-playlist-id-extractor",
   "name": "YouTube Playlist ID Extractor",
   "path": "/media-and-motion/youtube-playlist-id-extractor/",
   "cat": "video",
   "catName": "Video",
   "icon": "link",
   "desc": "Extract the playlist ID from any YouTube playlist URL.",
   "isNew": true
  },
  {
   "slug": "youtube-lookup",
   "name": "Youtube Lookup",
   "path": "/media-and-motion/youtube-lookup/",
   "cat": "video",
   "catName": "Video",
   "icon": "search",
   "desc": "Look up a YouTube video title, author and thumbnail from its URL.",
   "isNew": true
  },
  {
   "slug": "bold-text-generator",
   "name": "Bold Text Generator",
   "path": "/media-and-motion/bold-text-generator/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "type",
   "desc": "Generate bold, italic and fancy Unicode text for social posts.",
   "isNew": true
  },
  {
   "slug": "facebook-bold-text",
   "name": "Facebook Bold Text",
   "path": "/media-and-motion/facebook-bold-text/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "type",
   "desc": "Make bold text that works in Facebook posts and comments.",
   "isNew": true
  },
  {
   "slug": "twitter-font-generator",
   "name": "Twitter Font Generator",
   "path": "/media-and-motion/twitter-font-generator/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "type",
   "desc": "Generate stylish fonts for X (Twitter) posts and bios.",
   "isNew": true
  },
  {
   "slug": "free-fire-bold-text-generator",
   "name": "Free Fire Bold Text Generator",
   "path": "/media-and-motion/free-fire-bold-text-generator/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "game",
   "desc": "Generate bold stylish names for Free Fire profiles.",
   "isNew": true
  },
  {
   "slug": "reddit-text-formatter",
   "name": "Reddit Text Formatter",
   "path": "/media-and-motion/reddit-text-formatter/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "text",
   "desc": "Format text with Reddit markdown: bold, italic, spoilers and quotes.",
   "isNew": true
  },
  {
   "slug": "whatsapp-link-generator",
   "name": "WhatsApp Link Generator",
   "path": "/media-and-motion/whatsapp-link-generator/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "share",
   "desc": "Create a wa.me chat link with a pre-filled message.",
   "isNew": true
  },
  {
   "slug": "instagram-post-editor",
   "name": "Instagram Post Editor",
   "path": "/media-and-motion/instagram-post-editor/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "image",
   "desc": "Write and preview an Instagram caption with line breaks and hashtags.",
   "isNew": true
  },
  {
   "slug": "linkedin-post-editor",
   "name": "LinkedIn Post Editor",
   "path": "/media-and-motion/linkedin-post-editor/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "doc",
   "desc": "Write and preview a LinkedIn post with formatting.",
   "isNew": true
  },
  {
   "slug": "linkedin-text-formatter",
   "name": "LinkedIn Text Formatter",
   "path": "/media-and-motion/linkedin-text-formatter/",
   "cat": "social",
   "catName": "Social Media",
   "icon": "type",
   "desc": "Make bold and italic Unicode text for LinkedIn posts.",
   "isNew": true
  },
  {
   "slug": "chatgpt-prompt-generator",
   "name": "ChatGPT Prompt Generator",
   "path": "/media-and-motion/chatgpt-prompt-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "sparkle",
   "desc": "Turn a topic into a strong ready-to-paste ChatGPT prompt.",
   "isNew": true
  },
  {
   "slug": "chatgpt-prompt-generator-for-coders",
   "name": "ChatGPT Prompt Generator for Coders",
   "path": "/media-and-motion/chatgpt-prompt-generator-for-coders/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "code",
   "desc": "Generate coding prompts with requirements and test steps.",
   "isNew": true
  },
  {
   "slug": "poe-prompt-generator",
   "name": "Poe Prompt Generator",
   "path": "/media-and-motion/poe-prompt-generator/",
   "cat": "generators",
   "catName": "Generators",
   "icon": "sparkle",
   "desc": "Generate clear prompts for Poe AI chat.",
   "isNew": true
  },
  {
   "slug": "infinite-craft",
   "name": "Infinite Craft",
   "path": "/media-and-motion/infinite-craft/",
   "cat": "games",
   "catName": "Games & Fun",
   "icon": "sparkle",
   "desc": "Combine elements to discover new ones, starting from water, fire, earth and air.",
   "isNew": true
  },
  {
   "slug": "internet-provider-detector",
   "name": "Internet Provider Detector",
   "path": "/media-and-motion/internet-provider-detector/",
   "cat": "device",
   "catName": "Device Testers",
   "icon": "globe",
   "desc": "Detect your public IP address and internet provider.",
   "isNew": true
  },
  {
   "slug": "html-beautifier",
   "name": "HTML Beautifier",
   "path": "/media-and-motion/html-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify messy HTML with clean indentation, or minify it.",
   "isNew": true
  },
  {
   "slug": "css-beautifier",
   "name": "CSS Beautifier",
   "path": "/media-and-motion/css-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify compressed CSS into readable rules, or minify it.",
   "isNew": true
  },
  {
   "slug": "javascript-beautifier",
   "name": "JavaScript Beautifier",
   "path": "/media-and-motion/javascript-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify JavaScript with brace-based indentation, or compact blank lines.",
   "isNew": true
  },
  {
   "slug": "json-beautifier",
   "name": "JSON Beautifier",
   "path": "/media-and-motion/json-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify JSON with two-space indentation, or minify it to one line.",
   "isNew": true
  },
  {
   "slug": "graphql-beautifier",
   "name": "GraphQL Beautifier",
   "path": "/media-and-motion/graphql-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify GraphQL queries and schemas with clean indentation.",
   "isNew": true
  },
  {
   "slug": "xml-beautifier",
   "name": "XML Beautifier",
   "path": "/media-and-motion/xml-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify XML with nested indentation, or minify it.",
   "isNew": true
  },
  {
   "slug": "typescript-beautifier",
   "name": "TypeScript Beautifier",
   "path": "/media-and-motion/typescript-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify TypeScript interfaces and code with clean indentation.",
   "isNew": true
  },
  {
   "slug": "scss-beautifier",
   "name": "SCSS Beautifier",
   "path": "/media-and-motion/scss-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify SCSS with nested-rule indentation, or minify it.",
   "isNew": true
  },
  {
   "slug": "babel-beautifier",
   "name": "Babel Beautifier",
   "path": "/media-and-motion/babel-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify modern JavaScript (ES6+/Babel syntax) with clean indentation.",
   "isNew": true
  },
  {
   "slug": "markdown-beautifier",
   "name": "Markdown Beautifier",
   "path": "/media-and-motion/markdown-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "text",
   "desc": "Tidy Markdown spacing: collapse extra blank lines and trailing spaces.",
   "isNew": true
  },
  {
   "slug": "yaml-beautifier",
   "name": "YAML Beautifier",
   "path": "/media-and-motion/yaml-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Tidy YAML indentation and spacing without changing values.",
   "isNew": true
  },
  {
   "slug": "elixir-beautifier",
   "name": "Elixir Code Beautifier",
   "path": "/media-and-motion/elixir-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify Elixir modules and functions with clean indentation.",
   "isNew": true
  },
  {
   "slug": "plsql-beautifier",
   "name": "PL/SQL Beautifier",
   "path": "/media-and-motion/plsql-beautifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "code",
   "desc": "Beautify PL/SQL and SQL queries with keyword line breaks.",
   "isNew": true
  },
  {
   "slug": "css-minifier",
   "name": "CSS Minifier",
   "path": "/media-and-motion/css-minifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "scissors",
   "desc": "Minify CSS by removing comments and whitespace for faster pages.",
   "isNew": true
  },
  {
   "slug": "html-minifier",
   "name": "HTML Minifier",
   "path": "/media-and-motion/html-minifier/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "scissors",
   "desc": "Minify HTML by collapsing whitespace between tags.",
   "isNew": true
  },
  {
   "slug": "sha-224-hash-generator",
   "name": "SHA-224 Hash Generator",
   "path": "/media-and-motion/sha-224-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate a SHA-224 hash of any text instantly.",
   "isNew": true
  },
  {
   "slug": "sha-256-hash-generator",
   "name": "SHA-256 Hash Generator",
   "path": "/media-and-motion/sha-256-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate a SHA-256 hash, with optional HMAC key.",
   "isNew": true
  },
  {
   "slug": "sha-384-hash-generator",
   "name": "SHA-384 Hash Generator",
   "path": "/media-and-motion/sha-384-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate a SHA-384 hash, with optional HMAC key.",
   "isNew": true
  },
  {
   "slug": "sha-512-hash-generator",
   "name": "SHA-512 Hash Generator",
   "path": "/media-and-motion/sha-512-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate a SHA-512 hash, with optional HMAC key.",
   "isNew": true
  },
  {
   "slug": "sha-1-hash-generator",
   "name": "SHA-1 Hash Generator",
   "path": "/media-and-motion/sha-1-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate a SHA-1 hash for legacy checksums.",
   "isNew": true
  },
  {
   "slug": "md5-hash-generator",
   "name": "MD5 Hash Generator with Salt",
   "path": "/media-and-motion/md5-hash-generator/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "hash",
   "desc": "Generate an MD5 hash with an optional salt before or after your text.",
   "isNew": true
  },
  {
   "slug": "camel-case-converter",
   "name": "Camel Case Converter",
   "path": "/media-and-motion/camel-case-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "type",
   "desc": "Convert any text to camelCase for variables and keys.",
   "isNew": true
  },
  {
   "slug": "constant-case-converter",
   "name": "Constant Case Converter",
   "path": "/media-and-motion/constant-case-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "type",
   "desc": "Convert any text to CONSTANT_CASE for constants and env vars.",
   "isNew": true
  },
  {
   "slug": "dot-case-converter",
   "name": "Dot Case Converter",
   "path": "/media-and-motion/dot-case-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "type",
   "desc": "Convert any text to dot.case for config keys.",
   "isNew": true
  },
  {
   "slug": "snake-case-converter",
   "name": "Snake Case Converter",
   "path": "/media-and-motion/snake-case-converter/",
   "cat": "developer",
   "catName": "Developer Tools",
   "icon": "type",
   "desc": "Convert any text to snake_case for Python, SQL and filenames.",
   "isNew": true
  },
  {
   "slug": "ap-case-converter",
   "name": "AP Case Converter",
   "path": "/media-and-motion/ap-case-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "type",
   "desc": "Convert headlines to AP title case, keeping small words lowercase.",
   "isNew": true
  },
  {
   "slug": "handwriting-to-font-converter",
   "name": "Handwriting to Font Converter",
   "path": "/media-and-motion/handwriting-to-font-converter/",
   "cat": "text",
   "catName": "Text & Writing",
   "icon": "draw",
   "desc": "Draw each letter in your own handwriting and export a letter sheet, SVG sprite and stroke data.",
   "isNew": true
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
