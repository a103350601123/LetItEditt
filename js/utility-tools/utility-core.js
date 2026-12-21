/* Pure logic for the LetItEdit utility toolkit (Group 5).
 * No DOM, no libraries: unit-tested in Node, shared by the QR Code
 * Generator, Resume Builder, JSON Formatter, Age Calculator and
 * CGPA Calculator pages.
 *
 * The QR encoder below is an original, compact implementation of
 * ISO/IEC 18004 byte mode (versions 1-10, error-correction levels
 * L/M/Q/H), written for this site so QR codes are generated locally
 * with no external API and no third-party code. It is released under
 * the MIT License, the same terms as the rest of this file:
 *
 * MIT License — Copyright (c) 2026 LetitEdit contributors.
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software to use, copy, modify and distribute it,
 * subject to including this notice. THE SOFTWARE IS PROVIDED "AS IS",
 * WITHOUT WARRANTY OF ANY KIND.
 *
 * Honesty rules baked in here:
 * - QR codes are static: the payload is encoded in the pattern itself,
 *   so there is no redirect server, expiry or scan tracking.
 * - Age math is date-only (no time-of-day, no timezone drift).
 * - CGPA percentage conversion is an approximation that varies by
 *   institution; the formula is always returned alongside the result.
 */

/* ------------------------------------------------------------------ */
/* QR payload builders                                                 */
/* ------------------------------------------------------------------ */

/* Escape the characters that are structural in WIFI: and MECARD-style
 * payloads: backslash, semicolon, comma, colon and double quote. */
export function escapeQrField(value) {
  return String(value == null ? '' : value).replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiPayload({ ssid = '', password = '', security = 'WPA', hidden = false } = {}) {
  const name = String(ssid).trim();
  if (!name) throw new Error('Enter the Wi-Fi network name (SSID).');
  const sec = ['WPA', 'WEP', 'nopass'].includes(security) ? security : 'WPA';
  let out = `WIFI:T:${sec};S:${escapeQrField(name)};`;
  if (sec !== 'nopass') {
    if (!password) throw new Error('Enter the Wi-Fi password, or choose "No password".');
    out += `P:${escapeQrField(password)};`;
  }
  if (hidden) out += 'H:true;';
  return out + ';';
}

export function buildVCardPayload(fields = {}) {
  const name = String(fields.name || '').trim();
  if (!name) throw new Error('Enter a name for the contact card.');
  const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${esc(name)}`];
  if (fields.org) lines.push(`ORG:${esc(fields.org.trim())}`);
  if (fields.title) lines.push(`TITLE:${esc(fields.title.trim())}`);
  if (fields.phone) lines.push(`TEL;TYPE=CELL:${esc(fields.phone.trim())}`);
  if (fields.email) lines.push(`EMAIL:${esc(fields.email.trim())}`);
  if (fields.url) lines.push(`URL:${esc(fields.url.trim())}`);
  if (fields.address) lines.push(`ADR;TYPE=WORK:;;${esc(fields.address.trim())};;;;`);
  lines.push('END:VCARD');
  return lines.join('\n');
}

export function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^\d]/g, '').replace(/^00/, '');
}

export function buildWhatsAppPayload({ phone = '', message = '' } = {}) {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) {
    throw new Error('Enter the WhatsApp number with country code, e.g. +92 300 1234567.');
  }
  const base = `https://wa.me/${digits}`;
  return message && String(message).trim()
    ? `${base}?text=${encodeURIComponent(String(message).trim())}`
    : base;
}

export function buildEmailPayload({ email = '', subject = '', body = '' } = {}) {
  const addr = String(email).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) throw new Error('Enter a valid email address.');
  const params = [];
  if (subject && String(subject).trim()) params.push(`subject=${encodeURIComponent(String(subject).trim())}`);
  if (body && String(body).trim()) params.push(`body=${encodeURIComponent(String(body).trim())}`);
  return `mailto:${addr}${params.length ? '?' + params.join('&') : ''}`;
}

export function buildSmsPayload({ phone = '', message = '' } = {}) {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) throw new Error('Enter the phone number with country code.');
  return message && String(message).trim()
    ? `SMSTO:+${digits}:${String(message).trim()}`
    : `SMSTO:+${digits}`;
}

