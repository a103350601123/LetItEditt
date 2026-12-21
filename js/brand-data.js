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
   "count": 7
  },
  {
   "id": "video",
   "name": "Video",
   "full": "Video Editing",
   "color": "#7c3aed",
   "tint": "#f5f3ff",
   "icon": "video",
   "path": "/categories/video-editing/",
   "count": 10
  },
  {
   "id": "audio",
   "name": "Audio",
   "full": "Audio & Music Editing",
   "color": "#db2777",
   "tint": "#fdf2f8",
   "icon": "audio",
   "path": "/categories/audio-music-editing/",
   "count": 5
  },
  {
   "id": "face",
   "name": "Face & Portrait",
   "full": "Face & Portrait Editing",
   "color": "#ea580c",
   "tint": "#fff7ed",
   "icon": "face",
   "path": "/categories/face-portrait-editing/",
   "count": 7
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
   "count": 8
  },
  {
   "id": "text",
   "name": "Text & Writing",
   "full": "Text & Writing Editing",
   "color": "#059669",
   "tint": "#ecfdf5",
   "icon": "text",
   "path": "/categories/text-writing-editing/",
   "count": 2
  },
  {
   "id": "utility",
   "name": "QR & Utilities",
   "full": "QR, Barcode & Utility Design",
   "color": "#4f46e5",
   "tint": "#eef2ff",
   "icon": "qr",
   "path": "/categories/qr-barcode-utility-design/",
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
   "slug": "signature-resizer",
   "name": "Signature Resizer & Maker",
   "path": "/media-and-motion/signature-resizer/",
   "cat": "image",
   "catName": "Image & Photo",
   "icon": "signature",
   "desc": "Resize a signature image to exact form sizes such as 140×60px and under 10KB, 20KB or 50KB. Remove the paper…"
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
   "slug": "passport-photo-maker",
   "name": "Passport Photo Maker",
   "path": "/media-and-motion/passport-photo-maker/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "badge",
   "desc": "Make a passport or visa photo in your browser. Detect the face, auto-crop to US, UK, Canada, Australia, ICAO or…"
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
   "slug": "profile-picture-auto-crop",
   "name": "Profile Picture Auto-Crop",
   "path": "/media-and-motion/profile-picture-auto-crop/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "crop",
   "desc": "Crop a profile picture around the face in your browser. Choose Facebook, LinkedIn, Instagram, X or WhatsApp sizes,…"
  },
  {
   "slug": "photo-to-avatar",
   "name": "Photo to Avatar",
   "path": "/media-and-motion/photo-to-avatar/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "sparkle",
   "desc": "Turn a portrait into a flat illustrated avatar in your browser. Real segmentation, face-aware cropping and four…"
  },
  {
   "slug": "photo-to-profile-picture",
   "name": "Photo to Profile Picture",
   "path": "/media-and-motion/photo-to-profile-picture/",
   "cat": "face",
   "catName": "Face & Portrait",
   "icon": "face",
   "desc": "Convert a photo into a profile picture in your browser. Face-aware crop, platform sizes, colour or transparent…"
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
   "slug": "jpg-to-pdf",
   "name": "JPG to PDF Converter",
   "path": "/media-and-motion/jpg-to-pdf/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "doc",
   "desc": "Convert JPG, PNG and WebP images into a PDF in your browser. Reorder images, choose A4, Letter or fit-image page…"
  },
  {
   "slug": "pdf-to-jpg",
   "name": "PDF to JPG Converter",
   "path": "/media-and-motion/pdf-to-jpg/",
   "cat": "pdf",
   "catName": "PDF & Documents",
   "icon": "image",
   "desc": "Convert PDF pages to JPG or PNG images in your browser. Choose pages, resolution from 72 to 300 DPI and JPG…"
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
   "slug": "age-calculator",
   "name": "Age Calculator",
   "path": "/media-and-motion/age-calculator/",
   "cat": "utility",
   "catName": "QR & Utilities",
   "icon": "calendar",
   "desc": "Exact age in years, months and days from date of birth, with total days, weekday born, age on any date and next…"
  },
  {
   "slug": "cgpa-calculator",
   "name": "CGPA Calculator",
   "path": "/media-and-motion/cgpa-calculator/",
   "cat": "utility",
   "catName": "QR & Utilities",
   "icon": "chart",
   "desc": "Credit-weighted CGPA calculator for 4.0 and 5.0 scales with letter grades, percentage approximation and marks…"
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
  "passport-photo-maker",
  "qr-code-generator",
  "resume-builder",
  "image-photo-editor"
 ],
 "newTools": [
  "qr-code-generator",
  "resume-builder",
  "json-formatter",
  "age-calculator",
  "cgpa-calculator",
  "mp4-to-mp3",
  "video-to-gif",
  "signature-resizer"
 ]
};
  global.LETITEDIT_BRAND = data;
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
})(typeof window !== 'undefined' ? window : globalThis);
