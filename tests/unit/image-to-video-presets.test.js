import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRESET_ID,
  PRESETS,
  findPreset,
  ratioLabel
} from '../../js/image-to-video/presets.js';

describe('image to video size presets', () => {
  it('covers every social size from the brief exactly once', () => {
    const names = PRESETS.map((preset) => preset.name);
    expect(names).toEqual([
      'Instagram Reels',
      'TikTok Video',
      'YouTube Shorts',
      'Instagram Story',
      'Instagram Feed Portrait',
      'Instagram Square Post',
      'YouTube Video',
      'Facebook Landscape'
    ]);
  });

  it('uses even, encodable dimensions with a matching ratio label', () => {
    for (const preset of PRESETS) {
      expect(preset.width % 2).toBe(0);
      expect(preset.height % 2).toBe(0);
      expect(preset.width).toBeGreaterThanOrEqual(64);
      expect(preset.height).toBeLessThanOrEqual(4096);
      expect(ratioLabel(preset.width, preset.height)).toBe(preset.ratio);
    }
  });

  it('defaults to the recommended vertical preset', () => {
    const preset = findPreset(DEFAULT_PRESET_ID);
    expect(preset.name).toBe('Instagram Reels');
    expect(preset.recommended).toBe(true);
    expect(preset.width).toBe(1080);
    expect(preset.height).toBe(1920);
  });

  it('reduces custom dimensions to the smallest whole ratio', () => {
    expect(ratioLabel(1080, 1350)).toBe('4:5');
    expect(ratioLabel(1920, 1080)).toBe('16:9');
    expect(ratioLabel(160, 160)).toBe('1:1');
    expect(ratioLabel(0, 0)).toBe('1:1');
  });

  it('returns null for an unknown preset id', () => {
    expect(findPreset('nope')).toBe(null);
    expect(findPreset(undefined)).toBe(null);
  });
});
