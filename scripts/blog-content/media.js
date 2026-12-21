'use strict';

/* Original LetitEdit blog content: video and audio topics. */

const posts = [
  {
    slug: 'trim-video-online',
    title: 'How to Trim a Video Online Without Uploading It | LetitEdit',
    h1: 'How to Trim a Video Online Without Uploading It',
    description:
      'Cut the start, end or middle out of a video in your browser. Learn frame-accurate timing, keep-or-remove mode and how to avoid a failed export.',
    date: '2026-12-04',
    category: 'Video Editing',
    tags: ['Video trimming', 'Privacy', 'Video editing'],
    excerpt:
      'A practical guide to cutting a clip without sending it to a server, including exact time entry, keep-or-remove mode and the browser limits that matter.',
    tool: {
      name: 'Video Trimmer',
      path: '/media-and-motion/video-trimmer/'
    },
    related: [
      { label: 'Compress a video for WhatsApp', path: '/blog/compress-video-for-whatsapp/' },
      { label: 'Crop a video for TikTok, Reels and Shorts', path: '/blog/crop-video-for-tiktok/' },
      { label: 'Trim an MP3 online', path: '/media-and-motion/audio-video-transcription/' }
    ],
    blocks: [
      { p: `Trimming is the most common video edit and the one most likely to be done badly. A clip that starts half a second late loses the first word. A clip that ends too early cuts off the reaction. The fix is not a complicated editor; it is a trimmer that lets you see the frames and set the exact boundaries.` },
      { p: `The <a href="/media-and-motion/video-trimmer/">Video Trimmer</a> decodes the file in your browser, shows a timeline with thumbnails and exports a real MP4 or WebM. The video is not uploaded. That matters for a family clip, a client recording or anything with a face or voice in it.` },
      { h: `Keep mode or remove mode?` },
      { table: {
        head: ['Mode', 'What it does', 'Use it when'],
        rows: [
          ['Keep', 'Exports only the selected range', 'You want one short moment from a longer recording'],
          ['Remove', 'Drops the selected range and joins the rest', 'You want to cut a mistake, a pause or an interruption'],
          ['Trim start', 'Moves the start point later', 'The recording begins before the action'],
          ['Trim end', 'Moves the end point earlier', 'The recording continues after the action']
        ]
      } },
      { h: `Set the cut points` },
      { ol: [
        `Open the trimmer and add an MP4, M4V, MOV, WebM or MKV file. The browser must be able to decode the video and audio codecs.`,
        `Play the clip and pause near the moment you want. Use the thumbnail strip to find the right area quickly.`,
        `Type an exact time in the start and end fields. The tool accepts HH:MM:SS.mmm, MM:SS.mmm or a plain number of seconds.`,
        `Check the selected duration. A useful clip usually has a little room before the first word and after the last one.`,
        `Preview the selection, then export. The result is re-encoded, so the cut lands on the nearest decoded frame rather than on an arbitrary keyframe.`,
        `Download the file and play it in a normal video player. Do not rely only on the in-page preview.`
      ] },
      { h: `Why the cut may not be perfectly lossless` },
      { p: `A true stream copy can cut only at keyframes, which may be several seconds apart. That is why some trimmers produce a clip that starts earlier or later than you asked. This tool re-encodes the selected section, so cuts are much closer to the requested time. The trade-off is that the output is not a byte-for-byte copy and a small amount of quality is lost.` },
      { p: `For most social clips and voice recordings, that difference is invisible. For a master edit or an archival copy, keep the original and do the final cut in a full editor. Do not repeatedly trim and re-export the same clip; each pass adds another encode.` },
      { h: `File size, memory and browser support` },
      { p: `The page accepts files up to 2 GB, but memory is the real limit. A long 4K video can exhaust a phone or a laptop with many tabs open. If a file fails to load, try a shorter clip, close other tabs, or use a desktop browser. AVI is not decoded by the browser engine, so convert an AVI to MP4 or WebM first.` },
      { callout: `Trimming does not resize, crop or letterbox the video. The output keeps the original display size and aspect ratio. Use the Video Cropper or Video Resizer for those jobs.` },
      { h: `A simple quality check` },
      { ul: [
        `Watch the first two seconds and the last two seconds at normal speed.`,
        `Check that the audio starts and ends with the video, with no click or missing syllable.`,
        `Look at a fast-moving section for dropped frames or blocky compression.`,
        `Confirm the duration in your player matches the duration shown by the trimmer.`,
        `Keep the original file until the trimmed clip has been accepted by its destination.`
      ] },
      { p: `If the clip is going into a chat app, a learning platform or an email, the next problem is often size rather than length. The <a href="/media-and-motion/video-editor/">Video Compressor</a> can make a smaller copy after you trim, and the <a href="/how-to/trim-video-online/">step-by-step how-to</a> covers the same workflow in a shorter format.` }
    ],
    faq: [
      { q: 'Does the trimmer upload my video?', a: 'No. The file is decoded, trimmed and re-encoded inside your browser tab. It is not sent to LetitEdit or to a third-party service.' },
      { q: 'Is trimming lossless?', a: 'No. The selected section is re-encoded, so the cut is close to the requested frame but not a byte-for-byte stream copy. Keep the original for archival use.' },
      { q: 'Can I remove a section from the middle?', a: 'Yes. Use Remove mode to drop the selected range and join the remaining video and audio together.' },
      { q: 'Why does my MOV file download as MP4?', a: 'The trimmer writes MP4 or WebM output so the result plays reliably in browsers and editors. A MOV input can still be decoded and trimmed.' }
    ]
  },

  {
    slug: 'compress-video-for-whatsapp',
    title: 'Compress a Video for WhatsApp Without Ruining It | LetitEdit',
    h1: 'Compress a Video for WhatsApp Without Ruining It',
    description:
      'Make a video small enough to send on WhatsApp without turning it into a blocky mess. Learn resolution, bitrate, length and the settings that matter.',
    date: '2026-12-03',
    category: 'Video Editing',
    tags: ['Video compression', 'WhatsApp', 'Sharing'],
    excerpt:
      'WhatsApp re-compresses what you send. A little preparation before the upload keeps faces, text and motion readable on the other side.',
    tool: {
      name: 'Video Compressor',
      path: '/media-and-motion/video-editor/'
    },
    related: [
      { label: 'Trim a video online without uploading it', path: '/blog/trim-video-online/' },
      { label: 'Crop a video for TikTok, Reels and Shorts', path: '/blog/crop-video-for-tiktok/' },
      { label: 'Compress a JPG to 100 KB', path: '/how-to/compress-jpg-to-100kb/' }
    ],
    blocks: [
      { p: `Sending a video on WhatsApp is a negotiation with a compression pipeline you do not control. The app may cap the file size, reduce the resolution and re-encode the video again. If your file is already heavily compressed, that second pass can turn faces into smears and small text into noise.` },
      { p: `The goal is not the smallest possible file. It is a file that arrives readable after WhatsApp has done its own processing. That usually means starting with a reasonable resolution, a sensible bitrate and a shorter clip.` },
      { h: `The three levers that matter` },
      { ol: [
        `<strong>Length.</strong> A 30-second clip can be twice the size of a 15-second clip at the same quality. Trim before you compress.`,
        `<strong>Resolution.</strong> 1080p is more than most phone screens need for a chat video. 720p is often enough for a message, and 480p is acceptable for a quick update.`,
        `<strong>Bitrate.</strong> A lower bitrate makes a smaller file but removes detail. For talking-head video, 1.5–2.5 Mbps at 720p is a practical starting range. For fast motion, go higher.`
      ] },
      { h: `A repeatable WhatsApp workflow` },
      { ol: [
        `Trim the clip to the part that matters. Use the <a href="/media-and-motion/video-trimmer/">Video Trimmer</a> if the original is much longer than the message.`,
        `Open the <a href="/media-and-motion/video-editor/">Video Compressor</a> and add the trimmed file. The video stays in your browser.`,
        `Choose a preset. “Balanced” is a sensible first attempt; “Smallest file” is for a clip where size matters more than detail.`,
        `If the result is still too large, lower the resolution before dropping the bitrate to an extreme value. A clean 720p clip usually looks better than a 1080p clip at a very low bitrate.`,
        `Export and check the result on a phone, not only on a desktop monitor. Small screens hide artifacts, but they also make text harder to read.`,
        `Send a short test to yourself or a second device before sending it to a group.`
      ] },
      { table: {
        head: ['Content', 'Suggested long edge', 'Suggested bitrate', 'Notes'],
        rows: [
          ['Talking head', '1280 px', '1.5–2.5 Mbps', 'Keep the audio intact; speech clarity matters more than fine detail'],
          ['Screen recording with text', 'Original or 1080p', '2.5–4 Mbps', 'Text is the first thing to break down'],
          ['Fast motion or sport', '1280 px', '3–5 Mbps', 'Low bitrates cause visible blocking'],
          ['Short status update', '854 px', '1–2 Mbps', 'A smaller frame is usually enough'],
          ['Clip for a group chat', '1280 px', '1.5–2.5 Mbps', 'Trim first; length is the biggest size lever']
        ]
      } },
      { h: `Why the result may still look soft` },
      { p: `WhatsApp applies its own compression after you send. You cannot prevent that, but you can avoid making it worse. Uploading a file that is already at the edge of acceptability gives the app very little room. Start from the best original you have, keep the frame rate close to the source, and do not upscale a small video before compressing it.` },
      { h: `Audio is part of the file size` },
      { p: `A video with stereo music at a high bitrate uses more space than a mono voice recording. If the clip is speech, a mono or lower-bitrate audio track is usually fine. If it is a performance or a music clip, keep enough audio quality that the result does not sound metallic or muffled.` },
      { callout: `The compressor writes MP4 or WebM only when the browser can actually encode the chosen codec. If an option is disabled, choose another format or a smaller resolution instead of forcing an output the browser cannot produce.` },
      { h: `When to send a link instead` },
      { p: `A long video, a high-resolution screen recording or anything that needs to stay sharp is a poor fit for a chat attachment. Upload it to a file-sharing service or a private cloud folder and send the link. That preserves the original and avoids the double-compression problem entirely.` }
    ],
    faq: [
      { q: 'What is the best video size for WhatsApp?', a: 'There is no single number because the app and the receiving device change the limit. For a short clip, 720p at a moderate bitrate is a reliable balance between size and clarity.' },
      { q: 'Does WhatsApp compress videos again?', a: 'Yes. WhatsApp may reduce the resolution and re-encode the file after you send it. Preparing a clean, reasonably sized source gives it less to damage.' },
      { q: 'Is the video uploaded to LetitEdit?', a: 'No. The compressor decodes and re-encodes the video inside your browser tab. Nothing is sent to LetitEdit.' },
      { q: 'Why is my compressed video still large?', a: 'Length, resolution and frame rate all contribute. Trim the clip, reduce the resolution and check that the audio bitrate is not unnecessarily high.' }
    ]
  },

  {
    slug: 'crop-video-for-tiktok',
    title: 'How to Crop a Video for TikTok, Reels and Shorts | LetitEdit',
    h1: 'How to Crop a Video for TikTok, Reels and Shorts',
    description:
      'Crop a horizontal video into a vertical 9:16 clip for TikTok, Instagram Reels or YouTube Shorts without stretching faces or losing the subject.',
    date: '2026-12-02',
    category: 'Video Editing',
    tags: ['Vertical video', 'TikTok', 'Social media'],
    excerpt:
      'A 16:9 video does not become a good vertical clip by squeezing it. Here is how to choose the crop, protect the subject and export a clean 1080×1920 file.',
    tool: {
      name: 'Video Cropper',
      path: '/media-and-motion/video-editor/'
    },
    related: [
      { label: 'Trim a video online without uploading it', path: '/blog/trim-video-online/' },
      { label: 'Compress a video for WhatsApp', path: '/blog/compress-video-for-whatsapp/' },
      { label: 'Resize a video for TikTok', path: '/media-and-motion/video-editor/' }
    ],
    blocks: [
      { p: `Vertical video is not just horizontal video rotated. The frame is tall, the safe area is different, and the viewer is usually holding a phone a few centimetres from their face. A crop that ignores those facts produces a clip with a tiny subject, a cut-off head or a caption hidden under the interface.` },
      { h: `Start with the right frame` },
      { table: {
        head: ['Platform', 'Aspect ratio', 'Typical export'],
        rows: [
          ['TikTok', '9:16', '1080 × 1920'],
          ['Instagram Reels', '9:16', '1080 × 1920'],
          ['YouTube Shorts', '9:16', '1080 × 1920'],
          ['Instagram feed video', '4:5 or 1:1', '1080 × 1350 or 1080 × 1080'],
          ['YouTube standard', '16:9', '1920 × 1080']
        ]
      } },
      { p: `If the source is 16:9 and the destination is 9:16, you must either crop the sides, add bars, or reframe the shot. Cropping keeps the subject large but removes context. Bars preserve the whole frame but waste most of a phone screen. For a talking-head clip, a crop is usually the right choice. For a wide landscape or a screen recording, a deliberate letterbox or a different edit may be better.` },
      { h: `Crop without stretching` },
      { ol: [
        `Open the <a href="/media-and-motion/video-editor/">Video Cropper</a> and add the source video.`,
        `Choose the 9:16 preset for TikTok, Reels or Shorts. The crop frame appears over the preview.`,
        `Move and resize the frame around the subject. Keep the eyes in the upper third and leave space below for captions and interface controls.`,
        `Check the exact pixel values. For a 1080 × 1920 export, the crop should be tall enough to fill the frame without upscaling a tiny region.`,
        `Preview the cropped result, then export and play it on a phone in portrait orientation.`,
        `Keep the original file. A crop is destructive; you may want a different framing for another platform.`
      ] },
      { p: `Never change the aspect ratio by dragging only one edge. That stretches faces and makes text look wrong. A crop should remove pixels, not distort the ones that remain.` },
      { h: `Protect the safe area` },
      { p: `TikTok, Reels and Shorts place captions, usernames and buttons over the video. The exact overlay changes, but the top and bottom of a 1080 × 1920 frame are risky. Keep faces and important text away from the outer edges, especially the bottom quarter. If you add your own captions, place them inside the safe area and check them on a real phone.` },
      { h: `What if the subject moves?` },
      { p: `A fixed crop works when the subject stays in one part of the frame. If they move, you have three options: crop wider and accept a smaller subject, cut the clip into sections with different crops, or use a full editor with keyframed reframing. The browser cropper applies one crop to the clip, so plan around that limitation.` },
      { callout: `Cropping and resizing are different operations. Crop first to choose the frame, then resize only if the platform requires a specific pixel size. The Video Resizer can handle the output size when the preset is not exact.` },
      { h: `A quick quality check before posting` },
      { ul: [
        `Watch the clip in portrait on the phone you will use to post it.`,
        `Check that the top of the head and the chin are not clipped.`,
        `Look for important text hidden behind the app’s buttons or caption area.`,
        `Confirm the file is MP4 or WebM and plays without a black frame at the start.`,
        `Keep a copy of the original landscape video for YouTube or a website.`
      ] }
    ],
    faq: [
      { q: 'Should I crop or add black bars for TikTok?', a: 'Crop when the subject can fill a vertical frame. Use bars only when the whole landscape frame is essential, and expect the video to occupy less of the screen.' },
      { q: 'Does cropping reduce quality?', a: 'The clip is re-encoded, so there is a small quality loss. Cropping also discards pixels outside the frame. Export at 1080 × 1920 when the source has enough detail.' },
      { q: 'Can I crop a different area for each scene?', a: 'Not with a single fixed crop. Use a full video editor with keyframed crop or reframe controls for shots that need different framing.' },
      { q: 'Is the video uploaded?', a: 'No. The Video Cropper processes the file in your browser and does not upload it.' }
    ]
  },

  {
    slug: 'merge-audio-for-podcast',
    title: 'How to Merge Audio for a Podcast Intro or Episode | LetitEdit',
    h1: 'How to Merge Audio for a Podcast Intro or Episode',
    description:
      'Join an intro, interview and outro into one audio file with clean gaps or crossfades. Learn level matching, export formats and the mistakes that sound bad.',
    date: '2026-12-01',
    category: 'Audio & Music Editing',
    tags: ['Podcasting', 'Audio merging', 'Audio editing'],
    excerpt:
      'A merged episode should sound like one recording, not a pile of files. Here is how to order tracks, set transitions and keep levels consistent.',
    tool: {
      name: 'Audio Merger',
      path: '/media-and-motion/audio-video-transcription/'
    },
    related: [
      { label: 'Improve a noisy voice recording', path: '/blog/improve-noisy-voice-recording/' },
      { label: 'Trim an MP3 online', path: '/media-and-motion/audio-video-transcription/' },
      { label: 'Merge audio files online', path: '/media-and-motion/audio-video-transcription/' }
    ],
    blocks: [
      { p: `A podcast episode is usually assembled from pieces: an intro, a conversation, a sponsor read and an outro. Merging them sounds simple until the first listen. The intro is twice as loud as the interview, the gap before the outro is too long, and the music cuts off mid-note.` },
      { p: `The <a href="/media-and-motion/audio-video-transcription/">Audio Merger</a> combines MP3, WAV, M4A, AAC, OGG, FLAC and WebM tracks in your browser. It does not upload the files. The useful part is not the joining itself; it is the control over order, gaps, crossfades and levels.` },
      { h: `Prepare the pieces first` },
      { ol: [
        `Trim each segment so it starts and ends on a clean word or beat. Remove false starts and long silences before merging.`,
        `Normalise the spoken segments to a comfortable listening level in your editor, or use the merger’s RMS matching as a rough leveller.`,
        `Name the files in the order you expect. It is easier to spot a missing segment before you start.`,
        `Keep the original files. The merged output is a new file, not a replacement for your source recordings.`
      ] },
      { h: `Choose gaps or crossfades` },
      { table: {
        head: ['Transition', 'Best for', 'Starting point'],
        rows: [
          ['Silence gap', 'Speech, chapters, sponsor breaks', '0.3–0.8 seconds'],
          ['Short crossfade', 'Music beds and ambient transitions', '1–2 seconds'],
          ['Long crossfade', 'Music-only segments', '2–4 seconds'],
          ['Hard cut', 'Fast edits and deliberate jumps', 'Use sparingly']
        ]
      } },
      { p: `A crossfade between two speaking voices can sound like they are interrupting each other. Use a gap for speech and a crossfade for music. Equal-power crossfades keep the perceived volume steadier than a simple linear fade.` },
      { h: `Match levels without crushing dynamics` },
      { p: `RMS matching is a practical way to stop one track from being much quieter than the rest. It is not the same as LUFS loudness normalisation, and it will not fix a badly recorded source. If one segment has a loud background hum, treat it before merging. If the whole mix peaks, reduce the output level rather than pushing every track down blindly.` },
      { h: `Export the right format` },
      { p: `Use WAV for a master that will be edited again or uploaded to a podcast host that accepts it. Use MP3 for a smaller delivery copy, but accept that it is lossy. A 128 kbps mono MP3 is fine for a voice-only preview; use a higher bitrate for music or a final stereo release.` },
      { callout: `The tool accepts up to 20 files, 500 MB per file, 1 GB total and 30 minutes of combined decoded audio. Device memory is the real limit. Split a long episode into smaller merges if the browser struggles.` },
      { h: `Listen to the joins, not just the whole file` },
      { ul: [
        `Play the two seconds before and after every join.`,
        `Check that no word is clipped and no room tone disappears abruptly.`,
        `Listen for a volume jump between the intro and the first speaker.`,
        `Confirm the final duration and that the last word is not cut off.`,
        `Open the exported file in a different player before uploading it to a host.`
      ] },
      { p: `For a simple two-track join, the <a href="/media-and-motion/audio-video-transcription/">merge how-to</a> is quicker. For a full episode with music and several speakers, prepare each segment in an audio editor first, then use the merger for the final assembly.` }
    ],
    faq: [
      { q: 'Can I merge MP3 and WAV files together?', a: 'Yes. Each file is decoded first, so mixed formats can be combined when the browser supports them.' },
      { q: 'Does merging reduce audio quality?', a: 'A WAV export avoids an extra lossy encode. An MP3 export adds one. The source quality still sets the ceiling.' },
      { q: 'How do I stop one track being louder?', a: 'Use RMS matching as a rough leveller, or adjust the track volume before export. For broadcast-style consistency, use a proper loudness normaliser.' },
      { q: 'Are my audio files uploaded?', a: 'No. The merger decodes, mixes and encodes the audio inside your browser tab.' }
    ]
  },

  {
    slug: 'improve-noisy-voice-recording',
    title: 'How to Improve a Noisy Voice Recording (Honestly) | LetitEdit',
    h1: 'How to Improve a Noisy Voice Recording (Honestly)',
    description:
      'Reduce background noise in a voice note or interview without making it sound robotic. Learn what noise reduction can fix and what it cannot.',
    date: '2026-11-30',
    category: 'Audio & Music Editing',
    tags: ['Voice recording', 'Noise reduction', 'Audio quality'],
    excerpt:
      'Noise reduction is not a magic cleanup button. Here is a realistic workflow for fans, traffic, room echo and the hiss behind a phone recording.',
    tool: {
      name: 'AI Voice Enhancer',
      path: '/media-and-motion/audio-video-transcription/'
    },
    related: [
      { label: 'Merge audio for a podcast', path: '/blog/merge-audio-for-podcast/' },
      { label: 'Trim an MP3 online', path: '/media-and-motion/audio-video-transcription/' },
      { label: 'Enhance a voice recording', path: '/media-and-motion/audio-video-transcription/' }
    ],
    blocks: [
      { p: `Almost every voice recording has some noise: a fan, a fridge, traffic, a keyboard, or the low hiss of a phone microphone. Noise reduction can make a recording easier to listen to, but it cannot recover speech that was never captured. The best results come from fixing the source first and using the enhancer as a light final pass.` },
      { h: `What the enhancer actually does` },
      { p: `The <a href="/media-and-motion/audio-video-transcription/">AI Voice Enhancer</a> uses the RNNoise neural network locally in the browser to reduce background noise and clarify spoken audio. It exports a 48 kHz WAV and does not upload the recording. It is designed for voice, not for music, and it works best when the speech is already audible.` },
      { h: `Fix the recording before you process it` },
      { ul: [
        `Record in a smaller room with soft furnishings. A closet or a carpeted room usually sounds better than a kitchen or a stairwell.`,
        `Move the microphone closer to the speaker. A phone at arm’s length picks up more room than a phone near the mouth.`,
        `Turn off fans, notifications and nearby screens. Some noises are easier to remove at the source than in software.`,
        `Avoid recording in a tunnel or a bare corner. Echo is much harder to remove than steady hiss.`,
        `Keep the original file. Processing is destructive once you export the enhanced copy.`
      ] },
      { h: `A realistic cleanup workflow` },
      { ol: [
        `Trim the recording to the section you need. Removing dead air and false starts makes the file easier to judge.`,
        `Listen to a quiet section to identify the noise. Is it steady hiss, a low rumble, a fan, or random traffic?`,
        `Open the voice enhancer and compare the original and enhanced versions on headphones.`,
        `Start with a moderate setting. If the voice begins to sound watery, robotic or muffled, reduce the strength.`,
        `Check consonants and sibilance. Over-processing often makes “s” and “t” sounds harsh or smeared.`,
        `Export the WAV and listen on a phone speaker as well as headphones. That is how many listeners will hear it.`
      ] },
      { h: `What noise reduction cannot fix` },
      { table: {
        head: ['Problem', 'Can the enhancer help?', 'Better fix'],
        rows: [
          ['Steady fan or air-conditioning hum', 'Often', 'Move away from the source or treat the room'],
          ['Keyboard clicks', 'Partly', 'Use a softer keyboard or a closer microphone'],
          ['Traffic and random street noise', 'Sometimes', 'Record at a quieter time or use a directional mic'],
          ['Room echo', 'Not much', 'Record in a treated room or closer to the mic'],
          ['Clipping and distortion', 'No', 'Lower the input gain and record again'],
          ['A voice that is too quiet', 'Somewhat', 'Speak closer and raise the input level before recording']
        ]
      } },
      { h: `Do not over-clean` },
      { p: `A little remaining room tone sounds natural. A completely silent background between words can sound unnatural and makes edits obvious. If you are producing a podcast, keep the processed voice consistent across segments rather than applying a different amount of cleanup to each one.` },
      { callout: `The enhancer is for speech. Do not run a music recording or a sound effect through it and expect a clean result; neural noise suppression is trained on voice and may remove parts of the music.` },
      { h: `When to re-record` },
      { p: `If the recording is clipped, full of echo, or so quiet that the noise is as loud as the voice, a new take is usually faster and better than heavy processing. A clean 30-second re-record beats an hour of trying to rescue an unusable file.` }
    ],
    faq: [
      { q: 'Does the voice enhancer upload my recording?', a: 'No. The RNNoise model runs locally in your browser and the enhanced WAV is created on your device.' },
      { q: 'Can it remove echo?', a: 'Only a little. Echo is a room problem and is much harder to remove than steady background noise. Recording closer to the microphone in a softer room gives a better result.' },
      { q: 'Will it make my voice sound robotic?', a: 'Aggressive settings can. Use a moderate setting, compare the original and enhanced versions, and check consonants on headphones.' },
      { q: 'Does it work on music?', a: 'It is designed for speech. Music and sound effects may lose detail or change character, so use a music-specific tool instead.' }
    ]
  }
];

module.exports = posts;
