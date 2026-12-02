import * as ort from '../../vendor/ai/runtime/ort.wasm.min.mjs';

ort.env.wasm.wasmPaths = new URL('../../vendor/ai/runtime/', import.meta.url).href;
ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.logLevel = 'error';

const sizes = [64, 128, 192, 256, 384];

try {
  const modelUrl = new URL('../../vendor/ai/realesr-general-x4v3/realesr-general-x4v3.onnx', import.meta.url).href;
  const loadStart = performance.now();
  const session = await ort.InferenceSession.create(modelUrl, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all'
  });
  const load = performance.now() - loadStart;
  const results = [];
  for (const size of sizes) {
    const data = new Float32Array(3 * size * size);
    for (let i = 0; i < data.length; i += 1) data[i] = ((i * 37) % 255) / 255;
    const tensor = new ort.Tensor('float32', data, [1, 3, size, size]);
    // warm-up
    await session.run({ [session.inputNames[0]]: tensor });
    const start = performance.now();
    const out = await session.run({ [session.inputNames[0]]: tensor });
    const ms = performance.now() - start;
    results.push({
      size,
      ms: Math.round(ms),
      usPerPixel: Math.round((ms * 1000) / (size * size)),
      dims: out[session.outputNames[0]].dims
    });
  }
  self.postMessage({ ok: true, load: Math.round(load), results });
} catch (error) {
  self.postMessage({ ok: false, error: String((error && error.stack) || error) });
}
