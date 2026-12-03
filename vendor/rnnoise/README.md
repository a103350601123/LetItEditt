# RNNoise assets

These files power the AI Voice Enhancer at
`/media-and-motion/voice-enhancer/`. They are served as static files from this
site; the model runs in the browser and audio is never uploaded.

## Files

| File | Size | Purpose |
| --- | ---: | --- |
| `rnnoise.wasm` | 152,656 bytes | Baseline WebAssembly model |
| `rnnoise_simd.wasm` | 157,234 bytes | SIMD WebAssembly model (used when supported) |
| `rnnoise-worklet.js` | 64,506 bytes | AudioWorklet wrapper and RNNoise build |

## Provenance and licences

- RNNoise model and C source: <https://github.com/xiph/rnnoise>
  (BSD-3-Clause). See `LICENSE-rnnoise.txt`.
- `@sapphi-red/web-noise-suppressor` AudioWorklet wrapper
  (MIT). See `LICENSE-web-noise-suppressor.txt`.
- WebAssembly build from `@shiguredo/rnnoise-wasm`
  (Apache-2.0). See `LICENSE-shiguredo-rnnoise-wasm.txt`.

The three licence files are included so the notices travel with the assets.
No licence text was removed, and the upstream copyright notices remain in the
licence files.

## Local modification

The minified worklet was built by the upstream packages. One line was added
after the asynchronous model load:

```js
this.port.postMessage("ready")
```

It lets the page render deterministically in an `OfflineAudioContext` after the
WebAssembly binary has been instantiated instead of relying on a fixed delay.
No DSP, model weights or frame logic were changed.

## Runtime contract

- Sample rate: 48 kHz.
- Render quantum: 128 samples.
- Model frame: 480 samples.
- Output latency measured in Chromium by cross-correlating the worklet output
  against a spoken input at four points: **992 samples (20.67 ms)**. The page
  renders `inputLength + 992` samples and trims the first 992.
- Channels: processed independently up to `maxChannels`; the tool passes mono
  or stereo and downmixes wider files to stereo first.
- The worklet scales samples by 32767 before calling RNNoise and divides the
  result back, matching the upstream wrapper.

When updating the assets, keep the readiness signal, re-measure the latency,
and verify the licences still match the build.
