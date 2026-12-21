/* Pure logic for the LetitEdit creative toolkit (Redesign Batch C).
 * No DOM, no libraries: unit-tested in Node, shared by the image,
 * video/audio and social tool pages. Original implementation. */

export const CREATIVE_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxPixels: 60 * 1000 * 1000,
  maxDimension: 12000,
  maxBatch: 30
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, Number(v) || min));
const clampInt = (v, min, max) => Math.round(clamp(v, min, max));

/* ---------------- collage / merger layout ---------------- */

/* Grid layouts for 2-9 photos. Returns cell rectangles in a
 * width x height canvas with `gap` px between/around cells. */
export function collageLayout(count, width, height, gap = 12, layout = 'auto') {
  const n = clampInt(count, 1, 9);
  const W = Math.max(50, Math.round(width) || 1200);
  const H = Math.max(50, Math.round(height) || 1200);
  const g = clampInt(gap, 0, 80);
  let cols;
  if (layout === 'row') cols = n;
  else if (layout === 'column') cols = 1;
  else if (n <= 2) cols = n;
  else if (n <= 4) cols = 2;
  else if (n <= 6) cols = 3;
  else cols = 3;
  const rows = Math.ceil(n / cols);
  const cellW = (W - g * (cols + 1)) / cols;
  const cellH = (H - g * (rows + 1)) / rows;
  const cells = [];
  for (let i = 0; i < n; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    /* Last row with fewer cells stretches to full width. */
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const w = inRow < cols ? (W - g * (inRow + 1)) / inRow : cellW;
    const x = g + col * (w + g);
    cells.push({
      x: Math.round(x),
      y: Math.round(g + row * (cellH + g)),
      width: Math.round(w),
      height: Math.round(cellH)
    });
  }
  return cells;
}

/* Source crop rectangle to cover a target box (centre crop). */
export function coverCrop(srcW, srcH, dstW, dstH) {
  if (!(srcW > 0) || !(srcH > 0) || !(dstW > 0) || !(dstH > 0)) return null;
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const w = dstW / scale;
  const h = dstH / scale;
  return { x: (srcW - w) / 2, y: (srcH - h) / 2, width: w, height: h };
}

/* Photo merger output size for horizontal / vertical / grid joins. */
export function mergerSize(sizes, mode = 'horizontal', gap = 0) {
  const list = (sizes || []).filter((s) => s && s.width > 0 && s.height > 0).slice(0, 6);
  if (!list.length) return null;
  const g = clampInt(gap, 0, 100);
  if (mode === 'vertical') {
    const w = Math.max(...list.map((s) => s.width));
    const h = list.reduce((sum, s) => sum + Math.round(s.height * w / s.width), 0) + g * (list.length - 1);
    return { width: w, height: h };
  }
  if (mode === 'grid') {
    const cell = Math.max(...list.map((s) => Math.max(s.width, s.height)));
    const cols = list.length <= 2 ? list.length : list.length <= 4 ? 2 : 3;
    const rows = Math.ceil(list.length / cols);
    return { width: cols * cell + g * (cols - 1), height: rows * cell + g * (rows - 1), cell, cols, rows };
  }
  const h = Math.max(...list.map((s) => s.height));
  const w = list.reduce((sum, s) => sum + Math.round(s.width * h / s.height), 0) + g * (list.length - 1);
  return { width: w, height: h };
}

/* ---------------- colour ---------------- */

export function rgbToHex(r, g, b) {
  const part = (v) => clampInt(v, 0, 255).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/* Extract a palette from RGBA pixel data by quantising to 4-bit
 * channels and counting. Returns up to `count` {hex,r,g,b,share}. */
export function extractPalette(data, count = 8) {
  const buckets = new Map();
  let total = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    bucket.r += data[i]; bucket.g += data[i + 1]; bucket.b += data[i + 2]; bucket.n += 1;
    buckets.set(key, bucket);
    total += 1;
  }
  if (!total) return [];
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, clampInt(count, 1, 16))
    .map((bucket) => {
      const r = Math.round(bucket.r / bucket.n);
      const g = Math.round(bucket.g / bucket.n);
      const b = Math.round(bucket.b / bucket.n);
      return { r, g, b, hex: rgbToHex(r, g, b), share: Math.round(bucket.n / total * 1000) / 10 };
    });
}

