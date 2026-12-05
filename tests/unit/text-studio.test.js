import { describe, expect, it } from 'vitest';
import { FONT_CATEGORIES, GOOGLE_FONTS, SYSTEM_FONTS } from '../../js/text-studio/fonts-data.js';
import { allFonts, closestWeight, fontCategoryLabel, fontInfo } from '../../js/text-studio/fonts.js';
import { EASINGS, animationState } from '../../js/text-studio/anim.js';
import { PRESETS, PRESET_GROUPS, PRESET_MAP } from '../../js/text-studio/presets.js';
import { TEMPLATES, TEMPLATE_MAP } from '../../js/text-studio/templates.js';
import { createDefaultProject, createLayer } from '../../js/text-studio/render.js';
import {
  parseProjectJson,
  projectToJson,
  sanitizeProject
} from '../../js/text-studio/projects.js';
import { GifEncoder, encodeGif, lzwEncode } from '../../js/text-studio/gif.js';
import { ZipWriter, createZip } from '../../js/text-studio/zip.js';

const categoryIds = new Set(FONT_CATEGORIES.map((category) => category.id));
const easingIds = new Set(EASINGS.map((easing) => easing.id));

function solidFrame(width, height, rgba) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let index = 0; index < data.length; index += 4) {
    data[index] = rgba[0];
    data[index + 1] = rgba[1];
    data[index + 2] = rgba[2];
    data[index + 3] = rgba[3];
  }
  return { width, height, data };
}

/* Small reference GIF-LZW decoder. The export encoder must stay readable by
 * ordinary decoders when the dictionary grows past 511, 1023 and 2047 codes;
 * this catches the code-width timing bug that corrupts real frames. */
function lzwDecode(bytes, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;
  let dictionary = new Map();
  const reset = () => {
    dictionary = new Map();
    for (let value = 0; value < clearCode; value += 1) dictionary.set(value, [value]);
    codeSize = minCodeSize + 1;
    nextCode = endCode + 1;
  };
  reset();
  let bitPosition = 0;
  const readCode = () => {
    let code = 0;
    for (let bit = 0; bit < codeSize; bit += 1) {
      const byte = bytes[bitPosition >> 3] || 0;
      code |= ((byte >> (bitPosition & 7)) & 1) << bit;
      bitPosition += 1;
    }
    return code;
  };
  const output = [];
  let previous = null;
  while (bitPosition + codeSize <= bytes.length * 8) {
    const code = readCode();
    if (code === clearCode) {
      reset();
      previous = null;
      continue;
    }
    if (code === endCode) break;
    let entry = dictionary.get(code);
    if (!entry) {
      if (code !== nextCode || !previous) throw new Error('Invalid LZW code ' + code);
      entry = [...previous, previous[0]];
    }
    output.push(...entry);
    if (previous && nextCode < 4096) {
      dictionary.set(nextCode, [...previous, entry[0]]);
      nextCode += 1;
      if (nextCode === 1 << codeSize && codeSize < 12) codeSize += 1;
    }
    previous = entry;
  }
  return Uint8Array.from(output);
}

