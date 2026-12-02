# ONNX Runtime Web 1.31.1

Vendored, same-origin copy of the WebAssembly execution provider used by the
AI Image Upscaler. Nothing is loaded from a CDN at runtime.

- Package: `onnxruntime-web@1.31.1`
- Source: https://www.npmjs.com/package/onnxruntime-web/v/1.31.1
- Bundle: `dist/ort.wasm.min.mjs` (WASM-only build, no WebGPU/JSEP)
- Runtime: `dist/ort-wasm-simd-threaded.mjs` and
  `dist/ort-wasm-simd-threaded.wasm`
- License: MIT (see `LICENSE` in this directory)
- SHA-256:
  - `ort.wasm.min.mjs`: `f2c280512ad2afa88e9aa011ef12c301ab63b2cff7ecdfb5b957fe48ec48fec8`
  - `ort-wasm-simd-threaded.mjs`: `30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3`
  - `ort-wasm-simd-threaded.wasm`: `4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d`

The WASM-only bundle is used because the combined WebGPU/JSEP runtime exceeds
the 25 MiB per-file build limit and the site does not enable cross-origin
isolation, so multi-threaded SharedArrayBuffer execution is not available.
The worker sets `numThreads = 1` and uses the SIMD WebAssembly backend.
