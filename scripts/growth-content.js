'use strict';

/* Content for the /how-to/ landing pages.
 *
 * Each entry is a real task page, not a spun variant of a tool page. The copy
 * is specific to the task, states the tool's actual limits and links to the
 * live tool. Add a new object here and run `npm run build:growth` to publish it.
 */

const SITE = 'https://letitedit.com';

const pages = [
  {
    slug: 'compress-jpg-to-100kb',
    eyebrow: 'Image compression',
    title: 'Compress a JPG to 100 KB Online — Free & Private | LetitEdit',
    description:
      'Learn how to compress a JPG to about 100 KB in your browser. Adjust quality, resize when needed and download the result without uploading your photo.',
    h1: 'Compress a JPG to 100 KB',
    lede:
      'A 100 KB ceiling is common on application forms, email attachments and web uploads. This guide shows how to get close with the free LetitEdit image compressor, and what to do when lowering quality is not enough.',
    points: ['Runs in your browser', 'JPG, PNG and WebP', 'No account', '25 MB per image'],
    tool: {
      name: 'Image Size Compressor',
      path: '/media-and-motion/image-size-compressor/',
      icon: '🗜️',
      blurb: 'Reduce JPG, PNG and WebP sizes, compare the real before and after, and download individual files or a ZIP.',
      privacy: 'Compression runs on your device.'
    },
    category: { name: 'Image & Photo Editing', path: '/categories/image-photo-editing/' },
    intro: [
      'A 100 KB limit appears on job portals, visa forms, school applications and older email systems. The free LetitEdit image compressor can get a JPG close to that target without sending the file to a server, but the exact result depends on the photo.',
      'There are two levers: lossy quality and pixel dimensions. Lowering quality removes fine detail; reducing dimensions removes pixels. For most photos, a modest resize plus a medium quality setting looks better than pushing the quality slider to its minimum.'
    ],
    steps: [
      {
        title: 'Open the compressor and add your JPG',
        body: 'Drag the file onto the page or use Browse images. The limit is 25 MB per image, and you can add several files to compare results in one batch.'
      },
      {
        title: 'Start with Custom quality at 70–80%',
        body: 'The Balanced preset is a sensible first attempt. If it lands above 100 KB, switch to Custom quality so you can move in smaller steps instead of guessing.'
      },
      {
        title: 'Compress and read the real output size',
        body: 'The result card shows the before and after size. Do not trust an estimate alone: the downloaded file is what the form will measure.'
      },
      {
        title: 'If it is still too large, reduce dimensions',
        body: 'Open the Image & Photo Editor, resize the long edge to 1200–1600 px, export a JPG, then compress again. This usually saves more than another 10% quality cut, and it often looks better.'
      },
      {
        title: 'Download the version that fits',
        body: 'Keep the original until the upload succeeds. If the portal also has a minimum pixel size, resize only as far as that minimum allows.'
      }
    ],
    specs: [
      { label: 'Input formats', value: 'JPG, PNG, WebP, AVIF (where supported)' },
      { label: 'Max input', value: '25 MB per image' },
      { label: 'Quality presets', value: 'High, Balanced, Maximum, Custom' },
      { label: 'Output', value: 'JPG, PNG, WebP or AVIF' },
      { label: 'Batch', value: 'Yes, with ZIP download' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'A detailed landscape needs more data than a flat logo. Two 1200 px files can differ by hundreds of kilobytes.',
      'A 100 KB ceiling is tight for a large photo. If the form allows 200 KB, use the extra room for quality.',
      'PNG is lossless, so the quality slider will not shrink it much. Convert to JPG or WebP when you need a smaller upload.',
      'Check the form’s pixel and format rules before resizing. Some portals reject WebP even when the file is small.'
    ],
    faq: [
      {
        q: 'Can you guarantee the file will be exactly 100 KB?',
        a: 'No. Compression depends on the image content and the encoder. Aim for under 100 KB and check the downloaded file before uploading it.'
      },
      {
        q: 'Does compressing change the image dimensions?',
        a: 'No. The compressor keeps the pixel dimensions. Use the Image & Photo Editor if you also need to resize the photo.'
      },
      {
        q: 'Is my photo uploaded to a server?',
        a: 'No. The compressor runs in your browser and the file stays on your device.'
      },
      {
        q: 'Why did my file get bigger?',
        a: 'It may already be optimised, or the output format may be less efficient. Try WebP, a lower quality setting, or smaller dimensions.'
      }
    ],
    related: [
      { label: 'Compress an image to 200 KB', path: '/how-to/compress-image-to-200kb/', icon: '🗜️' },
      { label: 'Resize and crop in the Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' },
      { label: 'Compress a video for WhatsApp', path: '/how-to/compress-video-for-whatsapp/', icon: '📉' }
    ]
  },

  {
    slug: 'compress-image-to-200kb',
    eyebrow: 'Image compression',
    title: 'Compress an Image to 200 KB Online — Free | LetitEdit',
    description:
      'Compress a JPG, PNG or WebP image to around 200 KB in your browser. Choose a preset, check the real size and download without uploading your file.',
    h1: 'Compress an Image to 200 KB',
    lede:
      'A 200 KB limit is more forgiving than 100 KB and leaves room for a photo that still looks sharp. Here is a repeatable way to hit it with the free browser-based compressor.',
    points: ['Browser-side compression', 'Real size comparison', 'Batch and ZIP', 'No upload'],
    tool: {
      name: 'Image Size Compressor',
      path: '/media-and-motion/image-size-compressor/',
      icon: '🗜️',
      blurb: 'Compress JPG, PNG and WebP, compare the actual sizes and download the files that meet your limit.',
      privacy: 'Compression runs on your device.'
    },
    category: { name: 'Image & Photo Editing', path: '/categories/image-photo-editing/' },
    intro: [
      'A 200 KB ceiling is typical for profile photos, CV attachments, marketplace listings and forms that want a clear image without a huge file. It is also a practical target for web images that need to load quickly.',
      'Start with the Balanced preset, measure the result, then adjust. If the file is far above 200 KB, reduce dimensions before dropping quality further; a 2000 px photo rarely needs to stay that large for an online form.'
    ],
    steps: [
      {
        title: 'Add the image to the compressor',
        body: 'JPG, PNG, WebP and AVIF are accepted up to 25 MB each. You can queue several files and compare their results.'
      },
      {
        title: 'Try Balanced first',
        body: 'Balanced maps to roughly 78% lossy quality. It is a good starting point for photos and usually keeps skin tones and text readable.'
      },
      {
        title: 'Check the output size',
        body: 'If the result is under 200 KB, download it. If it is over, switch to Custom quality and move down in 5–10% steps.'
      },
      {
        title: 'Resize only if quality is not enough',
        body: 'For a large photo, reducing the long edge to 1600 px often gets under 200 KB with better visual quality than a very low quality setting.'
      },
      {
        title: 'Download and verify',
        body: 'Open the downloaded file and check it at 100%. Text and faces are the first places where over-compression shows.'
      }
    ],
    specs: [
      { label: 'Input formats', value: 'JPG, PNG, WebP, AVIF' },
      { label: 'Max input', value: '25 MB per image' },
      { label: 'Presets', value: 'High ~90%, Balanced ~78%, Maximum ~55%' },
      { label: 'Custom quality', value: '10–100% slider' },
      { label: 'Batch', value: 'Yes, with ZIP download' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'Screenshots with lots of text compress differently from photos. Check small text after compressing.',
      'A 200 KB profile photo can still be sharp at 800–1200 px; you rarely need a 4000 px original for a form.',
      'Transparency is preserved in PNG and WebP. JPEG has no alpha channel and will fill transparent areas with a colour.',
      'If the destination accepts WebP, it usually gives a smaller file at the same visual quality.'
    ],
    faq: [
      {
        q: 'Should I choose 100 KB or 200 KB?',
        a: 'Use the largest limit the destination allows. A 200 KB budget generally gives a noticeably better photo than 100 KB.'
      },
      {
        q: 'Will the image keep its dimensions?',
        a: 'Yes. The compressor changes encoding quality, not pixel dimensions. Resize separately if the form also limits width or height.'
      },
      {
        q: 'Can I compress a PNG with transparency?',
        a: 'Yes. PNG and WebP exports can keep transparency. JPEG cannot, so transparent areas are filled with the background colour you choose.'
      },
      {
        q: 'Are my images uploaded?',
        a: 'No. The files are decoded and re-encoded in your browser; nothing is sent to LetitEdit.'
      }
    ],
    related: [
      { label: 'Compress a JPG to 100 KB', path: '/how-to/compress-jpg-to-100kb/', icon: '🗜️' },
      { label: 'Open the Image Size Compressor', path: '/media-and-motion/image-size-compressor/', icon: '🖼️' },
      { label: 'Remove a background from a logo', path: '/how-to/remove-background-from-logo/', icon: '✂️' }
    ]
  },

  {
    slug: 'trim-mp3-online',
    eyebrow: 'Audio editing',
    title: 'Trim an MP3 Online — Cut Audio in Your Browser | LetitEdit',
    description:
      'Trim an MP3 online with a waveform, exact start and end points and a local preview. Download a trimmed WAV or MP3 without uploading your recording.',
    h1: 'Trim an MP3 Online',
    lede:
      'Cut a ringtone, remove silence from a voice note or pull a clip out of a longer recording. The Audio Trimmer works on the waveform and keeps the file in your browser.',
    points: ['Waveform editing', 'Exact start and end', 'WAV or MP3 output', 'No upload'],
    tool: {
      name: 'Audio Trimmer',
      path: '/media-and-motion/audio-trimmer/',
      icon: '✂️',
      blurb: 'Drag start and end handles on the waveform, preview the selection and download a real trimmed file.',
      privacy: 'Audio is decoded and cut on your device.'
    },
    category: { name: 'Audio & Music Editing', path: '/categories/audio-music-editing/' },
    intro: [
      'Trimming is the simplest audio edit and the one you will repeat most: removing a false start, cutting a long pause, or extracting one answer from an interview. The LetitEdit Audio Trimmer is built for that job, with a waveform instead of blind time codes.',
      'The page accepts files up to 500 MB, but device memory is the real limit. A 90-minute recording can be decoded on a desktop and still struggle on a phone, so shorter clips are more reliable.'
    ],
    steps: [
      {
        title: 'Add your MP3 or other audio file',
        body: 'MP3, WAV, M4A, AAC, OGG, FLAC and WebM are accepted when the browser can decode them. The file stays on your device.'
      },
      {
        title: 'Set the start and end points',
        body: 'Drag the handles on the waveform or type exact times. Arrow keys move a focused handle by 0.1 seconds; hold Shift for one-second steps.'
      },
      {
        title: 'Preview the selection',
        body: 'Play the highlighted region before exporting. Leave a little padding at each end so the first and last syllables are not clipped.'
      },
      {
        title: 'Choose WAV or MP3',
        body: 'WAV keeps the decoded audio without another lossy pass. MP3 is smaller and easier to share, but it re-encodes the clip.'
      },
      {
        title: 'Download the trimmed file',
        body: 'The original is not modified. Keep it until you have checked the exported clip in your player or editor.'
      }
    ],
    specs: [
      { label: 'Input formats', value: 'MP3, WAV, M4A, AAC, OGG, FLAC, WebM' },
      { label: 'Max input', value: '500 MB (memory is the practical limit)' },
      { label: 'Editing', value: 'Waveform handles and exact time fields' },
      { label: 'Keyboard', value: '0.1 s arrows, 1 s with Shift' },
      { label: 'Output', value: 'WAV or MP3' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'Trim before enhancing or merging. A shorter file processes faster and uses less memory.',
      'For speech, leave 0.2–0.5 seconds of room at each end; it sounds more natural than a hard cut.',
      'Export WAV if the clip will go into a video editor or another audio tool. Export MP3 only for the final share.',
      'If a long file fails to load, split it first or try a desktop browser with more memory.'
    ],
    faq: [
      {
        q: 'Is trimming lossless?',
        a: 'A WAV export avoids another lossy encode. An MP3 export re-encodes the selection, so a small amount of quality is lost.'
      },
      {
        q: 'Is the cut sample-accurate?',
        a: 'The trimmer works on decoded audio samples, so the cut is much more precise than dragging a playhead in a video player.'
      },
      {
        q: 'Can I trim several files at once?',
        a: 'The trimmer works on one file at a time. Use the Audio Merger or Audio Converter for batch workflows.'
      },
      {
        q: 'Does it work on a phone?',
        a: 'It can, but long recordings may exhaust mobile memory. Keep the original file and try a shorter clip if the tab struggles.'
      }
    ],
    related: [
      { label: 'Merge audio files online', path: '/how-to/merge-audio-files-online/', icon: '🔗' },
      { label: 'Convert WAV to MP3', path: '/how-to/convert-wav-to-mp3/', icon: '🔄' },
      { label: 'Enhance a noisy voice recording', path: '/how-to/enhance-voice-recording/', icon: '🎙️' }
    ]
  },

  {
    slug: 'merge-audio-files-online',
    eyebrow: 'Audio editing',
    title: 'Merge Audio Files Online — Join MP3 & WAV | LetitEdit',
    description:
      'Join MP3, WAV, M4A or FLAC tracks in your browser. Reorder clips, add gaps or crossfades, match levels and export one merged WAV or MP3 file.',
    h1: 'Merge Audio Files Online',
    lede:
      'Combine an intro, an interview and an outro, or join a set of voice notes into one file. The Audio Merger keeps the tracks on your device and gives you control over order, gaps and fades.',
    points: ['Up to 20 tracks', 'Gaps and crossfades', 'Level matching', 'WAV or MP3 output'],
    tool: {
      name: 'Audio Merger',
      path: '/media-and-motion/audio-merger/',
      icon: '🔗',
      blurb: 'Add tracks, reorder them, choose gaps or equal-power crossfades and export one merged file.',
      privacy: 'Merging happens on your device.'
    },
    category: { name: 'Audio & Music Editing', path: '/categories/audio-music-editing/' },
    intro: [
      'Merging is different from trimming: the goal is a clean sequence, not a single cut. The order, the space between tracks and the relative volume all affect whether the result sounds intentional.',
      'The merger accepts up to 20 files, 500 MB per file, 1 GB of total input and 30 minutes of combined decoded audio. Those are safety limits; a long stereo project can still run out of memory on a small device.'
    ],
    steps: [
      {
        title: 'Add the tracks',
        body: 'Drop in MP3, WAV, AIFF, FLAC, M4A/AAC, OGG/Opus or WebM files. The list shows each track’s format and duration.'
      },
      {
        title: 'Put them in the right order',
        body: 'Drag the rows to reorder. This is the sequence that will be written to the output, so check it before exporting.'
      },
      {
        title: 'Choose a gap or a crossfade',
        body: 'A short gap works for speech and chapters. An equal-power crossfade works better for music; 0.5–2 seconds is a good starting range.'
      },
      {
        title: 'Match the levels if needed',
        body: 'RMS matching nudges quiet tracks toward the median and limits the change to 12 dB. It is a practical leveller, not a full loudness normaliser.'
      },
      {
        title: 'Export WAV or MP3',
        body: 'Use WAV for editing and archiving. Use MP3 for a smaller share file. Check the joins in a player before publishing.'
      }
    ],
    specs: [
      { label: 'Tracks', value: 'Up to 20' },
      { label: 'Per file', value: '500 MB' },
      { label: 'Total input', value: '1 GB' },
      { label: 'Combined length', value: '30 minutes decoded' },
      { label: 'Formats', value: 'MP3, WAV, AIFF, FLAC, M4A/AAC, OGG/Opus, WebM' },
      { label: 'Output', value: 'WAV or MP3' }
    ],
    tips: [
      'Use the same sample rate for every track when you can; it avoids unnecessary conversion.',
      'For speech, a 0.3–0.8 second gap sounds natural. For music, try a one-second crossfade.',
      'If one track is much quieter, fix it before merging rather than relying on RMS matching alone.',
      'Export WAV if the merged file will be edited again; every MP3 export adds another lossy generation.'
    ],
    faq: [
      {
        q: 'Can I merge different formats?',
        a: 'Yes. Each track is decoded first, so MP3, WAV, FLAC, M4A, OGG and WebM can be combined in one project when the browser supports them.'
      },
      {
        q: 'Does merging reduce quality?',
        a: 'The decode and mix are done at the project’s working rate. A WAV export avoids a final lossy encode; an MP3 export adds one.'
      },
      {
        q: 'Can I add silence between tracks?',
        a: 'Yes. Choose a gap instead of a crossfade and set the length you want.'
      },
      {
        q: 'What happens if I exceed the limits?',
        a: 'The page stops before processing and explains which limit was hit. Split the project into smaller merges if you need more than 30 minutes.'
      }
    ],
    related: [
      { label: 'Trim an MP3 online', path: '/how-to/trim-mp3-online/', icon: '✂️' },
      { label: 'Convert WAV to MP3', path: '/how-to/convert-wav-to-mp3/', icon: '🔄' },
      { label: 'Enhance a voice recording', path: '/how-to/enhance-voice-recording/', icon: '🎙️' }
    ]
  },

  {
    slug: 'convert-wav-to-mp3',
    eyebrow: 'Audio conversion',
    title: 'Convert WAV to MP3 Online — Free, No Upload | LetitEdit',
    description:
      'Convert WAV files to MP3 in your browser. Choose a bitrate, convert several files at once and download smaller audio without uploading your recordings.',
    h1: 'Convert WAV to MP3',
    lede:
      'WAV is excellent for editing and terrible for sharing. Converting to MP3 makes a recording smaller enough to email, upload or play on almost any device — and the conversion can run locally.',
    points: ['Batch conversion', 'Up to 320 kbps', 'Local processing', 'No account'],
    tool: {
      name: 'Audio Converter',
      path: '/media-and-motion/audio-converter/',
      icon: '🔄',
      blurb: 'Convert MP3, WAV, FLAC, M4A/AAC, OGG/Opus and AIFF with bitrate and sample-rate controls.',
      privacy: 'Conversion runs on your device.'
    },
    category: { name: 'Audio & Music Editing', path: '/categories/audio-music-editing/' },
    intro: [
      'A stereo WAV at 44.1 kHz takes about 10 MB per minute. An MP3 at 192 kbps takes roughly 1.4 MB per minute, which is why MP3 is still the default for email, podcasts and voice notes.',
      'Choose the bitrate based on the content: 128 kbps is fine for speech, 192–256 kbps suits most music, and 320 kbps is the practical maximum for MP3. Going higher does not add detail that MP3 can store.'
    ],
    steps: [
      {
        title: 'Add your WAV files',
        body: 'Queue up to 20 files. Each file can be up to 500 MB, with a 1 GB total and a 30-minute per-file limit.'
      },
      {
        title: 'Choose MP3 as the output',
        body: 'The converter also supports WAV, FLAC, M4A/AAC, OGG/Opus and AIFF, so you can use the same page for other conversions.'
      },
      {
        title: 'Pick a bitrate',
        body: '128 kbps for speech, 192 kbps for general listening, 256–320 kbps for music you care about. A higher bitrate makes a larger file.'
      },
      {
        title: 'Set the sample rate and channels',
        body: 'Keep the source rate unless you have a reason to change it. Mono halves the size and is fine for a single voice.'
      },
      {
        title: 'Convert and download',
        body: 'Each finished file gets its own download. Listen to the first few seconds and check that the duration matches the original.'
      }
    ],
    specs: [
      { label: 'Batch', value: 'Up to 20 files' },
      { label: 'Per file', value: '500 MB' },
      { label: 'Total input', value: '1 GB' },
      { label: 'Duration', value: '30 minutes per file' },
      { label: 'MP3 bitrate', value: 'Up to 320 kbps' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'Keep the WAV master. MP3 is a delivery format, not an archive format.',
      'For spoken word, mono at 96–128 kbps is often indistinguishable from a larger stereo file.',
      'If a file is rejected, check that the browser can play it first; unsupported codecs cannot be decoded.',
      'Batch conversions use one set of output settings, so group similar files together.'
    ],
    faq: [
      {
        q: 'Does converting WAV to MP3 lose quality?',
        a: 'Yes. MP3 is lossy. The loss is usually inaudible for speech at 128 kbps and for most music at 192 kbps or higher, but it is not reversible.'
      },
      {
        q: 'Are metadata and cover art preserved?',
        a: 'Do not rely on it. Tags and artwork handling varies by browser and encoder. Keep the original if metadata matters.'
      },
      {
        q: 'Can I convert several WAV files at once?',
        a: 'Yes. Add up to 20 files, choose MP3 and convert them in one batch.'
      },
      {
        q: 'Is the audio uploaded?',
        a: 'No. The files are decoded and encoded in your browser; nothing is sent to LetitEdit.'
      }
    ],
    related: [
      { label: 'Trim an MP3 online', path: '/how-to/trim-mp3-online/', icon: '✂️' },
      { label: 'Merge audio files online', path: '/how-to/merge-audio-files-online/', icon: '🔗' },
      { label: 'Open the Audio Converter', path: '/media-and-motion/audio-converter/', icon: '🔄' }
    ]
  },

  {
    slug: 'enhance-voice-recording',
    eyebrow: 'Voice cleanup',
    title: 'Enhance a Voice Recording Online — Local AI | LetitEdit',
    description:
      'Reduce background noise in a voice recording with a neural network that runs in your browser. Compare before and after, then download a clean WAV. No upload.',
    h1: 'Enhance a Voice Recording',
    lede:
      'A noisy interview, a voice note from a café or a meeting recorded on a laptop can often be made easier to hear. The AI Voice Enhancer uses a compact neural model locally, so the recording never leaves your device.',
    points: ['Local neural model', 'Before/after comparison', '48 kHz WAV', 'No upload'],
    tool: {
      name: 'AI Voice Enhancer',
      path: '/media-and-motion/voice-enhancer/',
      icon: '🎙️',
      blurb: 'Suppress background noise and clarify speech with RNNoise, then compare the original and enhanced audio.',
      privacy: 'Audio is processed on your device.'
    },
    category: { name: 'Audio & Music Editing', path: '/categories/audio-music-editing/' },
    intro: [
      'The enhancer is trained for speech, not music. It estimates which parts of the signal are likely to be noise and suppresses them while trying to keep the voice. That works best on steady noise such as fans, traffic, hum and room tone.',
      'It is not a studio fix. Reverb, clipping, distortion and a very distant microphone remain audible, and aggressive processing can leave artefacts. Start with the best recording you can make rather than expecting the model to repair everything.'
    ],
    steps: [
      {
        title: 'Add a spoken recording',
        body: 'MP3, WAV, M4A/AAC, OGG, FLAC and WebM are accepted up to 200 MB and 10 minutes. The page checks the file before decoding it.'
      },
      {
        title: 'Run the local model',
        body: 'Press Enhance speech. The RNNoise model is downloaded from LetitEdit and run with AudioWorklet and WebAssembly in the tab.'
      },
      {
        title: 'Compare original and enhanced',
        body: 'Use the A/B buttons to switch between the two versions. Listen for lost consonants and unnatural tails as well as reduced noise.'
      },
      {
        title: 'Download the enhanced WAV',
        body: 'The output is 48 kHz, 16-bit PCM. It is larger than an MP3 but ready for a video editor or another audio tool.'
      },
      {
        title: 'Keep the original',
        body: 'If the enhanced version sounds over-processed, go back to the original and try a quieter source or a closer microphone next time.'
      }
    ],
    specs: [
      { label: 'Input', value: 'MP3, WAV, M4A, AAC, OGG, FLAC, WebM' },
      { label: 'Limit', value: '200 MB · 10 minutes' },
      { label: 'Model', value: 'RNNoise neural network' },
      { label: 'Output', value: 'WAV · 16-bit PCM · 48 kHz' },
      { label: 'Channels', value: 'Mono or stereo' },
      { label: 'Verified browser', value: 'Current desktop Chrome' }
    ],
    tips: [
      'Record closer to the microphone and avoid clipping; that helps more than any post-processing.',
      'Use it on speech, interviews, meetings, narration and podcasts, not on music or singing.',
      'Listen at a normal volume. Noise reduction can make the voice thinner if it is pushed too hard.',
      'If the tab runs out of memory on a long file, split the recording and enhance the parts separately.'
    ],
    faq: [
      {
        q: 'Is the voice enhancer really free?',
        a: 'Yes. The model runs in your browser, so there is no paid inference service, subscription or account.'
      },
      {
        q: 'Does it upload my recording?',
        a: 'No. The audio is decoded and processed in the tab. The model file is downloaded, but your recording is not sent to LetitEdit.'
      },
      {
        q: 'Can it remove reverb or make me sound like a studio recording?',
        a: 'No. It targets background noise, not room reverb or a studio-style voice transformation. Heavy echo and clipping remain.'
      },
      {
        q: 'Does it work on music?',
        a: 'It is designed for spoken voice. Music and singing may be altered or dulled because the model expects speech.'
      }
    ],
    related: [
      { label: 'Trim the cleaned recording', path: '/how-to/trim-mp3-online/', icon: '✂️' },
      { label: 'Merge audio files online', path: '/how-to/merge-audio-files-online/', icon: '🔗' },
      { label: 'Open the AI Voice Enhancer', path: '/media-and-motion/voice-enhancer/', icon: '🎙️' }
    ]
  },

  {
    slug: 'trim-video-online',
    eyebrow: 'Video editing',
    title: 'Trim a Video Online — Cut MP4 Without Uploading | LetitEdit',
    description:
      'Trim an MP4, WebM, MOV or MKV video in your browser. Set exact start and end times, preview the clip and download the result without uploading the file.',
    h1: 'Trim a Video Online',
    lede:
      'Remove a slow intro, cut a mistake or pull one moment out of a long recording. The Video Trimmer uses exact start and end times and keeps the file on your device.',
    points: ['Exact start and end', 'MP4 and WebM output', 'Local processing', 'Up to 2 GB'],
    tool: {
      name: 'Video Trimmer',
      path: '/media-and-motion/video-trimmer/',
      icon: '✂️',
      blurb: 'Set a start and end time, preview the selection and download a genuinely trimmed video.',
      privacy: 'The video is decoded and re-encoded on your device.'
    },
    category: { name: 'Video Editing', path: '/categories/video-editing/' },
    intro: [
      'Trimming looks simple until the cut lands on the wrong frame or the audio drifts. The Video Trimmer works from decoded frames, so the result stays in sync and the boundary is close to the time you enter.',
      'The cut lands on the nearest decoded frame: about 33 milliseconds at 30 fps and 17 milliseconds at 60 fps. That is precise enough for most edits, but it is not a frame-exact professional cutting room.'
    ],
    steps: [
      {
        title: 'Add the video',
        body: 'MP4, WebM, MOV, M4V and MKV are accepted up to 2 GB. Long 4K files can still exceed device memory, so shorter clips are safer.'
      },
      {
        title: 'Enter the start and end times',
        body: 'Type the times or use the handles. The page shows the selected duration so you can confirm the clip length before exporting.'
      },
      {
        title: 'Preview the selection',
        body: 'Play the highlighted region and check the first and last seconds. A small handle at each end avoids clipped words or frames.'
      },
      {
        title: 'Choose MP4 or WebM',
        body: 'MP4 (H.264/AAC) is the most compatible choice. WebM (VP9/Opus) is useful for the web and open formats.'
      },
      {
        title: 'Download and check sync',
        body: 'Play the exported file in a different player. Confirm that the audio starts and ends where you expect.'
      }
    ],
    specs: [
      { label: 'Input', value: 'MP4, WebM, MOV, M4V, MKV' },
      { label: 'Max input', value: '2 GB' },
      { label: 'Cut precision', value: 'Nearest decoded frame' },
      { label: 'Output', value: 'MP4 or WebM' },
      { label: 'Audio', value: 'Preserved and re-encoded with the clip' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'Leave 0.2–0.5 seconds of handle at each end; it is easier to trim again than to recover a clipped syllable.',
      'Trim before compressing or resizing. A shorter clip processes faster and loses less quality.',
      'If the source is variable frame rate, check the result carefully; time codes can behave differently.',
      'Export MP4 for social platforms and WebM when you need a smaller open-format file for the web.'
    ],
    faq: [
      {
        q: 'Does trimming re-encode the video?',
        a: 'Yes. The selected section is decoded and encoded again, which is why the output is a real playable file rather than a playlist or a pointer.'
      },
      {
        q: 'Will the audio stay in sync?',
        a: 'The trimmer preserves timestamps and re-encodes the audio with the clip. Check the exported file in a second player to be sure.'
      },
      {
        q: 'Can I trim a 4K video on a phone?',
        a: 'It may work for short clips, but 4K decoding uses a lot of memory. A desktop browser is more reliable for long or high-resolution files.'
      },
      {
        q: 'Is the video uploaded?',
        a: 'No. The file is read and processed in the browser tab.'
      }
    ],
    related: [
      { label: 'Compress a video for WhatsApp', path: '/how-to/compress-video-for-whatsapp/', icon: '📉' },
      { label: 'Resize a video for TikTok', path: '/how-to/resize-video-for-tiktok/', icon: '📐' },
      { label: 'Open the Video Trimmer', path: '/media-and-motion/video-trimmer/', icon: '✂️' }
    ]
  },

  {
    slug: 'resize-video-for-tiktok',
    eyebrow: 'Video resizing',
    title: 'Resize a Video for TikTok — 1080×1920 | LetitEdit',
    description:
      'Resize a video to 1080×1920 for TikTok in your browser. Choose fit or fill, keep the audio and export an MP4 without uploading the file.',
    h1: 'Resize a Video for TikTok',
    lede:
      'TikTok is a vertical platform. A landscape clip will be letterboxed or cropped by the app unless you prepare a 9:16 version. The Video Resizer can do that locally, with a choice between fit and fill.',
    points: ['1080×1920 preset', 'Fit or fill', 'MP4 export', 'No upload'],
    tool: {
      name: 'Video Resizer',
      path: '/media-and-motion/video-resizer/',
      icon: '📐',
      blurb: 'Resize to 4K, 1440p, 1080p, 720p or a custom resolution with fit or fill, then export MP4 or WebM.',
      privacy: 'The video is resized on your device.'
    },
    category: { name: 'Video Editing', path: '/categories/video-editing/' },
    intro: [
      'A 1080×1920 frame is the standard vertical canvas for TikTok, Reels and Shorts. If your source is 16:9, you have two honest options: fit it inside the vertical frame with bars, or fill the frame by cropping the sides.',
      'Filling keeps the screen busy but can cut off important action. Fitting preserves the whole frame but leaves empty space. Neither is wrong; the choice depends on what is happening in the shot.'
    ],
    steps: [
      {
        title: 'Add the source video',
        body: 'MP4, WebM, MOV, M4V and MKV are accepted up to 2 GB. The page reads the source dimensions before you choose an output.'
      },
      {
        title: 'Choose a vertical preset',
        body: 'Use the 1080p preset and set the aspect ratio to 9:16, or enter 1080 × 1920 directly.'
      },
      {
        title: 'Decide between fit and fill',
        body: 'Fit keeps the entire frame and adds bars. Fill scales the video to cover the frame and crops the overflow. Preview both if you are unsure.'
      },
      {
        title: 'Check the safe area',
        body: 'TikTok overlays captions, buttons and the profile area on the edges. Keep faces, text and key action away from the outer margins.'
      },
      {
        title: 'Export MP4 and review on a phone',
        body: 'MP4 with H.264 and AAC is the safest upload format. Watch the result on a phone before publishing; desktop previews can hide cropping.'
      }
    ],
    specs: [
      { label: 'Target canvas', value: '1080 × 1920 (9:16)' },
      { label: 'Presets', value: '4K, 1440p, 1080p, 720p, 480p, custom' },
      { label: 'Scaling', value: 'Fit (bars) or fill (crop)' },
      { label: 'Input', value: 'MP4, WebM, MOV, M4V, MKV · up to 2 GB' },
      { label: 'Output', value: 'MP4 (H.264/AAC) or WebM (VP9/Opus)' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'Do not stretch a 16:9 video to 9:16; faces become unnaturally narrow. Fit or fill instead.',
      'If you fill, check every shot for cut-off heads, hands or text.',
      'Shoot vertical when you can. A native 9:16 source needs no crop and keeps the most detail.',
      'Export at 1080×1920 rather than 4K for a faster upload and a smaller file.'
    ],
    faq: [
      {
        q: 'Will resizing crop my video?',
        a: 'Only if you choose fill. Fit adds bars and keeps the whole frame; fill scales up and crops the overflow.'
      },
      {
        q: 'Is the audio preserved?',
        a: 'Yes. The audio is carried through the resize and re-encoded with the output.'
      },
      {
        q: 'Can I resize a vertical video to a square or landscape format?',
        a: 'Yes. Choose a custom resolution or another preset and use fit or fill in the same way.'
      },
      {
        q: 'Is the video uploaded?',
        a: 'No. The resize runs in your browser and the file stays on your device.'
      }
    ],
    related: [
      { label: 'Trim the clip first', path: '/how-to/trim-video-online/', icon: '✂️' },
      { label: 'Compress a video for WhatsApp', path: '/how-to/compress-video-for-whatsapp/', icon: '📉' },
      { label: 'Open the Video Resizer', path: '/media-and-motion/video-resizer/', icon: '📐' }
    ]
  },

  {
    slug: 'remove-background-from-logo',
    eyebrow: 'Background removal',
    title: 'Remove the Background From a Logo — Transparent PNG | LetitEdit',
    description:
      'Remove a solid or busy background from a logo and export a transparent PNG. Upload happens only after consent; refine edges before you download.',
    h1: 'Remove the Background From a Logo',
    lede:
      'A logo with a white box around it is hard to place on a website, a slide or a product mockup. This guide shows how to cut it out and export a transparent PNG, and where the AI approach still struggles.',
    points: ['Transparent PNG', 'Edge refinement', 'Consent before upload', '25 MB input'],
    tool: {
      name: 'AI Background Remover',
      path: '/media-and-motion/background-remover/',
      icon: '✂️',
      blurb: 'Remove an image background with Cloudflare AI, refine edges and export PNG, JPG or WebP.',
      privacy: 'This tool uploads one image to Cloudflare Images only after you consent.'
    },
    category: { name: 'Image & Photo Editing', path: '/categories/image-photo-editing/' },
    intro: [
      'Most logo backgrounds are flat: white, black, a brand colour or a simple gradient. A segmentation model handles those well when the mark has clear edges and decent contrast. Fine script lettering, glow effects and transparent glass are harder.',
      'This is the one LetitEdit tool that uploads an image. The upload happens only after you accept the consent prompt, and the page explains the Cloudflare Images allowance. If you need a fully local workflow, use the Image & Photo Editor for a manual cut-out instead.'
    ],
    steps: [
      {
        title: 'Start with the highest-quality logo you have',
        body: 'A PNG or a large JPG works better than a small screenshot. The limit is 25 MB, and the export keeps the aspect ratio up to 6000 px on the long edge.'
      },
      {
        title: 'Read and accept the upload consent',
        body: 'The tool sends the image to Cloudflare Images for segmentation. Nothing is uploaded until you confirm, and the page tells you when the free allowance is exhausted.'
      },
      {
        title: 'Remove the background',
        body: 'Run the removal and inspect the result at 100%. Check thin strokes, counters inside letters and the space between elements.'
      },
      {
        title: 'Refine the edges',
        body: 'Use the edge controls to clean halos and stray pixels. A small amount of refinement is usually better than a hard threshold.'
      },
      {
        title: 'Export a transparent PNG',
        body: 'PNG keeps transparency. WebP also supports alpha and is smaller for the web. JPG cannot store transparency, so it is only suitable for a flat replacement background.'
      }
    ],
    specs: [
      { label: 'Input', value: 'JPG, PNG, WebP, AVIF · up to 25 MB' },
      { label: 'Processing', value: 'Cloudflare Images after consent' },
      { label: 'Max export', value: '6000 px / about 24 MP' },
      { label: 'Output', value: 'PNG, JPG or WebP' },
      { label: 'Best for', value: 'One clear subject with defined edges' },
      { label: 'Local option', value: 'Manual cut-out in the Image & Photo Editor' }
    ],
    tips: [
      'A logo on a plain, contrasting background segments more reliably than one on a photo.',
      'Check the result on both a light and a dark surface; halos are easier to spot that way.',
      'For very fine script or glow effects, a manual vector redraw will usually beat automatic segmentation.',
      'Keep the original file and the transparent export; you may need both for print and screen.'
    ],
    faq: [
      {
        q: 'Is the background remover free?',
        a: 'It is free within the Cloudflare Images monthly allowance. When the allowance is exhausted, the tool stops and explains the limit instead of switching to a paid service.'
      },
      {
        q: 'Does it upload my logo?',
        a: 'Yes, after you accept the consent prompt. This is the only LetitEdit tool that sends an image to a server. The Image & Photo Editor offers a manual local alternative.'
      },
      {
        q: 'Can it remove a background from a vector SVG?',
        a: 'No. The tool works on raster images. Export the SVG to a high-resolution PNG first, or edit the vector paths directly in a vector editor.'
      },
      {
        q: 'Will the PNG keep transparency?',
        a: 'Yes. Choose PNG or WebP for an alpha channel. JPG will fill the transparent area with a solid colour.'
      }
    ],
    related: [
      { label: 'Compress the transparent PNG', path: '/how-to/compress-jpg-to-100kb/', icon: '🗜️' },
      { label: 'Open the AI Background Remover', path: '/media-and-motion/background-remover/', icon: '✂️' },
      { label: 'Edit the logo in the Image & Photo Editor', path: '/media-and-motion/image-photo-editor/', icon: '🖼️' }
    ]
  },

  {
    slug: 'compress-video-for-whatsapp',
    eyebrow: 'Video compression',
    title: 'Compress a Video for WhatsApp — Smaller MP4 | LetitEdit',
    description:
      'Compress a video for WhatsApp in your browser. Choose a target size or preset, resize to 720p and export a smaller MP4 without uploading the file.',
    h1: 'Compress a Video for WhatsApp',
    lede:
      'WhatsApp rejects or heavily re-compresses large videos. A smaller, correctly sized MP4 is more likely to arrive intact. The Video Compressor can shrink it locally, with a target size or a quality preset.',
    points: ['Target size or preset', '720p resize', 'MP4 export', 'No upload'],
    tool: {
      name: 'Video Compressor',
      path: '/media-and-motion/video-compressor/',
      icon: '📉',
      blurb: 'Compress MP4, WebM, MOV, M4V and MKV with presets or a target size, then download a real re-encoded file.',
      privacy: 'The video is compressed on your device.'
    },
    category: { name: 'Video Editing', path: '/categories/video-editing/' },
    intro: [
      'WhatsApp’s limits vary by platform, app version and how you share the file: a status, a chat attachment and a document upload do not behave the same way. Rather than guessing, pick a target size your recipient and app can handle, and test it once.',
      'For chat sharing, 720p is usually enough. A 1080p or 4K source can be reduced in both resolution and bitrate; that saves far more than lowering the frame rate alone.'
    ],
    steps: [
      {
        title: 'Trim before you compress',
        body: 'Remove dead air and anything you do not need. A shorter clip is smaller at the same quality, and it processes faster.'
      },
      {
        title: 'Add the video to the compressor',
        body: 'MP4, WebM, MOV, M4V and MKV are accepted up to 2 GB. AVI is not decoded by the browser engine.'
      },
      {
        title: 'Choose a target size or the Balanced preset',
        body: 'If you know the limit you need to meet, enter a target size. Otherwise start with Balanced and check the result.'
      },
      {
        title: 'Resize to 720p for chat',
        body: '720p is a practical balance for phone screens. Keep 1080p only when the recipient needs detail or will edit the clip again.'
      },
      {
        title: 'Export MP4 and test the share',
        body: 'MP4 with H.264 and AAC is the most compatible combination. Send it to yourself first and confirm the audio stays in sync.'
      }
    ],
    specs: [
      { label: 'Input', value: 'MP4, WebM, MOV, M4V, MKV · up to 2 GB' },
      { label: 'Output', value: 'MP4 (H.264/AAC) or WebM (VP9/Opus)' },
      { label: 'Controls', value: 'Preset, target size, bitrate, resolution, fps cap' },
      { label: 'Audio', value: 'Normalised to 48 kHz stereo, timing preserved' },
      { label: 'Duration', value: 'Unchanged' },
      { label: 'Processing', value: 'In your browser' }
    ],
    tips: [
      'A 16 MB target is a common ceiling for some chat sharing paths, but check the current limit in your app rather than assuming it.',
      'Trim first, then compress. Cutting a minute often saves more than a more aggressive bitrate.',
      '720p at a sensible bitrate usually looks better on a phone than 1080p at a very low bitrate.',
      'If the video is for a status, keep it short; the app may still re-encode it after you send.'
    ],
    faq: [
      {
        q: 'What is WhatsApp’s video size limit?',
        a: 'It varies by platform, app version and sharing method. Pick a target size your app accepts, send a test, and adjust if the app re-compresses the file.'
      },
      {
        q: 'Will compressing change the duration?',
        a: 'No. The compressor keeps the source duration and preserves audio timing. It changes resolution, bitrate and frame rate according to your settings.'
      },
      {
        q: 'Will the audio stay in sync?',
        a: 'Yes. The audio is normalised to 48 kHz stereo and kept on the original timeline.'
      },
      {
        q: 'Is the video uploaded?',
        a: 'No. The file is decoded and re-encoded in your browser.'
      }
    ],
    related: [
      { label: 'Trim the video first', path: '/how-to/trim-video-online/', icon: '✂️' },
      { label: 'Resize a video for TikTok', path: '/how-to/resize-video-for-tiktok/', icon: '📐' },
      { label: 'Open the Video Compressor', path: '/media-and-motion/video-compressor/', icon: '📉' }
    ]
  }
];

module.exports = { SITE, pages };
