# P1 submission pack

Twenty highest-priority targets from `docs/seo/backlink-targets.csv`, with the
exact copy to paste. Work top to bottom; each one should take 10–20 minutes.

> Platform requirements change. Verify the current form and rules before you
> submit. Never buy a "featured" placement or use a fake review.

---

## The canonical profile pack

Use these exact values everywhere so the brand stays consistent.

| Field | Value |
| --- | --- |
| Name | `LetitEdit` |
| Domain | `https://letitedit.com` |
| Tagline (60) | `Free browser tools for images, audio and video` |
| Short (160) | `Compress, trim, convert and resize images, audio and video in your browser. Free, no account, and most tools never upload your files.` |
| Long (320) | see below |
| Email | `info@letitedit.com` |
| Categories | image editing, audio editing, video editing, privacy, free tools |
| Logo | 512×512 PNG/SVG |
| Social image | https://letitedit.com/assets/og-letitedit.jpg |

**Long description**

```
LetitEdit is a free, category-led tool site for image, audio and video work. Compress a JPG to a form limit, trim an MP3 on a waveform, merge audio with crossfades, resize a video for TikTok, or clean a voice recording with a local AI model. Most tools run entirely in your browser, and every page documents its formats, limits and privacy behaviour.
```

---

## 1. Hacker News

**URL:** https://news.ycombinator.com
**Package:** `docs/seo/launch/show-hn.md`
**Action:** submit the Show HN post on a Tuesday–Thursday morning US time.
**Link value:** `nofollow`, but the referral traffic and feedback are real.

---

## 2. Product Hunt

**URL:** https://www.producthunt.com
**Package:** `docs/seo/launch/product-hunt.md`
**Action:** complete the listing, schedule for 12:01am PT, reply all day.
**Link value:** `nofollow`, but a strong referral and credibility page.

---

## 3. GitHub

**URL:** https://github.com
**Action:** create the organisation profile and publish the local-processing
helper if you are comfortable open-sourcing it. Do not claim a repo that does
not exist.

**Organisation bio (160)**

```
Free, browser-based tools for images, audio and video. Local-first by default; every limit documented.
```

**Profile README**

```markdown
# LetitEdit

Free browser tools for images, audio and video.

- **Site:** https://letitedit.com
- **How-to guides:** https://letitedit.com/how-to/
- **Privacy:** most tools process files on your device; the one upload tool asks first.

## What is here

This organisation hosts the small, reusable pieces behind the site: the
RNNoise AudioWorklet pipeline, format helpers and test fixtures. The site itself
is a static build.

## Principles

- Local first. No account, no upload unless a model genuinely needs one.
- Documented limits. Every tool states its formats, size caps and behaviour.
- No fake filters, no placeholder results, no invented reviews.
```

**If you publish the voice-enhancer helper**, use this README opening:

```markdown
# RNNoise browser pipeline

A minimal AudioWorklet + WebAssembly pipeline for running RNNoise on a decoded
audio file in the browser. Used by https://letitedit.com/media-and-motion/voice-enhancer/.

Input: decoded AudioBuffer. Output: 48 kHz mono/stereo PCM.
The recording never leaves the page.
```

---

## 4. LinkedIn company page

**URL:** https://www.linkedin.com/company/ (create page)
**Fields**

| Field | Copy |
| --- | --- |
| Name | `LetitEdit` |
| Tagline (120) | `Free browser tools for images, audio and video — local-first, no account.` |
| Industry | `Software Development` |
| Company size | `1–10` |
| Type | `Privately Held` |
| Website | `https://letitedit.com` |

**About (trim to fit)**

```
LetitEdit is a free, category-led suite of browser tools for everyday file work.

Compress a JPG to a form limit, trim an MP3 on a waveform, merge audio with crossfades, resize a video for TikTok, or clean a voice recording with a local AI model. Most tools process files entirely on your device. The one tool that needs a cloud model — the AI Background Remover — asks for consent before it uploads a single image.

No account. No subscription. No invented results. Every tool page documents its formats, size limits and privacy behaviour in plain English.

The site also publishes practical how-to guides for the tasks people actually search for, so you can finish the job instead of guessing at settings.
```

**First post**

