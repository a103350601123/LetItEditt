'use strict';

/* Original LetitEdit guides for video, audio and social formats. */

const posts = [
  {
    slug: 'convert-video-to-mp4',
    title: 'How to Convert a Video to MP4 (and When Not To) | LetitEdit',
    h1: 'How to Convert a Video to MP4 (and When Not To)',
    description:
      'Convert a video to MP4, WebM, MOV or MKV in your browser. Understand codecs, quality loss, audio extraction and when not to re-encode.',
    date: '2026-12-10',
    category: 'Video Editing',
    tags: ['Video conversion', 'MP4', 'Formats'],
    excerpt:
      'A container is not a codec, and converting is not free. Here is how to pick an output that the destination will actually accept.',
    tool: {
      name: 'Video Converter',
      path: '/media-and-motion/video-editor/'
    },
    related: [
      { label: 'Trim a video without uploading it', path: '/blog/trim-video-online/' },
      { label: 'Compress a video for WhatsApp', path: '/blog/compress-video-for-whatsapp/' },
      { label: 'Merge several clips into one video', path: '/blog/merge-video-clips/' }
    ],
    blocks: [
      { p: `Most “convert video” problems are really compatibility problems. A file plays on the laptop it was recorded on, then fails in an editor, a phone, a learning platform or an upload form. Converting to MP4 often fixes it, but only if the codecs inside the MP4 are ones the destination can decode.` },
      { p: `The <a href="/media-and-motion/video-editor/">Video Converter</a> decodes a video in your browser, lets you choose a container, codec, resolution, quality and frame rate, and encodes a new file locally. It can also extract the audio track. Nothing is uploaded and no account is needed.` },
      { h: `What “convert” actually changes` },
      { p: `An MP4 file is a box. Inside it are a video stream and usually an audio stream, each compressed with a codec such as H.264, H.265, VP9 or AAC. Changing the extension does not change the codecs. A real conversion decodes the old streams to frames and samples, then encodes new streams in the format you chose.` },
      { p: `That second encode is not free. A lossy source encoded again at a low bitrate loses more detail. Converting an already-compressed file cannot restore what the first encode removed. If the goal is only to fix a wrong extension, a remux (rewrapping without re-encoding) would be better, but a browser tool cannot always remux every combination. Convert deliberately, not repeatedly.` },
      { table: {
        head: ['Output', 'Usual use', 'What to know'],
        rows: [
          ['MP4', 'Phones, social platforms, most editors', 'H.264 with AAC is the safest combination'],
          ['WebM', 'Web playback', 'VP9 or VP8 with Opus; some editors still reject it'],
          ['MOV', 'Apple apps and some cameras', 'The tool writes H.264 and AAC, not ProRes'],
          ['MKV', 'Archiving and flexible containers', 'Many social upload forms do not accept it'],
          ['MP3', 'Audio only', 'Lossy; use a sensible bitrate'],
          ['WAV', 'Audio editing', 'Large, but uncompressed from the decoded source']
        ]
      } },
      { h: `Choose the output by destination, not by preference` },
      { ul: [
        `A phone, a chat app or a public upload form: MP4 with H.264 video and AAC audio. This is the least surprising choice.`,
        `A web page you control: WebM can be smaller, but keep an MP4 fallback for older devices and apps.`,
        `Final Cut, iMovie or a Mac-only workflow: MOV is convenient, but confirm the editor accepts the codec the tool writes.`,
        `An archive or a media player: MKV is flexible, but it is a poor choice for a platform upload.`,
        `A podcast or voice note: extract MP3 or WAV and leave the video out entirely.`
      ] },
      { h: `Step by step` },
      { ol: [
        `Open the converter and add the source file. The page reports the real container, codecs, duration and resolution after it reads the file.`,
        `Pick the container first. The codec list updates to combinations the browser can genuinely encode; a combination that is not offered is not silently faked.`,
        `Set the resolution. Keeping the source size avoids unnecessary scaling. Do not upscale a small clip and expect new detail.`,
        `Choose a quality or bitrate. A moderate setting is usually enough; the result panel reports the real output size.`,
        `Leave the frame rate at the source rate unless the destination has a strict cap. A cap drops frames; it does not duplicate them to pad the duration.`,
        `Convert, then play the downloaded file in a different player before sending it. Check the duration, audio sync and the first and last seconds.`
      ] },
      { h: `Extracting audio instead` },
      { p: `The same page can export MP3, WAV, M4A or AAC from the video’s audio track, and it can choose a specific track when the source has more than one. If the video is silent, the tool says so instead of inventing an empty-sounding track. This is useful for turning a recorded talk into an audio file, but it cannot recover speech that was never in the recording.` },
      { h: `When not to convert` },
      { ul: [
        `The file already works everywhere you need it. Extra encodes only remove quality.`,
        `You only need a smaller file. Use the <a href="/media-and-motion/video-editor/">Video Compressor</a>, which targets size directly.`,
        `You only need a shorter section. Use the <a href="/media-and-motion/video-trimmer/">Video Trimmer</a>; trimming first means less video to encode.`,
        `The source is corrupt or unsupported. A converter is not a repair tool; re-export from the original app instead.`,
        `The destination asks for a specific codec, not just MP4. Check the requirement before choosing a preset.`
      ] },
      { callout: `Keep the original file until the converted copy has been accepted by its destination. A re-encoded video is a new file, not a reversible edit.` }
    ],
    faq: [
      { q: 'Does converting to MP4 reduce quality?', a: 'Usually yes, slightly, because the video is decoded and encoded again. The loss depends on the source, the resolution and the bitrate you choose. Keep the original if quality matters.' },
      { q: 'Is MP4 always H.264?', a: 'No. MP4 is a container and can hold different codecs. This tool offers only combinations the browser can encode; H.264 with AAC is the most widely compatible.' },
      { q: 'Can I convert a video to MP3?', a: 'Yes. Choose the audio-only mode and export MP3, WAV, M4A or AAC. A silent video produces no fake audio track.' },
      { q: 'Why is my format or codec not offered?', a: 'The browser does not expose that encoder. The tool lists genuine combinations only, so an unsupported format is disabled rather than written with the wrong bytes.' }
    ]
  },

  {
    slug: 'merge-video-clips',
    title: 'How to Merge Video Clips Into One File | LetitEdit',
    h1: 'How to Merge Video Clips Into One File',
    description:
      'Combine several clips into one video without uploading them. Learn clip order, mixed sizes, audio normalisation and browser limits.',
    date: '2026-12-08',
    category: 'Video Editing',
    tags: ['Video merging', 'Editing', 'Social video'],
    excerpt:
      'Joining clips sounds trivial until the sources differ in size, rotation or audio rate. Here is what a browser merger can normalise, and what it cannot.',
    tool: {
      name: 'Video Merger',
      path: '/media-and-motion/video-editor/'
    },
    related: [
      { label: 'Trim a video without uploading it', path: '/blog/trim-video-online/' },
      { label: 'Convert a video to MP4', path: '/blog/convert-video-to-mp4/' },
      { label: 'Crop a video for TikTok', path: '/blog/crop-video-for-tiktok/' }
    ],
    blocks: [
      { p: `Merging is the simplest edit in theory: put clip A before clip B and export one file. In practice the clips rarely match. One was shot in portrait, another in landscape; one has a rotation flag; the audio is 44.1 kHz on one file and 48 kHz on another. The merger has to decide what the output frame and audio bed look like.` },
      { p: `The <a href="/media-and-motion/video-editor/">Video Merger</a> accepts several clips, lets you reorder or remove them, and exports one MP4 or WebM file. You choose the aspect ratio, resolution, fit mode and quality. Rotation is applied, audio is resampled when needed, and the work happens in the browser without an upload.` },
      { h: `Order is the edit` },
      { p: `Use the move buttons or drag a clip to change its position. The preview plays the sequence in the order shown, so watch the join points rather than only the first clip. Remove a clip with its own control; removing one should not reorder the rest. If you are building a short social video, keep the strongest clip first. Viewers decide in the first two seconds.` },
      { h: `Mixed sources are normalised, not magically matched` },
      { ul: [
        `A clip with rotation metadata is drawn upright before it is placed in the output frame, so a phone video is not sideways.`,
        `Different source sizes are fitted into the chosen output size. They are not stretched to match each other.`,
        `Audio sample rates and channel counts are converted to one output bed. A mono clip becomes mono or stereo according to the export setting.`,
        `A silent clip stays silent. The merger does not add room tone or invent an audio track for it.`,
        `Very different colour, brightness or frame rate still look different. Normalising size and audio does not grade the footage.`
      ] },
      { h: `Fit or fill` },
      { table: {
        head: ['Mode', 'What it does', 'Use it when'],
        rows: [
          ['Fit', 'Keeps the whole frame and pads the empty area with the chosen colour', 'Nothing important can be cut off'],
          ['Fill', 'Scales up and crops the edges to cover the frame', 'The subject is centred and the edges are expendable']
        ]
      } },
      { p: `For a vertical 9:16 output, fill usually looks better for landscape footage, but it can cut a face or on-screen text. Check each clip in the preview rather than assuming one mode suits all of them.` },
      { h: `Step by step` },
      { ol: [
        `Add the clips. The tool reads duration, size, rotation and audio information for each one.`,
        `Reorder them into the sequence you want and remove anything that does not belong.`,
        `Set the output aspect ratio and resolution. Pick the smallest size that still looks right on the destination.`,
        `Choose fit or fill and a background colour for the padded areas.`,
        `Preview the joins. Listen for a click, a volume jump or a cut-off word at each boundary.`,
        `Merge, then play the downloaded file from start to finish. Confirm that the duration equals the sum of the clips and that the audio stays in sync.`
      ] },
      { h: `This is a merger, not a timeline editor` },
      { p: `The tool concatenates clips. It is not the place to add titles, overlays, filters, speed changes or transitions; the <a href="/media-and-motion/video-editor/">Video Editor</a> is built for those. If a clip needs trimming, trim it first with the <a href="/media-and-motion/video-trimmer/">Video Trimmer</a>. Shorter inputs mean a faster merge and a smaller result.` },
      { h: `Export settings that avoid surprises` },
      { ul: [
        `MP4 is the safer choice for phones, chat apps and social platforms. WebM is useful for the web but less widely accepted by editors.`,
        `Match the export resolution to the destination. A 4K merge of 720p sources does not add detail and takes much longer.`,
        `Keep the source frame rate unless the platform demands a cap; changing it can alter motion and file size.`,
        `For a vertical video, set 1080 × 1920 rather than rotating a landscape file at the end.`,
        `If the result is too large to send, compress it afterwards with the <a href="/media-and-motion/video-editor/">Video Compressor</a>.`
      ] },
      { callout: `Check every join in the exported file, not just in the preview. Audio sync and the exact cut point are easiest to miss at the boundaries.` }
    ],
    faq: [
      { q: 'Can I merge videos with different resolutions?', a: 'Yes. Each clip is fitted into the output frame you choose. Nothing is stretched, but the result uses one common size, so some clips may be padded or cropped.' },
      { q: 'Will the audio stay in sync?', a: 'The merger normalises sample rates and channel counts and keeps each clip’s audio with its video. Still check the exported file, especially around joins and variable-frame-rate sources.' },
      { q: 'Can I add transitions between clips?', a: 'Not in the merger. It concatenates clips. Use the Video Editor for transitions, titles and overlays.' },
      { q: 'Are my videos uploaded?', a: 'No. The clips are decoded and merged in your browser tab. Nothing is sent to LetitEdit.' }
    ]
  },

  {
    slug: 'record-screen-and-webcam',
    title: 'How to Record Your Screen and Webcam in a Browser | LetitEdit',
    h1: 'How to Record Your Screen and Webcam in a Browser',
    description:
      'Record a screen, tab or window with microphone, system audio and a webcam overlay. What the browser can capture, and what it cannot.',
    date: '2026-12-06',
    category: 'Video Editing',
    tags: ['Screen recording', 'Webcam', 'Tutorials'],
    excerpt:
      'A browser recorder can capture a tab, a window or the whole screen. Audio and format support are decided by the browser, not the page.',
    tool: {
      name: 'Screen Recorder',
      path: '/media-and-motion/screen-recorder/'
    },
    related: [
      { label: 'Trim a video without uploading it', path: '/blog/trim-video-online/' },
      { label: 'Compress a video for WhatsApp', path: '/blog/compress-video-for-whatsapp/' },
      { label: 'Convert a video to MP4', path: '/blog/convert-video-to-mp4/' }
    ],
    blocks: [
      { p: `Screen recording is now a browser feature, not a separate application. A page can ask for permission to capture a screen, a window or a tab, record it with MediaRecorder, and hand you the file. The catch is that the browser controls what can be captured and which audio sources are offered.` },
      { p: `The <a href="/media-and-motion/screen-recorder/">Screen Recorder</a> can capture the entire screen, a single window or a browser tab, with an optional microphone and system or tab audio. A webcam overlay can be placed in a corner and recorded into the composition. The recording is written on your device and downloaded locally; nothing is uploaded.` },
      { h: `What the browser can capture` },
      { ul: [
        `Entire screen: useful for demonstrating several applications, but it also captures notifications and anything else that appears.`,
        `A single window: keeps the recording focused, as long as you do not switch to another window.`,
        `A browser tab: the cleanest option for a web demo, and often the only way to capture tab audio.`,
        `Microphone: a separate permission from screen capture. Denying it leaves the screen recording running without a voice track.`,
        `Webcam: optional. When enabled, the camera is drawn into the recorded composition, not just shown in the preview.`
      ] },
      { h: `Audio is the hard part` },
      { p: `Microphone capture is broadly supported. System audio is not. Chrome and Edge on Windows can offer system audio when you share a screen, and Chrome can offer tab audio when you share a tab. Safari and many mobile browsers expose neither. The browser’s sharing dialog decides which checkboxes appear, and the page cannot force an option that the operating system does not provide.` },
      { p: `If the recording will contain a voice-over, test the microphone level first. Record ten seconds, play it back, and listen for clipping, fan noise or an input that is far too quiet. Fixing a level after an hour-long recording is not possible.` },
      { h: `Format and memory` },
      { p: `The recorder detects the formats MediaRecorder genuinely supports. Chromium-based browsers and Firefox usually produce WebM with VP9 or VP8 video and Opus audio. Some Safari versions can produce MP4 with H.264 and AAC. The download extension always matches the real bytes; WebM is never renamed to MP4.` },
      { p: `There is no fixed time limit, but the recording is held in memory until you stop. A long 4K capture can exhaust a device with limited RAM. For a long tutorial, record in sections and join them afterwards with the <a href="/media-and-motion/video-editor/">Video Merger</a>.` },
      { h: `A clean recording checklist` },
      { ol: [
        `Close messaging apps and turn on a do-not-disturb mode so notifications do not appear in the video.`,
        `Decide whether you need the whole screen, one window or one tab. The narrower the capture, the less private material appears.`,
        `Check that the microphone, system audio and camera permissions are granted before you start.`,
        `Do a ten-second test with the exact sources, then play it back.`,
        `Use pause instead of stopping when you need to collect your thoughts; it keeps the take in one file.`,
        `If you end sharing from the browser bar, the recorder stops and keeps what it has captured so far.`,
        `Watch the exported file before deleting the take. Confirm the audio, the webcam position and that no sensitive window slipped in.`
      ] },
      { h: `Consent and privacy` },
      { p: `Recording a meeting, a call or another person’s screen may require their consent, and the rules differ by country and workplace. The tool cannot obtain that consent for you. It also cannot hide a notification that appears after recording starts, so prepare the desktop first.` },
      { callout: `Browser capture is local, but the resulting file is not automatically private. Review it for passwords, notifications, customer data and anything else that should not be shared.` }
    ],
    faq: [
      { q: 'Can I record system audio in the browser?', a: 'It depends on the browser and operating system. Chrome and Edge on Windows can offer system audio when sharing a screen, and Chrome can offer tab audio. The browser’s sharing dialog controls the options.' },
      { q: 'Does the webcam appear in the final file?', a: 'Yes. When the webcam is enabled, the screen and camera are drawn into one canvas and that composition is recorded, so the overlay is part of the download.' },
      { q: 'Why is my recording WebM instead of MP4?', a: 'MediaRecorder support varies. Chromium-based browsers and Firefox usually produce WebM; some Safari versions can produce MP4. The extension always matches the real bytes.' },
      { q: 'Can I record on a phone?', a: 'Most mobile browsers do not implement screen capture with getDisplayMedia. A desktop browser is the reliable option.' }
    ]
  },

  {
    slug: 'convert-audio-to-mp3',
    title: 'How to Convert Audio to MP3 Without Uploading It | LetitEdit',
    h1: 'How to Convert Audio to MP3 Without Uploading It',
    description:
      'Convert WAV, FLAC, M4A or OGG to MP3 in your browser. Choose a bitrate that fits, batch up to 20 files and avoid losing quality twice.',
    date: '2026-12-04',
    category: 'Audio & Music Editing',
    tags: ['Audio conversion', 'MP3', 'Podcasts'],
    excerpt:
      'MP3 is still the format every device accepts. The useful question is which bitrate, sample rate and channel layout the destination actually needs.',
    tool: {
      name: 'Audio Converter',
      path: '/media-and-motion/audio-video-transcription/'
    },
    related: [
      { label: 'Merge audio tracks for a podcast', path: '/blog/merge-audio-for-podcast/' },
      { label: 'Improve a noisy voice recording', path: '/blog/improve-noisy-voice-recording/' },
      { label: 'What “runs in your browser” actually means', path: '/blog/what-runs-in-your-browser-means/' }
    ],
    blocks: [
      { p: `Audio formats are a compatibility layer, not a quality setting. A WAV from a recorder may be enormous and refused by an upload form; an M4A from a phone may not open in an older player; a FLAC archive may be perfect and still unusable in a car stereo. Converting to MP3 solves the compatibility problem, provided you choose sensible settings.` },
      { p: `The <a href="/media-and-motion/audio-video-transcription/">Audio Converter</a> reads common formats the browser can decode, converts up to 20 files in one batch, and writes MP3, WAV, FLAC, M4A/AAC, OGG/Opus or AIFF. MP3 uses a real LAME encoder; the page reports the actual output format rather than renaming a file. Everything runs locally.` },
      { h: `Lossy and lossless, plainly` },
      { p: `MP3, AAC and Opus are lossy: they discard information to make a smaller file. WAV, AIFF and FLAC are lossless: they preserve the decoded samples. Turning a lossy file into a lossless one does not recover the discarded detail. It only stops the next encode from losing more.` },
      { table: {
        head: ['Format', 'Best for', 'Watch out for'],
        rows: [
          ['MP3', 'Compatibility with almost everything', 'Lossy; choose the bitrate deliberately'],
          ['WAV', 'Editing, importing into a DAW', 'Very large; no quality gain over the source'],
          ['FLAC', 'Archiving lossless audio', 'Not supported by every player or phone'],
          ['M4A/AAC', 'Apple devices and smaller files', 'Encoder availability depends on the browser'],
          ['OGG/Opus', 'Web audio and efficient speech', 'Less universal outside browsers'],
          ['AIFF', 'Apple editing workflows', 'Large, like WAV']
        ]
      } },
      { h: `Pick a bitrate that matches the job` },
      { ul: [
        `Speech, a podcast or a voice note: 64–96 kbps mono is often enough, especially for a single speaker.`,
        `Music for general listening: 192 kbps stereo is a good balance.`,
        `Critical listening or archiving a mix: 256–320 kbps, or keep the lossless source instead.`,
        `A higher bitrate cannot restore detail that an earlier lossy encode already removed.`,
        `A lower bitrate can make cymbals, applause and complex mixes sound watery very quickly.`
      ] },
      { h: `Sample rate and channels` },
      { p: `44.1 kHz is the music standard; 48 kHz is common for video and broadcast. Converting between them resamples the audio and cannot add detail. Choose mono for a single voice if the destination does not need stereo; it halves the data and avoids a fake stereo image. Choose stereo for music and for any recording that genuinely has two channels.` },
      { h: `Step by step` },
      { ol: [
        `Add up to 20 files by dragging them in or using the picker. Each file is decoded once and its real properties are reported.`,
        `Choose one output format for the batch. MP3 is the safe default for sending audio to other people.`,
        `Set the bitrate, sample rate and channels. If a format is disabled, the browser lacks that encoder; pick another.`,
        `Convert and watch the real progress. A failed file does not remove the working ones.`,
        `Download files individually or as one ZIP archive. Give the folder a clear name before sending it.`,
        `Open one output in a player and check the duration, pitch and channel balance.`
      ] },
      { h: `When not to convert` },
      { ul: [
        `The file is already an MP3 that plays everywhere. Re-encoding it loses quality for no benefit.`,
        `The destination accepts WAV or FLAC and quality matters. Keep the lossless file.`,
        `You only need a shorter clip. Trim it first with the <a href="/media-and-motion/audio-video-transcription/">Audio Trimmer</a>.`,
        `You need to join tracks. Use the <a href="/media-and-motion/audio-video-transcription/">Audio Merger</a> so the levels and transitions are handled in one pass.`,
        `The source is WMA. That format is not supported; convert it with a desktop tool first.`
      ] },
      { callout: `Keep the original recording. Once a file has been encoded to a low-bitrate MP3, the discarded detail is gone for good.` }
    ],
    faq: [
      { q: 'Does converting MP3 to WAV improve quality?', a: 'No. The decoded samples are preserved, but the detail lost in the original MP3 encode cannot be reconstructed. WAV is useful for editing, not for restoring quality.' },
      { q: 'Which bitrate should I use?', a: '64–96 kbps mono for speech, around 192 kbps for music, and 256–320 kbps for critical listening. Higher settings cannot recover detail from a lossy source.' },
      { q: 'Can I convert several files at once?', a: 'Yes. Add up to 20 files, choose one output format and convert the batch. You can download each file or the whole set as a ZIP.' },
      { q: 'Are my audio files uploaded?', a: 'No. They are decoded, resampled and encoded in your browser tab. Nothing is sent to LetitEdit or a third-party service.' }
    ]
  },

  {
    slug: 'remove-product-photo-background',
    title: 'Remove a Product Photo Background for Online Listings | LetitEdit',
    h1: 'Remove a Product Photo Background for Online Listings',
    description:
      'Cut out a product photo background for a transparent PNG, white studio or colour backdrop. Where the AI edges work and need cleanup.',
    date: '2026-12-02',
    category: 'Image & Photo Editing',
    tags: ['Product photos', 'Background removal', 'E-commerce'],
    excerpt:
      'A clean cutout is mostly a lighting problem. Here is how to shoot for segmentation, refine the edges and export the file a marketplace expects.',
    tool: {
      name: 'AI Background Remover',
      path: '/media-and-motion/image-photo-editor/'
    },
    related: [
      { label: 'Make a transparent PNG', path: '/blog/make-transparent-png/' },
      { label: 'Compress images without losing quality', path: '/blog/compress-images-without-losing-quality/' },
      { label: 'Prepare photos for an online application', path: '/blog/prepare-photos-for-online-application/' }
    ],
    blocks: [
      { p: `Marketplace listings look more consistent when the product sits on a clean white or transparent background. The usual advice is “just remove the background”, but the result depends heavily on the source photo: a hard shadow, a cluttered desk or a product the same colour as the wall will defeat any automatic cutout.` },
      { p: `The <a href="/media-and-motion/image-photo-editor/">AI Background Remover</a> sends one image to Cloudflare Images for foreground segmentation only after you confirm a consent dialog. Cloudflare returns a transparent PNG, and the editor then lets you refine edges, erase or restore areas, and place the product on white, a colour, a gradient, an image or a studio backdrop. The export can be PNG, JPG or WebP.` },
      { h: `Shoot for the cutout, not just for the product` },
      { ul: [
        `Use even, diffuse light. A window with a white sheet or a softbox is better than direct sun.`,
        `Separate the product from the background in tone. A dark bottle on a dark table is hard; a mid-grey sweep is easier.`,
        `Keep the product sharp. Motion blur and missed focus make the edge ambiguous.`,
        `Avoid transparent glass, smoke and very fine mesh if you need a clean automatic mask.`,
        `Photograph one main subject. The model is designed around a primary foreground object, not a busy scene.`,
        `Shoot slightly above the product so the base and shadow are visible, rather than flattening it into the background.`
      ] },
      { h: `Edges are the whole job` },
      { p: `Segmentation produces a soft alpha matte, then the editor composites the original pixels through it. That is why hair, fur and soft fabric can look natural. It is also why a hard, low-contrast edge can leave a halo. Zoom to 100% and inspect the outline, especially where the product meets a similar colour. Use Erase to remove leftover background and Restore to bring back a piece of the product that the model removed.` },
      { p: `A little contact shadow often makes a product look grounded rather than pasted in. The studio backdrop can add a shadow and a floor reflection; for a marketplace that requires pure white, those effects may violate the rules. Check the listing requirements before adding them.` },
      { h: `Choose the background by destination` },
      { table: {
        head: ['Output', 'Use it for', 'Caveat'],
        rows: [
          ['Transparent PNG', 'Your own site, design work, layered composites', 'Some marketplaces reject transparency'],
          ['White JPG', 'Listings that require a white background', 'Transparency becomes white; shadows may be cropped'],
          ['Colour or gradient', 'Brand pages and social posts', 'Keep enough contrast with the product'],
          ['Studio white', 'Premium-looking catalogue images', 'The contact shadow is part of the image'],
          ['WebP', 'Web pages where size matters', 'Not every marketplace accepts it']
        ]
      } },
      { h: `Step by step` },
      { ol: [
        `Open the image. JPG, PNG, WebP and AVIF are accepted where the browser supports them, and EXIF orientation is respected.`,
        `Select Remove background and read the consent dialog. The image is uploaded only if you choose Send to Cloudflare.`,
        `Wait for the cutout, then compare it with the original. Check thin parts, handles and the base.`,
        `Refine with Erase and Restore at a high zoom. Undo and redo rather than starting over.`,
        `Choose the background and adjust its colour, blur or shadow. Keep the product’s own colour accurate.`,
        `Export at the largest size the marketplace accepts, then check the file size and dimensions. Images up to 6000 pixels on the long edge keep their dimensions; larger ones are capped for browser memory safety.`
      ] },
      { h: `What it will not fix` },
      { p: `The tool does not increase resolution or invent missing detail. It can struggle with transparent glass, smoke, very fine hair, heavy motion blur, low contrast and scenes with several subjects. It also cannot correct a colour cast or a blown highlight; those are lighting and editing problems. If the product shape is wrong in the source, a cutout will preserve the wrong shape.` },
      { h: `Marketplace rules come first` },
      { p: `Some categories require an unedited photo, a pure white background, a minimum pixel size or no added shadow. Others allow lifestyle scenes. Read the current rules for the specific marketplace and category, and keep the original photo in case the edited version is rejected. For identification documents or applications, never use a generated or heavily edited image.` },
      { callout: `The upload is real: one image goes to Cloudflare Images after your consent. Do not use the tool for a confidential image unless you are comfortable with that transfer.` }
    ],
    faq: [
      { q: 'Is the image uploaded?', a: 'Only after you consent. Each image prompts separately, and declining leaves it on your device. The upload goes to Cloudflare Images for foreground segmentation; LetitEdit does not store it.' },
      { q: 'Can I keep the original resolution?', a: 'Yes, up to 6000 pixels on the long edge and about 24 megapixels. Larger images are capped for browser memory safety, not upscaled.' },
      { q: 'Which export should I use for a marketplace?', a: 'Check the listing rules. Many require a white JPG at a minimum size; others accept PNG with transparency. WebP is convenient for your own site but less widely accepted.' },
      { q: 'Why are the edges imperfect?', a: 'Low contrast, motion blur, transparent materials and very fine hair are hard for segmentation. Refine with Erase and Restore, or reshoot against a contrasting background.' }
    ]
  },

  {
    slug: 'resize-video-for-social-media',
    title: 'Resize a Video for TikTok, Reels and YouTube | LetitEdit',
    h1: 'Resize a Video for TikTok, Reels and YouTube',
    description:
      'Resize a video for TikTok, Reels, Shorts or YouTube with the right frame, fit mode and resolution. Learn when to crop instead of resize.',
    date: '2026-11-30',
    category: 'Video Editing',
    tags: ['Video resizing', 'TikTok', 'YouTube'],
    excerpt:
      'Changing the resolution is not the same as changing the shape. Pick the frame first, then decide whether to pad or crop.',
    tool: {
      name: 'Video Resizer',
      path: '/media-and-motion/video-editor/'
    },
    related: [
      { label: 'Crop a video for TikTok', path: '/blog/crop-video-for-tiktok/' },
      { label: 'Compress a video for WhatsApp', path: '/blog/compress-video-for-whatsapp/' },
      { label: 'Merge several clips into one video', path: '/blog/merge-video-clips/' }
    ],
    blocks: [
      { p: `A video can be the right resolution and still be the wrong shape. 1920 × 1080 is 16:9; a phone screen held upright is closer to 9:16. Uploading a landscape clip to a vertical feed usually means the platform letterboxes it, crops it or shows it smaller than intended. Resizing is how you take control of that frame.` },
      { p: `The <a href="/media-and-motion/video-editor/">Video Resizer</a> offers 4K, 1440p, 1080p, 720p, 480p, 360p, 240p, the original size and a custom resolution. Fit mode pads the frame with a chosen colour; fill mode crops the edges to cover it. Audio is kept, rotation is applied, and the export is MP4 or WebM with no upload.` },
      { h: `Resolution is not aspect ratio` },
      { p: `Resolution is the pixel count; aspect ratio is the shape. 1080 × 1920 and 1920 × 1080 both contain about two million pixels, but one is vertical and one is horizontal. Choose the shape first, then a resolution that fits it. A vertical 1080 × 1920 export is the usual target for TikTok, Reels and Shorts; 1920 × 1080 suits standard YouTube; 1080 × 1080 suits a square feed post.` },
      { table: {
        head: ['Destination', 'Typical frame', 'Practical note'],
        rows: [
          ['TikTok, Reels, Shorts', '1080 × 1920 (9:16)', 'Keep titles away from the top and bottom UI'],
          ['YouTube', '1920 × 1080 (16:9)', '4K is optional and much slower to export'],
          ['Square feed', '1080 × 1080 (1:1)', 'Works across several platforms'],
          ['Landscape feed', '1080 × 1350 (4:5)', 'A taller crop uses more phone screen'],
          ['Archive', 'Original size', 'Avoid resizing unless the destination demands it']
        ]
      } },
      { h: `Fit or fill` },
      { p: `Fit keeps the entire picture and adds background bars. It is the safe choice when on-screen text or a wide scene must not be cut. Fill scales the video until it covers the frame and trims the overflow. It looks more native in a vertical feed, but it can remove a face, a logo or a subtitle at the edge.` },
      { p: `There is no single correct mode. A talking-head clip often survives fill; a screen recording full of interface text usually needs fit, or a dedicated crop with the important region centred.` },
      { h: `Do not upscale a small source` },
      { p: `Turning 720p into 1080p adds pixels, not detail. The resizer can perform the conversion, but the result is a larger file with the same softness. If the source is low resolution, re-export from the original app or shoot again. For social video, a sharp 720p clip often looks better than a soft 1080p upscale.` },
      { h: `Step by step` },
      { ol: [
        `Add the clip and read the real source size, aspect ratio and rotation.`,
        `Choose the destination shape. For a phone-first feed, start with 1080 × 1920.`,
        `Pick fit or fill. Scrub through the clip and watch the edges, not just the first frame.`,
        `If you chose fit, set a background colour that matches the brand or the footage.`,
        `Keep the source frame rate unless the platform requires a cap.`,
        `Export MP4, then upload a test copy and check how the platform crops the preview before publishing.`
      ] },
      { h: `Bitrate, size and platform re-encoding` },
      { p: `Social platforms re-encode everything you upload. A very high bitrate wastes time and bandwidth; a very low one gives the platform poor material to work with. A moderate quality setting is usually the best trade-off. A 4K export from a 1080p source is especially wasteful: it is slower, larger and no sharper.` },
      { p: `The resizer preserves variable frame timing rather than forcing every frame to a fixed interval. That matters for screen recordings and phone footage, where frame intervals are not perfectly regular. If the file is still too large for a chat app, run it through the <a href="/media-and-motion/video-editor/">Video Compressor</a> afterwards.` },
      { callout: `Changing the shape does not fix the edit. If the subject is off-centre or the text sits at the edge, crop or reframe the source before resizing.` }
    ],
    faq: [
      { q: 'What size should I use for TikTok, Reels and Shorts?', a: '1080 × 1920 pixels (9:16) is the usual target. Keep titles and faces away from the top and bottom areas where the app draws its interface.' },
      { q: 'Should I use fit or fill?', a: 'Fit preserves the whole frame and adds bars; fill crops the edges to cover the frame. Use fit when text or wide scenes must survive, and fill when the subject is centred and the edges are expendable.' },
      { q: 'Does resizing improve quality?', a: 'No. A larger frame adds pixels, not detail. Downscaling can look cleaner, but upscaling a small source stays soft.' },
      { q: 'Are my videos uploaded?', a: 'No. The clip is decoded, resized and encoded in your browser tab. Nothing is sent to a server.' }
    ]
  }
];

module.exports = posts;