export function buildTelPayload({ phone = '' } = {}) {
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) throw new Error('Enter the phone number with country code.');
  return `tel:+${digits}`;
}

export function buildUrlPayload({ url = '' } = {}) {
  let value = String(url).trim();
  if (!value) throw new Error('Enter a web address.');
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = 'https://' + value;
  return value;
}

export function buildQrPayload(type, fields = {}) {
  switch (type) {
    case 'url': return buildUrlPayload(fields);
    case 'text': {
      const text = String(fields.text || '');
      if (!text.trim()) throw new Error('Enter some text for the QR code.');
      return text;
    }
    case 'wifi': return buildWifiPayload(fields);
    case 'vcard': return buildVCardPayload(fields);
    case 'whatsapp': return buildWhatsAppPayload(fields);
    case 'email': return buildEmailPayload(fields);
    case 'sms': return buildSmsPayload(fields);
    case 'tel': return buildTelPayload(fields);
    default: throw new Error(`Unknown QR type: ${type}`);
  }
}

/* Relative-luminance contrast ratio between two #rrggbb colours.
 * QR scanners need strong contrast; the UI warns below 3:1 and
 * recommends dark modules on a light background. */
export function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return NaN;
    const n = parseInt(m[1], 16);
    const chan = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  };
  const a = lum(hexA);
  const b = lum(hexB);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
  const [hi, lo] = a >= b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/* ------------------------------------------------------------------ */
/* QR encoder (ISO/IEC 18004, byte mode, versions 1-10)                */
/* ------------------------------------------------------------------ */

const QR_TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
/* [ecCodewordsPerBlock, numberOfBlocks] per version, per level. */
const QR_EC_TABLE = {
  L: [null, [7, 1], [10, 1], [15, 1], [20, 1], [26, 1], [18, 2], [20, 2], [24, 2], [30, 2], [18, 4]],
  M: [null, [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5]],
  Q: [null, [13, 1], [22, 1], [18, 2], [26, 2], [18, 4], [24, 4], [18, 6], [22, 6], [20, 8], [24, 8]],
  H: [null, [17, 1], [28, 1], [22, 2], [16, 4], [22, 4], [28, 4], [26, 5], [26, 6], [24, 8], [28, 8]]
};
const QR_ALIGNMENT = [
  [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
];
const QR_REMAINDER_BITS = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];
const QR_EC_FORMAT_BITS = { L: 0b01, M: 0b00, Q: 0b11, H: 0b10 };

export function qrDataCodewords(version, level) {
  const [ecPerBlock, blocks] = QR_EC_TABLE[level][version];
  return QR_TOTAL_CODEWORDS[version] - ecPerBlock * blocks;
}

export function qrByteCapacity(version, level) {
  const countBits = version <= 9 ? 8 : 16;
  return Math.floor((qrDataCodewords(version, level) * 8 - 4 - countBits) / 8);
}

/* GF(256) with primitive polynomial x^8+x^4+x^3+x^2+1 (0x11d). */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function reedSolomonDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

function reedSolomonRemainder(data, divisor) {
  const result = new Array(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    for (let i = 0; i < divisor.length; i++) result[i] ^= gfMul(divisor[i], factor);
  }
  return result;
}

function qrDataBitstream(bytes, version, level) {
  const dataCodewords = qrDataCodewords(version, level);
  const capacityBits = dataCodewords * 8;
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); /* byte mode */
  push(bytes.length, version <= 9 ? 8 : 16);
  for (const byte of bytes) push(byte, 8);
  push(0, Math.min(4, capacityBits - bits.length)); /* terminator */
  while (bits.length % 8 !== 0) bits.push(0);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    out.push(byte);
  }
  const pads = [0xec, 0x11];
  for (let i = 0; out.length < dataCodewords; i++) out.push(pads[i % 2]);
  return out;
}

function qrInterleave(data, version, level) {
  const [ecPerBlock, blocks] = QR_EC_TABLE[level][version];
  const shortBlockLen = Math.floor(data.length / blocks);
  const longBlocks = data.length % blocks;
  const divisor = reedSolomonDivisor(ecPerBlock);
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < blocks; i++) {
    const len = shortBlockLen + (i >= blocks - longBlocks ? 1 : 0);
    const block = data.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    ecBlocks.push(reedSolomonRemainder(block, divisor));
  }
  const out = [];
  const maxLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxLen; i++) {
    for (const block of dataBlocks) if (i < block.length) out.push(block[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of ecBlocks) out.push(block[i]);
  }
  return out;
}

