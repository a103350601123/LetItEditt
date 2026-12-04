Vendored browser inference runtime for the AI Audio & Video Transcription tool.

- transformers.bundle.mjs — @huggingface/transformers 3.8.1 (Apache-2.0) and
  onnxruntime-web 1.22.0-dev (MIT), bundled into one ES module so a module
  worker can load it without an import map.
  https://github.com/huggingface/transformers.js
- ort-wasm-simd-threaded.jsep.mjs and .wasm — onnxruntime-web 1.22.0-dev
  (the version pinned by @huggingface/transformers 3.8.1), MIT.
  https://github.com/microsoft/onnxruntime

The files are served from this site so the page does not depend on a CDN at
run time. Model weights are not vendored: the page downloads the model the
person selects from Hugging Face and the browser caches it. Whisper model
weights are published by Xenova under the Apache-2.0 licence.

Licence texts: LICENSE-transformers.txt and LICENSE-onnxruntime-web.txt.

The npm package is a dev dependency: the deployed site serves the committed
bundle and never imports `@huggingface/transformers` at runtime, so the
production dependency tree has no ONNX Node runtime. `onnxruntime-node` is a
hard dependency of `@huggingface/transformers`, and on Linux x64 its postinstall
tries to download a CUDA tarball. The 1.21.0 asset is missing (404), so
`.npmrc` sets `onnxruntime-node-install-cuda=skip`; the CPU binaries already
ship inside the npm tarball, so local Node tooling still works and
`npm ci` succeeds on Cloudflare Pages.

To rebuild the bundle after an upgrade, run:

    node node_modules/esbuild/bin/esbuild __entry.mjs --bundle --format=esm \
      --platform=browser --minify --target=es2022 \
      --outfile=vendor/transformers/transformers.bundle.mjs

where __entry.mjs re-exports `pipeline`, `env` and `LogitsProcessor` from
`@huggingface/transformers`. Copy the matching `ort-wasm-simd-threaded.jsep.*`
files from `node_modules/onnxruntime-web/dist/`.
