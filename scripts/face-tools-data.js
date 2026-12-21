'use strict';

/* Content and workspace templates for the seven Face & Portrait tools.
 * Rendered by scripts/build-face-tools.js. Keep copy specific to each tool. */

const relatedCategory = {
  label: 'Face & Portrait Editing category',
  path: '/categories/face-portrait-editing/',
  icon: '👤'
};

const tools = [
  {
    slug: 'passport-photo-maker',
    path: '/media-and-motion/passport-photo-maker/',
    name: 'Passport Photo Maker',
    script: 'passport.js',
    bodyClass: 'fx-passport',
    themeColor: '#2563EB',
    title: 'Passport Photo Maker Online – Auto Crop & Size | LetitEdit',
    description:
      'Make a passport photo in your browser. Auto-crop to US, UK, Canada, Australia, ICAO, Pakistan or India sizes and download a 300 DPI JPEG. No upload.',
    h1: 'Passport Photo Maker Online',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Turn a phone portrait into a correctly framed passport or visa photo. The face is detected on your device, the crop is fitted to the document you choose, and a head-height guide shows whether the framing is inside the published range. No account, no upload and no cloud processing.',
    heroNote: 'Face detection and background separation run locally in this tab.',
    points: [
      'Face detection on your device',
      'US, UK, Canada, Australia, ICAO, Pakistan and India presets',
      'Head-height and eye-line checks',
      '300 DPI JPEG download'
    ],
    artTitle: 'passport-portrait.jpg',
    artFloat: 'Auto-framed',
    artFloatSub: 'Head + eye guides',
    articleEyebrow: 'Passport photo guide',
    ctaTitle: 'Frame a passport photo without uploading it.',
    ctaText: 'Open the local workspace, choose a document preset and download a print-ready JPEG.',
    features: [
      'Local face detection with BlazeFace',
      'Country and ICAO document presets',
      'Automatic head-height framing',
      'Head and eye-line guides',
      'Optional local background replacement',
      '300 DPI JPEG output',
      'No upload, no account and no paid API'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'JPEG · 300 DPI'],
      ['US size', '600 × 600 px'],
      ['UK / ICAO / Pakistan', '413 × 531 px'],
      ['Face model', 'BlazeFace short-range'],
      ['Background', 'Selfie Segmenter'],
      ['Processing', 'On your device'],
      ['Limit', '30 MB · 6000 px'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Passport photo workspace</span>
        <span class="fx-chrome-badge">Ready</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Frame a passport or visa photo</h2>
          <p>Add a portrait, choose the document, adjust the crop and download. The original photo is never modified or uploaded.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><circle cx="12" cy="10" r="3.2"/><path d="M8 18c.6-2.1 2.1-3.2 4-3.2s3.4 1.1 4 3.2"/></svg>
        </span>
        <strong>Drop a portrait here</strong>
        <span>JPG, PNG or WebP · up to 30 MB · at least 600 px wide</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">No upload. Face detection and cropping stay in this browser tab.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Live crop preview</strong>
            <span>Drag the photo to reposition</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Passport photo crop preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span>
              <span class="fx-pill" data-head-check>Head —</span>
              <span class="fx-pill" data-eye-check hidden>Eye line —</span>
            </span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Passport photo settings">
          <div class="fx-control-group">
            <label class="fx-label" for="fx-preset">Document preset</label>
            <select class="fx-select" id="fx-preset" data-preset>
              <option value="us">United States — passport (2 × 2 in)</option>
              <option value="uk">United Kingdom — passport (35 × 45 mm)</option>
              <option value="ca">Canada — passport (50 × 70 mm)</option>
              <option value="au">Australia — passport (35 × 45 mm)</option>
              <option value="icao">ICAO / Schengen — 35 × 45 mm</option>
              <option value="pk">Pakistan — passport / CNIC (35 × 45 mm)</option>
              <option value="in">India — passport / visa (2 × 2 in)</option>
            </select>
            <p class="fx-help" data-preset-note></p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-zoom">Zoom <span data-zoom-value>100%</span></label>
            <input class="fx-range" id="fx-zoom" data-zoom type="range" min="0.7" max="1.6" step="0.01" value="1">
            <p class="fx-help">Drag the photo to reposition it, pinch to zoom on touch screens, or use this slider. A small zoom-out adds headroom; zooming in fills more of the frame.</p>
          </div>

          <details class="fx-details">
            <summary>Fine positioning</summary>
            <div class="fx-details-body">
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-x">Horizontal <span data-offset-x-value>0</span></label>
                <input class="fx-range" id="fx-offset-x" data-offset-x type="range" min="-100" max="100" step="1" value="0">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-y">Vertical <span data-offset-y-value>0</span></label>
                <input class="fx-range" id="fx-offset-y" data-offset-y type="range" min="-100" max="100" step="1" value="0">
              </div>
            </div>
          </details>

          <div class="fx-control-group">
            <span class="fx-label">Background</span>
            <div class="fx-swatches" data-background>
              <button class="fx-swatch" type="button" data-color="#ffffff" style="--swatch:#ffffff" aria-label="White background" aria-pressed="true"></button>
              <button class="fx-swatch" type="button" data-color="#f7f6f2" style="--swatch:#f7f6f2" aria-label="Off-white background" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-color="#eeeeee" style="--swatch:#eeeeee" aria-label="Light grey background" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-color="#f5efe3" style="--swatch:#f5efe3" aria-label="Cream background" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-color="#dbeafe" style="--swatch:#dbeafe" aria-label="Light blue background" aria-pressed="false"></button>
            </div>
            <label class="fx-check"><input type="checkbox" data-clean> Clean the background with local segmentation</label>
            <p class="fx-help">Background separation is approximate. Fine hair, glasses and soft shoulders can show edges. Check the result before submitting.</p>
          </div>

          <label class="fx-check"><input type="checkbox" data-guides checked> Show head and eye guides</label>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-max-kb">Maximum file size</label>
            <select class="fx-select" id="fx-max-kb" data-max-kb>
              <option value="0">No limit (best quality)</option>
              <option value="20">Under 20 KB</option>
              <option value="50">Under 50 KB</option>
              <option value="100">Under 100 KB</option>
            </select>
            <p class="fx-help">For portals with an upload limit (for example under 20 KB or 50 KB). Quality is lowered to fit; dimensions stay at the preset size. Need printed copies? Use <strong>Download 4×6 print sheet</strong> below.</p>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>JPEG · 300 DPI</b>
          <span class="fx-pill is-ok">On-device</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-secondary" type="button" data-download-sheet>Download 4×6 print sheet</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download passport photo</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What this passport photo maker does',
        html: `<p>A passport photo has two jobs: it has to look like you, and it has to fit a strict geometric template. This tool handles the second job. It finds the face in your photo, calculates a crop from the chosen document preset, and places the head inside a guide based on the published head-height range. You can then fine-tune the position and download a JPEG at the correct pixel dimensions.</p>
<p>The tool is deliberately conservative. It does not smooth skin, change your expression, reshape your face or generate a new person. It crops, scales and optionally replaces the background. The photo still has to be recent, in focus, evenly lit and taken from the right angle. A crop cannot repair a blurry photo or a tilted head.</p>`,
      },
      {
        h2: 'How to make a passport photo',
        html: `<ol>
<li><strong>Add a portrait.</strong> Drag a photo onto the workspace or choose a file. A phone photo taken at eye level against a plain wall works best. The file stays in the browser.</li>
<li><strong>Choose the document.</strong> Select the country or the ICAO preset. The output size, head-height target and background suggestion change with the preset.</li>
<li><strong>Check the guides.</strong> The dashed oval shows the target head area and the horizontal line shows the approximate eye line. The pills below the preview report the head percentage and, for presets that publish it, the eye-line percentage.</li>
<li><strong>Adjust if needed.</strong> Drag the preview or use the zoom and fine-position sliders. Keep both ears visible where the rules require it, and leave space above the head.</li>
<li><strong>Clean the background only if necessary.</strong> Turn on local segmentation for a plain colour background. Inspect the hair and shoulder edges; a naturally plain wall is usually better than a cut-out.</li>
<li><strong>Download and check.</strong> The JPEG is written at the preset dimensions at 300 DPI. Read the current rules of the authority receiving your application before you submit it.</li>
</ol>`,
      },
      {
        h2: 'Passport and visa photo sizes by country',
        html: `<p>The presets in the tool follow the published framing rules below. Rules change, and application channels sometimes add their own file-size or recency conditions. Always confirm the current requirements with the passport office, embassy or visa portal that will receive the photo.</p>
<div class="fx-table-wrap">
<table class="fx-table">
<thead><tr><th>Document</th><th>Output</th><th>Head height</th><th>Background</th></tr></thead>
<tbody>
<tr><td>United States passport / visa</td><td>2 × 2 in · 600 × 600 px</td><td>50–69% of the frame (25–35 mm)</td><td>Plain white or off-white</td></tr>
<tr><td>United Kingdom passport</td><td>35 × 45 mm · 413 × 531 px</td><td>29–34 mm</td><td>Plain cream or light grey</td></tr>
<tr><td>Canada passport</td><td>50 × 70 mm · 591 × 827 px</td><td>31–36 mm</td><td>Plain white or light</td></tr>
<tr><td>Australia passport</td><td>35 × 45 mm · 413 × 531 px</td><td>32–36 mm</td><td>Plain white or light grey</td></tr>
<tr><td>Pakistan passport / CNIC style</td><td>35 × 45 mm · 413 × 531 px</td><td>About 32–36 mm (guide)</td><td>Plain white</td></tr>
<tr><td>ICAO / Schengen baseline</td><td>35 × 45 mm · 413 × 531 px</td><td>About 70–80% of the frame</td><td>Plain light background</td></tr>
<tr><td>India passport / visa</td><td>2 × 2 in · 600 × 600 px</td><td>25–35 mm · eye line 28–35 mm</td><td>Plain light background</td></tr>
</tbody>
</table>
</div>
<p>The US digital visa photo is a special case: it is square, but the head is measured as a percentage of the image height rather than in millimetres. The 600 × 600 px preset is sized for that digital route; a printed 2 × 2 inch photo uses the same proportions.</p>
<p><strong>Sources checked for these presets:</strong> <a href="https://travel.state.gov/content/travel/en/passports/how-apply/photos.html" target="_blank" rel="noopener noreferrer">US Department of State — passport photos</a>, <a href="https://www.gov.uk/photos-for-passports" target="_blank" rel="noopener noreferrer">GOV.UK — photos for passports</a>, <a href="https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html" target="_blank" rel="noopener noreferrer">Government of Canada — passport photos</a>, <a href="https://www.passports.gov.au/photos" target="_blank" rel="noopener noreferrer">Australian Passport Office — photos</a>, <a href="https://www.icao.int/publications/pages/publication.aspx?docnum=9303" target="_blank" rel="noopener noreferrer">ICAO Doc 9303</a> and <a href="https://www.passportindia.gov.in/" target="_blank" rel="noopener noreferrer">Passport Seva (India)</a>. The pages were checked on 4 December 2026. Rules can change, and a visa portal may add its own file-size or recency conditions.</p>`,
      },
      {
        h2: 'Pakistan passport & CNIC photo (35×45 mm)',
        html: `<p>Choose the <strong>Pakistan — passport / CNIC (35 × 45 mm)</strong> preset to frame a 35 × 45 mm photo at 413 × 531 pixels (300 DPI) on a plain white background, with the same head-height guide as the other 35 × 45 mm presets. If your portal also limits the upload size, set <strong>Maximum file size</strong> to under 20 KB or 50 KB before downloading; the JPEG quality is lowered to fit while the pixel dimensions stay exact. You can also download a 4 × 6 inch print sheet with multiple copies to cut out.</p>
<p>Rules differ by portal and change over time: background colour, head size, recency, glasses and file-size limits are set by the office or website receiving your application. Check the official form's current instructions before you submit. This tool helps with size and framing only — acceptance is not guaranteed.</p>`,
      },
      {
        h2: 'Head size, eye line and margins explained',
        html: `<p>Passport framing is measured from the bottom of the chin to the top of the head, including hair. The camera-to-face distance controls that measurement. If the head is too small, the photo looks like a full-body portrait cropped down; if it is too large, the top of the head or the chin is clipped.</p>
<p>The tool estimates the head from the detected face box. BlazeFace returns a tight box around the visible face, so the estimate adds a margin above the eyebrows for the forehead and hair. That estimate is a guide, not a legal measurement. Very tall hair, a head covering, a beard or a steep camera angle can move the true crown. Use the zoom control and the preview, then compare the result with the official template for your document.</p>
<p>The eye line matters for US and some Indian applications. The tool reads the eye keypoints returned by the detector and reports where they land from the bottom of the frame. If the eye-line pill is amber, adjust the vertical position or zoom until it turns green.</p>`,
      },
      {
        h2: 'Background replacement and its limits',
        html: `<p>A plain background is one of the most common rejection reasons. The optional background tool uses the Selfie Segmenter model to separate the person from the scene, then fills the frame with the selected colour. It runs locally and does not upload the photo.</p>
<p>Segmentation is good at the main body outline and less reliable around flyaway hair, glasses, ears, shoulders and low-contrast clothing. A cut-out can also remove a shadow that the original scene needed. For a passport photo, a real plain wall with even lighting is usually more convincing than a synthetic background. If you use the cut-out, zoom in and check the edge before you download.</p>
<div class="fx-note"><p><strong>No acceptance guarantee.</strong> This tool helps with dimensions and framing. It cannot verify identity, recency, expression, lighting, glasses rules, head coverings or the specific upload limits of an application portal. The issuing authority makes the final decision.</p></div>`,
      },
      {
        h2: 'Privacy, formats and browser support',
        html: `<p>Your photo is decoded, analysed, cropped and encoded in this browser tab. The face detector and segmenter are downloaded from LetitEdit as local model files, but the image itself is not sent to LetitEdit or to a third party. Closing the tab clears the working image.</p>
<p>JPG, PNG, WebP and GIF files are accepted when the browser can decode them. The input limit is 30 MB and 6000 pixels on the longest side. Very large phone photos are downscaled to a safe working size before detection. The output is a JPEG at the preset dimensions with a 300 DPI metadata tag. A 600 × 600 US file is about 2 × 2 inches when printed at 300 DPI; a 413 × 531 file is 35 × 45 mm.</p>
<p>The workspace needs JavaScript, WebAssembly and canvas. Current desktop Chrome, Edge, Firefox and Safari support the stack. Mobile browsers can run the detector and segmenter, but a large photo may take longer and use more memory. If a model fails to load, the page reports the failure instead of producing a broken file.</p>`,
      },
      {
        h2: 'Common passport photo mistakes',
        html: `<ul>
<li><strong>Head too small.</strong> The most common framing error. Use the preset and let the tool fill the frame.</li>
<li><strong>Cropped crown or chin.</strong> Zoom out slightly and check the top margin.</li>
<li><strong>Tilted or turned head.</strong> A crop cannot correct a three-quarter view. Retake the photo facing the camera.</li>
<li><strong>Shadows behind the head.</strong> Move away from the wall and use soft, even light.</li>
<li><strong>Glasses.</strong> Many countries now ban glasses entirely. Check the current rule before editing.</li>
<li><strong>Old or filtered photos.</strong> Use a recent, unedited original. Beauty filters can change skin texture and face shape.</li>
<li><strong>Wrong file for the portal.</strong> Some online forms want a specific pixel range or file size, not only the print size.</li>
</ul>`,
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>This is a framing and background tool, not an automated compliance check. It does not measure the physical print with a ruler, detect red-eye, judge expression, verify that the photo is recent or confirm that a head covering is acceptable. It also cannot guarantee that a border officer or visa officer will accept the result.</p>
<p>Very small source photos may become soft when enlarged. A face that is partly hidden, turned more than a few degrees or lit from one side may not be detected. If no face is found, the tool still lets you position a manual crop, but the head-height estimate is less reliable. Use the largest, sharpest original you have.</p>`,
      }
    ],
    faqs: [
      {
        q: 'Is this passport photo maker free?',
        a: 'Yes. The face detector, segmenter and crop run in your browser. There is no account, subscription, credit card or paid inference service.'
      },
      {
        q: 'Does it upload my photo?',
        a: 'No. The image is decoded and processed in this browser tab. The model files are downloaded from LetitEdit, but the photo itself is not sent to LetitEdit or to a third party.'
      },
      {
        q: 'Which countries are supported?',
        a: 'The presets cover the United States, United Kingdom, Canada, Australia, an ICAO/Schengen 35 × 45 mm baseline, Pakistan (35 × 45 mm passport/CNIC style) and India. Other countries often use the ICAO baseline, but confirm their national rules before submitting.'
      },
      {
        q: 'Can I use it for a US visa photo?',
        a: 'The US preset uses the square 2 × 2 inch framing and the 50–69% head-height range used for US visa and passport photos. The digital visa route may also require a specific file size and a plain white background. Check the current State Department instructions before uploading.'
      },
      {
        q: 'What size is a passport photo?',
        a: 'Common sizes are 2 × 2 inches (51 × 51 mm) for the US and India, and 35 × 45 mm for the UK, Australia, Schengen countries and many ICAO-based documents. Canada uses 50 × 70 mm. The head height is usually the stricter measurement.'
      },
      {
        q: 'Why does the tool say no face was detected?',
        a: 'The face may be turned, partly covered, very small in the frame or poorly lit. Try a sharper, front-facing photo. You can still use the manual crop and position controls, but the head-height estimate will be less reliable.'
      },
      {
        q: 'Can it change the background to white?',
        a: 'Yes, optionally. The local Selfie Segmenter separates the person and fills the background with the selected colour. Hair and shoulder edges can be imperfect, so inspect the preview. A real plain background is usually better.'
      },
      {
        q: 'Is the downloaded photo guaranteed to be accepted?',
        a: 'No. The tool helps with dimensions, head size and background, but it cannot verify recency, expression, lighting, identity or every rule of a specific application. The passport office, embassy or visa portal makes the final decision.'
      },
      {
        q: 'Does it work on a phone?',
        a: 'The page is mobile-first and the controls are touch-sized. Face detection and segmentation can run on a modern phone, but a large photo may take longer and use more memory than on a desktop. If the browser runs out of memory, try a smaller image.'
      },
      {
        q: 'What resolution is the download?',
        a: 'The output matches the preset: 600 × 600 px for the US and India, 413 × 531 px for the UK, Australia and ICAO, and 591 × 827 px for Canada. Each is tagged at 300 DPI for printing.'
      }
    ],
    related: [
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🗜️' },
      { label: 'Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' }
    ]
  }
,{
    slug: 'face-blur',
    path: '/media-and-motion/face-blur/',
    name: 'Face Blur',
    script: 'face-blur.js',
    bodyClass: 'fx-blur',
    themeColor: '#7C3AED',
    title: 'Blur or Pixelate Faces in a Photo Online – Free | LetitEdit',
    description:
      'Blur or pixelate faces in a photo in your browser. Detect several faces at once, adjust the strength, add a missed face manually and download a PNG. No upload.',
    h1: 'Blur or Pixelate Faces in a Photo',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Hide identifying faces before you share a photo. The detector finds faces on your device, every face is selected by default, and you choose a soft blur or a hard pixelate. If someone is turned away or partly hidden, draw a box over them yourself. Nothing is uploaded.',
    heroNote: 'Face detection runs locally. The photo never leaves this tab.',
    points: [
      'Detects multiple faces at once',
      'Soft blur or mosaic pixelate',
      'Manual box for missed faces',
      'PNG download at full resolution'
    ],
    artTitle: 'group-photo.jpg',
    artFloat: '2 faces found',
    artFloatSub: 'Review before export',
    articleEyebrow: 'Face privacy guide',
    ctaTitle: 'Check every face before you share the photo.',
    ctaText: 'Blur or pixelate on your device, review the result, then download a clean PNG.',
    features: [
      'Multi-face detection with BlazeFace',
      'Blur and pixelate modes',
      'Adjustable strength and coverage',
      'Manual boxes for missed faces',
      'Click a face to exclude it',
      'Full-resolution PNG export',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'PNG'],
      ['Faces', 'Multiple, selectable'],
      ['Modes', 'Blur · Pixelate'],
      ['Manual boxes', 'Up to 12'],
      ['Face model', 'BlazeFace short-range'],
      ['Processing', 'On your device'],
      ['Limit', '30 MB · 6000 px'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Face blur workspace</span>
        <span class="fx-chrome-badge">Local</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Hide every identifying face</h2>
          <p>Add a photo and check the detected faces. Click a box to include or exclude it, or draw a box over a face the detector missed.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 3.4 9.7 5.4a1.6 1.6 0 0 1 0 1.2 15 15 0 0 1-2.3 3"/><path d="M6.5 7.7A15.4 15.4 0 0 0 2.3 11.4a1.6 1.6 0 0 0 0 1.2C3.5 14.6 7 18 12 18a10 10 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>
        </span>
        <strong>Drop a photo with one or more faces</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">The detector and pixelation run in this browser tab. No upload.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Preview</strong>
            <span data-hint>Click a box to include or exclude a face.</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Face blur preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill" data-face-count>0 selected</span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Face blur settings">
          <div class="fx-control-group">
            <span class="fx-label">Privacy effect</span>
            <div class="fx-seg" data-mode>
              <button type="button" data-value="blur" aria-pressed="true">Blur</button>
              <button type="button" data-value="pixelate" aria-pressed="false">Pixelate</button>
            </div>
            <p class="fx-help">Blur is softer and more natural. Pixelate is a visible mosaic that reads clearly as redacted.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-strength">Strength <span data-strength-value>65%</span></label>
            <input class="fx-range" id="fx-strength" data-strength type="range" min="10" max="100" step="1" value="65">
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-coverage">Box coverage <span data-coverage-value>115%</span></label>
            <input class="fx-range" id="fx-coverage" data-coverage type="range" min="100" max="165" step="1" value="115">
            <p class="fx-help">A slightly larger box hides ears, hairline and chin. It can also cover a neighbouring person.</p>
          </div>

          <div class="fx-control-group">
            <span class="fx-label">Detected faces</span>
            <div class="fx-face-list" data-faces></div>
            <div class="fx-control-actions">
              <button class="fx-btn fx-btn-secondary fx-btn-small" type="button" data-draw aria-pressed="false">Draw a missed face</button>
              <button class="fx-btn fx-btn-ghost fx-btn-small" type="button" data-clear>Clear boxes</button>
            </div>
            <p class="fx-help">Manual boxes cover the face as drawn. They are not saved after you close the page.</p>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>PNG · full resolution</b>
          <span class="fx-pill is-ok">On-device</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download blurred photo</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What this face blur tool does',
        html: `<p>This tool finds faces in a photo and replaces each selected face area with either a soft blur or a blocky pixelate. It is built for the ordinary privacy job: a group photo, a screenshot, a classroom picture or a marketplace listing where faces should not be identifiable.</p>
<p>Detection happens in the browser with a small face model. Each detection becomes a box that you can inspect, include or exclude. The blur itself is applied to the full-resolution image only when you download, so the exported PNG stays as sharp as the original everywhere outside the redacted areas.</p>`
      },
      {
        h2: 'How to blur a face in a photo',
        html: `<ol>
<li><strong>Add the photo.</strong> Drag it into the workspace or choose a file. The image is decoded locally.</li>
<li><strong>Review the boxes.</strong> Every detected face is selected by default. Click a box in the preview, or a checkbox in the sidebar, to include or exclude that person.</li>
<li><strong>Choose blur or pixelate.</strong> Blur looks like an out-of-focus area. Pixelate produces a mosaic that is unmistakably a redaction.</li>
<li><strong>Set the strength.</strong> Higher values hide more detail. Very low blur can leave an identifiable outline, so check the result at 100%.</li>
<li><strong>Cover missed faces.</strong> Turn on “Draw a missed face”, then drag a box over anyone the detector did not find. You can add up to 12 manual boxes.</li>
<li><strong>Download the PNG.</strong> The export is rendered at the working resolution of the photo. The original file on your device is not changed.</li>
</ol>`
      },
      {
        h2: 'Blur or pixelate: which should you use?',
        html: `<p>Blur is the better choice when the photo should still look natural: a family picture, a school newsletter or a public event. A soft Gaussian-style blur keeps the shape of the scene while removing facial detail.</p>
<p>Pixelate is better when the point is obvious redaction: a screenshot of a chat, a document, a witness photo or anything where a viewer should immediately understand that a person has been deliberately hidden. A mosaic also survives resizing and re-compression more predictably than a light blur, because the blocks are large and high-contrast.</p>
<p>Neither effect is a cryptographic guarantee. Modern reconstruction and face-matching tools can sometimes work with weak blur, low-resolution originals or multiple photos of the same person. If the risk is serious, remove the photo entirely rather than relying on a filter.</p>`
      },
      {
        h2: 'When people blur faces',
        html: `<ul>
<li><strong>Social media.</strong> Hiding friends, children or bystanders before posting a public photo.</li>
<li><strong>Marketplace and classified listings.</strong> Showing a product or room without exposing the people in the background.</li>
<li><strong>Work and school material.</strong> Sharing examples without identifying students, clients or colleagues.</li>
<li><strong>Screenshots.</strong> Hiding avatars and profile photos in a chat or comment thread.</li>
<li><strong>Research and journalism.</strong> Reducing identification risk in published images, subject to the standards of the publication.</li>
<li><strong>Personal safety.</strong> Removing a face from a photo that is being reused or reposted elsewhere.</li>
</ul>
<p>Blurring a face does not remove other identifiers. Tattoos, clothing, licence plates, house numbers, usernames and background landmarks can still identify someone. Review the whole image, not only the faces.</p>`
      },
      {
        h2: 'What face detection can and cannot find',
        html: `<p>The detector is a short-range face model. It works best on front-facing faces that are reasonably large in the frame, evenly lit and not heavily occluded. It can usually find several people in a group photo, including faces at different scales.</p>
<p>It may miss a face that is turned to the side, covered by a mask or hand, very small in a wide shot, strongly backlit, or partly outside the frame. It can also produce a box around a face-like pattern in a poster or on a screen. That is why every render is a preview and every box can be toggled. The manual draw tool exists for exactly these cases.</p>
<p>Very large images are downscaled for detection but the blur is applied to the exported resolution. If the photo is enormous, the browser may take longer to decode and encode it. The input limit is 30 MB and 6000 pixels on the longest side.</p>`
      },
      {
        h2: 'Privacy and file handling',
        html: `<p>The photo is decoded, analysed, redacted and encoded in this browser tab. The face model is downloaded from LetitEdit as a local file, but the image is never sent to LetitEdit or to a third-party inference service. There is no account, upload queue or server-side copy to delete.</p>
<p>The download is a PNG so the redacted areas are not re-compressed by a JPEG encoder. PNG files are larger than JPEGs, which matters if you are posting to a platform with a tight file-size limit. If you need a smaller file, run the PNG through an image compressor after checking that the blur is still strong enough.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>This is a visual privacy tool, not an anonymity system. It does not detect every face, it does not understand who should be hidden, and it cannot remove voices, names, metadata or background clues. It also cannot guarantee that a determined person will not recognise someone from context, posture or clothing.</p>
<p>Blur strength is a trade-off. Too little and facial features remain; too much and the box becomes an obvious dark smear that draws attention. Check the exported file at 100% and, for sensitive material, ask someone else to look at it before publishing.</p>`
      }
    ],
    faqs: [
      { q: 'Is this face blur tool free?', a: 'Yes. Detection and blurring run in your browser. There is no account, subscription, watermark or paid API.' },
      { q: 'Does it upload my photo?', a: 'No. The photo stays in this browser tab. Only the local face model and runtime are downloaded from LetitEdit.' },
      { q: 'Can it blur more than one face?', a: 'Yes. Every detected face is selected by default and can be toggled individually. You can also draw up to 12 additional boxes.' },
      { q: 'What is the difference between blur and pixelate?', a: 'Blur softens the face with an out-of-focus effect. Pixelate replaces it with large coloured blocks. Pixelate is usually clearer as an intentional redaction.' },
      { q: 'Can it blur a face in a video?', a: 'No. This version works on still images only. Video face tracking needs frame-by-frame processing and a different export pipeline.' },
      { q: 'Why did it miss a face?', a: 'The face may be turned, covered, very small, badly lit or partly outside the frame. Use the manual draw tool, or try a sharper photo.' },
      { q: 'Is the blur reversible?', a: 'No, the exported pixels are replaced. However, weak blur can sometimes be partially reconstructed by specialised tools, so use a strong setting for sensitive images.' },
      { q: 'Does it remove EXIF metadata?', a: 'The exported canvas is a new PNG, so camera EXIF is not carried over. Other visible clues in the image remain.' },
      { q: 'What resolution is the download?', a: 'The export uses the working resolution of the loaded photo, up to 3000 pixels on the longest side, so the unblurred areas keep their detail.' },
      { q: 'Can I use it on a phone?', a: 'Yes. The page is mobile-first, the controls are touch-sized and the preview supports drag. A very large photo may be slower on a phone than on a desktop.' }
    ],
    related: [
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🗜️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' }
    ]
  }
,{
    slug: 'portrait-background-blur',
    path: '/media-and-motion/portrait-background-blur/',
    name: 'Portrait Background Blur',
    script: 'portrait-blur.js',
    bodyClass: 'fx-bgblur',
    themeColor: '#0891B2',
    title: 'Portrait Background Blur Online – Real Bokeh | LetitEdit',
    description:
      'Blur a portrait background in your browser. Local person segmentation keeps the subject sharp, with adjustable blur, dim, bloom and edge feather. No upload.',
    h1: 'Portrait Background Blur Online',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Create a shallow-depth-of-field look without a DSLR. A local segmentation model separates the person from the scene, then the background is blurred, dimmed and softened while the face and clothing stay sharp. The photo is processed on your device.',
    heroNote: 'Segmentation and blur run locally. Nothing is uploaded.',
    points: [
      'Real person segmentation, not a vignette',
      'Adjustable blur, dim and bloom',
      'Feathered hair and shoulder edges',
      'JPEG or PNG download'
    ],
    artTitle: 'portrait-blur.jpg',
    artFloat: 'Subject sharp',
    artFloatSub: 'Background softened',
    articleEyebrow: 'Portrait blur guide',
    ctaTitle: 'Get the portrait look without the lens.',
    ctaText: 'Separate the subject on your device, tune the background and download the result.',
    features: [
      'On-device person segmentation',
      'Blur strength from subtle to strong',
      'Background dim and bloom controls',
      'Edge feather for hair and shoulders',
      'Up to 3000 px export',
      'JPEG and PNG output',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'JPEG · PNG'],
      ['Model', 'MediaPipe Selfie Segmenter'],
      ['Blur', '0–100%'],
      ['Export', 'Up to 3000 px'],
      ['Processing', 'On your device'],
      ['Limit', '30 MB · 6000 px'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Portrait background blur</span>
        <span class="fx-chrome-badge">On-device</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Soften the background, keep the person</h2>
          <p>Add a portrait. The person is separated locally, then the scene behind them is blurred. Tune the strength and check the hair edge before downloading.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c.7-3.4 3.2-5.2 7-5.2s6.3 1.8 7 5.2"/><path d="M3 3l18 18"/></svg>
        </span>
        <strong>Drop a portrait</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">A clear person against a visible background gives the cleanest cut-out.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-loading" data-loading hidden>
        <span class="fx-spinner" aria-hidden="true"></span>
        <span data-loading-text>Separating the portrait from the background on your device…</span>
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Live preview</strong>
            <span>Background generated locally</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Portrait background blur preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill">Subject sharp</span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Background blur settings">
          <div class="fx-control-group">
            <label class="fx-label" for="fx-amount">Blur strength <span data-amount-value>55%</span></label>
            <input class="fx-range" id="fx-amount" data-amount type="range" min="0" max="100" step="1" value="55">
            <p class="fx-help">Low values suggest a wide aperture. High values remove most background detail.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-dim">Background dim <span data-dim-value>12</span></label>
            <input class="fx-range" id="fx-dim" data-dim type="range" min="0" max="60" step="1" value="12">
            <p class="fx-help">Darkening the background separates a light subject and hides distractions.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-bloom">Bloom <span data-bloom-value>25%</span></label>
            <input class="fx-range" id="fx-bloom" data-bloom type="range" min="0" max="100" step="1" value="25">
            <p class="fx-help">Adds a soft glow from bright areas in the background. Useful for backlit portraits.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-feather">Edge feather <span data-feather-value>35%</span></label>
            <input class="fx-range" id="fx-feather" data-feather type="range" min="0" max="100" step="1" value="35">
            <p class="fx-help">Blends the cut-out edge. Too much softens the face outline; too little shows a hard rim.</p>
          </div>

          <div class="fx-control-group">
            <span class="fx-label">Download format</span>
            <div class="fx-seg" data-format>
              <button type="button" data-value="jpeg" aria-pressed="true">JPEG</button>
              <button type="button" data-value="png" aria-pressed="false">PNG</button>
            </div>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>Up to 3000 px</b>
          <span class="fx-pill is-ok">On-device</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download blurred portrait</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What portrait background blur does',
        html: `<p>This tool separates the person from the background and applies a blur to the scene behind them. It is the browser equivalent of a fast portrait lens: the face and clothing stay sharp while the room, street or office melts into soft shapes.</p>
<p>Unlike a simple radial blur or a CSS filter over the whole image, the person is segmented first. The blur is only applied outside the subject. That is why the eyes, hair and clothing keep their detail instead of looking like a filtered photo.</p>`
      },
      {
        h2: 'How to blur the background of a portrait',
        html: `<ol>
<li><strong>Choose a portrait.</strong> A person who fills a good part of the frame works best. The background should be visible on both sides of the subject.</li>
<li><strong>Wait for segmentation.</strong> The first run downloads and starts the local model. The status line reports when the mask is ready.</li>
<li><strong>Set the blur.</strong> Start around 40–60%. Increase it until the background stops competing with the face.</li>
<li><strong>Add dim or bloom if needed.</strong> Dim helps a busy or bright background. Bloom adds a soft glow around highlights.</li>
<li><strong>Check the edges.</strong> Look at hair, ears, glasses and shoulders at 100%. Adjust edge feather to blend the cut-out.</li>
<li><strong>Download.</strong> Choose JPEG for a smaller file or PNG for maximum quality. The export is rendered at up to 3000 pixels on the longest side.</li>
</ol>`
      },
      {
        h2: 'Why real segmentation matters',
        html: `<p>A common shortcut is to blur the whole image and then paste a sharp copy of the original on top with a soft oval mask. That approach fails as soon as the person is not an oval: hair disappears, shoulders get a halo, and the effect breaks when the subject is off-centre.</p>
<p>This tool uses a person-segmentation model that returns a per-pixel mask. The mask follows the silhouette rather than a fixed shape. It is still an approximation. Fine flyaway hair, transparent glasses frames, a scarf and low-contrast clothing can confuse it. The edge feather control exists to make those imperfections less visible, not to remove them.</p>`
      },
      {
        h2: 'Bokeh, depth of field and phone portraits',
        html: `<p>Optical bokeh comes from a wide aperture and a close subject. Out-of-focus highlights become soft discs, and the blur increases with distance from the focal plane. A software blur is flatter: it applies a similar amount everywhere behind the subject.</p>
<p>That difference is most visible when the background has strong depth, such as a corridor or a row of lights. You can reduce the artificial look by keeping the blur moderate, adding a little bloom, and avoiding a background with sharp text or faces that would normally remain readable.</p>
<p>Many phones already offer a portrait mode. If you still have the original, use it: optical or sensor-assisted depth usually beats a post-processed cut-out. This tool is for photos where portrait mode was not used, or where the phone's effect was too weak.</p>`
      },
      {
        h2: 'Photos that work best',
        html: `<ul>
<li><strong>Clear separation.</strong> The person should not blend into a wall of the same colour.</li>
<li><strong>Good light on the face.</strong> Blur cannot fix an underexposed subject.</li>
<li><strong>Visible shoulders.</strong> A head floating at the edge of the frame gives the segmenter less to work with.</li>
<li><strong>No mirror or window confusion.</strong> Reflections can be classified as part of the person or the background.</li>
<li><strong>Reasonable resolution.</strong> A sharp 12 MP photo is better than a soft crop from a group shot.</li>
</ul>
<p>The tool also works for pets, products worn by a person and full-body shots, but the model is trained primarily on people. Always inspect the result rather than assuming the mask is perfect.</p>`
      },
      {
        h2: 'Privacy and processing',
        html: `<p>The image, mask and rendered result stay in this browser tab. The segmentation model and WebAssembly runtime are downloaded from LetitEdit, but the photo is not uploaded to a server. There is no account and no server-side copy.</p>
<p>The first run can take a few seconds while the runtime and model initialise. Later renders reuse the loaded model and cached mask, so moving a slider is fast. Closing the tab clears the working image and mask.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>This is a convincing background effect, not a physical lens. It cannot recover detail that was never in the photo, and it cannot create true depth sorting between a subject and an object that crosses in front of them.</p>
<p>Hair is the usual failure point. Very fine strands may be cut away, and a hard edge can appear around the head. Lower the blur, increase feather slightly, or choose a photo with a simpler background. For a formal portrait or passport photo, a real plain background is still the safer choice.</p>`
      }
    ],
    faqs: [
      { q: 'Is this portrait background blur free?', a: 'Yes. The segmentation model runs in your browser and there is no account, subscription or watermark.' },
      { q: 'Does it upload my photo?', a: 'No. The photo is processed locally. Only the model and runtime files are downloaded from LetitEdit.' },
      { q: 'Is this a real bokeh effect?', a: 'It is a software blur guided by a person mask. It looks like shallow depth of field, but it does not simulate a physical lens or true depth.' },
      { q: 'Why are the hair edges imperfect?', a: 'Segmentation works at a limited resolution and fine strands are hard to classify. Edge feather hides some of it. A simpler background or a slightly lower blur helps.' },
      { q: 'Can I blur the background of a video?', a: 'No. This tool handles still images. Video needs frame-by-frame tracking and a different export pipeline.' },
      { q: 'What is the difference between blur, dim and bloom?', a: 'Blur softens detail, dim darkens the background, and bloom adds a soft glow from highlights. They can be combined.' },
      { q: 'Which format should I download?', a: 'JPEG is smaller and fine for sharing. PNG avoids JPEG artefacts and is better if you plan to edit the result again.' },
      { q: 'What resolution is the export?', a: 'Up to 3000 pixels on the longest side, matching the source aspect ratio.' },
      { q: 'Can I use it for a passport photo?', a: 'You can, but a synthetic background is not ideal for official photos. Use the Passport Photo Maker and a real plain background where possible.' },
      { q: 'Does it work on a phone?', a: 'Yes. The page is mobile-first and touch-friendly. Segmentation may take longer on an older phone, and very large images use more memory.' }
    ],
    related: [
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Face Blur', path: '/media-and-motion/face-blur/', icon: '🕶️' },
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Face Blur', path: '/media-and-motion/face-blur/', icon: '🕶️' }
    ]
  }