describe('text studio font catalogue', () => {
  it('ships at least 120 Google families plus system fonts', () => {
    expect(GOOGLE_FONTS.length).toBeGreaterThanOrEqual(120);
    expect(SYSTEM_FONTS.length).toBeGreaterThanOrEqual(2);
    expect(allFonts().length).toBe(GOOGLE_FONTS.length + SYSTEM_FONTS.length);
    expect(GOOGLE_FONTS.length).toBe(138);
    expect(GOOGLE_FONTS.length + SYSTEM_FONTS.length).toBe(140);
  });

  it('keeps every family unique and mapped to a known category', () => {
    const families = allFonts().map((font) => font.family);
    expect(new Set(families).size).toBe(families.length);
    for (const font of allFonts()) {
      expect(categoryIds.has(font.category), font.family).toBe(true);
      expect(font.label.length).toBeGreaterThan(2);
      expect(Array.isArray(font.weights)).toBe(true);
      expect(font.weights.length).toBeGreaterThan(0);
      for (const weight of font.weights) {
        expect(weight).toBeGreaterThanOrEqual(100);
        expect(weight).toBeLessThanOrEqual(900);
        expect(weight % 100).toBe(0);
      }
    }
  });

  it('looks up fonts, matches the closest available weight and labels categories', () => {
    expect(fontInfo('Anton').family).toBe('Anton');
    expect(fontInfo('Definitely not a font')).toBe(null);
    expect(closestWeight('Anton', 700)).toBe(400);
    expect(closestWeight('Barlow', 650)).toBe(600);
    expect(fontCategoryLabel('sans')).toBe('Sans Serif');
    expect(fontCategoryLabel('unknown')).toBe('Font');
  });
});