/* ---------------- filters (pixel math) ---------------- */

export function applyFilterToPixels(data, filter) {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i + 3 < out.length; i += 4) {
    const r = out[i]; const g = out[i + 1]; const b = out[i + 2];
    if (filter === 'grayscale') {
      const y = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
      out[i] = y; out[i + 1] = y; out[i + 2] = y;
    } else if (filter === 'sepia') {
      out[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
      out[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
      out[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
    } else if (filter === 'invert') {
      out[i] = 255 - r; out[i + 1] = 255 - g; out[i + 2] = 255 - b;
    }
  }
  return out;
}

/* ---------------- ASCII art ---------------- */

export const ASCII_CHARSETS = {
  standard: '@%#*+=-:. ',
  blocks: '█▓▒░ ',
  simple: '#*+-. '
};

/* luminance: array/typed array of 0-255 values, row-major width x height. */
export function asciiFromLuminance(luminance, width, height, options = {}) {
  const charset = ASCII_CHARSETS[options.charset] || ASCII_CHARSETS.standard;
  const invert = Boolean(options.invert);
  const lines = [];
  for (let y = 0; y < height; y += 1) {
    let line = '';
    for (let x = 0; x < width; x += 1) {
      let v = clamp(luminance[y * width + x], 0, 255) / 255;
      if (invert) v = 1 - v;
      const idx = Math.min(charset.length - 1, Math.floor(v * charset.length));
      line += charset[idx];
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.join('\n');
}

/* ---------------- favicon ---------------- */

export const FAVICON_SIZES = [16, 32, 48, 64, 128, 180, 192, 512];

/* Build a minimal ICO container embedding PNG images.
 * entries: [{size, png:Uint8Array}] -> Uint8Array (.ico bytes). */
export function buildIco(entries) {
  const list = (entries || []).filter((e) => e && e.png && e.png.length).slice(0, 8);
  if (!list.length) return null;
  const headerSize = 6 + list.length * 16;
  const total = headerSize + list.reduce((sum, e) => sum + e.png.length, 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, list.length, true);
  let offset = headerSize;
  list.forEach((entry, i) => {
    const at = 6 + i * 16;
    out[at] = entry.size >= 256 ? 0 : entry.size;
    out[at + 1] = entry.size >= 256 ? 0 : entry.size;
    out[at + 2] = 0;
    out[at + 3] = 0;
    view.setUint16(at + 4, 1, true);
    view.setUint16(at + 6, 32, true);
    view.setUint32(at + 8, entry.png.length, true);
    view.setUint32(at + 12, offset, true);
    out.set(entry.png, offset);
    offset += entry.png.length;
  });
  return out;
}

/* ---------------- image metadata (EXIF basics) ---------------- */

/* Parse basic JPEG APP1/EXIF + PNG text chunk presence from bytes.
 * Honest subset: make/model/datetime/software/orientation/GPS presence,
 * dimensions from SOF, PNG tEXt/iTXt keys. Returns plain object. */
export function parseImageMetadata(bytes) {
  const result = { format: 'unknown', fields: {}, hasGps: false, textChunks: [] };
  if (!bytes || bytes.length < 8) return result;
  const u16be = (o) => (bytes[o] << 8) | bytes[o + 1];
  const u32be = (o) => ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
  const ascii = (o, n) => {
    let s = '';
    for (let i = 0; i < n && o + i < bytes.length; i += 1) {
      const c = bytes[o + i];
      if (c === 0) break;
      if (c >= 32 && c < 127) s += String.fromCharCode(c);
    }
    return s.trim();
  };

  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    result.format = 'JPEG';
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const length = u16be(offset + 2);
      if (length < 2) break;
      const seg = offset + 4;
      if ((marker >= 0xc0 && marker <= 0xc3) && seg + 5 <= bytes.length) {
        result.fields.Height = u16be(seg + 1);
        result.fields.Width = u16be(seg + 3);
      }
      if (marker === 0xe1 && ascii(seg, 4) === 'Exif') {
        parseExif(bytes, seg + 6, result);
      }
      if (marker === 0xe0 && ascii(seg, 4) === 'JFIF') result.fields.Format = 'JFIF';
      if (marker === 0xfe) result.fields.Comment = ascii(seg, Math.min(length - 2, 200));
      offset += 2 + length;
    }
    return result;
  }

  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    result.format = 'PNG';
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = u32be(offset);
      const type = ascii(offset + 4, 4);
      const dataAt = offset + 8;
      if (type === 'IHDR' && dataAt + 8 <= bytes.length) {
        result.fields.Width = u32be(dataAt);
        result.fields.Height = u32be(dataAt + 4);
      }
      if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
        result.textChunks.push(ascii(dataAt, Math.min(length, 80)).split('\0')[0]);
      }
      if (type === 'eXIf') parseExif(bytes, dataAt, result);
      if (type === 'IEND') break;
      offset = dataAt + length + 4;
    }
    return result;
  }

  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    result.format = 'WebP';
    if (ascii(12, 4) === 'VP8X' && bytes.length > 30) {
      result.fields.Width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      result.fields.Height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      result.hasGps = false;
    }
    return result;
  }
  return result;
}

