# Product Hunt launch kit

**Product:** LetitEdit
**Positioning:** free, browser-based tools for images, audio and video, with the
AI Voice Enhancer as the lead feature.
**Launch day:** Tuesday–Thursday, 12:01am Pacific.
**Reality check:** PH links are `nofollow`. The value is traffic, feedback,
and a credible page other directories and journalists can reference.

---

## Listing fields

| Field | Limit | Copy |
| --- | --- | --- |
| Name | 40 | `LetitEdit` |
| Tagline | 60 | `Free browser tools for images, audio and video` (46) |
| Description | 260 | see below |
| Topics | max 3 | `Privacy`, `Photo Editing`, `Productivity` |
| Pricing | — | `Free` |
| Website | — | `https://letitedit.com` |
| Twitter / X | — | your handle |

### Description (245 characters)

```
Compress, trim, convert and resize images, audio and video in your browser. Free, no account, and most tools never upload your files. Every tool documents its formats, limits and privacy behaviour, so you know what happens before you click.
```

### Alternative description (for directories that allow more room)

```
LetitEdit is a free, category-led suite of browser tools for everyday file work. Compress a JPG to a form limit, trim an MP3 on a waveform, merge audio with crossfades, resize a video for TikTok, or clean a voice recording with a local AI model. Most tools run entirely on your device; the one tool that uploads asks for consent first. No account, no subscription, and no invented results.
```

---

## Gallery

Five images. Use real screenshots, not abstract gradients. Caption each one.

1. **Hero** — the voice enhancer A/B player.
   Caption: `Hear the original and the enhanced version before you download.`
2. **Compression** — the before/after file sizes.
   Caption: `See the real output size, not an estimate.`
3. **Audio trim** — waveform with start and end handles.
   Caption: `Cut on the waveform, not on blind time codes.`
4. **Categories** — the three live categories and 16 tools.
   Caption: `16 tools, 3 categories, one honest library.`
5. **Privacy** — the consent screen on the background remover.
   Caption: `The only tool that uploads asks first.`

**Optional 30–45s demo video**
- 0–5s: "Your recording stays on your device."
- 5–20s: upload a noisy clip, run enhance, A/B compare.
- 20–35s: download the WAV, show the network panel with no upload.
- 35–45s: "Free. No account. 16 tools."

---

## First comment (maker)

Post this immediately after launch. Product Hunt surfaces the maker comment.

```
Hi Product Hunt 👋

I built LetitEdit because most "free online tools" ask you to upload private
files to a server you know nothing about. A passport photo, a voice note, a
client video — they are small files with a lot of personal context.

So the default here is the browser. Decode locally, process locally, download
locally. The AI Voice Enhancer runs RNNoise in an AudioWorklet, so you can hear
the before and after without the recording leaving your tab. The image, audio
and video tools follow the same pattern.

The one exception is the AI Background Remover: segmentation needs a model
that runs on Cloudflare, so that tool asks for consent before it uploads a
single image. It is labelled clearly instead of hidden in a privacy policy.

What is live today: 16 tools across image, audio and video, plus practical
how-to guides for the tasks people actually search for.

What I would love feedback on:
- Which tool feels closest to something you would use weekly?
- Where does the copy overpromise or under-explain?
- Anything that breaks on your device?

Free, no account: https://letitedit.com

Thanks for taking a look.
```

---

## Launch-day checklist

### One week before
- [ ] Product page is complete (logo, gallery, video, topics).
- [ ] The site has no console errors on the main tool pages.
- [ ] A demo video under 60 seconds exists.
- [ ] The first comment is drafted and proofread.
- [ ] You have 3–5 genuine PH supporters who will try it and leave honest feedback.
- [ ] Do not ask anyone to upvote. Ask them to try it and comment if they have something useful to say.

### The day before
- [ ] Schedule the launch for 12:01am PT.
- [ ] Clear 4–6 hours in the calendar to reply.
- [ ] Prepare short replies for: "Is it really free?", "What is the catch?", "Does it upload?", "How is this different from X?"

### Launch day
- [ ] Post the maker comment at launch.
- [ ] Reply to every comment within an hour.
- [ ] Share the PH link once on X, LinkedIn and Mastodon. No DM campaigns.
- [ ] Watch GA4 referral traffic and tool opens.
- [ ] Do not edit the listing repeatedly; it can reset review.

### The day after
- [ ] Thank commenters.
- [ ] Add the most common question to the FAQ.
- [ ] Record which tools people clicked.
- [ ] Add the PH badge only if you actually launched.

---

## Reply bank

**"What's the catch? Is it really free?"**
> Yes. The tools run on the visitor's machine, so there is no inference bill.
> The background remover uses a Cloudflare allowance and stops honestly when it
> is exhausted. There is no account and no paywall on the local tools.

**"How is this different from [big cloud tool]?"**
> Those are better for batch jobs and advanced editing. This is for one file,
> quickly, without an upload or an account. The trade-off is documented on every
> tool page.

**"Do you store my files?"**
> No for the local tools. The background remover uploads one image only after
> you accept the consent prompt, and the page says so before you click.

**"Why only 16 tools?"**
> Because I would rather ship 16 that work and document their limits than 200
> placeholders. Roadmap categories are public for navigation but `noindexed`
> until a tool is actually live.

**"What's next?"**
> More guides around the existing tools first, then document and PDF tools. The
> backlog is public in the repo docs.

---

## After launch

- [ ] Add LetitEdit to 10 relevant directories (see `docs/seo/backlink-kit.md`).
- [ ] Turn the best PH questions into FAQ entries.
- [ ] Publish a short "what we learned" post on the blog.
- [ ] Track referral sessions and tool opens for 14 days.
- [ ] Do not launch the same product again for at least six months.