function qrFormatBits(level, mask) {
  const data = (QR_EC_FORMAT_BITS[level] << 3) | mask;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

function qrVersionBits(version) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  return (version << 12) | rem;
}

const QR_MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
];

function qrBaseMatrix(version) {
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () => new Array(size).fill(null));
  const set = (r, c, value) => {
    if (r >= 0 && r < size && c >= 0 && c < size) modules[r][c] = value;
  };
  /* Timing patterns. */
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  /* Finder patterns with separators. */
  const finder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        set(top + dr, left + dc, dist !== 2 && dist !== 4);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);
  /* Alignment patterns. */
  const centers = QR_ALIGNMENT[version];
  for (const r of centers) {
    for (const c of centers) {
      const overlapsFinder =
        (r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }
  /* Reserve format information areas (filled after mask choice). */
  for (let i = 0; i < 9; i++) {
    if (modules[8][i] === null) modules[8][i] = false;
    if (modules[i][8] === null) modules[i][8] = false;
  }
  for (let i = 0; i < 8; i++) {
    modules[8][size - 1 - i] = false;
    modules[size - 1 - i][8] = false;
  }
  modules[size - 8][8] = true; /* dark module */
  /* Version information for version 7+. */
  if (version >= 7) {
    const bits = qrVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((bits >>> i) & 1) === 1;
      modules[Math.floor(i / 3)][size - 11 + (i % 3)] = bit;
      modules[size - 11 + (i % 3)][Math.floor(i / 3)] = bit;
    }
  }
  return modules;
}

function qrPlaceData(modules, codewords, version) {
  const size = modules.length;
  const bits = [];
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i--) bits.push((byte >>> i) & 1);
  }
  for (let i = 0; i < QR_REMAINDER_BITS[version]; i++) bits.push(0);
  let index = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; /* skip timing column */
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (modules[r][c] === null) {
          modules[r][c] = index < bits.length ? bits[index] === 1 : false;
          index++;
        }
      }
    }
  }
  return modules;
}

function qrApplyMaskAndFormat(base, level, mask) {
  const size = base.length;
  const modules = base.map((row) => row.slice());
  const maskFn = QR_MASKS[mask];
  /* Data modules are the ones that were null in the function-pattern
   * template; qrPlaceData filled them, so re-derive the template. */
  const template = qrBaseMatrix((size - 17) / 4);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (template[r][c] === null && maskFn(r, c)) modules[r][c] = !modules[r][c];
    }
  }
  const format = qrFormatBits(level, mask);
  const bit = (i) => ((format >>> i) & 1) === 1;
  /* First copy around the top-left finder (row, column). */
  for (let i = 0; i <= 5; i++) modules[i][8] = bit(i);
  modules[7][8] = bit(6);
  modules[8][8] = bit(7);
  modules[8][7] = bit(8);
  for (let i = 9; i < 15; i++) modules[8][14 - i] = bit(i);
  /* Second copy split along the other two finders. */
  for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) modules[size - 15 + i][8] = bit(i);
  modules[size - 8][8] = true;
  return modules;
}