function parseExif(bytes, tiff, result) {
  try {
    const little = bytes[tiff] === 0x49 && bytes[tiff + 1] === 0x49;
    const u16 = (o) => little ? bytes[o] | (bytes[o + 1] << 8) : (bytes[o] << 8) | bytes[o + 1];
    const u32 = (o) => little
      ? (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)) >>> 0
      : ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
    const typeSizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
    const names = {
      0x010f: 'Camera make', 0x0110: 'Camera model', 0x0112: 'Orientation',
      0x0131: 'Software', 0x0132: 'Date/time', 0x9003: 'Date taken',
      0x829a: 'Exposure', 0x829d: 'Aperture', 0x8827: 'ISO'
    };
    const readIfd = (ifdOffset, depth) => {
      if (depth > 3 || ifdOffset <= 0) return;
      const at = tiff + ifdOffset;
      if (at + 2 > bytes.length) return;
      const count = u16(at);
      for (let i = 0; i < count; i += 1) {
        const entry = at + 2 + i * 12;
        if (entry + 12 > bytes.length) return;
        const tag = u16(entry);
        const type = u16(entry + 2);
        const num = u32(entry + 4);
        const size = (typeSizes[type] || 1) * num;
        const valueAt = size <= 4 ? entry + 8 : tiff + u32(entry + 8);
        if (tag === 0x8825) { result.hasGps = true; continue; }
        if (tag === 0x8769) { readIfd(u32(entry + 8), depth + 1); continue; }
        const name = names[tag];
        if (!name || valueAt >= bytes.length) continue;
        if (type === 2) {
          let s = '';
          for (let k = 0; k < Math.min(num, 120) && valueAt + k < bytes.length; k += 1) {
            const c = bytes[valueAt + k];
            if (c === 0) break;
            if (c >= 32 && c < 127) s += String.fromCharCode(c);
          }
          if (s.trim()) result.fields[name] = s.trim();
        } else if (type === 3) {
          result.fields[name] = u16(valueAt);
        } else if (type === 4) {
          result.fields[name] = u32(valueAt);
        } else if (type === 5 && valueAt + 8 <= bytes.length) {
          const den = u32(valueAt + 4);
          if (den) result.fields[name] = Math.round(u32(valueAt) / den * 100) / 100;
        }
      }
    };
    readIfd(u32(tiff + 4), 0);
  } catch (err) {
    /* Malformed EXIF: report what we have, never throw. */
  }
}

/* ---------------- subtitles ---------------- */

