/* Small, dependency-free GIF89a encoder.
 *
 * The editor renders frames to a canvas, converts them to an indexed palette
 * and compresses each frame with the standard GIF LZW variant. A fixed
 * 6x6x6 colour cube plus a grey ramp keeps encoding fast enough to run in the
 * page while still handling the gradients and glows used by the presets.
 * Transparency is supported through the GIF transparent colour index.
 */

const CUBE_LEVELS = 6;
const CUBE_SIZE = CUBE_LEVELS * CUBE_LEVELS * CUBE_LEVELS;
const TRANSPARENT_INDEX = 255;

function buildPalette(transparent) {
  const palette = new Uint8Array(256 * 3);
  let offset = 0;
  for (let r = 0; r < CUBE_LEVELS; r += 1) {
    for (let g = 0; g < CUBE_LEVELS; g += 1) {
      for (let b = 0; b < CUBE_LEVELS; b += 1) {
        palette[offset++] = Math.round((r * 255) / (CUBE_LEVELS - 1));
        palette[offset++] = Math.round((g * 255) / (CUBE_LEVELS - 1));
        palette[offset++] = Math.round((b * 255) / (CUBE_LEVELS - 1));
      }
    }
  }
  const greyCount = transparent ? 39 : 40;
  for (let i = 0; i < greyCount; i += 1) {
    const value = Math.round((i * 255) / Math.max(1, greyCount - 1));
    palette[offset++] = value;
    palette[offset++] = value;
    palette[offset++] = value;
  }
  while (offset < palette.length) {
    palette[offset++] = 0;
  }
  return palette;
}

function buildLookups(transparent) {
  const cube = new Uint8Array(CUBE_SIZE);
  for (let i = 0; i < CUBE_SIZE; i += 1) cube[i] = i;
  const greyCount = transparent ? 39 : 40;
  const grey = new Uint8Array(256);
  for (let value = 0; value < 256; value += 1) {
    const step = Math.round((value / 255) * Math.max(1, greyCount - 1));
    grey[value] = CUBE_SIZE + step;
  }
  return { cube, grey };
}

export function quantizeFrame(imageData, transparent) {
  const { data, width, height } = imageData;
  const pixels = width * height;
  const indices = new Uint8Array(pixels);
  const { cube, grey } = buildLookups(transparent);
  for (let i = 0, p = 0; i < pixels; i += 1, p += 4) {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (transparent && a < 128) {
      indices[i] = TRANSPARENT_INDEX;
      continue;
    }
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    if (max - min < 26) {
      indices[i] = grey[Math.round((r + g + b) / 3)];
      continue;
    }
    const ri = Math.round((r * (CUBE_LEVELS - 1)) / 255);
    const gi = Math.round((g * (CUBE_LEVELS - 1)) / 255);
    const bi = Math.round((b * (CUBE_LEVELS - 1)) / 255);
    indices[i] = cube[ri * CUBE_LEVELS * CUBE_LEVELS + gi * CUBE_LEVELS + bi];
  }
  return indices;
}

export function lzwEncode(indices, minCodeSize = 8) {
  if (!indices || indices.length === 0) return new Uint8Array(0);
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;
  let dictionary = new Map();
  const bytes = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emit = (code) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>>= 8;
      bitCount -= 8;
    }
  };

  emit(clearCode);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i += 1) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const found = dictionary.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    emit(prefix);
    if (nextCode < 4096) {
      /* Grow the code width before storing the entry at this position. The
       * decoder is one entry behind the encoder, so bumping after inserting
       * would write the next code one bit too wide and corrupt the stream. */
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize += 1;
      dictionary.set(key, nextCode);
      nextCode += 1;
    } else {
      emit(clearCode);
      dictionary = new Map();
      codeSize = minCodeSize + 1;
      nextCode = endCode + 1;
    }
    prefix = k;
  }
  emit(prefix);
  emit(endCode);
  if (bitCount > 0) bytes.push(bitBuffer & 0xff);
  return Uint8Array.from(bytes);
}

class ByteWriter {
  constructor() {
    this.chunks = [];
    this.current = new Uint8Array(65536);
    this.offset = 0;
  }

  ensure(size) {
    if (this.offset + size <= this.current.length) return;
    this.flush();
    if (size > this.current.length) this.current = new Uint8Array(size);
  }

  flush() {
    if (this.offset > 0) {
      this.chunks.push(this.current.slice(0, this.offset));
      this.offset = 0;
    }
  }

  byte(value) {
    this.ensure(1);
    this.current[this.offset++] = value & 0xff;
  }

  bytes(values) {
    this.ensure(values.length);
    this.current.set(values, this.offset);
    this.offset += values.length;
  }

  u16(value) {
    this.byte(value & 0xff);
    this.byte((value >> 8) & 0xff);
  }

  ascii(text) {
    for (let i = 0; i < text.length; i += 1) this.byte(text.charCodeAt(i));
  }

  result() {
    this.flush();
    const total = this.chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const output = new Uint8Array(total);
    let offset = 0;
    for (const chunk of this.chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  }
}

export class GifEncoder {
  constructor(options = {}) {
    this.width = Math.max(1, Math.round(options.width || 480));
    this.height = Math.max(1, Math.round(options.height || 270));
    this.loop = options.loop === false ? 1 : 0;
    this.transparent = Boolean(options.transparent);
    this.frames = [];
  }

  addFrame(imageData, delayCentiseconds) {
    if (!imageData || imageData.width !== this.width || imageData.height !== this.height) {
      throw new Error('GIF frame size does not match the encoder size.');
    }
    const indices = quantizeFrame(imageData, this.transparent);
    const compressed = lzwEncode(indices, 8);
    this.frames.push({
      compressed,
      delay: Math.max(2, Math.round(delayCentiseconds || 8))
    });
  }

  finish() {
    const writer = new ByteWriter();
    const palette = buildPalette(this.transparent);

    writer.ascii('GIF89a');
    writer.u16(this.width);
    writer.u16(this.height);
    writer.byte(0xf7); /* global table, 256 entries, 8-bit colour resolution */
    writer.byte(0);
    writer.byte(0);
    writer.bytes(palette);

    /* Netscape looping extension. */
    writer.bytes([0x21, 0xff, 0x0b]);
    writer.ascii('NETSCAPE2.0');
    writer.bytes([0x03, 0x01]);
    writer.u16(this.loop);
    writer.byte(0);

    for (const frame of this.frames) {
      writer.bytes([0x21, 0xf9, 0x04]);
      const disposal = this.transparent ? 2 : 1;
      writer.byte((disposal << 2) | (this.transparent ? 1 : 0));
      writer.u16(frame.delay);
      writer.byte(this.transparent ? TRANSPARENT_INDEX : 0);
      writer.byte(0);

      writer.byte(0x2c);
      writer.u16(0);
      writer.u16(0);
      writer.u16(this.width);
      writer.u16(this.height);
      writer.byte(0);
      writer.byte(8);

      const data = frame.compressed;
      for (let offset = 0; offset < data.length; offset += 255) {
        const length = Math.min(255, data.length - offset);
        writer.byte(length);
        writer.bytes(data.subarray(offset, offset + length));
      }
      writer.byte(0);
    }

    writer.byte(0x3b);
    return new Blob([writer.result()], { type: 'image/gif' });
  }
}

export function encodeGif(frames, options = {}) {
  const encoder = new GifEncoder(options);
  const fps = Math.max(1, Number(options.fps) || 12);
  for (const frame of frames) encoder.addFrame(frame, 100 / fps);
  return encoder.finish();
}