function qrPenalty(modules) {
  const size = modules.length;
  let penalty = 0;
  const runHistory = (line) => {
    let score = 0;
    let runColor = line[0];
    let runLen = 1;
    for (let i = 1; i < line.length; i++) {
      if (line[i] === runColor) runLen++;
      else {
        if (runLen >= 5) score += runLen - 2;
        runColor = line[i];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += runLen - 2;
    return score;
  };
  for (let r = 0; r < size; r++) {
    penalty += runHistory(modules[r]);
    penalty += runHistory(modules.map((row) => row[r]));
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }
  const patternA = [true, false, true, true, true, false, true, false, false, false, false];
  const patternB = [false, false, false, false, true, false, true, true, true, false, true];
  const matches = (line, at, pattern) =>
    pattern.every((v, i) => line[at + i] === v);
  for (let r = 0; r < size; r++) {
    const row = modules[r];
    const col = modules.map((m) => m[r]);
    for (let i = 0; i + 11 <= size; i++) {
      if (matches(row, i, patternA) || matches(row, i, patternB)) penalty += 40;
      if (matches(col, i, patternA) || matches(col, i, patternB)) penalty += 40;
    }
  }
  let dark = 0;
  for (const row of modules) for (const cell of row) if (cell) dark++;
  const percent = (dark * 100) / (size * size);
  penalty += Math.floor(Math.abs(percent - 50) / 5) * 10;
  return penalty;
}

/* Encode text as a QR module matrix (array of rows of booleans,
 * true = dark). Picks the smallest version 1-10 that fits at the
 * requested error-correction level, and the lowest-penalty mask. */
export function encodeQr(text, level = 'M') {
  if (!QR_EC_TABLE[level]) throw new Error(`Unknown error-correction level: ${level}`);
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  if (bytes.length === 0) throw new Error('Nothing to encode — enter some content first.');
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    if (bytes.length <= qrByteCapacity(v, level)) { version = v; break; }
  }
  if (!version) {
    throw new Error(
      `That content is ${bytes.length} bytes; the largest code this tool makes ` +
      `(version 10, level ${level}) holds ${qrByteCapacity(10, level)} bytes. ` +
      'Shorten the text or choose a lower error-correction level.'
    );
  }
  const data = qrDataBitstream(bytes, version, level);
  const codewords = qrInterleave(data, version, level);
  const placed = qrPlaceData(qrBaseMatrix(version), codewords, version);
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = qrApplyMaskAndFormat(placed, level, mask);
    const score = qrPenalty(candidate);
    if (!best || score < best.score) best = { modules: candidate, mask, score };
  }
  return { modules: best.modules, version, level, mask: best.mask, size: best.modules.length };
}

/* Render a module matrix as a standalone SVG string with quiet zone. */
export function qrToSvg(modules, { foreground = '#0f172a', background = '#ffffff', quietZone = 4, moduleSize = 10 } = {}) {
  const size = modules.length;
  const total = (size + quietZone * 2) * moduleSize;
  let path = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) {
        const x = (c + quietZone) * moduleSize;
        const y = (r + quietZone) * moduleSize;
        path += `M${x} ${y}h${moduleSize}v${moduleSize}h-${moduleSize}z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}"><rect width="${total}" height="${total}" fill="${background}"/><path d="${path}" fill="${foreground}"/></svg>`;
}

/* ------------------------------------------------------------------ */
/* Age calculator (date-only math, no timezone drift)                  */
/* ------------------------------------------------------------------ */

export function parseDateOnly(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || '').trim());
  if (!m) return null;
  const date = { year: +m[1], month: +m[2], day: +m[3] };
  if (date.month < 1 || date.month > 12) return null;
  if (date.day < 1 || date.day > daysInMonth(date.year, date.month)) return null;
  return date;
}

export function daysInMonth(year, month) {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/* Days since 1970-01-01 for a date-only value (Howard Hinnant's
 * days_from_civil), so results never depend on the local timezone. */
export function daysFromCivil({ year, month, day }) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function dayOfWeekName(date) {
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  /* 1970-01-01 was a Thursday. */
  const index = (((daysFromCivil(date) + 4) % 7) + 7) % 7;
  return names[index];
}

function compareDates(a, b) {
  return daysFromCivil(a) - daysFromCivil(b);
}

function addMonthsClamped(date, months) {
  const total = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) };
}

/* Exact age of someone born on `dob` as of `on` (both date-only
 * objects). Throws for future birth dates. A 29-Feb birthday is
 * treated as reached on 1 Mar in non-leap years for the years count,
 * matching the common legal convention in many jurisdictions; the
 * next-birthday date uses 28 Feb in non-leap years so a celebration
 * date always exists — both are documented on the page. */