export function formatSubtitleTime(seconds, format = 'srt') {
  const total = Math.max(0, Number(seconds) || 0);
  const ms = Math.round((total - Math.floor(total)) * 1000);
  const whole = Math.floor(total) + (ms === 1000 ? 1 : 0);
  const millis = ms === 1000 ? 0 : ms;
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const sep = format === 'vtt' ? '.' : ',';
  const pad = (v, n = 2) => String(v).padStart(n, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(millis, 3)}`;
}

export function parseSubtitleTime(text) {
  const match = String(text || '').trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/);
  if (!match) return null;
  const [, h, m, s, ms] = match;
  return (Number(h || 0) * 3600) + (Number(m) * 60) + Number(s) + Number(ms.padEnd(3, '0')) / 1000;
}

/* cues: [{start, end, text}] seconds. Returns SRT or VTT text. */
export function buildSubtitles(cues, format = 'srt') {
  const list = (cues || [])
    .filter((c) => c && String(c.text || '').trim())
    .map((c) => ({
      start: Math.max(0, Number(c.start) || 0),
      end: Math.max(Number(c.start) || 0, Number(c.end) || 0),
      text: String(c.text).trim()
    }))
    .sort((a, b) => a.start - b.start);
  const blocks = list.map((cue, i) => {
    const timing = `${formatSubtitleTime(cue.start, format)} --> ${formatSubtitleTime(Math.max(cue.end, cue.start + 0.1), format)}`;
    return format === 'vtt' ? `${timing}\n${cue.text}` : `${i + 1}\n${timing}\n${cue.text}`;
  });
  return (format === 'vtt' ? 'WEBVTT\n\n' : '') + blocks.join('\n\n') + (blocks.length ? '\n' : '');
}

export function parseSubtitles(text) {
  const cues = [];
  const blocks = String(text || '').replace(/\r/g, '').split(/\n\n+/);
  for (const block of blocks) {
    const lines = block.split('\n').filter((l) => l.trim() && l.trim() !== 'WEBVTT');
    const timingIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingIdx === -1) continue;
    const [startText, endText] = lines[timingIdx].split('-->').map((p) => p.trim().split(/\s+/)[0]);
    const start = parseSubtitleTime(startText);
    const end = parseSubtitleTime(endText);
    const body = lines.slice(timingIdx + 1).join('\n').trim();
    if (start !== null && end !== null && body) cues.push({ start, end, text: body });
  }
  return cues;
}

/* ---------------- YouTube ---------------- */

export function parseYouTubeId(input) {
  const text = String(input || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export const YOUTUBE_THUMB_SIZES = [
  { id: 'maxresdefault', label: 'Maximum (1280 × 720, if available)', width: 1280, height: 720 },
  { id: 'sddefault', label: 'SD (640 × 480)', width: 640, height: 480 },
  { id: 'hqdefault', label: 'HQ (480 × 360)', width: 480, height: 360 },
  { id: 'mqdefault', label: 'Medium (320 × 180)', width: 320, height: 180 },
  { id: 'default', label: 'Small (120 × 90)', width: 120, height: 90 }
];

export function youtubeThumbUrl(id, size = 'maxresdefault') {
  if (!/^[A-Za-z0-9_-]{11}$/.test(String(id || ''))) return null;
  const known = YOUTUBE_THUMB_SIZES.some((s) => s.id === size) ? size : 'hqdefault';
  return `https://i.ytimg.com/vi/${id}/${known}.jpg`;
}

/* ---------------- social text ---------------- */

