'use strict';

/* Content for the two Group 4 media toolkit pages.
 * Rendered by scripts/build-media-tools.js into media-and-motion/<slug>/.
 * Exact-job targeting, honest limits, no invented search volumes and no
 * platform size cap stated as a guaranteed fact. Both tools process
 * locally in the browser; nothing is uploaded. */

const tools = [
  {
    slug: 'mp4-to-mp3',
    name: 'MP4 to MP3 Converter',
    icon: '🎵',
    categoryName: 'Audio & Music Editing',
    categorySlug: 'audio-music-editing',
    title: 'MP4 to MP3 Converter — Extract Audio, No Upload | LetitEdit',
    meta: 'Convert MP4 to MP3 and extract the audio from MP4, MOV, WebM or MKV video locally in your browser. Choose 64–320 kbps, trim start/end, no upload, no account.',
    h1: 'Convert MP4 to MP3 — extract audio with no upload',
    lede: 'Pull the soundtrack out of an MP4, MOV, WebM or MKV video and save it as an MP3 for your phone, car or podcast app. Pick a bitrate from 64 to 320 kbps, trim the start and end if you only need part of it, and download — the video never leaves this browser tab.',
    points: ['MP4, MOV, WebM, MKV in', '64–320 kbps MP3 out', 'Trim start / end', 'Local only — no upload'],
    keywords: ['mp4 to mp3', 'mp4 to mp3 converter', 'extract audio from mp4', 'convert mp4 to mp3 no upload', 'video to mp3 converter', 'mp4 to mp3 320kbps', 'mov to mp3', 'webm to mp3'],
    description: 'Extract audio from MP4, M4V, MOV, WebM or MKV video and save it as MP3 (64–320 kbps), WAV or M4A, with optional trim. Runs locally in your browser, no upload.',
    steps: [
      ['1. Add your video', 'Drop an MP4, M4V, MOV, WebM or MKV file (up to 500 MB and 2 hours). The tool inspects it locally and confirms it has an audio track before doing any work.'],
      ['2. Choose quality and trim', 'Pick an MP3 bitrate — 128 kbps for voice, 192–320 kbps for music — or WAV/M4A output. Optionally set trim start and end in seconds.'],
      ['3. Extract and download', 'Watch progress, compare before/after size and duration, then download the audio file. Nothing was uploaded at any point.']
    ],
    features: [
      ['The exact job, first', 'This page does one thing well: video in, audio out. If you need batch audio conversion, effects or merging, the Audio Converter and Audio Merger are linked below instead of bloating this workspace.'],
      ['Bitrate you control', '64 kbps for spoken word and small files, 128 kbps everyday listening, 192–320 kbps for music. The estimated MP3 size updates before you extract, so there are no surprises.'],
      ['Trim while you extract', 'Set start and end seconds to keep only the song, quote or lecture segment you need — no separate trimming step, and the range is validated against the real duration.'],
      ['WAV and M4A too', 'WAV for editors that want uncompressed audio, M4A (AAC) for Apple devices where your browser can encode AAC. The tool explains honestly that neither restores quality the video\u2019s audio already lost.'],
      ['Honest codec limits', 'Whether audio can be decoded depends on the codec inside your file and your browser — an MKV with an unusual audio codec may not decode here. When that happens you get a plain-language explanation and a route to the Video Converter, not a silent failure.'],
      ['Private by construction', 'Inspection, decoding and MP3 encoding all run in this tab with vendored local libraries. No upload, no account, no watermark, and your original video is never modified.']
    ],
    faq: [
      ['How do I convert MP4 to MP3 without uploading the video?', 'Add the file above, choose a bitrate and click Extract. Decoding and MP3 encoding run locally in your browser tab, so the video is never sent to a server.'],
      ['Which bitrate should I choose?', '128 kbps suits most listening and keeps files small. Choose 192 or 320 kbps for music you care about, and 64–96 kbps for voice recordings where size matters more. Higher bitrate cannot exceed the quality of the audio already in the video.'],
      ['Can I extract audio from MOV, WebM or MKV too?', 'Yes — MP4, M4V, MOV, WebM and MKV containers are accepted for inspection. Success then depends on the audio codec inside and whether your browser can decode it; unsupported codecs are reported plainly.'],
      ['Why does it say my video has no audio track?', 'The file genuinely contains no audio stream (common with screen recordings made while muted, or silent clips). There is nothing to extract; check the original recording settings.'],
      ['What are the size and length limits?', 'Up to 500 MB per file and 2 hours of audio. Decoding a soundtrack into browser memory is the constraint; longer recordings should be split or trimmed first, for example with the Video Trimmer.'],
      ['MP3, WAV or M4A — which output?', 'MP3 plays almost everywhere. WAV is uncompressed and much larger, for editing software. M4A suits Apple devices where your browser supports AAC encoding. None of them can restore detail the source audio already lost.']
    ],
    limits: [
      ['File size', 'up to 500 MB per video, so decoding the soundtrack does not exhaust browser memory.'],
      ['Duration', 'up to 2 hours of audio per extraction. Trim or split longer recordings first.'],
      ['Codecs', 'the audio codec inside the file must be decodable by your browser (or by the local media library). Exotic codecs in MKV files are the usual failure and are reported by name where possible.'],
      ['M4A output', 'needs browser AAC encoding support; where unsupported, the option explains itself and MP3/WAV still work.'],
      ['Originals', 'never modified. Extraction always produces a new download.']
    ]
  },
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