export function exactAge(dob, on) {
  if (compareDates(dob, on) > 0) {
    throw new Error('Date of birth is in the future — check the date and try again.');
  }
  /* Anniversary in a given year; 29 Feb birthdays are reached on
   * 1 Mar in non-leap years (documented convention). */
  const anniversary = (year) => (dob.month === 2 && dob.day === 29 && !isLeapYear(year)
    ? { year, month: 3, day: 1 }
    : { year, month: dob.month, day: dob.day });
  let years = on.year - dob.year;
  let anchor = anniversary(dob.year + years);
  if (compareDates(anchor, on) > 0) {
    years--;
    anchor = anniversary(dob.year + years);
  }
  let months = 0;
  while (months < 11 && compareDates(addMonthsClamped(anchor, months + 1), on) <= 0) months++;
  const monthAnchor = addMonthsClamped(anchor, months);
  const days = daysFromCivil(on) - daysFromCivil(monthAnchor);
  const totalDays = daysFromCivil(on) - daysFromCivil(dob);
  let nextBirthday = {
    year: on.year,
    month: dob.month,
    day: Math.min(dob.day, daysInMonth(on.year, dob.month))
  };
  if (compareDates(nextBirthday, on) <= 0) {
    nextBirthday = {
      year: on.year + 1,
      month: dob.month,
      day: Math.min(dob.day, daysInMonth(on.year + 1, dob.month))
    };
  }
  return {
    years,
    months,
    days,
    totalDays,
    totalWeeks: Math.floor(totalDays / 7),
    totalMonths: years * 12 + months,
    bornWeekday: dayOfWeekName(dob),
    nextBirthday,
    daysToNextBirthday: daysFromCivil(nextBirthday) - daysFromCivil(on),
    turningAge: nextBirthday.year - dob.year
  };
}

export function formatDateOnly(date) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  return `${date.day} ${months[date.month - 1]} ${date.year}`;
}

/* ------------------------------------------------------------------ */
/* CGPA calculator                                                     */
/* ------------------------------------------------------------------ */

export const GRADE_SCALES = {
  '4.0': { max: 4.0, grades: { 'A+': 4.0, A: 4.0, 'A-': 3.7, 'B+': 3.3, B: 3.0, 'B-': 2.7, 'C+': 2.3, C: 2.0, 'C-': 1.7, 'D+': 1.3, D: 1.0, F: 0 } },
  '5.0': { max: 5.0, grades: { 'A+': 5.0, A: 5.0, 'A-': 4.7, 'B+': 4.3, B: 4.0, 'B-': 3.7, 'C+': 3.3, C: 3.0, 'C-': 2.7, 'D+': 2.3, D: 2.0, F: 0 } }
};

/* rows: [{ credits, points }] where points may be a number or a
 * letter grade resolved against the chosen scale. */
export function computeCgpa(rows, scale = '4.0') {
  const scaleDef = GRADE_SCALES[scale] || GRADE_SCALES['4.0'];
  let totalCredits = 0;
  let weighted = 0;
  let counted = 0;
  for (const row of rows || []) {
    const credits = Number(row.credits);
    if (!Number.isFinite(credits) || credits <= 0) continue;
    let points = row.points;
    if (typeof points === 'string' && Number.isNaN(Number(points))) {
      points = scaleDef.grades[points.trim().toUpperCase()];
    }
    points = Number(points);
    if (!Number.isFinite(points) || points < 0 || points > scaleDef.max) continue;
    totalCredits += credits;
    weighted += credits * points;
    counted++;
  }
  if (counted === 0 || totalCredits === 0) {
    throw new Error('Add at least one course with credit hours and a grade.');
  }
  const cgpa = weighted / totalCredits;
  return {
    cgpa,
    totalCredits,
    courses: counted,
    scaleMax: scaleDef.max,
    /* Common approximation only — institutions differ, and the page
     * and result both say so with the formula shown. */
    percentageApprox: (cgpa / scaleDef.max) * 100,
    percentageFormula: `(${cgpa.toFixed(2)} / ${scaleDef.max.toFixed(1)}) × 100`
  };
}

export function marksPercentage(obtained, total) {
  const o = Number(obtained);
  const t = Number(total);
  if (!Number.isFinite(o) || !Number.isFinite(t) || t <= 0) {
    throw new Error('Enter total marks greater than zero.');
  }
  if (o < 0 || o > t) throw new Error('Obtained marks cannot be negative or greater than total marks.');
  return (o / t) * 100;
}

/* ------------------------------------------------------------------ */
/* JSON formatter / validator                                          */
/* ------------------------------------------------------------------ */

/* Locate a JSON syntax error as line/column. JSON.parse messages
 * differ between browsers, so this runs a small scanner that finds
 * the first position where the grammar breaks for common mistakes,
 * and falls back to the parser position when present. */