```
Most free online file tools ask you to upload private files to a server you know nothing about.

We built LetitEdit the other way around: the default is the browser. Decode locally, process locally, download locally.

17 tools for images, audio and video. No account. Most never upload your files.

https://letitedit.com
```

---

## 5. X (Twitter)

**URL:** https://x.com
**Bio (160)**

```
Free browser tools for images, audio and video. Most processing never leaves your device. No account. Built by a small independent team.
```

**Pinned post (thread)**

```
Most "free online tools" upload your files to a server you know nothing about.

We built the opposite: 17 browser tools that process images, audio and video on your device.

No account. No upload for most tools. Every limit documented.

https://letitedit.com

1/6
```

Follow-ups:

```
2/6 The AI Voice Enhancer runs RNNoise in an AudioWorklet. Your recording stays in the tab. A/B the original and the cleaned version before you download.
```

```
3/6 The image compressor shows the real before/after size, not an estimate. JPG, PNG, WebP, up to 25 MB, batch and ZIP.
```

```
4/6 The audio tools: trim on a waveform, merge with gaps or crossfades, convert WAV to MP3 at the bitrate you choose.
```

```
5/6 The video tools: trim, compress for chat, resize for TikTok, crop, merge. Up to 2 GB, processed in the browser.
```

```
6/6 The one exception: the AI Background Remover sends one image to Cloudflare, and only after you consent. It says so before you click. That is the whole privacy model.
```

---

## 6. YouTube

**URL:** https://www.youtube.com
**Channel description**

```
Short, honest demos of free browser tools for images, audio and video. Most processing happens on your device. No account, no upload for most tools. Full guides at https://letitedit.com/how-to/
```

**Three videos, 30–60 seconds each**

| Title | Description opening |
| --- | --- |
| `Remove background noise in your browser (no upload)` | `RNNoise running locally in an AudioWorklet. Original vs enhanced, then a 48 kHz WAV download.` |
| `Compress a JPG to 100 KB for a form` | `A real before/after size, plus what to do when quality alone is not enough.` |
| `Resize a video for TikTok (1080×1920)` | `Fit vs fill, the safe area, and an MP4 export that stays in sync.` |

Put the full guide URL in every description. Do not use misleading thumbnails.

---

## 7. Indie Hackers

**URL:** https://www.indiehackers.com
**Product page fields**

| Field | Copy |
| --- | --- |
| Name | `LetitEdit` |
| Tagline | `Free browser tools for images, audio and video` |
| Description | use the long description |
| Website | `https://letitedit.com` |
| Revenue | `$0` (be honest) |

**Build-in-public post**

```
I shipped 17 browser tools and 10 how-to guides. Here is what I would do differently.

The short version: the tools were not the hard part. Distribution is.

What I built:
- Image, audio and video tools that run locally in the browser.
- A guide page for each real task, not just a tool page.
- Clear limits on every page, because "free online tool" has a trust problem.

What I got wrong at first:
- I had 28 category pages before I had the tools to fill them. 25 were empty. They are now noindexed until a tool ships.
- I wrote tool pages but not task pages. People search "compress a JPG to 100 KB", not "image compressor".
- I had no measurement. GTM was installed, but Search Console and GA4 were not confirmed.

What I am doing now:
- One guide per real intent, linked to the tool that does it.
- A launch plan for the voice enhancer, because it is the most visual.
- A public backlog instead of a vague roadmap.

If you are building a tool site: publish the task page and the tool page together, and make the limits honest. That is the whole strategy.
```

---

## 8. Dev.to

**URL:** https://dev.to
**Article title:** `Running RNNoise in the browser without uploading the recording`

**Draft (edit to your voice)**

