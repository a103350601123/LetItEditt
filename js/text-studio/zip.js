/* Minimal ZIP writer (store method) for PNG sequences.
 *
 * PNG frames are already compressed, so storing them without a second
 * deflate pass is both faster and smaller than it looks. The archive is a
 * standard ZIP that Finder, Explorer and every unzip tool can open.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    (Math.floor(date.getSeconds() / 2) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

class Bytes {
  constructor(size) {
    this.data = new Uint8Array(size);
    this.offset = 0;
  }
  u16(value) {
    this.data[this.offset++] = value & 0xff;
    this.data[this.offset++] = (value >> 8) & 0xff;
  }
  u32(value) {
    this.data[this.offset++] = value & 0xff;
    this.data[this.offset++] = (value >>> 8) & 0xff;
    this.data[this.offset++] = (value >>> 16) & 0xff;
    this.data[this.offset++] = (value >>> 24) & 0xff;
  }
  bytes(values) {
    this.data.set(values, this.offset);
    this.offset += values.length;
  }
}

export class ZipWriter {
  constructor() {
    this.entries = [];
  }

  addFile(name, data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const nameBytes = new TextEncoder().encode(name);
    this.entries.push({
      name,
      nameBytes,
      data: bytes,
      crc: crc32(bytes)
    });
  }

  finish() {
    const { dosTime, dosDate } = dosDateTime();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of this.entries) {
      const local = new Bytes(30 + entry.nameBytes.length);
      local.u32(0x04034b50);
      local.u16(20);
      local.u16(0x0800);
      local.u16(0);
      local.u16(dosTime);
      local.u16(dosDate);
      local.u32(entry.crc);
      local.u32(entry.data.length);
      local.u32(entry.data.length);
      local.u16(entry.nameBytes.length);
      local.u16(0);
      local.bytes(entry.nameBytes);
      localParts.push(local.data, entry.data);

      const central = new Bytes(46 + entry.nameBytes.length);
      central.u32(0x02014b50);
      central.u16(20);
      central.u16(20);
      central.u16(0x0800);
      central.u16(0);
      central.u16(dosTime);
      central.u16(dosDate);
      central.u32(entry.crc);
      central.u32(entry.data.length);
      central.u32(entry.data.length);
      central.u16(entry.nameBytes.length);
      central.u16(0);
      central.u16(0);
      central.u16(0);
      central.u16(0);
      central.u32(0);
      central.u32(offset);
      central.bytes(entry.nameBytes);
      centralParts.push(central.data);

      offset += local.data.length + entry.data.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Bytes(22);
    end.u32(0x06054b50);
    end.u16(0);
    end.u16(0);
    end.u16(this.entries.length);
    end.u16(this.entries.length);
    end.u32(centralSize);
    end.u32(offset);
    end.u16(0);

    return new Blob([...localParts, ...centralParts, end.data], { type: 'application/zip' });
  }
}

export function createZip(files) {
  const zip = new ZipWriter();
  for (const file of files) zip.addFile(file.name, file.data);
  return zip.finish();
}
