'use strict';

/* Content and workspace templates for the seven Face & Portrait tools.
 * Rendered by scripts/build-face-tools.js. Keep copy specific to each tool. */

const relatedCategory = {
  label: 'Face & Portrait Editing category',
  path: '/categories/face-portrait-editing/',
  icon: '👤'
};

const tools = [{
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
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
      { label: 'Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🗜️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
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
      { label: 'Face Blur', path: '/media-and-motion/face-blur/', icon: '🕶️' },
      { label: 'Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Background Replacer', path: '/media-and-motion/background-replacer/', icon: '🪄' },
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
      { label: 'AI Background Remover', path: '/media-and-motion/background-remover/', icon: '✂️' },
      relatedCategory
    ],
    relatedTools: [
      { label: 'Portrait Background Blur', path: '/media-and-motion/portrait-background-blur/', icon: '🌫️' },
    ]
  }
];

module.exports = { tools };