export function jsonErrorLocation(text) {
  const source = String(text);
  try {
    JSON.parse(source);
    return null;
  } catch (err) {
    let position = null;
    const posMatch = /position (\d+)/i.exec(err.message || '');
    if (posMatch) position = Number(posMatch[1]);
    if (position === null || position > source.length) {
      position = scanJsonError(source);
    }
    if (position === null) position = source.length;
    const before = source.slice(0, position);
    const line = before.split('\n').length;
    const column = position - before.lastIndexOf('\n');
    return { position, line, column, message: friendlyJsonMessage(source, position, err) };
  }
}

function friendlyJsonMessage(source, position, err) {
  const snippet = source.slice(Math.max(0, position - 12), position + 12).replace(/\n/g, ' ');
  const ch = source[position];
  if (position >= source.length) return 'Unexpected end of input — a value, closing bracket or quote is missing.';
  if (ch === "'") return 'Single quotes are not valid JSON — use double quotes for strings.';
  if (/[A-Za-z]/.test(ch || '')) {
    return 'Unexpected word here — JSON keys and string values need double quotes; only true, false and null are unquoted.';
  }
  return `Unexpected character "${ch}" near …${snippet}… (${(err && err.message) || 'invalid JSON'})`;
}

/* Minimal recursive-descent scan returning the offset of the first
 * grammar violation, or null if it cannot pinpoint one. */
function scanJsonError(source) {
  let i = 0;
  const len = source.length;
  const fail = (at) => { throw { at }; };
  const skipWs = () => { while (i < len && ' \t\n\r'.includes(source[i])) i++; };
  function parseString() {
    i++; /* opening quote */
    while (i < len) {
      const ch = source[i];
      if (ch === '"') { i++; return; }
      if (ch === '\\') { i += 2; continue; }
      if (ch === '\n') fail(i);
      i++;
    }
    fail(len);
  }
  function parseNumber() {
    const match = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(source.slice(i));
    if (!match) fail(i);
    i += match[0].length;
  }
  function parseValue() {
    skipWs();
    if (i >= len) fail(len);
    const ch = source[i];
    if (ch === '{') {
      i++; skipWs();
      if (source[i] === '}') { i++; return; }
      for (;;) {
        skipWs();
        if (source[i] !== '"') fail(i);
        parseString();
        skipWs();
        if (source[i] !== ':') fail(i);
        i++;
        parseValue();
        skipWs();
        if (source[i] === ',') { i++; continue; }
        if (source[i] === '}') { i++; return; }
        fail(i);
      }
    } else if (ch === '[') {
      i++; skipWs();
      if (source[i] === ']') { i++; return; }
      for (;;) {
        parseValue();
        skipWs();
        if (source[i] === ',') { i++; continue; }
        if (source[i] === ']') { i++; return; }
        fail(i);
      }
    } else if (ch === '"') parseString();
    else if (ch === '-' || /[0-9]/.test(ch)) parseNumber();
    else if (source.startsWith('true', i)) i += 4;
    else if (source.startsWith('false', i)) i += 5;
    else if (source.startsWith('null', i)) i += 4;
    else fail(i);
  }
  try {
    parseValue();
    skipWs();
    if (i < len) return i;
    return null;
  } catch (e) {
    return typeof e.at === 'number' ? e.at : null;
  }
}

export function sortJsonKeys(value) {
  if (Array.isArray(value)) return value.map(sortJsonKeys);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = sortJsonKeys(value[key]);
    return out;
  }
  return value;
}

export function formatJson(text, { indent = 2, sortKeys = false, minify = false } = {}) {
  const error = jsonErrorLocation(text);
  if (error) return { ok: false, error };
  let value = JSON.parse(text);
  if (sortKeys) value = sortJsonKeys(value);
  const output = minify ? JSON.stringify(value) : JSON.stringify(value, null, indent);
  return {
    ok: true,
    output,
    stats: {
      bytes: new TextEncoder().encode(output).length,
      lines: output.split('\n').length,
      topLevel: Array.isArray(value) ? `array (${value.length} items)`
        : value && typeof value === 'object' ? `object (${Object.keys(value).length} keys)`
        : typeof value
    }
  };
}