```
Most noise-removal APIs want your audio on their server. For an interview clip
or a voice note, that is a bad trade. This post is about the browser pipeline
behind a small tool I built: decode locally, run RNNoise in an AudioWorklet,
write a WAV, never upload the file.

## The shape of it

1. `File` → `arrayBuffer` → `AudioContext.decodeAudioData`.
2. Resample to 48 kHz if needed.
3. Copy the samples into an `AudioWorklet`.
4. The worklet runs a WebAssembly build of RNNoise, frame by frame.
5. Collect the output and encode a 16-bit PCM WAV in the main thread.

The model file is fetched once. The audio stays in the tab.

## Why an AudioWorklet

`ScriptProcessorNode` is deprecated and runs on the main thread. An
`AudioWorkletProcessor` gets its own render quantum and does not block the UI.
For a 10-minute file you still need to think about memory, but the audio thread
stays responsive.

## The honest limits

- RNNoise is for speech. Music and singing can sound dull.
- It removes steady noise, not reverb or clipping.
- 48 kHz mono/stereo output is large; a WAV is not a delivery format.
- Mobile memory is the practical ceiling, not the file-size input.

## What I would test next

- A/B the processed and original at the same loudness.
- Listen for lost consonants, not just reduced noise.
- Check the first and last 200 ms, where worklets often click.

The tool is free and runs locally: https://letitedit.com/media-and-motion/voice-enhancer/
The full guide, including when not to use it: https://letitedit.com/how-to/enhance-voice-recording/
```

Canonical the article to the blog version if you publish it there too.

---

## 9. AlternativeTo

**URL:** https://alternativeto.net
**Action:** add LetitEdit as an alternative to 2–3 real tools, not 20.

**Fields**

| Field | Copy |
| --- | --- |
| Name | `LetitEdit` |
| Description | short description |
| License | `Free` |
| Platform | `Web` |
| Alternatives to | `Adobe Audition`, `Audacity`, `Canva` (pick honestly) |
| Tags | `image-editing`, `audio-editing`, `video-editing`, `privacy`, `browser` |

Do not claim feature parity with desktop editors. Say what it is for.

---

## 10. SaaSHub

**URL:** https://www.saashub.com
**Fields**

| Field | Copy |
| --- | --- |
| Name | `LetitEdit` |
| Tagline | `Free browser tools for images, audio and video` |
| Description | long description |
| Categories | `Photo & Video`, `Audio`, `Productivity` |
| Pricing | `Free` |

---

## 11. There's An AI For That

**URL:** https://theresanaiforthat.com
**Action:** submit the AI Voice Enhancer, not the whole suite.

| Field | Copy |
| --- | --- |
| Tool name | `AI Voice Enhancer` |
| Task | `Remove background noise from a voice recording` |
| Description | `Reduce steady noise in speech with RNNoise running locally in the browser. Compare original and enhanced, then download a 48 kHz WAV. No upload, no account.` |
| Pricing | `Free` |
| Link | `https://letitedit.com/media-and-motion/voice-enhancer/` |

---

## 12. PrivacyTools

**URL:** https://www.privacytools.io
**Action:** use the suggest form. Read their criteria first; they reject tools
that are not genuinely privacy-respecting.

**Suggestion text**

```
AI Voice Enhancer — a browser tool that runs RNNoise locally to reduce
background noise in speech. The recording is decoded and processed in the tab;
only the model and static assets are downloaded. No account. The site's one
cloud tool (background removal) is clearly labelled and requires consent.

https://letitedit.com/media-and-motion/voice-enhancer/
```

---

## 13. Awesome Privacy (GitHub PR)

**URL:** https://github.com/pluja/awesome-privacy
**Action:** fork, add one line under the audio section, open a PR.

**Line to add**

```markdown
- [LetitEdit Voice Enhancer](https://letitedit.com/media-and-motion/voice-enhancer/) - Reduces background noise in speech with RNNoise running locally in the browser. No upload.
```

**PR title:** `Add LetitEdit Voice Enhancer (local RNNoise)`
**PR body**

```
Adds a browser-based voice enhancer that runs RNNoise locally. The recording is
not uploaded; only the model file is fetched. The site labels its one cloud
tool separately and requires consent.

Happy to adjust the wording or placement to match the list's conventions.
```

---

## 14. r/SideProject

**URL:** https://www.reddit.com/r/SideProject/
**Action:** one launch post. Read the rules; some weeks have a promo thread.

**Title:** `I built 16 free browser tools because I was tired of uploading private files`

**Body**

```
Every "free online converter" I tried wanted me to upload a client video or a
voice note to a server I knew nothing about. For a passport photo or an
interview, that felt wrong.

So I built LetitEdit: 17 tools for images, audio and video that mostly run in
the browser.

- Compress a JPG to a form limit and see the real output size.
- Trim an MP3 on a waveform, merge tracks with crossfades.
- Resize a video for TikTok, compress one for chat.
- Clean a voice recording with RNNoise locally.

The one exception is background removal, which uses Cloudflare and asks for
consent before uploading. It is labelled, not hidden.

No account. No paywall. Limits are documented on every tool page.

https://letitedit.com

I would rather hear what is broken or confusing than get a pat on the back.
```