const FONT_MAPS = (() => {
  const build = (upperStart, lowerStart, digitStart) => {
    const map = {};
    for (let i = 0; i < 26; i += 1) {
      if (upperStart) map[String.fromCharCode(65 + i)] = String.fromCodePoint(upperStart + i);
      if (lowerStart) map[String.fromCharCode(97 + i)] = String.fromCodePoint(lowerStart + i);
    }
    if (digitStart) {
      for (let i = 0; i < 10; i += 1) map[String(i)] = String.fromCodePoint(digitStart + i);
    }
    return map;
  };
  const circled = {};
  for (let i = 0; i < 26; i += 1) {
    circled[String.fromCharCode(65 + i)] = String.fromCodePoint(0x24b6 + i);
    circled[String.fromCharCode(97 + i)] = String.fromCodePoint(0x24d0 + i);
  }
  circled['0'] = '⓪';
  for (let i = 1; i < 10; i += 1) circled[String(i)] = String.fromCodePoint(0x2460 + i - 1);
  const fullwidth = {};
  for (let i = 0; i < 26; i += 1) {
    fullwidth[String.fromCharCode(65 + i)] = String.fromCodePoint(0xff21 + i);
    fullwidth[String.fromCharCode(97 + i)] = String.fromCodePoint(0xff41 + i);
  }
  for (let i = 0; i < 10; i += 1) fullwidth[String(i)] = String.fromCodePoint(0xff10 + i);
  fullwidth[' '] = '　';
  return [
    { id: 'bold', name: 'Bold', map: build(0x1d400, 0x1d41a, 0x1d7ce) },
    { id: 'italic', name: 'Italic', map: build(0x1d434, 0x1d44e, null) },
    { id: 'bold-italic', name: 'Bold Italic', map: build(0x1d468, 0x1d482, null) },
    { id: 'script', name: 'Script', map: build(0x1d49c, 0x1d4b6, null) },
    { id: 'fraktur', name: 'Fraktur', map: build(0x1d504, 0x1d51e, null) },
    { id: 'double', name: 'Double-struck', map: build(0x1d538, 0x1d552, 0x1d7d8) },
    { id: 'monospace', name: 'Monospace', map: build(0x1d670, 0x1d68a, 0x1d7f6) },
    { id: 'sans', name: 'Sans', map: build(0x1d5a0, 0x1d5ba, 0x1d7e2) },
    { id: 'sans-bold', name: 'Sans Bold', map: build(0x1d5d4, 0x1d5ee, 0x1d7ec) },
    { id: 'circled', name: 'Circled', map: circled },
    { id: 'fullwidth', name: 'Fullwidth', map: fullwidth },
    { id: 'small-caps', name: 'Small Caps', map: { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' } }
  ];
})();

export function fancyFonts(text) {
  const source = String(text || '');
  return FONT_MAPS.map((font) => ({
    id: font.id,
    name: font.name,
    text: [...source].map((ch) => font.map[ch] || font.map[ch.toLowerCase()] || ch).join('')
  }));
}

export function hashtagSets(keyword, options = {}) {
  const clean = String(keyword || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  if (!clean.length) return [];
  const joined = clean.join('');
  const camel = clean.map((w, i) => i === 0 ? w : w[0].toUpperCase() + w.slice(1)).join('');
  const topic = String(options.topic || 'general').toLowerCase();
  const suffixes = ['tips', 'daily', 'love', 'life', 'community', 'inspiration', 'goals', 'journey', 'vibes', 'world'];
  const topicTags = {
    fitness: ['fitnessmotivation', 'gymlife', 'workout', 'healthylifestyle', 'training'],
    food: ['foodie', 'instafood', 'yummy', 'homemade', 'foodlover'],
    travel: ['travelgram', 'wanderlust', 'explore', 'travelphotography', 'adventure'],
    business: ['smallbusiness', 'entrepreneur', 'marketing', 'success', 'startup'],
    photography: ['photography', 'photooftheday', 'instagood', 'picoftheday', 'nature'],
    general: ['instagood', 'photooftheday', 'love', 'happy', 'follow']
  };
  const core = [joined, camel, ...clean];
  const sets = [
    { name: 'Core', tags: [...new Set(core)] },
    { name: 'Reach', tags: [...new Set([joined, ...suffixes.map((s) => joined + s)])].slice(0, 10) },
    { name: 'Topic mix', tags: [...new Set([joined, ...(topicTags[topic] || topicTags.general), ...clean])].slice(0, 12) }
  ];
  return sets.map((set) => ({
    name: set.name,
    tags: set.tags.map((t) => `#${t}`),
    text: set.tags.map((t) => `#${t}`).join(' ')
  }));
}

/* Weighted X/Twitter character count approximation:
 * URLs count as 23, most CJK/emoji code points count double. */
export function twitterCount(text) {
  const source = String(text || '');
  const urlPattern = /https?:\/\/\S+/g;
  const urls = source.match(urlPattern) || [];
  const withoutUrls = source.replace(urlPattern, '');
  let count = urls.length * 23;
  for (const ch of withoutUrls) {
    const cp = ch.codePointAt(0);
    const wide = (cp >= 0x1100 && cp <= 0x11ff) || (cp >= 0x2e80 && cp <= 0xa4cf) ||
      (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xf900 && cp <= 0xfaff) ||
      (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) ||
      cp >= 0x1f300;
    count += wide ? 2 : 1;
  }
  return { count, remaining: 280 - count, urls: urls.length };
}

export function formatSocialPost(text, platform = 'instagram') {
  const source = String(text || '').replace(/\r/g, '');
  if (platform === 'instagram') {
    /* Preserve blank lines with an invisible separator Instagram keeps. */
    return source.split('\n').map((line) => line.trim() === '' ? '⠀' : line.trimEnd()).join('\n');
  }
  if (platform === 'linkedin') {
    return source.split(/\n{2,}/).map((p) => p.replace(/\n/g, ' ').trim()).filter(Boolean).join('\n\n');
  }
  return source.replace(/[ \t]+/g, ' ').trim();
}

const TITLE_TEMPLATES = [
  'How to {topic} (Step by Step)',
  '{topic}: Everything You Need to Know',
  'I Tried {topic} for 30 Days — Honest Results',
  '7 {topic} Mistakes Beginners Make',
  '{topic} Explained in 10 Minutes',
  'The Beginner Guide to {topic}',
  'Stop Doing {topic} Wrong',
  '{topic} vs the Alternatives: Which Wins?',
  '5 {topic} Tips Nobody Tells You',
  'From Zero to {topic}: Full Tutorial'
];

const CAPTION_TEMPLATES = [
  'POV: {topic} just changed everything ✨',
  'Nobody talks about this side of {topic} 👀',
  'Day 1 of {topic} — follow the journey 🔥',
  'Wait for the end… {topic} edition 😱',
  'Save this {topic} hack for later 📌',
  'Tell me your {topic} story in the comments 💬',
  'This {topic} trick took me years to learn',
  'Rating {topic} until I find a 10/10'
];

export function templateIdeas(topic, kind = 'title') {
  const clean = String(topic || '').trim();
  if (!clean) return [];
  const titled = clean.replace(/\b\w/g, (c) => c.toUpperCase());
  const templates = kind === 'caption' ? CAPTION_TEMPLATES : TITLE_TEMPLATES;
  return templates.map((t) => t.replaceAll('{topic}', kind === 'caption' ? clean : titled));
}

export const EMOJI_GROUPS = [
  { name: 'Smileys', emojis: '😀 😁 😂 🤣 😊 😍 😘 😎 🤩 🥳 😴 🤔 🙄 😭 😱 🥺 😇 🤠 🥰 😋'.split(' ') },
  { name: 'Gestures', emojis: '👍 👎 👏 🙏 💪 👌 ✌️ 🤞 👋 🖐️ 👉 👈 ☝️ ✊ 🤙 🫶'.split(' ') },
  { name: 'Hearts', emojis: '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💖 💕 💯 ✨ ⭐ 🔥 💥'.split(' ') },
  { name: 'Animals', emojis: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐸 🐵 🦄 🐝 🦋'.split(' ') },
  { name: 'Food', emojis: '🍎 🍐 🍊 🍋 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑'.split(' ') },
  { name: 'Travel', emojis: '✈️ 🚗 🚕 🚌 🚆 🚲 🛵 🚀 ⛵ 🏖️ 🏔️ 🌍 🌙 ☀️ 🌈 ❄️'.split(' ') },
  { name: 'Objects', emojis: '📱 💻 ⌚ 📷 🎧 🎮 📚 ✏️ 📌 📎 🔑 💡 🎁 🎈 🏆 ⚽'.split(' ') },
  { name: 'Symbols', emojis: '✅ ❌ ⚠️ ❓ ❗ 💬 🔔 📣 ➕ ➖ ✖️ ➗ ♻️ 🔞 🚫 ✔️'.split(' ') }
];

export function searchEmojis(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return EMOJI_GROUPS;
  return EMOJI_GROUPS
    .map((group) => ({
      name: group.name,
      emojis: group.name.toLowerCase().includes(q) ? group.emojis : []
    }))
    .filter((group) => group.emojis.length);
}

/* ---------------- misc ---------------- */

export function outputName(name, suffix, ext) {
  const base = String(name || 'image').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'image';
  return `${base}-${suffix}.${ext}`;
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1000) return `${n} B`;
  if (n < 1000 * 1000) return `${(n / 1000).toFixed(1)} KB`;
  return `${(n / 1000000).toFixed(2)} MB`;
}

export function validateCreativeFile(file, kind = 'image') {
  if (!file) return 'Choose a file first.';
  if (file.size > CREATIVE_LIMITS.maxFileBytes) {
    return `That file is ${formatBytes(file.size)}. The limit here is ${formatBytes(CREATIVE_LIMITS.maxFileBytes)} so your phone browser stays responsive.`;
  }
  if (kind === 'image' && file.type && !file.type.startsWith('image/')) {
    return 'That does not look like an image file. Choose a JPG, PNG, WebP or similar image.';
  }
  return null;
}
