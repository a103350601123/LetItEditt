'use strict';

/* Original LetitEdit blog content: image and photo topics.
 * Block types understood by scripts/build-blog.js:
 *   { p }, { h }, { ul }, { ol }, { table }, { callout }, { quote }
 * HTML inside blocks is trusted because this file is repository content. */

const posts = [
  {
    slug: 'jpeg-vs-png-vs-webp',
    title: 'JPEG vs PNG vs WebP: Which Image Format Should You Use? | LetitEdit',
    h1: 'JPEG vs PNG vs WebP: Which Image Format Should You Use?',
    description:
      'JPEG, PNG and WebP solve different problems. Compare transparency, file size, quality and support, then pick the right format for photos, logos and uploads.',
    date: '2026-12-12',
    category: 'Image & Photo Editing',
    tags: ['Image formats', 'Compression', 'Web performance'],
    excerpt:
      'A plain-English comparison of the three formats most people actually choose between, with a decision list for photos, logos, screenshots and application forms.',
    tool: {
      name: 'Image Size Compressor',
      path: '/media-and-motion/image-size-compressor/'
    },
    related: [
      { label: 'Compress images without losing quality', path: '/blog/compress-images-without-losing-quality/' },
      { label: 'Compress a JPG to 100 KB', path: '/how-to/compress-jpg-to-100kb/' },
      { label: 'Compress an image to 200 KB', path: '/how-to/compress-image-to-200kb/' }
    ],
    blocks: [
      { p: `Most image problems are format problems in disguise. A logo that looks fuzzy, a photo that will not fit an upload limit, or a screenshot with a muddy background usually means the file was saved in the wrong container. JPEG, PNG and WebP overlap, but they are not interchangeable.` },
      { h: `The short answer` },
      { p: `Use <strong>JPEG</strong> for ordinary photographs when you need the widest compatibility. Use <strong>PNG</strong> for screenshots, logos, line art and anything that needs transparency or perfectly sharp edges. Use <strong>WebP</strong> for modern websites when you control the destination and want a smaller file with good quality.` },
      { table: {
        head: ['Format', 'Best for', 'Transparency', 'Typical result'],
        rows: [
          ['JPEG', 'Photos, email attachments, application forms', 'No', 'Small files; fine detail is discarded'],
          ['PNG', 'Screenshots, logos, icons, images with text', 'Yes', 'Sharp edges; large photo files'],
          ['WebP', 'Modern web pages, product images, galleries', 'Yes', 'Smaller than JPEG or PNG at similar quality'],
          ['AVIF', 'Modern web pages where support is known', 'Yes', 'Often smaller still, but slower to encode']
        ]
      } },
      { h: `JPEG: still the safest upload format` },
      { p: `JPEG is a lossy format. It stores an approximation of the image and throws away detail the eye is less likely to notice. That is why a 12-megapixel photo can fit in a couple of megabytes without looking obviously broken. The trade-off is real: text, thin lines and high-contrast edges begin to smear as the quality setting drops.` },
      { ul: [
        `Choose JPEG when the destination is a photo print, a job portal, a visa form or an older system that may reject anything unfamiliar.`,
        `Keep quality around 75–85 for most photographs. Below 60, skin, foliage and sharp edges start to show artefacts.`,
        `Do not save a JPEG repeatedly. Every save is another lossy pass; export once from the original.`,
        `JPEG has no alpha channel. A transparent area becomes white or black, depending on the encoder.`
      ] },
      { h: `PNG: lossless, but not automatically better` },
      { p: `PNG stores every pixel exactly. That makes it excellent for screenshots, charts, logos and images with flat colour. It is a poor default for photographs because a camera photo can easily become five to ten times larger than a good JPEG.` },
      { ul: [
        `Use PNG when you need transparency, crisp text or repeated lossless editing.`,
        `Use PNG for screenshots of interfaces, code or documents where JPEG artefacts make text look dirty.`,
        `A photograph saved as PNG is not higher quality than the original JPEG. It is just a much larger copy of the same pixels.`,
        `PNG is usually a bad choice for web photo galleries. Convert to WebP or JPEG instead.`
      ] },
      { h: `WebP: the modern web default` },
      { p: `WebP supports lossy and lossless compression, transparency and animation. In practice, a WebP photograph is often 25–35% smaller than a comparable JPEG at the same visual quality, and a transparent WebP is usually smaller than the equivalent PNG. Modern browsers have supported it for years.` },
      { p: `The catch is the destination. Some application portals, older desktop programs and print workflows still expect JPEG or PNG. If the form says “JPG only”, a WebP file is not a clever workaround; it is a rejected upload. Check the rules before you convert.` },
      { h: `What about AVIF?` },
      { p: `AVIF can beat WebP on file size, especially for large photos, but encoding is slower and support is less universal in older software. For a website you control, AVIF with a WebP or JPEG fallback is a reasonable next step. For a one-off upload to an unknown portal, stick to the format the portal asks for.` },
      { h: `What to choose for common jobs` },
      { ul: [
        `A photo for a website or online store: WebP, or JPEG at quality 80 if the platform does not accept WebP.`,
        `A logo with a transparent background: PNG or WebP. Never JPEG.`,
        `A screenshot of text, code or a receipt: PNG for maximum sharpness, or WebP if size matters.`,
        `A passport or visa photo: JPEG, usually at 300 DPI, following the exact pixel and size rules.`,
        `A photo attached to an email: JPEG around 1600 px on the long edge. Most people do not need the full camera resolution.`,
        `A printable poster or flyer: keep the original PNG or TIFF and let the print service convert it.`
      ] },
      { h: `How to switch formats without making things worse` },
      { p: `Open the <a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a> to convert and reduce size in one step, or the <a href="/media-and-motion/image-photo-editor/">Image &amp; Photo Editor</a> when you also need to crop or resize. Always start from the best original you have. Converting a small JPEG to PNG does not restore detail that was already lost.` },
      { callout: `A file can be technically valid and still be rejected. Read the upload instructions for format, pixel dimensions, file size and background colour before you spend time editing.` }
    ],
    faq: [
      { q: 'Does converting a JPEG to PNG improve quality?', a: 'No. PNG is lossless, but it can only preserve the pixels that already exist. Detail removed by the original JPEG compression cannot be recovered.' },
      { q: 'Is WebP safe to use everywhere?', a: 'Modern browsers display WebP reliably. Some upload forms and older desktop applications do not accept it, so check the destination before converting.' },
      { q: 'Why is my PNG larger than the JPEG?', a: 'PNG is designed for flat colours and sharp edges, not photographic detail. A photo stored as PNG usually uses much more space than a good JPEG or WebP.' },
      { q: 'Which format should I use for a transparent logo?', a: 'PNG or WebP. JPEG has no transparency and will fill the transparent area with a solid colour.' }
    ]
  },

  {
    slug: 'compress-images-without-losing-quality',
    title: 'How to Compress Images Without Losing Quality | LetitEdit',
    h1: 'How to Compress Images Without Losing Quality',
    description:
      'Learn why compression is a trade-off, which settings preserve the look of a photo, and a repeatable workflow for smaller files that still pass a visual check.',
    date: '2026-12-11',
    category: 'Image & Photo Editing',
    tags: ['Compression', 'Image quality', 'Workflow'],
    excerpt:
      'The honest guide to smaller image files: what “visually lossless” means, the four levers that control size, and the mistakes that make files bigger.',
    tool: {
      name: 'Image Size Compressor',
      path: '/media-and-motion/image-size-compressor/'
    },
    related: [
      { label: 'JPEG vs PNG vs WebP', path: '/blog/jpeg-vs-png-vs-webp/' },
      { label: 'Compress a JPG to 100 KB', path: '/how-to/compress-jpg-to-100kb/' },
      { label: 'Compress an image to 200 KB', path: '/how-to/compress-image-to-200kb/' }
    ],
    blocks: [
      { p: `“Compress without losing quality” is a useful goal, but it is not a magic switch. Every smaller file is a trade between bytes and information. The practical target is not zero change; it is a file that looks right at the size it will actually be viewed.` },
      { h: `What “without losing quality” really means` },
      { p: `There are two different ideas hiding behind the phrase. <strong>Lossless</strong> compression rebuilds the exact original pixels, but it can only shrink files that contain redundancy. <strong>Visually lossless</strong> compression discards detail you are unlikely to see at normal viewing size. For photographs, visually lossless is usually the sensible choice. For screenshots, diagrams and text, true lossless is often better.` },
      { h: `The four levers that control file size` },
      { ol: [
        `<strong>Pixel dimensions.</strong> A 4000 px photo contains four times the pixels of a 2000 px photo. If the image will be displayed at 1200 px, the extra pixels are wasted.`,
        `<strong>Quality setting.</strong> For JPEG and lossy WebP, lower quality means smaller files and more artefacts. The useful range for most photos is roughly 70–85.`,
        `<strong>Format.</strong> WebP is usually smaller than JPEG or PNG at comparable quality. PNG is the wrong choice for photographic detail.`,
        `<strong>Metadata and colour profile.</strong> Some tools strip or rewrite metadata. That can save a little space, but keep an original if you need location, camera or colour information.`
      ] },
      { h: `A repeatable workflow` },
      { ol: [
        `Start from the best original file you have. Never begin with a screenshot of a photo or a copy that has already been compressed several times.`,
        `Decide the real display size. For a web image, 1200–1600 px on the long edge is enough for most layouts. For a form, follow its stated pixel limits.`,
        `Pick the format the destination accepts. If there is no rule, use WebP for the web and JPEG for compatibility.`,
        `Compress at a moderate quality, then compare the result at 100% and at normal viewing size. Judge the face, text and edges, not the file size alone.`,
        `If the file is still too large, reduce dimensions before pushing quality below about 65. A smaller, sharper image usually looks better than a large, smeared one.`
      ] },
      { table: {
        head: ['Use case', 'Suggested long edge', 'Starting quality'],
        rows: [
          ['Web article image', '1200–1600 px', '75–82'],
          ['Product photo for a store', '1600–2000 px', '78–85'],
          ['Profile or avatar', '400–800 px', '80–88'],
          ['Email attachment', '1200–1600 px', '72–80'],
          ['Application form with 100 KB limit', 'Follow the form; often 600–1200 px', '60–75'],
          ['Screenshot with text', 'Native resolution', 'Lossless PNG or high-quality WebP']
        ]
      } },
      { h: `Mistakes that make files bigger` },
      { ul: [
        `Saving a photo as PNG “to keep quality” and then wondering why it is 8 MB.`,
        `Upscaling a small image before compressing it. Extra pixels do not add detail, but they do add weight.`,
        `Compressing an already-compressed file repeatedly. Each pass adds artefacts and may not save much.`,
        `Choosing quality 10 to hit a size target. The file may pass, but faces and text can become visibly blocky.`,
        `Ignoring the destination’s pixel rules. A file can be under the size limit and still be rejected for being too small or the wrong shape.`
      ] },
      { h: `When lossless is the right choice` },
      { p: `Use lossless PNG or WebP for screenshots, charts, logos, line art and images you will edit again. Use lossy JPEG or WebP for photographs that will be viewed once at a known size. If a client may ask for the original later, keep the original separately and compress only the delivery copy.` },
      { h: `Compress and check in the browser` },
      { p: `The <a href="/media-and-motion/image-size-compressor/">Image Size Compressor</a> shows the real before and after size, so you can stop guessing. If you need to crop or resize first, use the <a href="/media-and-motion/image-photo-editor/">Image &amp; Photo Editor</a>, then compress the exported file.` },
      { callout: `Always open the downloaded file before you upload it. The preview in a tool is helpful, but the file on your disk is what the other system will inspect.` }
    ],
    faq: [
      { q: 'Can I compress an image with zero quality loss?', a: 'Only with lossless compression, and only when the file has redundancy to remove. Photographs almost always need some lossy compression to become substantially smaller.' },
      { q: 'Does resizing count as compression?', a: 'It reduces the number of pixels, which usually reduces file size more than a small quality change. Resize to the size the image will actually be displayed at.' },
      { q: 'Why did my compressed file get bigger?', a: 'The original may already have been optimised, or the new format may be less efficient for that content. Try a different format or smaller dimensions.' },
      { q: 'Should I compress before or after cropping?', a: 'Crop and resize first, then compress. Compressing a file you are about to crop throws away quality you may still need.' }
    ]
  },

  {
    slug: 'passport-photo-sizes-by-country',
    title: 'Passport Photo Sizes by Country: 2026 Reference | LetitEdit',
    h1: 'Passport Photo Sizes by Country: A 2026 Reference',
    description:
      'Common passport and visa photo sizes for the US, UK, Canada, Australia, India, China, Japan and the Schengen area, plus head-height and background rules.',
    date: '2026-12-09',
    category: 'Face & Portrait Editing',
    tags: ['Passport photos', 'Visa photos', 'Reference'],
    excerpt:
      'A practical reference table for the most common passport and visa photo sizes, with the head-height and background details that cause most rejections.',
    tool: {
      name: 'Passport Photo Maker',
      path: '/media-and-motion/passport-photo-maker/'
    },
    related: [
      { label: 'Take a passport photo at home with a phone', path: '/blog/take-passport-photo-at-home/' },
      { label: 'Blur faces before sharing a photo', path: '/blog/blur-faces-before-sharing/' }
    ],
    blocks: [
      { p: `Passport and visa photos look simple until a form rejects one for being two millimetres off. The frame size is only half the requirement; head height, background, expression and print quality matter just as much. This reference collects the sizes people search for most often.` },
      { callout: `Requirements change and vary by document type. Always confirm the current rule with the issuing authority or the specific application form before you submit. The table below is a starting point, not legal advice.` },
      { h: `Common photo sizes` },
      { table: {
        head: ['Country or region', 'Common size', 'Notes'],
        rows: [
          ['United States', '2 × 2 in (51 × 51 mm)', 'Head 1–1⅜ in (25–35 mm) from chin to top of head; plain white or off-white background'],
          ['United Kingdom', '35 × 45 mm', 'Head 29–34 mm; plain light background; check current rules on glasses and expression'],
          ['Schengen area / ICAO', '35 × 45 mm', 'Head 32–36 mm; light background; neutral expression; no uniform or hat except religious reasons'],
          ['Canada', '50 × 70 mm', 'Head 31–36 mm; white or light background; paper photos usually need a photographer’s stamp'],
          ['Australia', '35 × 45 mm', 'Head 32–36 mm; plain background; check passport and visa rules separately'],
          ['India', '51 × 51 mm (2 × 2 in)', 'Common for passport applications; some visa forms ask for 35 × 45 mm, so read the form'],
          ['China', '33 × 48 mm', 'Head 28–33 mm; white background; check the specific passport or visa centre'],
          ['Japan', '35 × 45 mm', 'Common for passport applications; visa forms can differ']
        ]
      } },
      { h: `Head height matters as much as the frame` },
      { p: `A photo can be the correct width and height and still fail because the face is too small or too large. Most authorities measure from the bottom of the chin to the top of the head, excluding hair. If the range is 25–35 mm, a head that fills 20 mm or 40 mm is outside the rule.` },
      { p: `Leave a sensible margin above the head and keep the face centred. Do not crop so tightly that the top of the hair touches the edge, and do not leave so much space that the face becomes a small dot in the middle of the frame.` },
      { h: `Background, expression and clothing` },
      { ul: [
        `Use a plain, light background. White or off-white is safest; some countries accept light grey or cream.`,
        `Keep a neutral expression with the mouth closed. Smiling broadly is a common rejection reason.`,
        `Look straight at the camera with both eyes visible. Hair should not cover the eyes or eyebrows.`,
        `Avoid uniforms, hats and heavy patterns. Religious head coverings are usually allowed when worn daily, but the face must be fully visible.`,
        `Glasses rules vary and have tightened in many countries. If the current rule says no glasses, do not add them in editing.`,
        `Do not use beauty filters, face reshaping or background replacement that changes the outline of the head.`
      ] },
      { h: `Print, DPI and digital uploads` },
      { p: `For print, 300 DPI is the usual target. A 35 × 45 mm photo at 300 DPI is about 413 × 531 pixels; a 2 × 2 inch photo is 600 × 600 pixels. Digital forms may ask for a specific pixel size, a maximum file size and a JPEG format. Check all three before uploading.` },
      { p: `A phone photo can be perfectly valid if the lighting is even, the lens is not too close, and the crop follows the rules. Wide-angle selfies distort the nose and ears; ask someone to stand back or use a timer.` },
      { h: `How to check a photo before you submit` },
      { ol: [
        `Confirm the exact size, head-height range and background colour for your document.`,
        `Crop to the required aspect ratio and measure the head height, not just the frame.`,
        `Check the eyes, expression, lighting and background for distractions.`,
        `Export at the required DPI or pixel size, then reopen the file and inspect it at 100%.`,
        `Keep the original untouched photo in case the application asks for a different crop.`
      ] },
      { h: `Make the crop in your browser` },
      { p: `The <a href="/media-and-motion/passport-photo-maker/">Passport Photo Maker</a> detects the face, offers common passport and visa presets, checks head height and exports a 300 DPI JPEG. You can also use the <a href="/media-and-motion/image-photo-editor/">Image &amp; Photo Editor</a> for a manual crop, but the passport tool is faster when you need a standard size.` }
    ],
    faq: [
      { q: 'Can I take my own passport photo?', a: 'Many countries allow it if the photo meets every rule. Use even lighting, a plain background, a neutral expression and the correct crop. Some paper applications still require a professional stamp.' },
      { q: 'Can I wear glasses in a passport photo?', a: 'It depends on the country and the current rule. Many authorities now prohibit glasses or require that there is no glare and the eyes are fully visible. Check the official guidance before editing.' },
      { q: 'Is a phone photo good enough for printing?', a: 'Often yes, if it is sharp, evenly lit and cropped to the required pixel size. Avoid digital zoom and wide-angle close-ups, which distort facial proportions.' },
      { q: 'Why was my photo rejected even though the size was right?', a: 'Common causes are insufficient head height, a shadow behind the head, a non-neutral expression, a patterned background, or a filter that changed the face.' }
    ]
  },

  {
    slug: 'take-passport-photo-at-home',
    title: 'How to Take a Passport Photo at Home With a Phone | LetitEdit',
    h1: 'How to Take a Passport Photo at Home With a Phone',
    description:
      'A step-by-step guide to shooting a passport or visa photo at home: lighting, background, distance, expression, cropping and the mistakes that cause rejection.',
    date: '2026-12-08',
    category: 'Face & Portrait Editing',
    tags: ['Passport photos', 'Phone photography', 'How-to'],
    excerpt:
      'You do not need a studio for a valid passport photo. Here is the setup, the shot list and the editing rules that keep a home photo within the rules.',
    tool: {
      name: 'Passport Photo Maker',
      path: '/media-and-motion/passport-photo-maker/'
    },
    related: [
      { label: 'Passport photo sizes by country', path: '/blog/passport-photo-sizes-by-country/' },
      { label: 'Blur faces before sharing a photo', path: '/blog/blur-faces-before-sharing/' }
    ],
    blocks: [
      { p: `A passport photo is a technical document, not a portrait. The goal is an even, undistorted, neutral image that matches a size rule. That is achievable at home with a phone, a plain wall and a little patience.` },
      { h: `What you need` },
      { ul: [
        `A phone with a clean rear camera lens. The rear camera is usually sharper than the selfie camera.`,
        `A plain wall in white, off-white or light grey. Avoid textured wallpaper, door frames and shadows.`,
        `Soft, even light. Daylight from a large window works well; avoid direct sun and overhead spotlights.`,
        `A tripod or a helper to hold the phone at eye level. A stack of books works too.`,
        `A neutral top that contrasts with the background. Avoid logos, uniforms and busy patterns.`
      ] },
      { h: `Take the photo` },
      { ol: [
        `Stand about 1.5–2 metres from the camera. Standing too close creates wide-angle distortion and makes the nose look larger.`,
        `Put the camera at eye level and keep it level. Do not shoot from below or above.`,
        `Frame from the top of the shoulders to a little above the head, leaving room to crop later.`,
        `Look straight into the lens, keep a neutral expression and close your mouth.`,
        `Ask a helper to check that hair is off the face, the background is clear and there is no shadow behind you.`,
        `Take several frames. A small change in posture often fixes a crooked head or a catching highlight.`
      ] },
      { h: `Lighting and background` },
      { p: `The best light is soft and frontal. Stand facing a window, not with the window behind you. If the wall behind you is lit unevenly, move further from it so your shadow does not fall on the background. Turn off beauty mode, HDR effects that smooth skin, and any portrait lighting that blurs the background.` },
      { h: `Editing rules that keep a photo valid` },
      { ul: [
        `Crop to the required frame and head height. Do not stretch the image to fit.`,
        `Clean up only obvious distractions such as a small shadow or a stray hair. Do not reshape the face, jaw or eyes.`,
        `Do not change the background to a colour the authority does not accept.`,
        `Do not add glasses, jewellery or clothing that was not in the original photo.`,
        `Export a JPEG at the required pixel size and DPI, then inspect the final file at 100%.`
      ] },
      { h: `Common reasons photos get rejected` },
      { ul: [
        `The head is too small or too large for the frame.`,
        `A shadow falls on the background or one side of the face is much darker.`,
        `The expression is not neutral, or the mouth is open.`,
        `Hair covers the eyes or eyebrows.`,
        `The background is patterned, off-colour or not plain.`,
        `The image is blurry, over-smoothed or visibly filtered.`,
        `The photo is older than the allowed period, or it does not match the current appearance.`
      ] },
      { h: `Crop with the passport tool` },
      { p: `The <a href="/media-and-motion/passport-photo-maker/">Passport Photo Maker</a> detects the face and offers US, UK, Canada, Australia, ICAO and India presets. It checks head height and exports a 300 DPI JPEG. If you prefer a manual crop, the <a href="/media-and-motion/image-photo-editor/">Image &amp; Photo Editor</a> can do it, but you will need to measure the head height yourself.` },
      { callout: `Keep the original, unedited photo. If the application asks for a different crop or a larger file, you can start again without reshooting.` }
    ],
    faq: [
      { q: 'Can I use a selfie for a passport photo?', a: 'Usually not ideal. A selfie is taken too close and often distorts the face. Use the rear camera at a distance, with a helper or a timer.' },
      { q: 'Can I remove the background at home?', a: 'Only if the authority allows a replaced background and the result still meets its colour and edge rules. A clean plain wall is safer than a cut-out with halos around the hair.' },
      { q: 'Do I need a professional photographer?', a: 'Not always. Many countries accept a home photo that meets the size, lighting, expression and quality rules. Some paper applications still require a photographer’s stamp on the back.' },
      { q: 'How do I know the head height is correct?', a: 'Measure from the bottom of the chin to the top of the head, excluding hair. Use the issuing authority’s range, then check the crop in the final file.' }
    ]
  },

  {
    slug: 'blur-faces-before-sharing',
    title: 'How to Blur Faces Before Sharing a Photo | LetitEdit',
    h1: 'How to Blur Faces Before Sharing a Photo',
    description:
      'Blur faces in a photo before posting it publicly. Learn the difference between blur, pixelation and a black box, and how to check the result for leaks.',
    date: '2026-12-06',
    category: 'Face & Portrait Editing',
    tags: ['Privacy', 'Face blur', 'Photo sharing'],
    excerpt:
      'A practical privacy guide: what face blur can protect, what it cannot, and how to check a photo before it goes into a group chat or a public post.',
    tool: {
      name: 'Face Blur',
      path: '/media-and-motion/face-blur/'
    },
    related: [
      { label: 'Passport photo sizes by country', path: '/blog/passport-photo-sizes-by-country/' },
      { label: 'Take a passport photo at home', path: '/blog/take-passport-photo-at-home/' },
      { label: 'Make a transparent PNG', path: '/blog/make-transparent-png/' }
    ],
    blocks: [
      { p: `Blurring a face is a small act with a real privacy benefit. It keeps a bystander out of a public post, protects a child’s identity in a school photo, or hides a customer’s face in a screenshot of a review. It is also easy to do badly: a thin blur can be reversed with enough effort, and a careless crop can leave the original face in the file’s metadata or in another part of the frame.` },
      { h: `What face blur can and cannot do` },
      { p: `A strong blur removes the fine detail needed to recognise a person at a glance. It does not make a person anonymous in every sense. Clothing, tattoos, a distinctive background, a name badge or the original photo elsewhere online can still identify them. Treat blur as one layer of privacy, not a guarantee.` },
      { ul: [
        `Use a strong blur or a solid block over the entire face, including ears and hairline where recognition cues remain.`,
        `Blur every copy of the face in the image. A reflection, a phone screen or a mirror can contain a second view.`,
        `Do not rely on a mosaic so fine that the eyes and mouth are still readable.`,
        `Remove or avoid metadata that could contain a name, location or device identifier.`,
        `Keep an unblurred original privately if you may need it later. Never upload that original to the same public post.`
      ] },
      { h: `Blur, pixelate or cover?` },
      { table: {
        head: ['Method', 'Best for', 'Watch out for'],
        rows: [
          ['Gaussian blur', 'A natural-looking privacy edit', 'A light radius can leave features recognisable'],
          ['Pixelation', 'Small faces in screenshots and group photos', 'Large blocks can still hint at the face shape'],
          ['Solid shape', 'Forms, documents and formal images', 'It looks deliberate, which is often better for privacy'],
          ['Crop', 'Removing a bystander entirely', 'Cropping can change the composition and cut important context']
        ]
      } },
      { h: `Blur a face in the browser` },
      { ol: [
        `Open the <a href="/media-and-motion/face-blur/">Face Blur</a> tool and add the photo. The file is processed on your device; nothing is uploaded for this tool.`,
        `Wait for the face detection boxes to appear. Check that every face you intended to hide has a box, including small faces in the background.`,
        `Choose a blur strength. Start strong enough that the eyes, nose and mouth are no longer distinguishable at normal viewing size.`,
        `Add a manual blur or solid cover over any face the detector missed. Automatic detection is helpful, not perfect.`,
        `Zoom in and inspect the edges. Hair, ears, glasses and the neck can reveal more than expected.`,
        `Export a new copy, reopen it, and check the downloaded file rather than only the preview.`
      ] },
      { h: `Check the whole image, not just the face` },
      { p: `Look at the background before you publish. A street sign, a school uniform, a house number, a delivery label or a computer screen can identify the person or location even when the face is hidden. If the point of the post is the scene, crop tighter or cover the identifying details too.` },
      { p: `Screenshots deserve extra care. Chat apps often show a name at the top, a profile photo in the corner and a timestamp that narrows down who was involved. Blur the name and avatar as well as the face, and check that the notification bar does not reveal a phone number or location.` },
      { h: `Metadata and the original file` },
      { p: `A blurred export is a new image, but the export can still carry metadata from the editing app. Some social platforms strip metadata automatically; many chat apps and email attachments do not. If location privacy matters, use an export setting that removes metadata or share a screenshot of the finished image instead of the original file.` },
      { callout: `Blur is not reversible in a flattened export, but a weak blur can still be defeated by enhancement tools. Use more blur than looks necessary, then inspect the result at 100%.` },
      { h: `When not to share the photo at all` },
      { p: `If the image shows a child in a identifiable setting, a medical document, a private address or someone who has not consented, the safest option may be not to publish it. Blurring reduces risk; it does not create consent. For workplace or school images, follow the organisation’s policy before posting.` }
    ],
    faq: [
      { q: 'Is blurring a face enough to make someone anonymous?', a: 'Not always. A strong blur removes facial detail, but clothing, location, tattoos and other context can still identify a person. Remove other identifying details as well.' },
      { q: 'Can a blurred face be unblurred?', a: 'A strong blur applied to a flattened export destroys the original detail and cannot be perfectly reversed. A weak blur may be partially defeated by enhancement tools, so use a strong setting.' },
      { q: 'Does the Face Blur tool upload my photo?', a: 'No. The Face Blur tool processes the image in your browser. The separate Background Remover uses a consented upload, but face blurring does not.' },
      { q: 'Should I blur the background too?', a: 'If the background contains a house number, school name, workplace badge or other identifying detail, yes. Blur or crop those details before sharing.' }
    ]
  },

  {
    slug: 'make-transparent-png',
    title: 'How to Make a Transparent PNG for a Logo or Product | LetitEdit',
    h1: 'How to Make a Transparent PNG for a Logo or Product',
    description:
      'Create a transparent PNG from a logo, signature or product photo. Learn how transparency works, how to clean up edges and how to verify the alpha channel.',
    date: '2026-12-05',
    category: 'Image & Photo Editing',
    tags: ['Transparency', 'PNG', 'Logos'],
    excerpt:
      'Transparency is more than deleting a white background. Here is how to make a clean cut-out, fix halos and confirm the PNG really has an alpha channel.',
    tool: {
      name: 'AI Background Remover',
      path: '/media-and-motion/background-remover/'
    },
    related: [
      { label: 'JPEG vs PNG vs WebP', path: '/blog/jpeg-vs-png-vs-webp/' },
      { label: 'Compress images without losing quality', path: '/blog/compress-images-without-losing-quality/' },
      { label: 'Blur faces before sharing a photo', path: '/blog/blur-faces-before-sharing/' }
    ],
    blocks: [
      { p: `A transparent PNG is the standard file for a logo that sits on different coloured backgrounds, a signature placed on a document, or a product cut-out used in a design. The hard part is not pressing a “remove background” button. It is keeping the edges clean and making sure the file you download actually contains transparency.` },
      { h: `Why PNG and not JPEG?` },
      { p: `JPEG has no alpha channel. Any transparent area becomes a solid colour when you save a JPEG, which is why a logo saved that way gets a white or black box around it. PNG supports transparency and keeps sharp edges, so it is the safer format for logos, signatures and line art. WebP also supports transparency and can be smaller for the web, but some older forms and desktop programs only accept PNG.` },
      { h: `Step by step: make the cut-out` },
      { ol: [
        `Start with the largest, cleanest original you have. A small, blurry logo will produce a small, blurry cut-out.`,
        `Open the <a href="/media-and-motion/background-remover/">AI Background Remover</a>. It sends one image to Cloudflare Images only after you consent, so do not use it for a confidential document or an ID card.`,
        `Remove the background, then inspect the result against both a light and a dark backdrop. A white fringe that disappears on white will show on black.`,
        `Use the erase and restore controls to fix missed areas. Pay attention to hair, thin strokes, soft shadows and gaps inside letters.`,
        `Download the PNG and reopen it in an image viewer that shows transparency, not in a viewer that displays a white canvas without telling you.`,
        `If the destination needs a smaller file, compress the PNG or convert a copy to WebP. Keep the transparent master.`
      ] },
      { h: `What causes a halo around the edge?` },
      { p: `A halo is usually leftover background colour mixed into the edge pixels. It happens most with photos against a white studio background or a logo photographed from paper. The fix is not more blur; it is a cleaner mask and a small amount of edge cleanup. If the tool offers a refine or decontaminate control, use it sparingly. Over-processing makes thin lines look chewed.` },
      { table: {
        head: ['Source', 'Usually works well', 'Often needs manual cleanup'],
        rows: [
          ['Logo on a flat background', 'Yes, if the edges are sharp', 'Thin strokes, small text, drop shadows'],
          ['Signature on white paper', 'Yes, after increasing contrast', 'Faint pencil lines and paper texture'],
          ['Product photo in a studio', 'Often', 'Reflective surfaces and soft shadows'],
          ['Person with curly hair', 'Sometimes', 'Flyaway hair and semi-transparent edges'],
          ['Screenshot with a solid background', 'Yes', 'Anti-aliased text and rounded corners']
        ]
      } },
      { h: `How to verify transparency` },
      { p: `Open the downloaded PNG on a coloured background or in an editor with a checkerboard view. If the checkerboard appears where the background should be, the alpha channel survived. If the area is white, the export flattened the image. Renaming a JPEG to .png does not add transparency; the file must be encoded with an alpha channel.` },
      { p: `For a quick check in a browser, drag the file into a new tab. Most browsers display transparent areas as a checkerboard or the page background. For a more reliable check, open the file in the <a href="/media-and-motion/image-photo-editor/">Image &amp; Photo Editor</a> and look at the layer or canvas background.` },
      { h: `Keep a master and a delivery copy` },
      { ul: [
        `Keep the original photo or vector file. A cut-out PNG is a derived asset, not a replacement master.`,
        `Export at the largest size you may need. Upscaling a small logo later will not restore sharp edges.`,
        `For the web, test the PNG on the actual background colour. A file that looks clean in the editor can show a fringe on a dark header.`,
        `Do not add a fake white background to “fix” transparency. That defeats the purpose of the format.`
      ] },
      { callout: `The Background Remover uploads one image after consent. If the image contains an ID, a signature or confidential client work, use a local editor instead or redact the sensitive parts first.` },
      { h: `When a transparent PNG is the wrong choice` },
      { p: `Photographs for a gallery, email attachments and application forms usually want JPEG. A transparent PNG of a complex photo can be much larger and offers no visual benefit. Use transparency when the image will be placed over another background. Use JPEG or WebP when the photo fills its own rectangle.` }
    ],
    faq: [
      { q: 'Can I make a transparent PNG on a phone?', a: 'Yes, if the browser and tool support the image. Fine edge cleanup is easier with a larger screen, so check the result at 100% before using it in a design.' },
      { q: 'Why is my PNG still white in the background?', a: 'The export probably flattened the image, or the viewer is showing transparency as white. Check the file in an editor with a checkerboard background.' },
      { q: 'Is a transparent PNG better than a JPEG?', a: 'Only when you need transparency or sharp edges. For ordinary photographs, JPEG or WebP is usually smaller and just as good visually.' },
      { q: 'Does background removal work on signatures?', a: 'It can, especially on clean white paper. Faint pencil, textured paper and shadows often need manual cleanup, and you should avoid uploading a signature that could be misused.' }
    ]
  }
];

module.exports = posts;
