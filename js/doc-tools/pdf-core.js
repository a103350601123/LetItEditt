/* Pure logic for the LetitEdit PDF toolkit.
 * No DOM, no libraries: unit-tested in Node, shared by every PDF tool page.
 * Page numbers in user input are 1-based; returned page indexes are 0-based. */

export const PDF_LIMITS = {
  maxFileBytes: 100 * 1024 * 1024,
  maxTotalBytes: 200 * 1024 * 1024,
  maxMergeFiles: 50,
  maxPages: 500,
  maxRenderPages: 200,
  maxImages: 100,
  maxImageBytes: 50 * 1024 * 1024
};

/* Parse "1-3, 5, 8-" style input into ordered, de-duplicated 0-based indexes.
 * Returns { pages, errors } — errors are human-readable strings; pages is
 * only trustworthy when errors is empty. */
export function parsePageRanges(input, totalPages) {
  const errors = [];
  const pages = [];
  const seen = new Set();
  const text = String(input ?? '').trim();
  if (!text) return { pages, errors: ['Enter at least one page or range, for example 1-3, 5.'] };
  if (!Number.isInteger(totalPages) || totalPages < 1) {
    return { pages, errors: ['Open a PDF first so its page count is known.'] };
  }
  for (const rawPart of text.split(',')) {
    const part = rawPart.trim();
    if (!part) { errors.push('There is an empty entry between commas.'); continue; }
    const match = part.match(/^(\d+)?\s*-\s*(\d+)?$/) || part.match(/^(\d+)$/);
    if (!match) { errors.push(`"${part}" is not a page or range like 2 or 2-5.`); continue; }
    let start;
    let end;
    if (part.includes('-')) {
      start = match[1] ? Number(match[1]) : 1;
      end = match[2] ? Number(match[2]) : totalPages;
    } else {
      start = end = Number(match[1]);
    }
    if (start < 1 || end < 1) { errors.push(`"${part}" uses page 0 — pages start at 1.`); continue; }
    if (start > totalPages || end > totalPages) {
      errors.push(`"${part}" is outside this PDF, which has ${totalPages} page${totalPages === 1 ? '' : 's'}.`);
      continue;
    }
    if (end < start) { errors.push(`"${part}" ends before it starts.`); continue; }
    for (let page = start; page <= end; page += 1) {
      const index = page - 1;
      if (!seen.has(index)) { seen.add(index); pages.push(index); }
    }
  }
  return { pages, errors };
}

/* Split input into one group per comma entry, for "each range as its own
 * file" mode. Returns { groups: number[][], errors }. */
export function parseRangeGroups(input, totalPages) {
  const groups = [];
  const errors = [];
  const text = String(input ?? '').trim();
  if (!text) return { groups, errors: ['Enter at least one page or range, for example 1-3, 5.'] };
  for (const part of text.split(',')) {
    const parsed = parsePageRanges(part, totalPages);
    if (parsed.errors.length) errors.push(...parsed.errors);
    else if (parsed.pages.length) groups.push(parsed.pages);
  }
  return { groups, errors };
}

export function moveItem(list, from, to) {
  const next = list.slice();
  if (from < 0 || from >= next.length || to < 0 || to >= next.length || from === to) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function normalizeRotation(degrees) {
  const value = Math.round(Number(degrees) || 0) % 360;
  return value < 0 ? value + 360 : value;
}

export const PAGE_SIZES_PT = {
  a4: { width: 595.28, height: 841.89, label: 'A4' },
  letter: { width: 612, height: 792, label: 'US Letter' }
};

/* Page box for one image. orientation: 'auto' | 'portrait' | 'landscape'.
 * 'fit' sizes the page to the image at 96 dpi (px * 0.75 = pt), capped so a
 * huge photo does not create an unprintable page. */
export function pageSizeFor(sizeKey, orientation, imageWidthPx, imageHeightPx) {
  if (sizeKey === 'fit') {
    const scale = Math.min(1, 2000 / Math.max(imageWidthPx, imageHeightPx));
    return {
      width: Math.max(72, imageWidthPx * 0.75 * scale),
      height: Math.max(72, imageHeightPx * 0.75 * scale)
    };
  }
  const base = PAGE_SIZES_PT[sizeKey] || PAGE_SIZES_PT.a4;
  const landscape = orientation === 'landscape' ||
    (orientation === 'auto' && imageWidthPx > imageHeightPx);
  return landscape
    ? { width: base.height, height: base.width }
    : { width: base.width, height: base.height };
}

/* Rectangle that fits an image inside a page with a margin, centred,
 * preserving aspect ratio. Coordinates are PDF points, origin bottom-left. */
export function fitRect(imageWidthPx, imageHeightPx, pageWidthPt, pageHeightPt, marginPt = 0) {
  const availW = Math.max(1, pageWidthPt - marginPt * 2);
  const availH = Math.max(1, pageHeightPt - marginPt * 2);
  const scale = Math.min(availW / imageWidthPx, availH / imageHeightPx);
  const width = imageWidthPx * scale;
  const height = imageHeightPx * scale;
  return {
    x: (pageWidthPt - width) / 2,
    y: (pageHeightPt - height) / 2,
    width,
    height
  };
}

/* 1 KB = 1,000 bytes, matching the image compressor, so a result also fits
 * limits counted in 1,024-byte KB. */
export function targetBytesFromKb(kb) {
  const value = Number(kb);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 1000);
}

