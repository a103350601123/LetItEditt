# How much can you actually compress a JPG?

**Status:** draft — synthetic benchmark, ready for review
**Last updated:** 2026-12-04
**Data:** `docs/seo/data/image-compression-results.csv`
**Summary:** `docs/seo/data/image-compression-summary.json`

> **Publishing note:** the current numbers come from 20 *synthetic* test images,
> not camera photos. That is honest and reproducible, but it is not the same as
> a real-photo study. Either label the published post as a synthetic benchmark,
> or replace the fixtures with 20 licensed photos and rerun
> `npm run benchmark:images` before publishing. Do not describe these as
> "photos we took".

---

## Title options

1. `How much can you really compress a JPG? We measured 10 quality levels`
2. `JPEG quality vs file size: the real numbers, not the marketing`
3. `What actually happens when you drag the JPEG quality slider`

## Meta description (154 characters)

```
JPEG quality vs file size, measured on 20 test images at 10 quality levels in Chrome. See the real savings, the exceptions, and when to resize instead.
```

---

## The short answer

On this benchmark, moving from JPEG quality **0.92 to 0.78** cut the median file
size by **54.4%**. Moving to the tool's **Maximum** preset (0.55) cut it by
**78.5%**. But the range is wide — **14.6% to 64.3%** at 0.78 — because content
matters more than the slider.

| Setting | Median reduction | Range | Median output |
| --- | --- | --- | --- |
| High (0.90) | 10.9% | 3.1–16.5% | 757 KB |
| — (0.80) | 50.1% | 13.6–60.9% | 354 KB |
| **Balanced (0.78)** | **54.4%** | **14.6–64.3%** | **324 KB** |
| — (0.70) | 67.1% | 18.4–75.4% | 227 KB |
| — (0.60) | 75.7% | 21.7–83.9% | 150 KB |
| **Maximum (0.55)** | **78.5%** | **22.6–86.4%** | **124 KB** |
| — (0.50) | 80.7% | 23.7–88.4% | 106 KB |
| — (0.40) | 85.6% | 25.7–92.6% | 93 KB |
| — (0.30) | 90.4% | 28.4–95.3% | 54 KB |
| — (0.20) | 95.0% | 31.2–96.8% | 33 KB |

Baseline: JPEG quality 0.92 at 2400×1600. Outputs are medians across 20 images.

---

## Why quality 0.90 is a trap

The first step from 0.92 to 0.90 saves only about **11%**. It feels safe, but it
barely moves the file. If you are trying to hit a 100 KB or 200 KB form limit,
0.90 will usually not get you there, and you will have paid a quality cost for
almost nothing.

The big drop happens between 0.90 and 0.78: **11% → 54%**. That is the useful
part of the curve.

## Why "just lower the quality" is incomplete

Look at the same Balanced preset by image type:

| Image type | Median reduction at 0.78 |
| --- | --- |
| Landscape (gradients, foliage, noise) | 64.1% |
| Portrait (soft gradients, hair, noise) | 62.2% |
| Night scene (dark, windows, glow) | 54.4% |
| Screenshot (flat UI, text) | 28.7% |
| Logo (flat shapes, few colours) | 15.4% |

A flat logo is already efficient. A detailed photo has far more redundancy to
remove. The same slider position produces very different results.

That is why the honest advice is: **measure the actual output, then decide**.
The compressor shows the real before and after size for this reason.

## What about WebP and PNG?

- **WebP at 0.80:** median **68% smaller** than the JPEG 0.92 baseline, and
  smaller than JPEG at 0.78. If the destination accepts WebP, it is usually the
  better trade.
- **PNG (lossless):** median **138.6% larger** than the baseline. PNG is for
  transparency and exact pixels, not for shrinking a photo.

## When the numbers stop being useful

Be sceptical of any compression table that does not state its conditions:

1. **The source matters.** A phone JPEG may already be encoded at 0.80, so
   "compress to 0.78" saves far less than it does from a 0.92 export.
2. **The encoder matters.** Chrome, Safari and Firefox can produce different
   sizes at the same quality value.
3. **No perceptual score here.** This benchmark measures bytes, not whether the
   result looks good. A follow-up should add SSIM or a visual crop grid.
4. **Synthetic images are not photos.** These fixtures are designed to be
   reproducible, not to represent a wedding album. Real photos usually sit
   somewhere between the portrait and landscape rows — and vary more.

## The practical rules

1. **Start at Balanced (0.78).** It is the best size-to-quality default for most
   photos.
2. **If it is still too large, resize before you drop quality further.** Going
   from 2400 px to 1600 px often saves more than 0.78 → 0.55, with fewer
   artifacts.
3. **Use 0.60–0.55 for forms and chat.** Check faces and small text at 100%.
4. **Do not go below 0.40 for anything with text or faces** unless the
   destination is a thumbnail.
5. **Try WebP before JPEG** when the destination supports it.
6. **Never use PNG to make a photo smaller.** Use it for transparency.

## How to reproduce this

```bash
npm run benchmark:images
```

The script:

1. Draws 20 deterministic 2400×1600 images across five categories.
2. Encodes a JPEG 0.92 baseline and ten quality levels with Chrome's canvas
   encoder — the same path the compressor uses.
3. Also encodes WebP 0.80 and PNG.
4. Writes the raw rows and a summary.

Files:

- `scripts/image-compression-benchmark.js`
- `docs/seo/data/image-compression-results.csv`
- `docs/seo/data/image-compression-summary.json`

To make it a public photo study, replace the generated fixtures with 20 licensed
photographs, keep the same dimensions and method, and rerun. Update the
publishing note at the top.

## Citation block

Use this when pitching a roundup or answering a question:

> In a reproducible Chrome benchmark of 20 2400×1600 test images, JPEG quality
> 0.78 produced a median 54% smaller file than a quality 0.92 baseline, with a
> range of 14.6–64.3% depending on image content. WebP at 0.80 produced a median
> 68% reduction. PNG was larger than the JPEG baseline.

## Before publishing

- [ ] Decide: label as synthetic, or replace with licensed photos.
- [ ] Add a visual crop grid at 0.9 / 0.78 / 0.55 / 0.3.
- [ ] Add SSIM or a human quality note.
- [ ] Publish at `/blog/` with Article + Dataset schema.
- [ ] Link it from the 100 KB and 200 KB guides.
- [ ] Add it to the roundup pitch list as the citable asset.
- [ ] Request indexing in Search Console after deploy.