/* ------------------------------------------------------------------ */
/* Resume builder data helpers                                         */
/* ------------------------------------------------------------------ */

export const RESUME_TEMPLATES = [
  { id: 'classic', name: 'Classic Blue', accent: '#2563eb', layout: 'classic' },
  { id: 'slate', name: 'Slate Professional', accent: '#0f172a', layout: 'classic' },
  { id: 'sky', name: 'Sky Modern', accent: '#0284c7', layout: 'banner' },
  { id: 'emerald', name: 'Emerald Sidebar', accent: '#047857', layout: 'sidebar' }
];

export function emptyResume() {
  return {
    template: 'classic',
    contact: { name: '', title: '', email: '', phone: '', location: '', link: '' },
    summary: '',
    experience: [{ role: '', company: '', period: '', bullets: '' }],
    education: [{ degree: '', school: '', period: '', detail: '' }],
    skills: '',
    projects: [{ name: '', detail: '' }],
    languages: ''
  };
}

export function sampleResume() {
  return {
    template: 'classic',
    contact: {
      name: 'Ayesha Khan',
      title: 'Customer Support Specialist',
      email: 'ayesha.khan@example.com',
      phone: '+92 300 1234567',
      location: 'Lahore, Pakistan',
      link: 'linkedin.com/in/ayeshakhan'
    },
    summary: 'Support specialist with 4 years of experience resolving billing and account issues by chat, email and phone. Known for clear writing, calm de-escalation and first-response times under 15 minutes.',
    experience: [
      {
        role: 'Senior Support Specialist',
        company: 'Northwind Services',
        period: '2023 — Present',
        bullets: 'Handle 60+ tickets a day across chat and email with a 96% satisfaction rating\nWrote 25 help-centre articles that cut repeat questions by a third\nTrain new joiners on tone, macros and escalation paths'
      },
      {
        role: 'Support Associate',
        company: 'City Retail Group',
        period: '2021 — 2023',
        bullets: 'Resolved order, refund and delivery queries for an online store\nKept CRM notes complete enough for any teammate to continue a case'
      }
    ],
    education: [
      { degree: 'BA, English Literature', school: 'University of the Punjab', period: '2017 — 2021', detail: '' }
    ],
    skills: 'Customer support, Zendesk, live chat, email writing, CRM data entry, Urdu, English',
    projects: [
      { name: 'Help-centre rewrite', detail: 'Reorganised 80 support articles into task-based guides with screenshots.' }
    ],
    languages: 'Urdu (native), English (fluent)'
  };
}

function cleanLines(text) {
  return String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);
}

