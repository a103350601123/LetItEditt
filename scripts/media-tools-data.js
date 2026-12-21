'use strict';

/* Content for the two Group 4 media toolkit pages.
 * Rendered by scripts/build-media-tools.js into media-and-motion/<slug>/.
 * Exact-job targeting, honest limits, no invented search volumes and no
 * platform size cap stated as a guaranteed fact. Both tools process
 * locally in the browser; nothing is uploaded. */

const tools = [
  
  {
    slug: 'video-to-gif',
    name: 'Video to GIF Maker',
    icon: '🎞️',
    categoryName: 'Video Editing',
    categorySlug: 'video-editing',
    title: 'Video to GIF Maker — MP4 to GIF, No Upload | LetitEdit',
    meta: 'Turn a video clip into an animated GIF locally in your browser. Pick start time, up to 15 seconds, 5–20 fps and 240–720px width, preview and download. No upload.',
    h1: 'Make a GIF from any video clip — no upload',
    lede: 'Pick the moment, choose up to 15 seconds at 5–20 frames per second, set the width, and download a looping animated GIF for chats, docs and social posts. Frames are captured and encoded in this browser tab, so your video is never uploaded.',
    points: ['Up to 15 seconds', '5–20 fps, 240–720px', 'Frame & size estimate first', 'Local only — no upload'],
    keywords: ['video to gif', 'mp4 to gif', 'video to gif maker', 'convert video to gif no upload', 'gif maker from video', 'make gif from mp4', 'webm to gif'],
    description: 'Convert a video clip (up to 15 seconds) into an animated GIF at 5–20 fps and 240–720px wide, with frame/size estimates and preview. Runs locally, no upload.',
    steps: [
      ['1. Add your video', 'Drop a video your browser can play (MP4/WebM in most browsers). It previews here so you can find the moment you want.'],
      ['2. Set start, length and size', 'Choose the start time, duration up to 15 seconds, frame rate (10–12 fps suits most clips) and width. Frame count and a rough size estimate update as you change settings.'],
      ['3. Create and download', 'Frames are captured and encoded locally with progress and a cancel option. Preview the finished GIF, check its real size, and download it.']
    ],
    features: [
      ['Estimate before you commit', 'Frame count and a clearly-labelled rough size estimate update with every setting change, so you can shrink width or fps before encoding instead of after a disappointing download.'],
      ['Settings that map to size', 'Width, fps and duration are the three levers that decide GIF size. Presets cover chat-friendly 320px through presentation-size 720px, and the tool warns when the estimate passes 10 MB.'],
      ['Honest about GIF colour', 'GIF stores at most 256 colours per frame, so gradients can band and photo detail softens. That is a property of the format, stated up front — for full-colour motion, a short MP4 or WebM from the Video Converter is far smaller.'],
      ['Preview the exact moment', 'Scrub the source video, set the start time from the playhead, and see the finished GIF loop before downloading.'],
      ['Cancel anytime', 'Encoding shows progress frame by frame and can be cancelled; nothing is half-downloaded or left running.'],
      ['Private and free', 'Frame capture and GIF encoding run in this tab with a local encoder. No upload, no account, no watermark.']
    ],
    faq: [
      ['How long can the GIF be?', 'Up to 15 seconds here. Longer GIFs grow very large very fast; for longer motion, a short MP4/WebM video is dramatically smaller and keeps full colour.'],
      ['Why is my GIF file so large?', 'GIF compresses poorly compared with video. Reduce width first (320px instead of 640px roughly quarters the pixels), then fps (10 instead of 20 halves the frames), then duration. The rough estimate helps you balance before encoding.'],
      ['Which fps should I pick?', '10–12 fps looks smooth enough for most reaction and demo GIFs. Use 15–20 fps only for fast motion, and 5 fps for slideshows or step-by-step captures where size matters most.'],
      ['Why do colours look banded or washed out?', 'GIF allows only 256 colours per frame, so smooth gradients and skin tones lose steps. Smaller widths hide it better; where colour fidelity matters, share a short video instead.'],
      ['My video will not load — what now?', 'Your browser must be able to play the format to capture frames; some MKV/AVI files and unusual codecs will not play. Convert the clip to MP4 first with the Video Converter, then make the GIF here.'],
      ['Is my video uploaded?', 'No. The video plays, frames are captured, and the GIF is encoded entirely in this browser tab. Closing the tab discards everything.']
    ],
    limits: [
      ['File size', 'up to 500 MB per video, so frame capture does not exhaust browser memory.'],
      ['Duration', 'up to 15 seconds per GIF; longer clips should stay video.'],
      ['Frame rate', '5–20 fps. GIF frame delays are stored in hundredths of a second, so effective fps can differ slightly from the setting.'],
      ['Width', '240–720px. Wider than the source adds size without detail and is flagged.'],
      ['Colour', '256-colour palette per frame, a GIF format limit — expect some banding in gradients.'],
      ['Playback', 'the browser must be able to play the source format; unplayable files get a clear message and a route to the Video Converter.']
    ]
  }
];

module.exports = { tools };
