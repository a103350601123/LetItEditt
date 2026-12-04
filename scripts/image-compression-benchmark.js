'use strict';

/* Image-compression benchmark.
 *
 * Generates a fixed set of synthetic benchmark images, encodes them with the
 * same Chrome canvas JPEG encoder the Image Size Compressor uses, and records
 * the real output sizes at each quality level.
 *
 * This is a reproducible method, not a claim about every photo. Synthetic
 * images are used so the test can be rerun by anyone without shipping
 * copyrighted photographs. Swap in real photos and rerun for a public dataset.
 *
 *   node scripts/image-compression-benchmark.js
 *
 * Outputs:
 *   docs/seo/data/image-compression-results.csv
 *   docs/seo/data/image-compression-summary.json
 */

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs', 'seo', 'data');
const WIDTH = 2400;
const HEIGHT = 1600;
const BASELINE_QUALITY = 0.92;
const JPEG_QUALITIES = [0.9, 0.8, 0.78, 0.7, 0.6, 0.55, 0.5, 0.4, 0.3, 0.2];
const CATEGORIES = ['portrait', 'landscape', 'night', 'screenshot', 'logo'];
const VARIANTS = 4;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round(value, digits) {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.goto('about:blank');

  const rows = [];

  for (const category of CATEGORIES) {
    for (let variant = 1; variant <= VARIANTS; variant += 1) {
      const seed = CATEGORIES.indexOf(category) * 1000 + variant * 37;
      const result = await page.evaluate(
        async ({ category, variant, seed, width, height, baseline, qualities }) => {
          const W = width;
          const H = height;

          function rng(initial) {
            let seedValue = initial;
            return function next() {
              seedValue |= 0;
              seedValue = (seedValue + 0x6d2b79f5) | 0;
              let t = Math.imul(seedValue ^ (seedValue >>> 15), 1 | seedValue);
              t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
              return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
          }

          const random = rng(seed);
          const canvas = document.createElement('canvas');
          canvas.width = W;
          canvas.height = H;
          const ctx = canvas.getContext('2d');

          function noisePattern(alpha, size) {
            const tile = document.createElement('canvas');
            tile.width = size;
            tile.height = size;
            const tileCtx = tile.getContext('2d');
            const imageData = tileCtx.createImageData(size, size);
            for (let i = 0; i < imageData.data.length; i += 4) {
              const value = Math.floor(random() * 255);
              imageData.data[i] = value;
              imageData.data[i + 1] = value;
              imageData.data[i + 2] = value;
              imageData.data[i + 3] = 255;
            }
            tileCtx.putImageData(imageData, 0, 0);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = ctx.createPattern(tile, 'repeat');
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
          }

          if (category === 'portrait') {
            const bg = ctx.createLinearGradient(0, 0, W, H);
            bg.addColorStop(0, '#d7c7b8');
            bg.addColorStop(0.5, '#b49b86');
            bg.addColorStop(1, '#6e5546');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = 'rgba(52, 36, 28, 0.45)';
            ctx.beginPath();
            ctx.ellipse(W * 0.5, H * 1.02, W * 0.34, H * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();

            const cx = W * (0.46 + variant * 0.02);
            const cy = H * 0.48;
            const face = ctx.createRadialGradient(cx - 80, cy - 120, 40, cx, cy, W * 0.2);
            face.addColorStop(0, '#f0c9a8');
            face.addColorStop(0.6, '#d9a47f');
            face.addColorStop(1, '#9c6b4e');
            ctx.fillStyle = face;
            ctx.beginPath();
            ctx.ellipse(cx, cy, W * 0.145, H * 0.24, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(45, 30, 24, 0.85)';
            ctx.beginPath();
            ctx.ellipse(cx, cy - H * 0.19, W * 0.15, H * 0.1, 0, Math.PI, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#2b2018';
            ctx.beginPath();
            ctx.ellipse(cx - W * 0.055, cy - H * 0.02, W * 0.017, H * 0.012, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + W * 0.055, cy - H * 0.02, W * 0.017, H * 0.012, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(120, 70, 55, 0.7)';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(cx, cy + H * 0.08, W * 0.045, 0.2, Math.PI - 0.2);
            ctx.stroke();

            for (let i = 0; i < 180; i += 1) {
              ctx.strokeStyle = 'rgba(40, 26, 20, 0.18)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              const x = cx + (random() - 0.5) * W * 0.3;
              const y = cy - H * 0.24 + random() * H * 0.1;
              ctx.moveTo(x, y);
              ctx.quadraticCurveTo(x + 10, y + 60, x + (random() - 0.5) * 60, y + 120);
              ctx.stroke();
            }

            noisePattern(0.07, 128);
          }

          if (category === 'landscape') {
            const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
            sky.addColorStop(0, '#1b4f8a');
            sky.addColorStop(0.45, '#7db4d8');
            sky.addColorStop(1, '#f2c98a');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            const sun = ctx.createRadialGradient(W * 0.72, H * 0.3, 20, W * 0.72, H * 0.3, W * 0.2);
            sun.addColorStop(0, 'rgba(255, 246, 200, 0.95)');
            sun.addColorStop(0.4, 'rgba(255, 220, 140, 0.45)');
            sun.addColorStop(1, 'rgba(255, 220, 140, 0)');
            ctx.fillStyle = sun;
            ctx.fillRect(0, 0, W, H);

            const layers = [
              { y: H * 0.62, color: '#4c6b6a', jag: 0.09 },
              { y: H * 0.72, color: '#35504f', jag: 0.12 },
              { y: H * 0.84, color: '#233b3a', jag: 0.16 }
            ];
            for (const layer of layers) {
              ctx.fillStyle = layer.color;
              ctx.beginPath();
              ctx.moveTo(0, H);
              ctx.lineTo(0, layer.y);
              const steps = 12;
              for (let i = 0; i <= steps; i += 1) {
                const x = (W / steps) * i;
                const y = layer.y + (random() - 0.5) * H * layer.jag;
                ctx.lineTo(x, y);
              }
              ctx.lineTo(W, H);
              ctx.closePath();
              ctx.fill();
            }

            for (let i = 0; i < 500; i += 1) {
              ctx.strokeStyle = 'rgba(20, 45, 30, ' + (0.1 + random() * 0.25) + ')';
              ctx.lineWidth = 1 + random() * 2;
              const x = random() * W;
              const y = H * 0.86 + random() * H * 0.14;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + (random() - 0.5) * 8, y - 20 - random() * 60);
              ctx.stroke();
            }

            noisePattern(0.06, 128);
          }

          if (category === 'night') {
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#050814');
            sky.addColorStop(0.55, '#0d1830');
            sky.addColorStop(1, '#1a2438');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            const glow = ctx.createRadialGradient(W * 0.7, H * 0.4, 10, W * 0.7, H * 0.4, W * 0.22);
            glow.addColorStop(0, 'rgba(255, 190, 90, 0.8)');
            glow.addColorStop(0.35, 'rgba(255, 150, 60, 0.2)');
            glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, W, H);

            const buildings = 9;
            for (let i = 0; i < buildings; i += 1) {
              const bw = W / buildings;
              const bx = i * bw;
              const bh = H * (0.25 + random() * 0.35);
              ctx.fillStyle = 'rgba(6, 10, 18, 0.95)';
              ctx.fillRect(bx, H - bh, bw - 6, bh);
              ctx.fillStyle = 'rgba(255, 210, 120, ' + (0.25 + random() * 0.5) + ')';
              for (let wy = H - bh + 24; wy < H - 30; wy += 42) {
                for (let wx = bx + 16; wx < bx + bw - 24; wx += 34) {
                  if (random() > 0.45) ctx.fillRect(wx, wy, 12, 18);
                }
              }
            }

            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(0, H * 0.9, W, H * 0.1);
            noisePattern(0.1, 128);
          }

          if (category === 'screenshot') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = '#f1f5f9';
            ctx.fillRect(0, 0, W, 90);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(0, 90, 320, H - 90);

            const dots = ['#ef4444', '#f59e0b', '#22c55e'];
            dots.forEach((color, index) => {
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(40 + index * 36, 45, 11, 0, Math.PI * 2);
              ctx.fill();
            });

            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 42px Arial';
            ctx.fillText('Project settings', 380, 150);

            ctx.font = '26px Arial';
            for (let i = 0; i < 34; i += 1) {
              ctx.fillStyle = i % 7 === 0 ? '#2563eb' : '#475569';
              const y = 210 + i * 38;
              const w = 180 + random() * 620;
              ctx.fillRect(380, y, w, 12);
              if (i % 5 === 0) {
                ctx.fillStyle = '#94a3b8';
                ctx.fillRect(380, y + 18, 90 + random() * 160, 8);
              }
            }

            ctx.fillStyle = '#2563eb';
            ctx.fillRect(W - 360, 120, 240, 64);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 26px Arial';
            ctx.fillText('Save changes', W - 330, 161);

            ctx.fillStyle = '#0f172a';
            ctx.font = '22px monospace';
            for (let i = 0; i < 12; i += 1) {
              ctx.fillStyle = i % 3 === 0 ? '#16a34a' : '#334155';
              ctx.fillText('const result = await process(file, { quality: 0.' + (90 - i) + ' });', 380, H - 520 + i * 30);
            }
          }

          if (category === 'logo') {
            const palettes = [
              ['#0f172a', '#2563eb', '#ffffff'],
              ['#ffffff', '#111827', '#f59e0b'],
              ['#eff6ff', '#1d4ed8', '#0f172a'],
              ['#064e3b', '#34d399', '#ecfdf5']
            ];
            const palette = palettes[(variant - 1) % palettes.length];
            ctx.fillStyle = palette[0];
            ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = palette[1];
            ctx.beginPath();
            ctx.arc(W * 0.32, H * 0.5, 220, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = palette[2];
            ctx.beginPath();
            ctx.moveTo(W * 0.32 - 90, H * 0.5 - 110);
            ctx.lineTo(W * 0.32 + 110, H * 0.5);
            ctx.lineTo(W * 0.32 - 90, H * 0.5 + 110);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = palette[2];
            ctx.font = 'bold 180px Arial';
            ctx.fillText('LETIT', W * 0.47, H * 0.56);

            ctx.fillStyle = palette[1];
            ctx.fillRect(W * 0.47, H * 0.62, 620, 16);
          }

          async function encode(type, quality) {
            return new Promise((resolve) => {
              canvas.toBlob((blob) => resolve(blob ? blob.size : -1), type, quality);
            });
          }

          const sizes = [];
          const baselineBytes = await encode('image/jpeg', baseline);
          for (const quality of qualities) {
            sizes.push({ format: 'jpeg', quality, bytes: await encode('image/jpeg', quality) });
          }
          const webp = await encode('image/webp', 0.8);
          if (webp > 0) sizes.push({ format: 'webp', quality: 0.8, bytes: webp });
          const png = await encode('image/png', undefined);
          if (png > 0) sizes.push({ format: 'png', quality: null, bytes: png });

          return { category, variant, width: W, height: H, baselineBytes, sizes };
        },
        {
          category,
          variant,
          seed,
          width: WIDTH,
          height: HEIGHT,
          baseline: BASELINE_QUALITY,
          qualities: JPEG_QUALITIES
        }
      );

      for (const entry of result.sizes) {
        rows.push({
          image: `${category}-${variant}`,
          category,
          width: result.width,
          height: result.height,
          baselineBytes: result.baselineBytes,
          format: entry.format,
          quality: entry.quality,
          bytes: entry.bytes,
          reductionPercent: round((1 - entry.bytes / result.baselineBytes) * 100, 2)
        });
      }

      process.stdout.write(`  ${category}-${variant}: baseline ${result.baselineBytes} bytes\n`);
    }
  }

  await browser.close();

  const header = [
    'image',
    'category',
    'width',
    'height',
    'baseline_bytes',
    'format',
    'quality',
    'bytes',
    'reduction_percent'
  ];
  const csv = [header.join(',')]
    .concat(
      rows.map((row) =>
        [
          row.image,
          row.category,
          row.width,
          row.height,
          row.baselineBytes,
          row.format,
          row.quality == null ? '' : row.quality,
          row.bytes,
          row.reductionPercent
        ].join(',')
      )
    )
    .join('\n');

  fs.writeFileSync(path.join(OUT_DIR, 'image-compression-results.csv'), csv + '\n', 'utf8');

  const summary = {
    generated: new Date().toLocaleDateString('en-CA'),
    method: {
      width: WIDTH,
      height: HEIGHT,
      images: CATEGORIES.length * VARIANTS,
      categories: CATEGORIES,
      baseline: 'JPEG quality 0.92',
      encoder: 'Chrome canvas toBlob',
      note:
        'Synthetic benchmark images. Not photographs. Real camera photos usually vary more and are often larger at the same quality.'
    },
    byQuality: {},
    byCategory: {}
  };

  for (const quality of JPEG_QUALITIES) {
    const values = rows
      .filter((row) => row.format === 'jpeg' && row.quality === quality)
      .map((row) => row.reductionPercent);
    const sizes = rows
      .filter((row) => row.format === 'jpeg' && row.quality === quality)
      .map((row) => row.bytes);
    summary.byQuality[String(quality)] = {
      medianReductionPercent: round(median(values), 2),
      minReductionPercent: round(Math.min(...values), 2),
      maxReductionPercent: round(Math.max(...values), 2),
      medianBytes: Math.round(median(sizes))
    };
  }

  for (const category of CATEGORIES) {
    summary.byCategory[category] = {};
    for (const quality of JPEG_QUALITIES) {
      const values = rows
        .filter(
          (row) => row.category === category && row.format === 'jpeg' && row.quality === quality
        )
        .map((row) => row.reductionPercent);
      summary.byCategory[category][String(quality)] = round(median(values), 2);
    }
  }

  const webpRows = rows.filter((row) => row.format === 'webp');
  const pngRows = rows.filter((row) => row.format === 'png');
  summary.webp80 = {
    medianReductionPercent: round(median(webpRows.map((row) => row.reductionPercent)), 2),
    medianBytes: Math.round(median(webpRows.map((row) => row.bytes)))
  };
  summary.pngLossless = {
    medianReductionPercent: round(median(pngRows.map((row) => row.reductionPercent)), 2),
    medianBytes: Math.round(median(pngRows.map((row) => row.bytes)))
  };

  fs.writeFileSync(
    path.join(OUT_DIR, 'image-compression-summary.json'),
    JSON.stringify(summary, null, 2) + '\n',
    'utf8'
  );

  console.log('\nMedian JPEG reduction vs JPEG 0.92 baseline');
  for (const quality of JPEG_QUALITIES) {
    const entry = summary.byQuality[String(quality)];
    console.log(
      `  q=${quality.toFixed(2)}  ${entry.medianReductionPercent}%  (${entry.minReductionPercent}–${entry.maxReductionPercent}%)`
    );
  }
  console.log(`  WebP 0.80       ${summary.webp80.medianReductionPercent}%`);
  console.log(`  PNG lossless    ${summary.pngLossless.medianReductionPercent}%`);
  console.log('\nWrote docs/seo/data/image-compression-results.csv');
  console.log('Wrote docs/seo/data/image-compression-summary.json');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
