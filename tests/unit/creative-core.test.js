import { describe, expect, it } from 'vitest';
import {
  collageLayout, coverCrop, mergerSize, rgbToHex, rgbToHsl, extractPalette,
  applyFilterToPixels, asciiFromLuminance, buildIco, parseImageMetadata,
  formatSubtitleTime, parseSubtitleTime, buildSubtitles, parseSubtitles,
  parseYouTubeId, youtubeThumbUrl, fancyFonts, hashtagSets, twitterCount,
  formatSocialPost, templateIdeas, outputName, validateCreativeFile
} from '../../js/creative-tools/creative-core.js';

describe('collage and merger layout', () => {
  it('lays out 4 photos in a 2x2 grid inside the canvas', () => {
    const cells = collageLayout(4, 1200, 1200, 12, 'auto');
    expect(cells).toHaveLength(4);
    for (const cell of cells) {
      expect(cell.x).toBeGreaterThanOrEqual(0);
      expect(cell.x + cell.width).toBeLessThanOrEqual(1200);
      expect(cell.y + cell.height).toBeLessThanOrEqual(1200);
    }
  });
  it('stretches the last row and supports row/column modes', () => {
    expect(collageLayout(3, 900, 600, 10, 'row')).toHaveLength(3);
    expect(collageLayout(3, 900, 600, 10, 'column')[2].y).toBeGreaterThan(300);
    const cells = collageLayout(5, 1200, 800, 10, 'auto');
    expect(cells[4].x + cells[4].width).toBeLessThanOrEqual(1200);
  });
  it('cover-crops to the target aspect', () => {
    const crop = coverCrop(2000, 1000, 500, 500);
    expect(crop.width).toBe(1000);
    expect(crop.height).toBe(1000);
    expect(crop.x).toBe(500);
  });
  it('computes merger sizes', () => {
    expect(mergerSize([{ width: 100, height: 50 }, { width: 100, height: 100 }], 'horizontal', 10))
      .toEqual({ width: 310, height: 100 }); // first photo scales to common height
    expect(mergerSize([{ width: 100, height: 50 }], 'vertical').height).toBe(50);
    expect(mergerSize([], 'grid')).toBeNull();
  });
});

describe('colour', () => {
  it('converts rgb to hex and hsl', () => {
    expect(rgbToHex(37, 99, 235)).toBe('#2563EB');
    expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
  });
  it('extracts dominant palette colours', () => {
    const data = new Uint8ClampedArray([
      255, 0, 0, 255, 250, 10, 10, 255, 0, 0, 255, 255, 0, 0, 250, 255
    ]);
    const palette = extractPalette(data, 2);
    expect(palette).toHaveLength(2);
    expect(palette[0].share).toBe(50);
  });
  it('applies grayscale, sepia and invert', () => {
    const px = new Uint8ClampedArray([100, 150, 200, 255]);
    const gray = applyFilterToPixels(px, 'grayscale');
    expect(gray[0]).toBe(gray[1]);
    expect(gray[1]).toBe(gray[2]);
    expect(applyFilterToPixels(px, 'invert')[0]).toBe(155);
    expect(applyFilterToPixels(px, 'sepia')[0]).toBeGreaterThan(applyFilterToPixels(px, 'sepia')[2]);
  });
});

describe('ascii and favicon', () => {
  it('maps luminance to characters and inverts', () => {
    const dark = asciiFromLuminance([0, 255], 2, 1, {});
    expect(dark[0]).toBe('@');
    const inverted = asciiFromLuminance([0, 255], 2, 1, { invert: true });
    expect(inverted[0]).toBe(' ');
  });
  it('builds a valid ICO container', () => {
    const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
    const ico = buildIco([{ size: 16, png }, { size: 32, png }]);
    expect(ico[0]).toBe(0);
    expect(ico[2]).toBe(1);
    expect(ico[4]).toBe(2);
    expect(ico.length).toBe(6 + 32 + png.length * 2);
    expect(buildIco([])).toBeNull();
  });
});

