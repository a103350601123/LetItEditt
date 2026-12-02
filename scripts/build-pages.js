/* Build the static Cloudflare Pages output.
 *
 * Usage:
 *   npm run build
 *
 * The Background Remover uses Cloudflare Images only. The AI Image Upscaler
 * ships a same-origin model and ONNX Runtime Web WASM build under vendor/ai/,
 * both below the 25 MiB per-file cap. No model URL is injected at build time.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const LIMIT = 25 * 1024 * 1024;

const SKIP_TOP_LEVEL = new Set([
  '.git',
  '.github',
  '.wrangler',
  'dist',
  'docs',
  'functions',
  'node_modules',
  'playwright-report',
  'scripts',
  'test-results',
  'tests',
  'workers'
]);

const SKIP_FILES = new Set([
  '.env',
  '.gitignore',
  'package-lock.json',
  'package.json',
  'playwright.config.js',
  'vitest.config.js',
  'wrangler.toml',
  'wrangler.jsonc',
  'wrangler.json'
]);

/* Obsolete local inference assets from earlier experiments. The upscaler's
 * assets live under vendor/ai/ and are intentionally copied. Keep old paths
 * out of the Pages output even if a copy remains in the working tree. */
const SKIP_PATHS = new Set(['vendor/onnxruntime', 'vendor/background-removal']);

function fail(message) {
  console.error('\nCloudflare Pages build failed:\n' + message + '\n');
  process.exit(1);
}

function isSkipped(relativePath) {
  const normalized = relativePath.split(path.sep).join('/');
  const top = normalized.split('/')[0];
  if (SKIP_TOP_LEVEL.has(top)) return true;
  if (SKIP_FILES.has(normalized)) return true;
  if (SKIP_PATHS.has(normalized)) return true;
  if (/^\.env(\.|$)/.test(normalized)) return true;
  return false;
}

function copyTree(from, to, relative = '') {
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const rel = relative ? path.join(relative, entry.name) : entry.name;
    if (isSkipped(rel)) continue;
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(target, { recursive: true });
      copyTree(source, target, rel);
      continue;
    }
    if (!entry.isFile()) continue;
    const size = fs.statSync(source).size;
    if (size > LIMIT) {
      fail(
        rel +
          ' is ' +
          (size / 1024 / 1024).toFixed(2) +
          ' MiB, which exceeds the 25 MiB Cloudflare Pages file limit. ' +
          'Host large assets outside Pages.'
      );
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
}

function main() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  copyTree(ROOT, OUT);

  let files = 0;
  let bytes = 0;
  let largest = { path: '', size: 0 };
  const walk = (directory, relative = '') => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const rel = relative ? path.join(relative, entry.name) : entry.name;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(full, rel);
        continue;
      }
      if (!entry.isFile()) continue;
      const size = fs.statSync(full).size;
      files += 1;
      bytes += size;
      if (size > largest.size) largest = { path: rel, size };
      if (size > LIMIT) {
        fail(rel + ' is ' + (size / 1024 / 1024).toFixed(2) + ' MiB, over the 25 MiB limit.');
      }
    }
  };
  walk(OUT);

  for (const stale of ['vendor/onnxruntime', 'vendor/background-removal']) {
    if (fs.existsSync(path.join(OUT, stale))) {
      fail(stale + ' is an obsolete inference path and should not be copied into dist.');
    }
  }

  console.log('Cloudflare Pages output: ' + OUT);
  console.log('Files: ' + files + ' (' + (bytes / 1024 / 1024).toFixed(2) + ' MiB total)');
  console.log(
    'Largest file: ' +
      largest.path.split(path.sep).join('/') +
      ' (' +
      (largest.size / 1024 / 1024).toFixed(2) +
      ' MiB)'
  );
}

main();