/* Decide the compression tier honestly:
 * - 'already'  file is already at/under target
 * - 'optimize' try lossless-ish re-save first (keeps text)
 * - 'raster'   target is far below current size; rasterizing will be needed
 * The caller still tries optimize first in auto mode and only rasterizes if
 * the optimized file is over target. */
export function compressionPlan(currentBytes, targetBytes) {
  if (!targetBytes) return { tier: 'optimize', ratio: null };
  const ratio = targetBytes / currentBytes;
  if (currentBytes <= targetBytes) return { tier: 'already', ratio };
  if (ratio >= 0.55) return { tier: 'optimize', ratio };
  return { tier: 'raster', ratio };
}

/* Starting raster settings for a per-page byte budget. The caller binary-
 * searches JPEG quality per page and drops DPI if still over target. */
export function rasterSettingsForBudget(bytesPerPage) {
  if (bytesPerPage >= 300000) return { dpi: 200, quality: 0.85 };
  if (bytesPerPage >= 150000) return { dpi: 150, quality: 0.8 };
  if (bytesPerPage >= 80000) return { dpi: 120, quality: 0.75 };
  if (bytesPerPage >= 40000) return { dpi: 100, quality: 0.7 };
  if (bytesPerPage >= 20000) return { dpi: 80, quality: 0.62 };
  return { dpi: 60, quality: 0.55 };
}

export function validatePdfFile(file, limits = PDF_LIMITS) {
  if (!file) return 'Choose a PDF file first.';
  const name = String(file.name || '');
  if (!/\.pdf$/i.test(name) && file.type && file.type !== 'application/pdf') {
    return `"${name}" does not look like a PDF file.`;
  }
  if (file.size === 0) return `"${name}" is empty (0 bytes).`;
  if (file.size > limits.maxFileBytes) {
    return `"${name}" is larger than the 100 MB per-file limit for browser processing. Split it in a desktop PDF reader first.`;
  }
  return null;
}

export function validateImageFile(file, limits = PDF_LIMITS) {
  if (!file) return 'Choose an image first.';
  const name = String(file.name || '');
  if (!/\.(jpe?g|png|webp)$/i.test(name) &&
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return `"${name}" is not a JPG, PNG or WebP image.`;
  }
  if (file.size === 0) return `"${name}" is empty (0 bytes).`;
  if (file.size > limits.maxImageBytes) {
    return `"${name}" is larger than the 50 MB per-image limit.`;
  }
  return null;
}

/* Friendly message for pdf-lib / PDF.js load failures. Never suggests a
 * password bypass: encrypted files must be unlocked by their owner first. */
export function pdfLoadErrorMessage(error, fileName = 'This PDF') {
  const message = String(error?.message || error || '');
  if (/encrypt|password/i.test(message) || error?.name === 'PasswordException') {
    return `${fileName} is password-protected or encrypted. Unlock it in a PDF reader with its password first, then open the unlocked copy here. This tool cannot remove passwords.`;
  }
  if (/invalid|corrupt|parse|header|xref|trailer|no pdf|missing/i.test(message)) {
    return `${fileName} could not be read — it may be corrupt or not a real PDF. Try opening it in a PDF reader and saving a fresh copy.`;
  }
  return `${fileName} could not be opened. ${message ? `(${message})` : ''}`.trim();
}