describe('metadata parsing', () => {
  it('reads PNG dimensions and text chunks', () => {
    const bytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, // IHDR length+type
      0, 0, 3, 0x20, 0, 0, 2, 0x58, 8, 6, 0, 0, 0, // 800x600
      0, 0, 0, 0, // CRC placeholder
      0, 0, 0, 9, 0x74, 0x45, 0x58, 0x74, // tEXt
      0x41, 0x75, 0x74, 0x68, 0x6f, 0x72, 0, 0x58, 0x59,
      0, 0, 0, 0,
      0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0
    ]);
    const meta = parseImageMetadata(bytes);
    expect(meta.format).toBe('PNG');
    expect(meta.fields.Width).toBe(800);
    expect(meta.fields.Height).toBe(600);
    expect(meta.textChunks).toContain('Author');
  });
  it('handles garbage bytes without throwing', () => {
    expect(parseImageMetadata(new Uint8Array([1, 2, 3])).format).toBe('unknown');
    expect(parseImageMetadata(null).format).toBe('unknown');
  });
});

describe('subtitles', () => {
  it('formats and parses times', () => {
    expect(formatSubtitleTime(3661.5, 'srt')).toBe('01:01:01,500');
    expect(formatSubtitleTime(61.25, 'vtt')).toBe('00:01:01.250');
    expect(parseSubtitleTime('00:01:01,500')).toBe(61.5);
    expect(parseSubtitleTime('nope')).toBeNull();
  });
  it('builds and round-trips SRT and VTT', () => {
    const cues = [
      { start: 2.5, end: 5, text: 'Second' },
      { start: 0, end: 2.5, text: 'First' }
    ];
    const srt = buildSubtitles(cues, 'srt');
    expect(srt).toContain('1\n00:00:00,000 --> 00:00:02,500\nFirst');
    expect(parseSubtitles(srt)).toEqual([
      { start: 0, end: 2.5, text: 'First' },
      { start: 2.5, end: 5, text: 'Second' }
    ]);
    const vtt = buildSubtitles(cues, 'vtt');
    expect(vtt.startsWith('WEBVTT')).toBe(true);
    expect(parseSubtitles(vtt)).toHaveLength(2);
  });
});

describe('social logic', () => {
  it('parses YouTube ids and builds thumbnail urls', () => {
    expect(parseYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?t=3')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(parseYouTubeId('not a link')).toBeNull();
    expect(youtubeThumbUrl('dQw4w9WgXcQ', 'hqdefault'))
      .toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(youtubeThumbUrl('bad', 'hqdefault')).toBeNull();
  });
  it('transforms fancy fonts', () => {
    const fonts = fancyFonts('Abc 123');
    expect(fonts.length).toBeGreaterThanOrEqual(10);
    expect(fonts.find((f) => f.id === 'bold').text).not.toBe('Abc 123');
    expect(fonts.find((f) => f.id === 'circled').text).toContain('Ⓐ');
  });
  it('builds hashtag sets', () => {
    const sets = hashtagSets('home baking', { topic: 'food' });
    expect(sets).toHaveLength(3);
    expect(sets[0].text).toContain('#homebaking');
    expect(hashtagSets('')).toEqual([]);
  });
  it('counts X characters weighted', () => {
    expect(twitterCount('hello').count).toBe(5);
    expect(twitterCount('see https://example.com/very/long/path here').count).toBe(4 + 23 + 5);
    expect(twitterCount('你好').count).toBe(4);
    expect(twitterCount('a'.repeat(281)).remaining).toBe(-1);
  });
  it('formats social posts per platform', () => {
    expect(formatSocialPost('Line one\n\nLine two', 'instagram')).toContain('⠀');
    expect(formatSocialPost('Para one\nstill one\n\nPara two', 'linkedin'))
      .toBe('Para one still one\n\nPara two');
  });
  it('generates template ideas', () => {
    expect(templateIdeas('learn photography', 'title')[0]).toContain('Learn Photography');
    expect(templateIdeas('', 'caption')).toEqual([]);
  });
});

describe('misc', () => {
  it('names outputs and validates files', () => {
    expect(outputName('My Photo!.jpg', 'collage', 'png')).toBe('My-Photo-collage.png');
    expect(validateCreativeFile(null)).toBeTruthy();
    expect(validateCreativeFile({ size: 100, type: 'text/plain' }, 'image')).toBeTruthy();
    expect(validateCreativeFile({ size: 100, type: 'image/png' }, 'image')).toBeNull();
  });
});