,{
    slug: 'background-replacer',
    path: '/media-and-motion/background-replacer/',
    name: 'Background Replacer',
    script: 'background-replacer.js',
    bodyClass: 'fx-bgreplace',
    themeColor: '#0D9488',
    title: 'Change Photo Background Online – Free & Local | LetitEdit',
    description:
      'Replace a photo background in your browser. Local segmentation cuts out the subject, then add a colour, gradient, image or transparency. No upload.',
    h1: 'Change a Photo Background Online',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Put the subject on a clean colour, a studio gradient, a different scene or a transparent canvas. The cut-out is generated on your device with a real person-segmentation model, not a magic-wand selection or a green-screen key. Check the edges, then download.',
    heroNote: 'Segmentation runs in this tab. The photo is never uploaded.',
    points: [
      'Local person segmentation',
      'Colour, gradient, image or transparent',
      'Editable background position and scale',
      'JPEG or transparent PNG'
    ],
    artTitle: 'new-background.jpg',
    artFloat: 'Background',
    artFloatSub: 'Colour · gradient · image',
    articleEyebrow: 'Background replacement guide',
    ctaTitle: 'Change the scene without sending the photo away.',
    ctaText: 'Cut out the subject locally, choose a new background and export a clean file.',
    features: [
      'On-device person segmentation',
      'Solid colour and custom hex',
      'Five studio gradients',
      'Second-image background',
      'Transparent PNG export',
      'Editable feather and subject brightness',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'JPEG · PNG'],
      ['Backgrounds', 'Colour · gradient · image · transparent'],
      ['Model', 'MediaPipe Selfie Segmenter'],
      ['Export', 'Up to 3000 px'],
      ['Processing', 'On your device'],
      ['Limit', '30 MB · 6000 px'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Background replacer</span>
        <span class="fx-chrome-badge">Local</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Replace the background behind a person</h2>
          <p>Add a portrait, choose a new background and refine the edge. The subject is separated on your device before the new scene is composited.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 16l3.5-4 2.5 3 2-2.5L19 16"/><circle cx="8.5" cy="8.5" r="1.4"/></svg>
        </span>
        <strong>Drop a portrait</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">A person against a visible, contrasting background separates best.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-loading" data-loading hidden>
        <span class="fx-spinner" aria-hidden="true"></span>
        <span data-loading-text>Separating the portrait from the background on your device…</span>
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Live composite</strong>
            <span>Drag sliders to refine</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Background replacement preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill">Subject cut-out</span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Background settings">
          <div class="fx-control-group">
            <span class="fx-label">Background type</span>
            <div class="fx-seg" data-type>
              <button type="button" data-value="color" aria-pressed="true">Colour</button>
              <button type="button" data-value="gradient" aria-pressed="false">Gradient</button>
              <button type="button" data-value="image" aria-pressed="false">Image</button>
              <button type="button" data-value="transparent" aria-pressed="false">None</button>
            </div>
          </div>

          <div class="fx-control-group" data-panel="color">
            <span class="fx-label">Colour</span>
            <div class="fx-swatches" data-swatches>
              <button class="fx-swatch" type="button" data-swatch="#ffffff" style="--swatch:#ffffff" aria-label="White" aria-pressed="true"></button>
              <button class="fx-swatch" type="button" data-swatch="#f8fafc" style="--swatch:#f8fafc" aria-label="Off-white" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#dbeafe" style="--swatch:#dbeafe" aria-label="Light blue" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#e0f2fe" style="--swatch:#e0f2fe" aria-label="Sky blue" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#dcfce7" style="--swatch:#dcfce7" aria-label="Mint" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#fce7f3" style="--swatch:#fce7f3" aria-label="Pink" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#fef3c7" style="--swatch:#fef3c7" aria-label="Cream" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#0f172a" style="--swatch:#0f172a" aria-label="Navy" aria-pressed="false"></button>
            </div>
            <div class="fx-color-row">
              <input type="color" data-color value="#ffffff" aria-label="Custom background colour">
              <span class="fx-help">Choose any colour, or pick a swatch.</span>
            </div>
          </div>

          <div class="fx-control-group" data-panel="gradient" hidden>
            <span class="fx-label">Gradient</span>
            <div class="fx-gradient-row" data-gradient-presets>
              <button type="button" class="fx-gradient" data-gradient="studio" data-from="#e8edf5" data-to="#c9d5e5" style="--g1:#e8edf5;--g2:#c9d5e5" aria-label="Studio grey gradient" aria-pressed="true"></button>
              <button type="button" class="fx-gradient" data-gradient="ocean" data-from="#0ea5e9" data-to="#1e3a8a" style="--g1:#0ea5e9;--g2:#1e3a8a" aria-label="Ocean gradient" aria-pressed="false"></button>
              <button type="button" class="fx-gradient" data-gradient="sunset" data-from="#fb923c" data-to="#be185d" style="--g1:#fb923c;--g2:#be185d" aria-label="Sunset gradient" aria-pressed="false"></button>
              <button type="button" class="fx-gradient" data-gradient="forest" data-from="#86efac" data-to="#14532d" style="--g1:#86efac;--g2:#14532d" aria-label="Forest gradient" aria-pressed="false"></button>
              <button type="button" class="fx-gradient" data-gradient="lilac" data-from="#e9d5ff" data-to="#7e22ce" style="--g1:#e9d5ff;--g2:#7e22ce" aria-label="Lilac gradient" aria-pressed="false"></button>
            </div>
            <div class="fx-color-row">
              <input type="color" data-gradient-from value="#e8edf5" aria-label="Gradient start colour">
              <input type="color" data-gradient-to value="#c9d5e5" aria-label="Gradient end colour">
              <span class="fx-help">Start and end colours.</span>
            </div>
          </div>

          <div class="fx-control-group" data-panel="image" hidden>
            <span class="fx-label">Background image</span>
            <button class="fx-btn fx-btn-secondary fx-btn-block" type="button" data-bg-browse>Choose a background image</button>
            <p class="fx-help" data-bg-name>No image selected.</p>
            <input type="file" hidden data-bg-file accept="image/*">
            <label class="fx-label" for="fx-bg-scale">Zoom <span data-bg-scale-value>100%</span></label>
            <input class="fx-range" id="fx-bg-scale" data-bg-scale type="range" min="80" max="200" step="1" value="100">
            <label class="fx-label" for="fx-bg-x">Horizontal <span data-bg-x-value>0</span></label>
            <input class="fx-range" id="fx-bg-x" data-bg-x type="range" min="-100" max="100" step="1" value="0">
            <label class="fx-label" for="fx-bg-y">Vertical <span data-bg-y-value>0</span></label>
            <input class="fx-range" id="fx-bg-y" data-bg-y type="range" min="-100" max="100" step="1" value="0">
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-feather">Edge feather <span data-feather-value>35%</span></label>
            <input class="fx-range" id="fx-feather" data-feather type="range" min="0" max="100" step="1" value="35">
            <label class="fx-label" for="fx-brightness">Subject brightness <span data-brightness-value>100%</span></label>
            <input class="fx-range" id="fx-brightness" data-brightness type="range" min="70" max="130" step="1" value="100">
          </div>

          <div class="fx-control-group">
            <span class="fx-label">Download format</span>
            <div class="fx-seg" data-format>
              <button type="button" data-value="jpeg" aria-pressed="true">JPEG</button>
              <button type="button" data-value="png" aria-pressed="false">PNG</button>
            </div>
            <p class="fx-help">Transparent backgrounds always export as PNG.</p>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>Up to 3000 px</b>
          <span class="fx-pill is-ok">On-device</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download new background</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What the background replacer does',
        html: `<p>The tool cuts a person out of a photo and puts a new background behind them. You can choose a flat colour, one of the built-in gradients, a second image or a transparent canvas. The cut-out follows the person's silhouette rather than a rectangle or an oval.</p>
<p>Everything is local. A small segmentation model runs in the browser, the mask is cached, and moving a slider re-composites the image without another network request. The original file is never modified.</p>`
      },
      {
        h2: 'How to change a photo background',
        html: `<ol>
<li><strong>Add the photo.</strong> Use a portrait where the person is clearly separated from the background.</li>
<li><strong>Choose a background type.</strong> Colour is the most reliable for documents and profile pictures. Gradient adds depth. Image places a second photo behind the subject. None creates a transparent PNG.</li>
<li><strong>Pick the colour or image.</strong> Use a swatch, a custom colour, a gradient preset or upload your own background photo. Image backgrounds can be zoomed and repositioned.</li>
<li><strong>Refine the edge.</strong> Feather blends the cut-out. If the person looks pasted on, try a slightly higher value. If the face outline gets soft, lower it.</li>
<li><strong>Match the light.</strong> Use subject brightness when a dark studio background makes the person look too bright, or a white background makes them look dull.</li>
<li><strong>Download.</strong> Use JPEG for a smaller file or PNG for transparency and maximum quality. Transparent output is always PNG.</li>
</ol>`
      },
      {
        h2: 'Choosing a background that looks real',
        html: `<p>A clean replacement depends more on lighting than on the cut-out. If the original photo has a strong light from the left, a flat new background will look wrong. Adding a subtle gradient or a background image with similar light direction helps.</p>
<p>For formal uses, plain white, off-white, light grey or light blue are the usual choices. Many passport and visa systems require a plain light background, but the exact colour and shadow rules vary by country. Check the receiving authority's current guidance rather than assuming that “white” is always accepted.</p>
<p>For social profiles, a soft studio gradient or a blurred environmental photo usually looks more natural than a saturated solid colour. Avoid backgrounds with text, faces or strong patterns directly behind the head; they compete with the subject and make the edge look artificial.</p>`
      },
      {
        h2: 'Hair, glasses and edge quality',
        html: `<p>Segmentation is strongest on the main body outline and weaker on fine detail. Flyaway hair, glasses frames, ears, scarves and low-contrast clothing are the usual problem areas. A light edge can look fringed; a heavy feather can look like a halo.</p>
<p>There is no single correct feather value. A studio headshot on a plain wall usually needs less. A curly hairstyle against a busy background usually needs a little more. Zoom in on the preview and judge the result at the same size the image will be viewed.</p>
<p>If the cut-out is poor, the original photo is often the limiting factor. More even lighting, a contrasting background and a sharper source will do more than any slider.</p>`
      },
      {
        h2: 'Common uses',
        html: `<ul>
<li><strong>Profile pictures.</strong> Replacing a cluttered room with a plain colour or soft gradient.</li>
<li><strong>CV and directory photos.</strong> A consistent background across a team page.</li>
<li><strong>Passport and visa drafts.</strong> Checking framing against a plain background before a real photo session.</li>
<li><strong>Product and marketplace photos.</strong> Removing a distracting room behind a person holding an item.</li>
<li><strong>Presentation slides.</strong> A transparent PNG that sits cleanly on a coloured slide.</li>
<li><strong>Creative edits.</strong> Placing a portrait in front of a new scene or texture.</li>
</ul>`
      },
      {
        h2: 'Privacy, formats and limits',
        html: `<p>The photo and the background image are decoded and composited in this browser tab. The model files are downloaded from LetitEdit, but no image is sent to a server. There is no account and no upload history.</p>
<p>Accepted inputs are JPG, PNG, WebP and GIF up to 30 MB and 6000 pixels on the longest side. The export is limited to 3000 pixels on the longest side to keep memory use predictable on phones. Transparent output is a PNG; everything else can be JPEG or PNG.</p>
<p>Because the export is a new canvas, camera EXIF metadata is not carried over. Visible details in the photo, such as jewellery, tattoos or background reflections, are still present.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>This is a person-segmentation tool, not a full scene editor. It expects a clear foreground person. It can struggle with multiple people, a person holding a large object, a mirror, a reflection or a subject who blends into the background.</p>
<p>It does not relight the subject, remove shadows from the original scene, or generate a new environment. A cut-out placed on a bright new background can still carry the original shadow direction. For official photos, the result is a draft; the passport office or visa portal makes the final decision.</p>`
      }
    ],
    faqs: [
      { q: 'Is this background replacer free?', a: 'Yes. The segmentation model runs in your browser. There is no account, subscription, watermark or paid API.' },
      { q: 'Does it upload my photo?', a: 'No. The photo and any background image stay in this browser tab. Only the local model and runtime are downloaded.' },
      { q: 'Can I make the background white?', a: 'Yes. Pick the white swatch or enter #ffffff. Check the edge and shadows before using it for an official document.' },
      { q: 'Can I add my own background image?', a: 'Yes. Choose the Image tab, upload a second photo, then zoom and reposition it behind the subject.' },
      { q: 'Can I download a transparent PNG?', a: 'Yes. Choose the None background type. Transparent output is always encoded as PNG.' },
      { q: 'Why does the hair look cut out?', a: 'Fine strands are hard for the segmenter. Adjust edge feather, use a simpler background, or accept that some hair detail will be lost.' },
      { q: 'Can it handle more than one person?', a: 'The model returns one foreground mask, so several people may be kept together or some may be missed. It is designed primarily for a single portrait.' },
      { q: 'Is the result good enough for a passport photo?', a: 'It can produce a draft with a plain background, but official acceptance depends on lighting, expression, recency and the authority’s rules. A real plain background is safer.' },
      { q: 'What resolution is the download?', a: 'Up to 3000 pixels on the longest side, preserving the source aspect ratio.' },
      { q: 'Does it work on a phone?', a: 'Yes. The controls are touch-sized and the layout is mobile-first. Very large images may take longer and use more memory.' }
    ],
    related: [
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'AI Background Remover', path: '/media-and-motion/background-remover/', icon: '✂️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' }
    ]
  }