describe('text studio animation presets', () => {
  it('publishes at least 120 presets across exactly ten groups', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(120);
    expect(PRESETS.length).toBe(131);
    expect(PRESET_GROUPS).toHaveLength(10);
    expect(Object.keys(PRESET_MAP)).toHaveLength(PRESETS.length);
  });

  it('uses unique ids, real group references and known easing names', () => {
    const ids = PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    const groups = new Set(PRESET_GROUPS.map((group) => group.id));
    for (const preset of PRESETS) {
      expect(groups.has(preset.group), preset.id).toBe(true);
      expect(preset.entrance, preset.id).toBeTruthy();
      expect(['all', 'char', 'word', 'line'], preset.id).toContain(preset.unit);
      expect(easingIds.has(preset.easing), preset.id).toBe(true);
      expect(preset.duration, preset.id).toBeGreaterThan(0);
      expect(preset.hold, preset.id).toBeGreaterThanOrEqual(0);
      expect(preset.stagger, preset.id).toBeGreaterThanOrEqual(0);
      expect(preset.distance, preset.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('produces finite transform state for every preset, unit and moment', () => {
    const times = [0, 0.15, 0.5, 1, 1.8, 3, 5];
    for (const preset of PRESETS) {
      for (const unitCount of [1, 4]) {
        for (const unitIndex of [0, Math.min(1, unitCount - 1)]) {
          for (const time of times) {
            const state = animationState(
              { animation: { ...preset } },
              time,
              unitIndex,
              unitCount
            );
            for (const key of [
              'alpha',
              'dx',
              'dy',
              'sx',
              'sy',
              'rot',
              'blur',
              'skewX',
              'skewY',
              'glow',
              'rgb',
              'extrude',
              'progress',
              'outProgress'
            ]) {
              expect(Number.isFinite(state[key]), `${preset.id} ${key}`).toBe(true);
            }
            expect(state.alpha, preset.id).toBeGreaterThanOrEqual(0);
            expect(state.alpha, preset.id).toBeLessThanOrEqual(1.01);
          }
        }
      }
    }
  });

  it('composes delay, stagger, hold and exit independently', () => {
    const animation = {
      entrance: 'fade',
      exit: 'fade',
      unit: 'char',
      duration: 1,
      delay: 0.5,
      stagger: 0.25,
      hold: 1,
      repeat: 1,
      loop: false
    };
    const layer = { animation };
    expect(animationState(layer, 0, 0, 3).alpha).toBe(0);
    expect(animationState(layer, 0.5, 0, 3).alpha).toBeCloseTo(0);
    expect(animationState(layer, 0.75, 0, 3).alpha).toBeGreaterThan(0);
    expect(animationState(layer, 1.5, 0, 3).alpha).toBeCloseTo(1);
    expect(animationState(layer, 1, 2, 3).alpha).toBeLessThan(0.2);
    expect(animationState(layer, 2.5, 0, 3).alpha).toBeCloseTo(1);
    expect(animationState(layer, 3.4, 0, 3).alpha).toBeLessThan(1);
  });

  it('plays a finite Repeat count and lets Loop layer repeat forever', () => {
    const base = {
      entrance: 'fade',
      exit: 'fade',
      unit: 'char',
      duration: 1,
      delay: 0,
      stagger: 0,
      hold: 0
    };
    const repeated = { animation: { ...base, repeat: 2, loop: false } };
    const looped = { animation: { ...base, repeat: 1, loop: true } };
    /* Cycle is 1s in + 0.75s out. After two passes the finite animation is
       finished, while the looped layer is already back in its entrance. */
    expect(animationState(repeated, 4, 0, 1).alpha).toBeCloseTo(0.15, 5);
    expect(animationState(looped, 4, 0, 1).alpha).toBeGreaterThan(0.5);
  });
});

describe('text studio templates', () => {
  it('publishes 34 editable templates with unique ids', () => {
    expect(TEMPLATES.length).toBe(34);
    const ids = TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(TEMPLATE_MAP)).toHaveLength(TEMPLATES.length);
  });

  it('only references existing presets, fonts and canvas sizes', () => {
    const families = new Set(allFonts().map((font) => font.family));
    for (const template of TEMPLATES) {
      expect(PRESET_MAP[template.preset], template.id).toBeTruthy();
      expect(families.has(template.layer.font), template.id).toBe(true);
      expect(template.text.trim().length, template.id).toBeGreaterThan(1);
      expect(template.size[0]).toBeGreaterThanOrEqual(64);
      expect(template.size[1]).toBeGreaterThanOrEqual(64);
      expect(['solid', 'gradient', 'transparent', 'image', 'video']).toContain(
        template.background.type
      );
      expect(template.layer.size, template.id).toBeGreaterThan(8);
    }
  });
});

describe('text studio projects', () => {
  it('round-trips a project through JSON without losing text or styles', () => {
    const project = createDefaultProject();
    project.name = 'Round trip';
    project.layers[0].text = 'Hello\nworld';
    project.layers[0].style.font = 'Anton';
    project.layers[0].x = 0.4;
    const json = projectToJson(project);
    const restored = parseProjectJson(json);
    expect(restored.name).toBe('Round trip');
    expect(restored.layers).toHaveLength(1);
    expect(restored.layers[0].text).toBe('Hello\nworld');
    expect(restored.layers[0].style.font).toBe('Anton');
    expect(restored.layers[0].x).toBeCloseTo(0.4);
    expect(restored.selectedId).toBe(restored.layers[0].id);
  });

  it('rejects JSON that is invalid or has no layers', () => {
    expect(() => parseProjectJson('{')).toThrow(/valid JSON/i);
    expect(() => parseProjectJson('{"name":"No layers"}')).toThrow(/no text layers/i);
    expect(() => parseProjectJson('null')).toThrow(/project/i);
  });

  it('clamps hostile values and caps the layer count', () => {
    const layers = Array.from({ length: 30 }, () => createLayer('A'));
    const clean = sanitizeProject({
      width: 999999,
      height: -5,
      fps: 999,
      duration: 0.01,
      background: { type: 'laser', color: 'javascript:alert(1)' },
      layers,
      selectedId: 'missing'
    });
    expect(clean.width).toBe(4096);
    expect(clean.height).toBe(64);
    expect(clean.fps).toBe(60);
    expect(clean.duration).toBe(0.5);
    expect(clean.background.type).toBe('solid');
    expect(clean.layers).toHaveLength(20);
    expect(clean.selectedId).toBe(clean.layers[0].id);
  });
});

describe('text studio local encoders', () => {
  it('writes a valid animated GIF89a with the requested size and trailer', async () => {
    const encoder = new GifEncoder({ width: 4, height: 4, transparent: false });
    encoder.addFrame(solidFrame(4, 4, [255, 0, 0, 255]), 10);
    encoder.addFrame(solidFrame(4, 4, [0, 0, 255, 255]), 10);
    const blob = encoder.finish();
    expect(blob.type).toBe('image/gif');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(bytes.length).toBeGreaterThan(100);
    expect(String.fromCharCode(...bytes.subarray(0, 6))).toBe('GIF89a');
    expect(bytes[6] | (bytes[7] << 8)).toBe(4);
    expect(bytes[8] | (bytes[9] << 8)).toBe(4);
    expect(bytes[bytes.length - 1]).toBe(0x3b);
    const ascii = String.fromCharCode(...bytes);
    expect(ascii.includes('NETSCAPE2.0')).toBe(true);
    const netscape = ascii.indexOf('NETSCAPE2.0');
    expect(bytes[netscape + 11]).toBe(0x03);
    expect(bytes[netscape + 12]).toBe(0x01);
    expect(bytes[netscape + 13] | (bytes[netscape + 14] << 8)).toBe(0);
  });

  it('can write a single-pass GIF when infinite looping is turned off', async () => {
    const encoder = new GifEncoder({ width: 2, height: 2, loop: false });
    encoder.addFrame(solidFrame(2, 2, [255, 255, 255, 255]), 10);
    const bytes = new Uint8Array(await encoder.finish().arrayBuffer());
    const ascii = String.fromCharCode(...bytes);
    const netscape = ascii.indexOf('NETSCAPE2.0');
    expect(netscape).toBeGreaterThan(-1);
    expect(bytes[netscape + 13] | (bytes[netscape + 14] << 8)).toBe(1);
  });

  it('encodes a transparent GIF and a non-empty LZW stream', async () => {
    const encoder = new GifEncoder({ width: 2, height: 2, transparent: true });
    encoder.addFrame(solidFrame(2, 2, [0, 0, 0, 0]), 8);
    const bytes = new Uint8Array(await encoder.finish().arrayBuffer());
    expect(bytes[10]).toBe(0xf7);
    expect(bytes.length).toBeGreaterThan(80);
    const indices = new Uint8Array([0, 1, 2, 1, 0, 3, 3, 2, 1, 0]);
    expect(lzwEncode(indices, 8).length).toBeGreaterThan(3);
    expect(encodeGif([solidFrame(8, 8, [10, 20, 30, 255])], { width: 8, height: 8 })).toBeInstanceOf(Blob);
  });

  it('round-trips LZW frames that grow the dictionary across code widths', () => {
    const indices = new Uint8Array(256 * 256);
    let seed = 123456789;
    for (let index = 0; index < indices.length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      indices[index] = (seed >>> 24) & 0x7f;
    }
    const compressed = lzwEncode(indices, 8);
    const decoded = lzwDecode(compressed, 8);
    expect(decoded.length).toBe(indices.length);
    let mismatch = -1;
    for (let index = 0; index < indices.length; index += 1) {
      if (decoded[index] !== indices[index]) {
        mismatch = index;
        break;
      }
    }
    expect(mismatch).toBe(-1);
  });

  it('writes a ZIP with a central directory and stored file names', async () => {
    const zip = new ZipWriter();
    zip.addFile('frame-01.png', new Uint8Array([1, 2, 3, 4]));
    zip.addFile('frame-02.png', new Uint8Array([5, 6, 7]));
    const bytes = new Uint8Array(await zip.finish().arrayBuffer());
    const text = String.fromCharCode(...bytes);
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(text).toContain('frame-01.png');
    expect(text).toContain('frame-02.png');
    expect(bytes[bytes.length - 22]).toBe(0x50);
    expect(bytes[bytes.length - 21]).toBe(0x4b);
    const entries = bytes[bytes.length - 12] | (bytes[bytes.length - 11] << 8);
    expect(entries).toBe(2);
    const direct = new Uint8Array(
      await createZip([
        { name: 'a.txt', data: new Uint8Array([9]) },
        { name: 'b.txt', data: new Uint8Array([8]) }
      ]).arrayBuffer()
    );
    expect(direct.length).toBeGreaterThan(80);
  });
});