---

## 15. r/webdev

**URL:** https://www.reddit.com/r/webdev/
**Action:** do not post a launch. Answer questions about browser processing,
WebCodecs, AudioWorklet, memory limits and static builds. Link only when it is
the direct answer.

**Comment framework**

```
The main constraint is memory, not the file-size cap. Decoding a 10-minute
48 kHz stereo file is ~230 MB before you allocate the output. That is why the
tool rejects long files up front instead of failing halfway.

If you are doing this in a worklet, keep the model fetch off the audio thread and
resample before you copy samples in. [link only if asked]
```

---

## 16. r/privacy

**URL:** https://www.reddit.com/r/privacy/
**Action:** answer "how do I remove background noise without uploading?"
threads. Be explicit about the one cloud tool. Do not drop the link in unrelated
threads.

**Comment framework**

```
RNNoise can run locally in the browser via an AudioWorklet, so the recording
never leaves the tab. The trade-off is that it is speech-only and does not fix
reverb or clipping.

If you want to verify a tool, open the network panel while it processes: you
should see the model and static assets, not an upload of your file.
```

---

## 17. r/podcasting

**URL:** https://www.reddit.com/r/podcasting/
**Action:** answer noise, levels and merge questions. The voice enhancer and
audio merger are genuinely relevant.

**Comment framework**

```
For steady noise (fan, hum, room tone), a local RNNoise pass is usually enough
and avoids sending a guest's raw audio to a cloud service. For reverb or a very
distant mic, it will not fix it; treat that as a recording problem.

Do an A/B at the same loudness, and listen for lost consonants before you commit.
```

---

## 18. r/VideoEditing

**URL:** https://www.reddit.com/r/VideoEditing/
**Action:** answer format, size and aspect-ratio questions. Link the specific
guide, not the homepage.

**Comment framework**

```
If the destination is TikTok/Reels, export 1080×1920 and decide between fit
(bars) and fill (crop) before you upload. Filling looks better but can cut off
hands and text. Check it on a phone, not the desktop preview.
```

---

## 19. Featured (expert quotes)

**URL:** https://featured.com
**Action:** complete the expert profile and answer 3–5 relevant requests.

**Bio (short)**

```
Independent builder of privacy-first browser tools for image, audio and video editing. I work on local processing, WebCodecs, AudioWorklet and the trade-offs between on-device and cloud media workflows.
```

**Topics:** browser-based media, privacy, audio restoration, video compression,
creator workflows, local-first software.

**Pitch line**

```
I can speak concretely about what runs on-device versus in the cloud, why most
"free converters" upload your files, and where local processing still falls
short. I can provide specific numbers from real compression and audio tests.
```

---

## 20. Roundup and resource-page outreach

**Action:** build a list of 50 pages, pitch 5 per week. Use the templates in
`docs/seo/backlink-kit.md`.

**Search queries to find targets**

```
"best free image compressor" -site:letitedit.com
"best free video compressor" "no upload"
"free audio editor" roundup
"free tools for creators" 2026
"free tools for students" library
"privacy friendly tools" list
"local-first" tools list
```

**Qualification checklist**

- [ ] The page is current (updated in the last 12 months).
- [ ] It links to comparable tools.
- [ ] It has a real editor, not auto-generated content.
- [ ] Your tool genuinely fits the list.
- [ ] There is a contact or submission route.

**Follow-up cadence:** initial email → 4 days → 10 days → stop. Never more than
three messages.

---

## Order of work

| Day | Targets |
| --- | --- |
| 1 | GitHub, LinkedIn, X |
| 2 | AlternativeTo, SaaSHub, There's An AI For That |
| 3 | Dev.to, Indie Hackers, YouTube channel |
| 4 | Product Hunt listing + assets |
| 5 | Show HN + reply bank |
| 6 | PrivacyTools, Awesome Privacy PR |
| 7 | r/SideProject + one helpful r/webdev answer |
| 8 | Featured profile + 5 roundup pitches |

Track everything in `docs/seo/backlink-targets.csv`. Mark `live` only when you
can see the link.
