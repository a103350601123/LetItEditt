# Show HN launch package

**Product:** AI Voice Enhancer (LetitEdit)
**URL:** https://letitedit.com/media-and-motion/voice-enhancer/
**Best day:** Tuesday–Thursday, 7–9am US Eastern (12:00–14:00 UTC)
**Goal:** qualified feedback and a few honest links, not a front-page gamble.

---

## Before you post

- [ ] The page loads with no console errors in a clean browser profile.
- [ ] The model downloads and the A/B player works on a fresh load.
- [ ] A 30–60 second demo clip exists (screen recording, no voiceover needed).
- [ ] You can answer comments for the first 4–6 hours.
- [ ] Your HN profile has a real about line and a link to the site.
- [ ] You have not posted this URL to HN in the last few weeks.

**Do not** ask anyone to upvote, use alt accounts, or post the same link in
several communities on the same day.

---

## Title

Use one of these. Keep the `Show HN:` prefix.

1. `Show HN: A voice enhancer that runs entirely in your browser`
2. `Show HN: RNNoise voice cleanup that never uploads your recording`

Option 1 is clearer to a general audience. Option 2 is stronger for the
privacy and audio crowd.

---

## Post body

Copy this as plain text. HN does not render Markdown in submissions.

```
Hi HN,

I record a lot of interviews and voice notes, and I did not want to upload them
to a cloud enhancer just to remove a fan hum. So I built a small tool that runs
RNNoise in the browser.

How it works:
- The file is decoded locally with the Web Audio API.
- Audio is processed in an AudioWorklet using a WebAssembly build of RNNoise.
- The model is downloaded once from the site; the recording never leaves the tab.
- Output is a 48 kHz, 16-bit PCM WAV.

Limits, honestly:
- 200 MB / 10 minutes per file.
- It targets steady noise (fans, traffic, hum, room tone). It does not fix
  reverb, clipping or a distant microphone.
- It is for speech, not music. Aggressive processing can thin out the voice.
- Verified on current desktop Chrome. Mobile depends on memory and AudioWorklet.

There is an A/B player so you can hear the original and the enhanced version
before downloading.

Try it: https://letitedit.com/media-and-motion/voice-enhancer/

I would value feedback on artefacts, edge cases and anything that sounds worse
after processing. Happy to answer questions about the worklet/WASM setup.
```

---

## First reply (post it yourself once, then answer)

```
A few details people usually ask about:

Why not ffmpeg? ffmpeg is the right tool for cutting, converting and muxing, but
it does not do neural noise suppression on its own. RNNoise is a small recurrent
model designed for speech; running it through AudioWorklet keeps the audio on
the device and avoids a server round trip.

Is it really local? Yes. The page decodes the file in the tab, runs the worklet,
and writes the WAV with JavaScript. The only network request is the model file
and the static assets. You can watch the network panel while processing.

Why a 10 minute limit? Decoded 48 kHz audio is large in memory, and the worklet
runs in real time. The limit is a guard rail, not a paywall. Longer files can be
split and processed in parts.

Does it work on music? It is trained for speech. Music and singing can sound
dull or artefacted because the model expects a voice.

Safari and Firefox? The page checks for AudioWorklet and WebAssembly and tells
you if the browser cannot run it instead of offering a broken upload. Desktop
Chrome is the verified path today.

How is it free? The model runs on your machine. There is no inference bill, no
account and no subscription.

Happy to go deeper on the worklet, the WASM build or the A/B comparison.
```

---

## Reply bank

Use these when the thread asks. Keep answers short and specific.

**"This is just a wrapper around RNNoise."**
> Yes, the model is RNNoise. The work is the browser pipeline: decoding without
> blocking the UI, running the model in an AudioWorklet, resampling to 48 kHz,
> and giving people a real A/B comparison before they download. The model is
> not the moat; the honest, local workflow is.

**"Why not use a desktop app?"**
> A desktop app is better for batch work. This is for the case where you have
> one file, you are on a machine you do not control, and you do not want to
> install anything or upload a private recording.

**"Does it phone home?"**
> The page loads static assets and the model from letitedit.com. The audio is
> not sent anywhere. The background remover on the same site is the only tool
> that uploads, and it asks first.

**"What about reverb?"**
> It does not remove reverb. Dereverberation is a different problem and a
> different model. I would rather say that than oversell it.

**"Can I self-host it?"**
> Not yet as a package. The model is public; the pipeline is small. If there is
> demand I will publish the worklet and build steps.

**"The output sounds worse on my file."**
> That can happen with clipping, music, or a very distant mic. If you can share
> the noise type (not the file), I will try to reproduce it and add a note to the
> guide about when not to use it.

---

## After the thread

- [ ] Reply to every substantive comment for the first day.
- [ ] Save the questions as FAQ entries on the guide.
- [ ] Add one honest limitation you learned to the tool page.
- [ ] Record referral sessions in GA4 for 7 days.
- [ ] Do not repost for at least a month.

**Success is not a number one slot.** Ten useful comments, three real bug
reports and a handful of referring domains is a good launch.