,{
    slug: 'profile-picture-auto-crop',
    path: '/media-and-motion/profile-picture-auto-crop/',
    name: 'Profile Picture Auto-Crop',
    script: 'profile-crop.js',
    bodyClass: 'fx-profilecrop',
    themeColor: '#DB2777',
    title: 'Profile Picture Auto-Crop Online – Face Centred | LetitEdit',
    description:
      'Crop a profile picture around the face in your browser. Choose Facebook, LinkedIn, Instagram, X or WhatsApp sizes and download a square JPEG. No upload.',
    h1: 'Profile Picture Auto-Crop',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Turn any portrait into a square profile photo with the face centred and room for the platform’s circular mask. The face is detected on your device, the crop is sized for the account you choose, and you can nudge the framing before downloading.',
    heroNote: 'Face detection and cropping run locally in this tab.',
    points: [
      'Face-centred square crop',
      'Facebook, LinkedIn, Instagram, X and WhatsApp presets',
      'Circular preview guide',
      'Square JPEG download'
    ],
    artTitle: 'profile-crop.jpg',
    artFloat: 'Face centred',
    artFloatSub: 'Square + circle guide',
    articleEyebrow: 'Profile crop guide',
    ctaTitle: 'Frame a profile photo that survives the circle.',
    ctaText: 'Detect the face locally, choose a platform size and download the square file.',
    features: [
      'On-device face detection',
      'Six square size presets',
      'Zoom and drag positioning',
      'Circular preview guide',
      'Safe-area guides',
      'Platform-sized JPEG output',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'JPEG · square'],
      ['Facebook', '320 × 320 px'],
      ['LinkedIn', '400 × 400 px'],
      ['Instagram', '1080 × 1080 px'],
      ['X / Twitter', '400 × 400 px'],
      ['WhatsApp', '500 × 500 px'],
      ['Face model', 'BlazeFace short-range'],
      ['Processing', 'On your device']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Profile picture auto-crop</span>
        <span class="fx-chrome-badge">Face aware</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Centre the face in a square</h2>
          <p>Add a portrait, choose the platform and check the circular guide. The export is a square JPEG that each platform can mask to a circle.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8"/><path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8"/><path d="M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16"/><path d="M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="10" r="3.1"/><path d="M7.5 18c.6-2.2 2.3-3.4 4.5-3.4s3.9 1.2 4.5 3.4"/></svg>
        </span>
        <strong>Drop a portrait</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">A front-facing photo with space around the head works best.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Crop preview</strong>
            <span>Drag the photo to reposition</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Profile picture crop preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill">Square output</span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Profile crop settings">
          <div class="fx-control-group">
            <label class="fx-label" for="fx-preset">Platform</label>
            <select class="fx-select" id="fx-preset" data-preset>
              <option value="facebook">Facebook — 320 × 320</option>
              <option value="linkedin">LinkedIn — 400 × 400</option>
              <option value="instagram">Instagram — 1080 × 1080</option>
              <option value="x">X / Twitter — 400 × 400</option>
              <option value="whatsapp">WhatsApp — 500 × 500</option>
              <option value="generic">Generic — 1024 × 1024</option>
            </select>
            <p class="fx-help" data-preset-note></p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-zoom">Zoom <span data-zoom-value>100%</span></label>
            <input class="fx-range" id="fx-zoom" data-zoom type="range" min="0.8" max="2" step="0.01" value="1">
            <p class="fx-help">Zoom in for a tighter headshot, out for more shoulders and background.</p>
          </div>

          <details class="fx-details">
            <summary>Fine positioning</summary>
            <div class="fx-details-body">
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-x">Horizontal <span data-offset-x-value>0</span></label>
                <input class="fx-range" id="fx-offset-x" data-offset-x type="range" min="-100" max="100" step="1" value="0">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-y">Vertical <span data-offset-y-value>0</span></label>
                <input class="fx-range" id="fx-offset-y" data-offset-y type="range" min="-100" max="100" step="1" value="0">
              </div>
            </div>
          </details>

          <div class="fx-control-group">
            <span class="fx-label">Preview guides</span>
            <label class="fx-check"><input type="checkbox" data-guides checked> Show circle and centre lines</label>
            <label class="fx-check"><input type="checkbox" data-circle> Preview as a circle</label>
            <p class="fx-help">The downloaded file stays square. Facebook, LinkedIn, Instagram, X and WhatsApp apply their own circular mask.</p>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>Square JPEG</b>
          <span class="fx-pill is-ok">Face centred</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download profile picture</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What profile picture auto-crop does',
        html: `<p>Profile photos are displayed as small circles, but most platforms ask for a square upload. If the face sits too low, too far left or too close to the edge, the circle cuts off the chin or the top of the head. This tool finds the face, builds a square crop around it and lets you fine-tune the result.</p>
<p>It is a framing tool, not a beauty filter. It does not smooth skin, change eye size or alter the shape of the face. The output is a plain square JPEG at the size the platform recommends, without a watermark or an account.</p>`
      },
      {
        h2: 'How to crop a profile picture',
        html: `<ol>
<li><strong>Add a portrait.</strong> A front-facing photo with a little space above the head is ideal.</li>
<li><strong>Choose the platform.</strong> The preset sets the output size and updates the note about that platform's recommendation.</li>
<li><strong>Check the guides.</strong> The dashed circle shows what a circular crop will keep. The centre lines help you balance the face.</li>
<li><strong>Adjust the zoom.</strong> A tighter crop makes the face more visible at small sizes. A wider crop keeps more context.</li>
<li><strong>Drag to reposition.</strong> Move the photo until the eyes sit slightly above the centre and the chin is inside the circle.</li>
<li><strong>Preview as a circle.</strong> Turn on the circular preview to see the final mask. Then download the square JPEG.</li>
</ol>`
      },
      {
        h2: 'Profile picture sizes by platform',
        html: `<p>The presets use square sizes that each platform recommends or commonly displays. They are profile-photo sizes, not banner, thumbnail or gig-image sizes.</p>
<div class="fx-table-wrap">
<table class="fx-table">
<thead><tr><th>Platform</th><th>Preset</th><th>What the size means</th></tr></thead>
<tbody>
<tr><td>Facebook</td><td>320 × 320 px</td><td>Meta's minimum recommendation for a profile picture. A larger square original is fine.</td></tr>
<tr><td>LinkedIn</td><td>400 × 400 px</td><td>LinkedIn asks for at least 400 × 400 px.</td></tr>
<tr><td>Instagram</td><td>1080 × 1080 px</td><td>Displayed at 320 × 320 px, but a 1080 px upload stays sharp when opened.</td></tr>
<tr><td>X / Twitter</td><td>400 × 400 px</td><td>X recommends a 400 × 400 px profile photo.</td></tr>
<tr><td>WhatsApp</td><td>500 × 500 px</td><td>WhatsApp does not publish an exact size. 500 × 500 is a practical target, not an official rule.</td></tr>
<tr><td>Generic</td><td>1024 × 1024 px</td><td>A neutral square for forums, directories and other accounts.</td></tr>
</tbody>
</table>
</div>
<p>Platforms change their guidance. Check the current help page for the account you are updating if the exact size matters.</p>`
      },
      {
        h2: 'Square upload, circular display',
        html: `<p>Almost every major platform stores a square image and masks it to a circle in the interface. That is why a face in the corner of a square looks fine in a photo viewer but disappears in the actual profile. The circle guide in this tool shows the safe area.</p>
<p>The guide is a preview only. The downloaded JPEG remains square so the platform can apply its own mask, which may be a circle, a rounded square or a differently sized circle depending on the device and layout. Keep the important part of the face near the centre and leave a little margin around the head.</p>`
      },
      {
        h2: 'What makes a good profile photo',
        html: `<ul>
<li><strong>Face the camera.</strong> A slight angle is fine; a profile view is not.</li>
<li><strong>Use soft, even light.</strong> A window or open shade beats a harsh overhead lamp.</li>
<li><strong>Leave headroom.</strong> A little space above the hair stops the circle from clipping the crown.</li>
<li><strong>Keep the eyes sharp.</strong> The face is displayed small, so focus matters more than resolution.</li>
<li><strong>Choose a simple background.</strong> A plain wall or a soft outdoor background keeps attention on the face.</li>
<li><strong>Wear what you would wear to the context.</strong> A professional directory and a gaming handle are different audiences.</li>
</ul>
<p>If you also need to remove or replace the background, use the Background Replacer or the Photo to Profile Picture converter.</p>`
      },
      {
        h2: 'Privacy and processing',
        html: `<p>The photo is decoded, analysed and cropped in this browser tab. The face model is downloaded from LetitEdit, but the image is not uploaded. There is no account and no server-side copy of the crop.</p>
<p>Inputs can be JPG, PNG, WebP or GIF up to 30 MB and 6000 pixels on the longest side. The export is a JPEG at the selected preset size. Because the output is a new canvas, camera EXIF metadata is not carried over.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>Face detection can miss a turned head, a very small face, a covered face or a low-light photo. When that happens, the crop falls back to the centre of the image and you can position it manually.</p>
<p>The tool does not know which part of a group photo matters, cannot remove a second person from the frame, and does not check whether the photo meets a platform's content rules. It also does not create the circular PNG itself; it prepares the square master that the platform expects.</p>`
      }
    ],
    faqs: [
      { q: 'Is this profile picture cropper free?', a: 'Yes. Face detection and cropping run in your browser. There is no account, subscription or watermark.' },
      { q: 'Does it upload my photo?', a: 'No. The photo stays in this browser tab. Only the local face model and runtime are downloaded.' },
      { q: 'What size should a profile picture be?', a: 'Use the platform preset: Facebook 320 × 320, LinkedIn 400 × 400, Instagram 1080 × 1080, X 400 × 400 or WhatsApp 500 × 500. A larger square usually works too.' },
      { q: 'Why does the download stay square?', a: 'Platforms apply their own circular mask. A square master gives them the full image and avoids transparent corners.' },
      { q: 'Can I crop a group photo?', a: 'The tool centres on the left-most detected face. You can drag and zoom to frame a different person, but the automatic crop follows the first face.' },
      { q: 'Why was no face detected?', a: 'The face may be turned, small, covered or badly lit. Use the manual zoom and position controls to place the crop.' },
      { q: 'Does it remove the background?', a: 'No. It only crops. Use the Background Replacer or Photo to Profile Picture converter for a new background.' },
      { q: 'Is WhatsApp 500 × 500 official?', a: 'No. WhatsApp does not publish an exact pixel size. 500 × 500 is a practical recommendation that avoids soft edges on most phones.' },
      { q: 'Can I use these sizes for YouTube thumbnails?', a: 'No. YouTube thumbnails and channel art have different landscape sizes. These presets are for square profile photos only.' },
      { q: 'Does it work on a phone?', a: 'Yes. The page is mobile-first, the controls are touch-sized and the crop can be dragged directly on the preview.' }
    ],
    related: [
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Photo to Avatar', path: '/media-and-motion/photo-to-avatar/', icon: '🎨' },
      { label: 'Passport Photo Maker', path: '/media-and-motion/passport-photo-maker/', icon: '🪪' },
      { label: 'Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🗜️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'Photo to Avatar', path: '/media-and-motion/photo-to-avatar/', icon: '🎨' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' }
    ]
  }