function splitList(text) {
  return String(text || '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
}

/* Normalise arbitrary imported JSON into the resume shape, dropping
 * unknown fields and coercing types so a bad import cannot break
 * the editor. */
export function normalizeResume(input) {
  const base = emptyResume();
  if (!input || typeof input !== 'object') return base;
  const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
  const list = (v, fields) => (Array.isArray(v) && v.length
    ? v.slice(0, 30).map((item) => {
        const out = {};
        for (const f of fields) out[f] = str(item && item[f]);
        return out;
      })
    : base[fields === undefined ? '' : ''] || []);
  base.template = RESUME_TEMPLATES.some((t) => t.id === input.template) ? input.template : 'classic';
  if (input.contact && typeof input.contact === 'object') {
    for (const key of Object.keys(base.contact)) base.contact[key] = str(input.contact[key]);
  }
  base.summary = str(input.summary);
  base.skills = str(input.skills);
  base.languages = str(input.languages);
  const exp = list(input.experience, ['role', 'company', 'period', 'bullets']);
  if (exp.length) base.experience = exp;
  const edu = list(input.education, ['degree', 'school', 'period', 'detail']);
  if (edu.length) base.education = edu;
  const proj = list(input.projects, ['name', 'detail']);
  if (proj.length) base.projects = proj;
  return base;
}

/* Structured sections shared by the preview, PDF and DOCX exporters
 * so all three always show identical content. */
export function resumeSections(resume) {
  const r = normalizeResume(resume);
  const sections = [];
  if (r.summary.trim()) sections.push({ heading: 'Summary', paragraphs: [r.summary.trim()] });
  const experience = r.experience.filter((e) => e.role.trim() || e.company.trim());
  if (experience.length) {
    sections.push({
      heading: 'Experience',
      entries: experience.map((e) => ({
        title: [e.role.trim(), e.company.trim()].filter(Boolean).join(' — '),
        meta: e.period.trim(),
        bullets: cleanLines(e.bullets)
      }))
    });
  }
  const education = r.education.filter((e) => e.degree.trim() || e.school.trim());
  if (education.length) {
    sections.push({
      heading: 'Education',
      entries: education.map((e) => ({
        title: [e.degree.trim(), e.school.trim()].filter(Boolean).join(' — '),
        meta: e.period.trim(),
        bullets: e.detail.trim() ? [e.detail.trim()] : []
      }))
    });
  }
  const skills = splitList(r.skills);
  if (skills.length) sections.push({ heading: 'Skills', paragraphs: [skills.join(' · ')] });
  const projects = r.projects.filter((p) => p.name.trim());
  if (projects.length) {
    sections.push({
      heading: 'Projects',
      entries: projects.map((p) => ({
        title: p.name.trim(),
        meta: '',
        bullets: p.detail.trim() ? [p.detail.trim()] : []
      }))
    });
  }
  if (r.languages.trim()) sections.push({ heading: 'Languages', paragraphs: [r.languages.trim()] });
  return sections;
}

export function resumeContactLine(resume) {
  const c = normalizeResume(resume).contact;
  return [c.email, c.phone, c.location, c.link].map((s) => s.trim()).filter(Boolean).join('  |  ');
}

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function docxParagraph(text, { size = 21, bold = false, color = '0F172A', spaceAfter = 80, align = '' } = {}) {
  const jc = align ? `<w:jc w:val="${align}"/>` : '';
  const b = bold ? '<w:b/>' : '';
  return `<w:p><w:pPr><w:spacing w:after="${spaceAfter}"/>${jc}</w:pPr>` +
    `<w:r><w:rPr>${b}<w:color w:val="${color}"/><w:sz w:val="${size}"/>` +
    `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr>` +
    `<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function docxBullet(text) {
  return `<w:p><w:pPr><w:spacing w:after="40"/><w:ind w:left="360" w:hanging="180"/></w:pPr>` +
    `<w:r><w:rPr><w:color w:val="0F172A"/><w:sz w:val="21"/>` +
    `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr>` +
    `<w:t xml:space="preserve">•  ${escapeXml(text)}</w:t></w:r></w:p>`;
}

/* Build the OpenXML parts for a .docx. The caller zips them with
 * JSZip (already vendored) — no new dependency. Text is real,
 * selectable Word text, matching the PDF content section for section. */
export function resumeDocxParts(resume) {
  const r = normalizeResume(resume);
  const template = RESUME_TEMPLATES.find((t) => t.id === r.template) || RESUME_TEMPLATES[0];
  const accent = template.accent.replace('#', '').toUpperCase();
  const body = [];
  body.push(docxParagraph(r.contact.name.trim() || 'Your Name', { size: 40, bold: true, color: accent, spaceAfter: 20 }));
  if (r.contact.title.trim()) body.push(docxParagraph(r.contact.title.trim(), { size: 24, color: '475569', spaceAfter: 20 }));
  const contactLine = resumeContactLine(r);
  if (contactLine) body.push(docxParagraph(contactLine, { size: 19, color: '475569', spaceAfter: 160 }));
  for (const section of resumeSections(r)) {
    body.push(docxParagraph(section.heading.toUpperCase(), { size: 23, bold: true, color: accent, spaceAfter: 60 }));
    for (const paragraph of section.paragraphs || []) body.push(docxParagraph(paragraph));
    for (const entry of section.entries || []) {
      body.push(docxParagraph(entry.meta ? `${entry.title}  (${entry.meta})` : entry.title, { bold: true, spaceAfter: 20 }));
      for (const bullet of entry.bullets) body.push(docxBullet(bullet));
    }
  }
  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
    body.join('') +
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>' +
    '<w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020"/></w:sectPr>' +
    '</w:body></w:document>';
  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '</Types>';
  const rels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';
  return {
    '[Content_Types].xml': contentTypes,
    '_rels/.rels': rels,
    'word/document.xml': documentXml
  };
}
