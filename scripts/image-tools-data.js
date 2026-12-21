'use strict';

/* Content for the four Group 3 image toolkit pages.
 * Rendered by scripts/build-image-tools.js into media-and-motion/<slug>/.
 * Exact-job targeting, honest limits, no invented search volumes.
 * All four tools process locally; HEIC uses native browser decode only. */

const tools = [
  {
    slug: 'signature-resizer',
    name: 'Signature Resizer & Maker',
    icon: '🖋️',
    title: 'Signature Resizer — 140×60px, Under 20KB, Transparent PNG | LetitEdit',
    meta: 'Resize your signature to exact form sizes like 140×60px and under 10KB, 20KB or 50KB. Remove the paper background, export transparent PNG or white JPG. No upload.',
    h1: 'Resize your signature to the exact size your form demands',
    lede: 'Exam, job and government portals reject signatures that are the wrong pixels or the wrong kilobytes. Upload a photo of your signature on paper — or draw it here — remove the paper background, and download an exact-size transparent PNG or white-background JPG that fits the limit.',
    points: ['140 × 60 and other exact presets', 'Under 10 / 20 / 50 KB targets', 'Transparent PNG or white JPG', 'Draw or upload — no upload to a server'],
    keywords: ['signature resizer', 'resize signature to 20kb', '140x60 signature', 'signature size 20kb', 'transparent signature png', 'signature maker online', 'signature photo size reducer'],
    description: 'Resize a signature image to exact form sizes such as 140×60px and under 10KB, 20KB or 50KB. Remove the paper background and download a transparent PNG or white JPG. Runs locally, no upload.',
    steps: [
      ['1. Upload or draw', 'Photograph your signature on plain paper, or draw it with finger, mouse or stylus. Everything stays in this browser tab.'],
      ['2. Clean the paper away', 'Paper-removal strength turns grey paper and shadows transparent while keeping ink edges smooth. Auto-crop trims empty margins.'],
      ['3. Pick exact size and limit', 'Choose 140 × 60 or another preset, set a maximum like under 20 KB, and download. The result shows final pixels and kilobytes, and warns if it is still over.']
    ],
    features: [
      ['Exact pixels, not “about right”', 'Presets cover 140 × 60, 200 × 80, 300 × 100 and larger document sizes, plus custom width and height. The preview is the exact output size.'],
      ['Exact kilobytes too', 'Set under 10 KB, 20 KB, 50 KB or a custom limit. JPG quality is searched automatically; PNG alpha is reduced in steps. If the limit cannot be met, the tool says so instead of silently shipping an oversized file.'],
      ['Transparent or white', 'Transparent PNG drops onto PDFs and documents without a white box. White JPG matches portals that demand a plain background.'],
      ['Paper cleanup with control', 'Threshold and edge-softness sliders handle shadows, ruled lines and grey scans. Raise strength for dirty paper; lower it if light pen strokes fade.'],
      ['Draw it here', 'No scanner needed: draw on the touch canvas with undo, clear, ink colour and pen width, then export at the same exact sizes.'],
      ['Your signature stays yours', 'Processing is local. This makes a signature image for forms that ask for your own signature — it is not a legal e-signature service and must not be used to copy someone else\u2019s signature.']
    ],
    faq: [
      ['What signature size do forms usually want?', 'A very common requirement is 140 × 60 pixels and under 20 KB, but every portal sets its own rule. Read the form\u2019s stated dimensions and file-size limit, then choose the matching preset or enter custom values.'],
      ['PNG or JPG for a signature upload?', 'If the portal accepts PNG, transparent PNG looks cleanest on documents. If it demands JPG or a white background, choose JPG — it also fits strict KB limits more easily.'],
      ['Why is my signature faint after paper removal?', 'Paper-removal strength is too high for light ink. Lower it until strokes are solid, and photograph the signature in even light on plain white paper with a dark pen.'],
      ['Can I draw my signature instead of uploading?', 'Yes. Switch to “Draw my signature”, use finger, mouse or stylus, undo strokes as needed, and export at the same exact sizes.'],
      ['Is my signature uploaded anywhere?', 'No. Uploaded photos and drawn strokes are processed in this browser tab only. Closing the tab discards them.'],
      ['Is this a legal digital signature?', 'No. This creates a signature image. Where a legally binding e-signature is required, use the signing method the receiving organisation specifies.']
    ]
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    icon: '📐',
    title: 'Resize Image Online Free — Exact Pixels, Batch, No Upload | LetitEdit',
    meta: 'Resize images to exact pixels for Instagram, YouTube, forms and documents. Batch resize with ZIP download, fit/fill modes and JPG, PNG or WebP output. No upload.',
    h1: 'Resize images to exact pixels — one or a whole batch',
    lede: 'Set an Instagram size, a YouTube thumbnail, a passport-style 413 × 531, or any custom width and height. Resize one photo or fifty at once, preview the result, and download individually or as a ZIP — locally, without uploading your images.',
    points: ['Social and form presets', 'Batch resize + ZIP', 'Fit, fill-crop or stretch', 'JPG, PNG or WebP output'],
    keywords: ['resize image online', 'image resizer', 'resize image for instagram', 'youtube thumbnail size resizer', 'resize photo to 413x531', 'batch image resizer', 'resize image in pixels'],
    description: 'Resize images to exact pixel sizes for social media, forms and documents. Batch processing with ZIP download, fit/fill/stretch modes and JPG, PNG or WebP output. No upload.',
    steps: [
      ['1. Add images', 'Drop one image or a batch of up to 50. Each file shows its current dimensions and size.'],
      ['2. Choose the size', 'Pick a preset like Instagram portrait 1080 × 1350, or set exact width × height, width only, height only, or a percentage.'],
      ['3. Resize and download', 'Preview the first result, process the batch, then download files individually or as one ZIP with before-and-after sizes.']
    ],
    features: [
      ['Presets for real specs', 'Instagram post, portrait and story, YouTube thumbnail, Facebook cover, X header, LinkedIn banner, WhatsApp profile, passport-style 413 × 531, signature box and A4 at 150 DPI.'],
      ['Fit, fill or stretch', 'Fit keeps the whole image with borders, fill centre-crops to cover the exact size, stretch distorts. You choose knowingly instead of the tool guessing.'],
      ['Batch with honest reporting', 'Every file reports new dimensions and kilobytes next to the original size. Failures are named per file, never hidden inside a ZIP.'],
      ['Pixels here, kilobytes there', 'This tool owns exact pixel dimensions. If a form limits file size instead, the Image Size Compressor targets exact KB — the tools cross-link rather than duplicate.'],
      ['HEIC where your browser can', 'iPhone HEIC photos open where the browser decodes them natively (Safari). Where it cannot, you get a clear explanation, not a fake conversion.'],
      ['Private and free', 'Local processing, no account, no watermark. Originals are never modified.']
    ],
    faq: [
      ['Will resizing make my image blurry?', 'Shrinking keeps quality well. Enlarging beyond the original pixels cannot invent detail, so large upscales look soft — the preview shows the result before you download.'],
      ['Fit or fill for social media?', 'Fill is usually right for covers and thumbnails because the frame is fully covered, at the cost of cropping edges. Fit keeps everything visible with borders in your chosen colour.'],
      ['Can I resize many images to the same size?', 'Yes, up to 50 at once with the same settings, downloaded as a ZIP. Width-only, height-only and percentage modes keep each image\u2019s own ratio.'],
      ['What is the difference from the image compressor?', 'The resizer changes pixel dimensions. The compressor changes file size in kilobytes, including exact targets like under 50 KB for form uploads.'],
      ['Are my images uploaded?', 'No. Decoding, resizing and encoding happen in this browser tab.'],
      ['Which formats can I open and save?', 'Open JPG, PNG, WebP, GIF, BMP, AVIF and HEIC where your browser supports them. Save JPG, PNG, WebP, or keep each file\u2019s original format.']
    ]
  },
  {
    slug: 'image-converter',
    name: 'Image Converter',
    icon: '🔄',
    title: 'Convert Images Online Free — JPG, PNG, WebP Batch | LetitEdit',
    meta: 'Convert images between JPG, PNG and WebP in batch, with quality control and ZIP download. Transparency handling explained before you convert. No upload.',
    h1: 'Convert JPG, PNG and WebP images in batch',
    lede: 'Turn PNG screenshots into small JPGs, JPG photos into WebP for a website, or WebP downloads into PNGs your software accepts. Convert up to 50 images at once, see before-and-after sizes, and download a ZIP — all locally.',
    points: ['JPG ⇄ PNG ⇄ WebP', 'Batch + ZIP download', 'Quality control', 'Transparency explained'],
    keywords: ['image converter', 'convert png to jpg', 'convert jpg to png', 'webp to jpg', 'jpg to webp', 'png to webp converter', 'batch image converter'],
    description: 'Convert images between JPG, PNG and WebP in batch with quality control, transparency background choice and ZIP download. Runs locally in your browser, no upload.',
    steps: [
      ['1. Add images', 'Drop up to 50 JPG, PNG or WebP files — GIF, BMP, AVIF and HEIC inputs also work where your browser can open them.'],
      ['2. Choose the target format', 'Pick JPG, PNG or WebP and set quality. The tool explains what happens to transparency before you convert.'],
      ['3. Convert and download', 'Each result shows its new size next to the original. Download individually or as one ZIP.']
    ],
    features: [
      ['Transparency, handled openly', 'PNG and WebP keep transparency. JPG cannot, so transparent areas flatten onto a background colour you choose — stated before conversion, not discovered after.'],
      ['Batch without the queue', 'Fifty files per batch, processed in your tab with per-file results. No server queue, no daily conversion cap.'],
      ['Quality you control', 'JPG and WebP quality slider from 30–100%. Higher quality means larger files; before-and-after kilobytes make the trade-off visible.'],
      ['WebP honesty', 'If your browser cannot encode WebP, the tool says so and suggests JPG or PNG instead of silently saving a different format with a .webp name.'],
      ['Metadata left behind', 'Re-encoding through the browser canvas does not carry EXIF location data into the new file — a quiet privacy benefit for photos you share.'],
      ['Free and local', 'No account, no watermark, no upload. Originals are untouched.']
    ],
    faq: [
      ['PNG to JPG or JPG to PNG — which way?', 'PNG to JPG makes photos much smaller but flattens transparency. JPG to PNG helps when software demands PNG or you will edit further, but files grow and quality does not improve.'],
      ['Why convert to WebP?', 'WebP is usually smaller than JPG at similar quality and keeps transparency, which suits websites. Some older software cannot open it, so keep JPG for maximum compatibility.'],
      ['What happens to transparent areas in JPG?', 'They are flattened onto the background colour you pick — white by default. Choose PNG or WebP output to keep transparency.'],
      ['Can I convert HEIC here?', 'Where your browser decodes HEIC natively (Safari), yes. The dedicated HEIC to JPG page explains the browser limits and your options where it cannot.'],
      ['Are images uploaded for conversion?', 'No. Decoding and encoding use your browser\u2019s built-in image engine in this tab.'],
      ['Why did a converted file get bigger?', 'Lossless PNG of a photograph is usually larger than the JPG it came from, and re-encoding at 100% quality can also grow files. The size report shows this per file.']
    ]
  },
  {
    slug: 'heic-to-jpg',
    name: 'HEIC to JPG Converter',
    icon: '🍎',
    title: 'HEIC to JPG Converter — Batch, No Upload | LetitEdit',
    meta: 'Convert iPhone HEIC photos to JPG or PNG in batch, locally in your browser where HEIC decoding is supported. Honest browser limits, ZIP download, no upload.',
    h1: 'Convert HEIC photos to JPG, without uploading them',
    lede: 'Windows, forms and print shops often reject iPhone HEIC photos. This converter uses your browser\u2019s built-in HEIC decoding — no upload, no conversion server — and tells you plainly when your browser cannot decode HEIC, with your options.',
    points: ['Batch HEIC → JPG/PNG', 'ZIP download', 'No upload, ever', 'Honest browser limits'],
    keywords: ['heic to jpg', 'convert heic to jpg', 'heic to jpg no upload', 'iphone photo to jpg', 'heic converter', 'heif to jpg'],
    description: 'Convert HEIC/HEIF iPhone photos to JPG or PNG in batch using native browser decoding, with ZIP download and honest unsupported-browser guidance. No upload.',
    steps: [
      ['1. Add HEIC photos', 'Drop up to 50 .heic or .heif files. Each is decoded locally by your browser — Safari on Apple devices usually can; many Windows/Android browsers cannot.'],
      ['2. Choose JPG or PNG', 'JPG works everywhere and stays small. PNG is lossless but much larger. Set JPG quality if needed.'],
      ['3. Convert and download', 'Download converted photos individually or as a ZIP. Files your browser cannot decode are reported with options, never silently skipped.']
    ],
    features: [
      ['No upload, no server conversion', 'Unlike most HEIC converters, your photos are never sent to a server. Decoding uses the browser engine already on your device.'],
      ['Honest about browser support', 'HEIC decoding is built into Safari on iPhone, iPad and Mac. Most Chrome, Edge and Firefox installs on Windows and Android cannot decode HEIC natively — this page says so up front instead of failing mysteriously.'],
      ['Batch with ZIP', 'Convert a whole album selection at once and download one ZIP, with per-file sizes.'],
      ['Quality control', 'JPG quality slider balances size and detail. PNG output is available when you need lossless pixels for editing.'],
      ['Location data not carried over', 'Converted files are freshly encoded in the browser and do not copy EXIF location metadata from the original.'],
      ['Clear next steps if unsupported', 'Use Safari on an Apple device, or set the iPhone to Most Compatible so new photos are JPG. The error message repeats these options where you need them.']
    ],
    faq: [
      ['Why does this work in Safari but not my Windows Chrome?', 'Apple builds HEIC decoding into Safari and its operating systems. Google and Mozilla generally do not ship HEIC decoding on Windows/Android, so those browsers cannot open the files natively. This tool uses native decoding only and does not upload your photos to work around it.'],
      ['Are my HEIC photos uploaded?', 'No. Files are decoded and re-encoded in this browser tab. If decoding is unsupported, the file simply stays on your device and you get an explanation.'],
      ['How do I stop my iPhone saving HEIC?', 'On the iPhone, open Settings → Camera → Formats and choose Most Compatible. New photos will be JPG. Existing HEIC photos still need conversion.'],
      ['JPG or PNG output?', 'JPG for sharing, forms and print — small and universally accepted. PNG only when you need lossless pixels for editing; expect much larger files.'],
      ['Will quality drop?', 'At 92% JPG quality the difference is hard to see. Choose PNG for a lossless copy of the decoded pixels, at a larger file size.'],
      ['Can I convert many photos at once?', 'Yes, up to 50 per batch, downloaded as a ZIP. Very large batches are limited by device memory and reported per file.']
    ]
  }
];

module.exports = { tools };