,{
    slug: 'photo-to-avatar',
    path: '/media-and-motion/photo-to-avatar/',
    name: 'Photo to Avatar',
    script: 'avatar.js',
    bodyClass: 'fx-avatar',
    themeColor: '#D97706',
    title: 'Photo to Avatar Maker – Local Cartoon Style | LetitEdit',
    description:
      'Turn a portrait into a flat illustrated avatar in your browser. Local segmentation, face-aware cropping and four posterised styles. No AI generation, no upload.',
    h1: 'Photo to Avatar',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Create a stylised avatar from a photo without sending your face to an AI service. The person is separated locally, cropped around the face, reduced to a small palette and redrawn with clean outlines. The result is a genuine illustration, not a colour filter and not a generated likeness.',
    heroNote: 'This is a local posterise-and-outline pipeline, not a generative AI model.',
    points: [
      'Real on-device segmentation',
      'Four illustrated styles',
      'Face-aware square crop',
      '1024 px transparent PNG'
    ],
    artTitle: 'avatar-1024.png',
    artFloat: 'Illustrated',
    artFloatSub: 'Non-generative',
    articleEyebrow: 'Avatar guide',
    ctaTitle: 'Make an avatar that is clearly yours.',
    ctaText: 'Illustrate a portrait locally, choose a style and download a transparent PNG.',
    features: [
      'On-device person segmentation',
      'Four posterised illustration styles',
      'Palette extraction from the photo',
      'Face-aware crop and zoom',
      'Outline strength control',
      'Transparent PNG at 1024 px',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'PNG · 1024 × 1024'],
      ['Styles', 'Paper · Pop · Ink · Duotone'],
      ['Method', 'Posterise + edge outline'],
      ['Model', 'Selfie Segmenter + BlazeFace'],
      ['Transparency', 'Supported'],
      ['Processing', 'On your device'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Photo to avatar</span>
        <span class="fx-chrome-badge">Illustrated</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Illustrate a portrait on your device</h2>
          <p>The photo is cut out and redrawn with a limited palette and an outline. Try the four styles, adjust the framing and download a transparent PNG.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="4"/><path d="M5 20c.8-3.4 3.4-5 7-5s6.2 1.6 7 5"/><path d="M17.5 4.5l1 1M4.5 8.5l1.5.5M20 8.5l-1.5.5"/></svg>
        </span>
        <strong>Drop a clear portrait</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">A front-facing face with a visible background gives the cleanest cut-out.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-loading" data-loading hidden>
        <span class="fx-spinner" aria-hidden="true"></span>
        <span data-loading-text>Finding the face and cutting out the portrait on your device…</span>
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Avatar preview</strong>
            <span>Drag to reposition the crop</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Illustrated avatar preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill">Local illustration</span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Avatar settings">
          <div class="fx-control-group">
            <span class="fx-label">Style</span>
            <div class="fx-seg fx-seg-wrap" data-style>
              <button type="button" data-value="paper" aria-pressed="true">Paper</button>
              <button type="button" data-value="pop" aria-pressed="false">Pop</button>
              <button type="button" data-value="ink" aria-pressed="false">Ink</button>
              <button type="button" data-value="duotone" aria-pressed="false">Duotone</button>
            </div>
            <p class="fx-help">Paper is soft and warm. Pop is saturated. Ink is grayscale. Duotone maps the photo to two colours.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-outline">Outline <span data-outline-value>100%</span></label>
            <input class="fx-range" id="fx-outline" data-outline type="range" min="0" max="100" step="1" value="100">
            <div class="fx-palette" data-palette aria-label="Extracted palette"></div>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-zoom">Crop zoom <span data-zoom-value>100%</span></label>
            <input class="fx-range" id="fx-zoom" data-zoom type="range" min="0.8" max="1.8" step="0.01" value="1">
          </div>

          <details class="fx-details">
            <summary>Fine positioning</summary>
            <div class="fx-details-body">
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-x">Horizontal <span data-offset-x-value>0</span></label>
                <input class="fx-range" id="fx-offset-x" data-offset-x type="range" min="-100" max="100" step="1" value="0">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-y">Vertical <span data-offset-y-value>0</span></label>
                <input class="fx-range" id="fx-offset-y" data-offset-y type="range" min="-100" max="100" step="1" value="0">
              </div>
            </div>
          </details>

          <div class="fx-control-group">
            <span class="fx-label">Background</span>
            <div class="fx-swatches" data-swatches>
              <button class="fx-swatch" type="button" data-swatch="#f6efe4" style="--swatch:#f6efe4" aria-label="Warm paper" aria-pressed="true"></button>
              <button class="fx-swatch" type="button" data-swatch="#fff3d6" style="--swatch:#fff3d6" aria-label="Soft yellow" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#e0f2fe" style="--swatch:#e0f2fe" aria-label="Light blue" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#fce7f3" style="--swatch:#fce7f3" aria-label="Light pink" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#dcfce7" style="--swatch:#dcfce7" aria-label="Light green" aria-pressed="false"></button>
              <button class="fx-swatch" type="button" data-swatch="#e2e8f0" style="--swatch:#e2e8f0" aria-label="Light grey" aria-pressed="false"></button>
            </div>
            <div class="fx-color-row">
              <input type="color" data-color value="#f6efe4" aria-label="Custom avatar background colour">
              <span class="fx-help">Or pick any colour.</span>
            </div>
            <label class="fx-check"><input type="checkbox" data-transparent> Transparent background (PNG)</label>
          </div>

          <div class="fx-note fx-note-small">
            <p><strong>Not a generative model.</strong> This tool reduces the photo to flat colours and draws edges. It cannot invent a new face, change age, add accessories or create a cartoon character that is not based on the pixels you supplied.</p>
          </div>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>PNG · 1024 × 1024</b>
          <span class="fx-pill is-ok">Local illustration</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download avatar PNG</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What “photo to avatar” means here',
        html: `<p>This tool turns a photograph into a flat, illustrated avatar. It cuts the person out, crops around the face, reduces the photo to a small palette and redraws the main colour areas with an outline. The result looks like a screen-printed portrait or a simple vector illustration.</p>
<p>It is intentionally not a generative AI avatar. No diffusion model invents a new face, no cloud service sees the photo and no “anime” or “3D character” style is promised. The output is derived directly from the pixels in your image, which also means it cannot add glasses, change hair, make someone smile or create a character that the original photo does not support.</p>`
      },
      {
        h2: 'How to create an avatar from a photo',
        html: `<ol>
<li><strong>Add a clear portrait.</strong> A front-facing face with a visible background separates best. Avoid heavy shadow across the face.</li>
<li><strong>Wait for the cut-out.</strong> The browser runs face detection and person segmentation locally. The status line reports progress.</li>
<li><strong>Choose a style.</strong> Paper is warm and soft, Pop is bold and saturated, Ink is grayscale, and Duotone maps the image to two colours.</li>
<li><strong>Adjust the outline.</strong> Strong outlines read better at small avatar sizes. Reduce the outline for a softer print look.</li>
<li><strong>Frame the face.</strong> Zoom and drag until the head sits comfortably inside the square, with a little space above the hair.</li>
<li><strong>Pick a background.</strong> A light colour keeps the avatar readable on both light and dark interfaces. A transparent PNG lets you place it on any background later.</li>
<li><strong>Download the PNG.</strong> The file is 1024 × 1024 pixels and can be resized down for any profile.</li>
</ol>`
      },
      {
        h2: 'The four avatar styles',
        html: `<div class="fx-table-wrap">
<table class="fx-table">
<thead><tr><th>Style</th><th>Look</th><th>Best for</th></tr></thead>
<tbody>
<tr><td>Paper</td><td>Warm, muted palette with a soft outline</td><td>Professional profiles, newsletters, warm brand colours</td></tr>
<tr><td>Pop</td><td>Saturated colours and a strong outline</td><td>Gaming, social media, creative accounts</td></tr>
<tr><td>Ink</td><td>Four-tone grayscale with a dark outline</td><td>Editorial layouts, stamps, high-contrast interfaces</td></tr>
<tr><td>Duotone</td><td>Two-colour mapping from navy to orange</td><td>Posters, music profiles, bold visual identities</td></tr>
</tbody>
</table>
</div>
<p>All four styles use the same underlying crop and palette extraction. Changing the style re-renders locally without re-running segmentation.</p>`
      },
      {
        h2: 'What makes a good source photo',
        html: `<ul>
<li><strong>Face the camera.</strong> The crop is built around a detected face; a profile view or a hand over the face gives a poor result.</li>
<li><strong>Use even light.</strong> A strong side light becomes a hard colour boundary after posterisation.</li>
<li><strong>Keep the background simple.</strong> Segmentation struggles with hair against a busy, similar-toned background.</li>
<li><strong>Leave space around the head.</strong> A tightly cropped original limits how much the avatar can zoom out.</li>
<li><strong>Avoid sunglasses and heavy filters.</strong> The illustration cannot recover eyes that are not visible in the photo.</li>
</ul>
<p>Group photos can work if one face is clearly larger, but the tool centres on the first detected face. A solo portrait is more predictable.</p>`
      },
      {
        h2: 'How the illustration is built',
        html: `<p>The pipeline has four visible stages. First, a person-segmentation model produces a mask, so the background is removed rather than posterised along with the subject. Second, a square crop is calculated from the face box. Third, the colours inside the mask are clustered into a small palette with a deterministic k-means pass. Fourth, each pixel is mapped to its nearest palette colour and luminance edges are outlined.</p>
<p>Because the palette is derived from the photo, two people with different clothing and lighting get different palettes. Because the process is deterministic, the same photo and style produce the same avatar every time. That is useful for a consistent profile image across accounts.</p>`
      },
      {
        h2: 'Avatars, likeness and privacy',
        html: `<p>The photo is processed entirely in this browser tab. The face detector and segmenter are local model files; the image is not uploaded, and there is no account or server-side copy. The exported PNG is generated by your browser.</p>
<p>An illustrated avatar is still a likeness of the person in the photo. If you are making one for someone else, get their permission before publishing it. Do not use a photo you do not have the rights to, and do not present an illustrated avatar as a photograph of a real person in a context where that distinction matters.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>This is a stylisation tool, not an avatar generator. It will not produce a 3D character, an anime portrait, a Pixar-style face or a new outfit. It cannot fix a closed eye, a turned head or a face that the detector did not find.</p>
<p>Fine details such as glasses, jewellery and individual hair strands may disappear or become simplified blobs. The outline can look noisy on a textured background or a patterned shirt. Try a different style, reduce the outline, or use a cleaner source photo. If you need a generative avatar, this tool is the wrong tool, and it says so rather than pretending otherwise.</p>`
      }
    ],
    faqs: [
      { q: 'Is this photo to avatar tool free?', a: 'Yes. Face detection, segmentation and the illustration pipeline run in your browser. There is no account, subscription or watermark.' },
      { q: 'Does it use AI to generate a new face?', a: 'No. It uses local machine-learning models to find the face and separate the person, then a deterministic posterise-and-outline pipeline. It does not generate a new likeness.' },
      { q: 'Does it upload my photo?', a: 'No. The photo stays in this browser tab. Only the local models and runtime are downloaded from LetitEdit.' },
      { q: 'What styles are available?', a: 'Paper, Pop, Ink and Duotone. Each uses a different palette treatment and outline strength.' },
      { q: 'Can I get a transparent avatar?', a: 'Yes. Tick “Transparent background” and download the PNG. The area outside the person is transparent.' },
      { q: 'Why does the avatar look different from the photo?', a: 'The tool reduces the image to a small palette and draws edges. Detail is deliberately simplified, and fine features may disappear.' },
      { q: 'Can it add glasses, a hat or a different hairstyle?', a: 'No. It only stylises the pixels in the photo. It cannot invent objects or change the person.' },
      { q: 'What size is the avatar?', a: '1024 × 1024 pixels, PNG. Most platforms accept it and resize it down automatically.' },
      { q: 'Can I use it for a group photo?', a: 'It centres on the first detected face and keeps the main foreground person. A solo portrait is much more reliable.' },
      { q: 'Does it work on a phone?', a: 'Yes. The layout and controls are mobile-first. Segmentation can take a few seconds on an older phone, and very large photos use more memory.' }
    ],
    related: [
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Face Blur', path: '/media-and-motion/face-blur/', icon: '🕶️' },
      { label: 'Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Profile Picture', path: '/media-and-motion/photo-to-profile-picture/', icon: '📱' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' }
    ]
  }
