# Content backlog

**Purpose:** the next guides to publish, in priority order. Every item is a real
task with a live tool behind it. Add an object to `scripts/growth-content.js`,
run `npm run build:growth`, and the page, sitemap entry and `llms.txt` entry are
created.

**Rule:** one page per real intent. If two ideas would produce the same page,
merge them.

---

## Batch 2 — image limits and formats (10)

| Guide | Primary intent | Tool |
| --- | --- | --- |
| Compress a JPG to 50 KB | passport and visa forms | Image Size Compressor |
| Compress a PNG without losing transparency | logos, UI assets | Image Size Compressor |
| Convert PNG to JPG online | smaller photos, no alpha | Image & Photo Editor |
| Convert JPG to WebP | faster web images | Image & Photo Editor |
| Resize an image to 1920×1080 | screens, thumbnails | Image & Photo Editor |
| Resize a photo to 600×600 | marketplace listings | Image & Photo Editor |
| Make a photo square for Instagram | feed posts | Image & Photo Editor |
| Crop an image to a passport size | forms | Image & Photo Editor |
| Compress an image for email | attachments | Image Size Compressor |
| Reduce image file size without losing quality | general | Image Size Compressor |

## Batch 3 — audio workflows (10)

| Guide | Primary intent | Tool |
| --- | --- | --- |
| Cut a song to 30 seconds | ringtones, Reels | Audio Trimmer |
| Remove silence from a voice recording | podcasts, lectures | Audio Trimmer / Voice Enhancer |
| Convert MP3 to WAV | editing, mastering | Audio Converter |
| Convert M4A to MP3 | iPhone voice memos | Audio Converter |
| Convert FLAC to MP3 | smaller music files | Audio Converter |
| Join two MP3 files without re-encoding loss | simple merges | Audio Merger |
| Add a fade in and fade out to audio | intros, outros | Audio Merger |
| Make a podcast intro with music | creators | Audio Merger |
| Normalize audio volume | uneven tracks | Audio Merger |
| Record and clean a voice note | meetings, notes | Voice Enhancer |

## Batch 4 — video/social (10)

| Guide | Primary intent | Tool |
| --- | --- | --- |
| Compress a video to 10 MB | email, forms | Video Compressor |
| Compress a video for Discord | 10 MB / 25 MB limits | Video Compressor |
| Compress a video for Instagram Reels | upload size | Video Compressor |
| Resize a video for YouTube Shorts | vertical 1080×1920 | Video Resizer |
| Resize a video for Instagram feed | square 1080×1080 | Video Resizer |
| Crop a video to 9:16 | vertical export | Video Cropper |
| Crop a video to 1:1 | square social | Video Cropper |
| Merge video clips into one file | simple edits | Video Merger |
| Convert MOV to MP4 | compatibility | Video Converter |
| Extract audio from a video | MP3 from MP4 | Video Converter |

## Batch 5 — screen and image-to-video (10)

| Guide | Primary intent | Tool |
| --- | --- | --- |
| Record a browser tab with audio | demos, tutorials | Screen Recorder |
| Record a screen recording on Windows | how-to | Screen Recorder |
| Make a photo slideshow with music | gifts, recaps | Image to Video |
| Turn photos into a TikTok video | vertical slideshow | Image to Video |
| Add music to a photo slideshow | creators | Image to Video |
| Make a birthday slideshow video | personal | Image to Video |
| Record a product demo without installing software | SaaS | Screen Recorder |
| Create a vertical video from landscape photos | Reels | Image to Video |
| Trim the start of a screen recording | clean demos | Video Trimmer |
| Resize a screen recording for YouTube | 1080p | Video Resizer |

---

## Comparison and decision pages (8)

These earn links more easily than task pages because they answer a choice.

- Local vs cloud file tools: what actually leaves your device
- Browser vs desktop video editing: when each is worth it
- How much space does one minute of audio take at every bitrate?
- JPG vs PNG vs WebP: which format for which job
- 720p vs 1080p vs 4K for social video
- Lossy vs lossless audio: a plain-English guide
- Why a 100 KB photo limit is harder than it looks
- Free background removers compared: local, cloud and manual

Each needs one original test, table or measurement. Do not publish a comparison
that only restates marketing copy.

---

## Original data assets (link magnets)

1. **Image compression test:** 20 images at 90 / 80 / 78 / 70 / 60 / 55 / 50 /
   40 / 30 / 20% quality, with file size, a summary table and a visual crop for
   each. Draft and raw data are in `docs/seo/data/`; the current fixtures are
   synthetic, so either label it as a synthetic benchmark or swap in licensed
   photos before publishing.
2. **Audio size table:** one minute of speech and music at 64 / 96 / 128 / 192 /
   256 / 320 kbps, mono and stereo.
3. **Video bitrate table:** 720p / 1080p / 1440p / 4K at common bitrates, with
   export time on a mid-range laptop.
4. **RNNoise before/after samples:** five noise types (fan, traffic, café, room
   tone, keyboard) as playable clips.
5. **TikTok safe-area template:** a downloadable PNG showing the UI overlays.

Publish the method and the raw numbers. That is what makes them citable.

---

## Publishing checklist

- [ ] The page answers one specific task.
- [ ] Every limit matches the tool page.
- [ ] Description is 120–170 characters.
- [ ] Title is unique and includes the task.
- [ ] At least 3 internal links: the tool, the category, two related guides.
- [ ] FAQ answers objections honestly.
- [ ] `npm run build:growth` and `npm test` pass.
- [ ] The tool page links back to the guide.
- [ ] Request indexing in Search Console after deploy.
