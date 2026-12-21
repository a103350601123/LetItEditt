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
      { label: 'Compress a video for WhatsApp', path: '/media-and-motion/video-editor/', icon: '📉' }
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
      { label: 'Remove a background from a logo', path: '/media-and-motion/image-photo-editor/', icon: '✂️' }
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
      { label: 'Compress a video for WhatsApp', path: '/media-and-motion/video-editor/', icon: '📉' },
      { label: 'Resize a video for TikTok', path: '/media-and-motion/video-editor/', icon: '📐' },
      { label: 'Open the Video Trimmer', path: '/media-and-motion/video-trimmer/', icon: '✂️' }
    ]
  },

  

  

  
];

module.exports = { SITE, pages };