,{
    slug: 'photo-to-profile-picture',
    path: '/media-and-motion/photo-to-profile-picture/',
    name: 'Photo to Profile Picture',
    script: 'profile-converter.js',
    bodyClass: 'fx-converter',
    themeColor: '#4F46E5',
    title: 'Photo to Profile Picture Converter – Free | LetitEdit',
    description:
      'Convert a photo into a profile picture in your browser. Face-aware crop, platform sizes, colour or transparent background and a circle PNG. No upload.',
    h1: 'Photo to Profile Picture Converter',
    eyebrow: 'Media & Motion · Face & Portrait · Live tool',
    lede:
      'Turn an ordinary photo into a finished profile picture. The face is centred, the crop is sized for the platform, and you can replace the background, tidy the lighting and export either a square JPEG or a circular transparent PNG. All processing happens on your device.',
    heroNote: 'Face detection and segmentation run locally. Nothing is uploaded.',
    points: [
      'Face-aware square crop',
      'Facebook, LinkedIn, Instagram, X and WhatsApp sizes',
      'Colour or transparent background',
      'Square JPEG or circle PNG'
    ],
    artTitle: 'profile-final.jpg',
    artFloat: 'Platform ready',
    artFloatSub: 'Square or circle',
    articleEyebrow: 'Profile picture guide',
    ctaTitle: 'Finish the profile picture before you upload it.',
    ctaText: 'Crop, clean the background, adjust the light and export at the right size.',
    features: [
      'On-device face detection',
      'Platform-specific square sizes',
      'Local background separation',
      'Colour and transparent backgrounds',
      'Square or circular output',
      'Brightness, contrast and saturation',
      'No upload, no account and no watermark'
    ],
    facts: [
      ['Input', 'JPG, PNG, WebP, GIF'],
      ['Output', 'JPEG · PNG'],
      ['Shapes', 'Square · circle'],
      ['Backgrounds', 'Keep · colour · transparent'],
      ['Sizes', '320–1080 px'],
      ['Model', 'BlazeFace + Selfie Segmenter'],
      ['Processing', 'On your device'],
      ['Price', 'Free']
    ],
    workspace: `<section class="fx-workspace-section" id="workspace">
  <div class="container">
    <div class="fx-app">
      <div class="fx-chrome" aria-hidden="true">
        <span class="fx-chrome-dots"><i></i><i></i><i></i></span>
        <span class="fx-chrome-title">Photo to profile picture</span>
        <span class="fx-chrome-badge">Platform ready</span>
      </div>
      <div class="fx-app-head">
        <div>
          <h2>Convert a photo into a profile picture</h2>
          <p>Add a portrait, choose the platform and background, then export a square JPEG or a circular PNG. The original photo is not modified.</p>
        </div>
        <p class="fx-status" data-status role="status" aria-live="polite" hidden></p>
      </div>

      <div class="fx-drop" data-drop>
        <span class="fx-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="12" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.8"/><path d="M8.5 18c.5-1.7 1.8-2.6 3.5-2.6s3 .9 3.5 2.6"/></svg>
        </span>
        <strong>Drop a portrait</strong>
        <span>JPG, PNG or WebP · up to 30 MB</span>
        <button class="fx-btn fx-btn-primary" type="button" data-browse>Choose a photo</button>
        <span class="fx-drop-note">A front-facing photo with even light gives the cleanest result.</span>
        <input type="file" hidden data-file accept="image/*">
      </div>

      <div class="fx-loading" data-loading hidden>
        <span class="fx-spinner" aria-hidden="true"></span>
        <span data-loading-text>Separating the portrait from the background on your device…</span>
      </div>

      <div class="fx-editor" data-editor hidden>
        <div class="fx-stage">
          <div class="fx-stage-bar">
            <strong>Profile preview</strong>
            <span>Drag the photo to reposition</span>
            <button class="fx-btn fx-btn-small fx-btn-ghost" type="button" data-change>Change photo</button>
          </div>
          <div class="fx-canvas-wrap">
            <canvas data-preview aria-label="Profile picture preview"></canvas>
          </div>
          <div class="fx-stage-foot">
            <span data-meta>—</span>
            <span class="fx-pill">File size <b data-size>—</b></span>
          </div>
        </div>

        <aside class="fx-controls" aria-label="Profile picture settings">
          <div class="fx-control-group">
            <label class="fx-label" for="fx-preset">Platform size</label>
            <select class="fx-select" id="fx-preset" data-preset>
              <option value="facebook">Facebook — 320 × 320</option>
              <option value="linkedin" selected>LinkedIn — 400 × 400</option>
              <option value="instagram">Instagram — 1080 × 1080</option>
              <option value="x">X / Twitter — 400 × 400</option>
              <option value="whatsapp">WhatsApp — 500 × 500</option>
              <option value="generic">Generic — 1024 × 1024</option>
            </select>
            <p class="fx-help" data-preset-note></p>
          </div>

          <div class="fx-control-group">
            <span class="fx-label">Background</span>
            <div class="fx-seg" data-background>
              <button type="button" data-value="keep" aria-pressed="true">Keep</button>
              <button type="button" data-value="color" aria-pressed="false">Colour</button>
              <button type="button" data-value="transparent" aria-pressed="false">None</button>
            </div>
            <div class="fx-color-row" data-color-row hidden>
              <input type="color" data-color value="#f8fafc" aria-label="Profile background colour">
              <span class="fx-help">Choose a colour that separates the person from their clothing.</span>
            </div>
            <p class="fx-help">Background separation is approximate. Check hair and shoulders before exporting.</p>
          </div>

          <div class="fx-control-group">
            <span class="fx-label">Shape</span>
            <div class="fx-seg" data-shape>
              <button type="button" data-value="square" aria-pressed="true">Square</button>
              <button type="button" data-value="circle" aria-pressed="false">Circle</button>
            </div>
            <p class="fx-help">Circle exports a PNG with transparent corners. Platform masks can still crop the edge.</p>
          </div>

          <div class="fx-control-group">
            <span class="fx-label">File format</span>
            <div class="fx-seg" data-format>
              <button type="button" data-value="jpeg" aria-pressed="true">JPEG</button>
              <button type="button" data-value="png" aria-pressed="false">PNG</button>
            </div>
            <p class="fx-help">Transparent and circular exports are always PNG.</p>
          </div>

          <div class="fx-control-group">
            <label class="fx-label" for="fx-zoom">Crop zoom <span data-zoom-value>100%</span></label>
            <input class="fx-range" id="fx-zoom" data-zoom type="range" min="0.8" max="2" step="0.01" value="1">
          </div>

          <details class="fx-details">
            <summary>Fine positioning</summary>
            <div class="fx-details-body">
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-x">Horizontal <span data-offset-x-value>0</span></label>
                <input class="fx-range" id="fx-offset-x" data-offset-x type="range" min="-100" max="100" step="1" value="0">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-offset-y">Vertical <span data-offset-y-value>0</span></label>
                <input class="fx-range" id="fx-offset-y" data-offset-y type="range" min="-100" max="100" step="1" value="0">
              </div>
            </div>
          </details>

          <details class="fx-details" open>
            <summary>Light and colour</summary>
            <div class="fx-details-body">
              <div class="fx-control-group">
                <label class="fx-label" for="fx-brightness">Brightness <span data-brightness-value>100%</span></label>
                <input class="fx-range" id="fx-brightness" data-brightness type="range" min="70" max="130" step="1" value="100">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-contrast">Contrast <span data-contrast-value>100%</span></label>
                <input class="fx-range" id="fx-contrast" data-contrast type="range" min="70" max="130" step="1" value="100">
              </div>
              <div class="fx-control-group">
                <label class="fx-label" for="fx-saturation">Saturation <span data-saturation-value>100%</span></label>
                <input class="fx-range" id="fx-saturation" data-saturation type="range" min="0" max="140" step="1" value="100">
              </div>
              <p class="fx-help">Small adjustments are safer than strong ones. The goal is a natural face, not a filter.</p>
            </div>
          </details>
        </aside>
      </div>

      <div class="fx-bottom-bar" data-bottom hidden>
        <div class="fx-bottom-meta">
          <span>Output</span><b>Platform size</b>
          <span class="fx-pill is-ok">On-device</span>
          <span class="fx-pill">No upload</span>
        </div>
        <div class="fx-bottom-actions">
          <button class="fx-btn fx-btn-ghost" type="button" data-reset>Start over</button>
          <button class="fx-btn fx-btn-primary" type="button" data-download>Download profile picture</button>
        </div>
      </div>
    </div>
  </div>
</section>`,
    sections: [
      {
        h2: 'What the converter does',
        html: `<p>This is the finishing step after choosing a photo. It crops around the face, sizes the square for a specific platform, optionally replaces the background and applies small brightness, contrast and saturation corrections. You can export a normal square JPEG or a circular PNG with transparent corners.</p>
<p>It is not a generative AI headshot service. It does not invent a new outfit, change your age or create a studio scene. It works with the photo you supply, and the result is only as good as that photo's focus, light and pose.</p>`
      },
      {
        h2: 'How to convert a photo to a profile picture',
        html: `<ol>
<li><strong>Add a portrait.</strong> Pick a front-facing photo with the face reasonably large in the frame.</li>
<li><strong>Choose the platform size.</strong> The preset changes the export dimensions and the note under the select.</li>
<li><strong>Decide on the background.</strong> Keep the original scene, replace it with a colour, or remove it for a transparent PNG.</li>
<li><strong>Choose the shape.</strong> Square is the safest master for platforms that apply their own circle. Circle gives you a ready-to-use round PNG.</li>
<li><strong>Adjust the crop.</strong> Drag the preview or use zoom and fine positioning. Keep the eyes slightly above the centre.</li>
<li><strong>Correct the light.</strong> Use small brightness, contrast and saturation changes. Over-processing looks worse at small profile sizes.</li>
<li><strong>Download and check the size.</strong> The status line reports the file size after encoding. If a platform has a strict limit, compress the result if needed.</li>
</ol>`
      },
      {
        h2: 'Profile picture sizes by platform',
        html: `<p>These are profile-photo sizes, not thumbnail, banner or gig-image sizes. The exact upload limit can change, so confirm it on the platform's current help page if the file is being rejected.</p>
<div class="fx-table-wrap">
<table class="fx-table">
<thead><tr><th>Platform</th><th>Square preset</th><th>Note</th></tr></thead>
<tbody>
<tr><td>Facebook</td><td>320 × 320 px</td><td>Meta's minimum recommendation. Larger squares also work.</td></tr>
<tr><td>LinkedIn</td><td>400 × 400 px</td><td>LinkedIn asks for at least 400 × 400 px.</td></tr>
<tr><td>Instagram</td><td>1080 × 1080 px</td><td>Displayed small, but a 1080 px upload stays sharp when opened.</td></tr>
<tr><td>X / Twitter</td><td>400 × 400 px</td><td>X recommends 400 × 400 px.</td></tr>
<tr><td>WhatsApp</td><td>500 × 500 px</td><td>No published exact size. 500 × 500 is a practical target.</td></tr>
<tr><td>Generic</td><td>1024 × 1024 px</td><td>For forums, directories and other accounts.</td></tr>
</tbody>
</table>
</div>
<div class="fx-note"><p><strong>Not the same as a thumbnail.</strong> YouTube thumbnails are landscape (1280 × 720 px) and Fiverr gig images are a different landscape format (1280 × 769 px). Do not use a 320 px square preset for either. This converter is only for profile pictures.</p></div>`
      },
      {
        h2: 'Square or circular output?',
        html: `<p>Most platforms store a square image and show it through a circular mask. Uploading a square is usually the best choice because the platform keeps control of the mask and can show the full image in other places, such as a profile preview or a hover card.</p>
<p>A circular PNG is useful when you are placing the image yourself: a slide, a website team page, a document or a custom app. It has transparent corners, so it sits cleanly on any background. The trade-off is that some platforms may add their own mask on top, producing a slightly smaller circle than expected.</p>
<p>If you are unsure, download the square JPEG and let the platform do the masking. Keep the face centred and leave a margin around the head.</p>`
      },
      {
        h2: 'Background and lighting choices',
        html: `<p>A plain background is the safest choice for professional profiles, directories and CVs. White, off-white, light grey and soft blue are common. A saturated colour can work for a creative account, but it may clash with clothing or skin tone.</p>
<p>The local segmenter is good at the main silhouette and weaker at flyaway hair, glasses and soft shoulders. Check the preview at 100% before choosing a transparent export. If the edge looks wrong, keep the original background or choose a colour that blends with the hair and clothing.</p>
<p>Lighting corrections should be subtle. A profile picture is displayed small; a face that looks over-brightened or over-saturated at 1080 px will look worse at 48 px. A small contrast lift is often enough.</p>`
      },
      {
        h2: 'Privacy and file handling',
        html: `<p>The photo is decoded, cropped, segmented and encoded in this browser tab. The models and runtime are downloaded from LetitEdit, but the image is not uploaded. There is no account, no cloud storage and no server-side copy.</p>
<p>Inputs can be JPG, PNG, WebP or GIF up to 30 MB and 6000 pixels on the longest side. Output is a JPEG or PNG at the selected preset size. The export is a new canvas, so camera EXIF metadata is not carried over. The original file on your device is unchanged.</p>`
      },
      {
        h2: 'Limitations and honest expectations',
        html: `<p>The converter cannot fix a blurred face, a closed eye, a strong shadow or a photo taken from an awkward angle. It does not verify platform content rules, and it cannot guarantee that a platform will accept a particular file size or crop.</p>
<p>Background separation is an approximation. A cut-out can lose hair detail or leave a faint halo. A real plain background, evenly lit, is still better than a synthetic one, especially for official or professional use. If the result matters, compare it with the original at full size before uploading.</p>`
      }
    ],
    faqs: [
      { q: 'Is this photo to profile picture converter free?', a: 'Yes. Cropping, segmentation and encoding run in your browser. There is no account, subscription or watermark.' },
      { q: 'Does it upload my photo?', a: 'No. The photo stays in this browser tab. Only the local models and runtime are downloaded.' },
      { q: 'What size should I choose?', a: 'Use the platform preset: Facebook 320 × 320, LinkedIn 400 × 400, Instagram 1080 × 1080, X 400 × 400 or WhatsApp 500 × 500.' },
      { q: 'Should I download square or circle?', a: 'Square is the safest master because platforms apply their own mask. Circle is useful when you place the image yourself on a slide, website or document.' },
      { q: 'Can I remove the background?', a: 'Yes. Choose Colour for a flat background or None for transparency. The cut-out is generated locally and may need an edge check around hair.' },
      { q: 'Is the circle PNG transparent?', a: 'Yes. The corners outside the circle are transparent, so the file works on any background.' },
      { q: 'Can I use it for a YouTube thumbnail?', a: 'No. YouTube thumbnails are landscape 1280 × 720 images. This tool is for square profile pictures.' },
      { q: 'Can I use it for a Fiverr gig image?', a: 'No. Fiverr gig images use a different landscape format. This converter only produces profile-picture squares.' },
      { q: 'Does it keep EXIF metadata?', a: 'No. The output is a new canvas, so camera EXIF is not carried over. Visible details in the image remain.' },
      { q: 'Does it work on a phone?', a: 'Yes. The layout is mobile-first, the controls are touch-sized and the crop can be dragged directly on the preview.' }
    ],
    related: [
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Avatar', path: '/media-and-motion/photo-to-avatar/', icon: '🎨' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🗜️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Profile Picture Auto-Crop', path: '/media-and-motion/profile-picture-auto-crop/', icon: '📐' },
      { label: 'Photo to Avatar', path: '/media-and-motion/photo-to-avatar/', icon: '🎨' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' }
    ]
  }
];

module.exports = { tools };
