/* Size presets for the Image to Video Generator.
 * These are output canvases, not decorative labels: every value is used by the
 * preview and by the export worker. */

export const PRESETS = [
  {
    id: 'reels',
    name: 'Instagram Reels',
    width: 1080,
    height: 1920,
    ratio: '9:16',
    use: 'Full-screen vertical video with music',
    recommended: true
  },
  {
    id: 'tiktok',
    name: 'TikTok Video',
    width: 1080,
    height: 1920,
    ratio: '9:16',
    use: 'Vertical short video for TikTok',
    recommended: false
  },
  {
    id: 'shorts',
    name: 'YouTube Shorts',
    width: 1080,
    height: 1920,
    ratio: '9:16',
    use: 'Vertical short video for YouTube',
    recommended: false
  },
  {
    id: 'story',
    name: 'Instagram Story',
    width: 1080,
    height: 1920,
    ratio: '9:16',
    use: 'Full-screen story with photo motion',
    recommended: false
  },
  {
    id: 'feed-portrait',
    name: 'Instagram Feed Portrait',
    width: 1080,
    height: 1350,
    ratio: '4:5',
    use: 'Portrait feed post with extra height',
    recommended: false
  },
  {
    id: 'square',
    name: 'Instagram Square Post',
    width: 1080,
    height: 1080,
    ratio: '1:1',
    use: 'Square feed post for any platform',
    recommended: false
  },
  {
    id: 'youtube',
    name: 'YouTube Video',
    width: 1920,
    height: 1080,
    ratio: '16:9',
    use: 'Landscape video for YouTube',
    recommended: false
  },
  {
    id: 'facebook',
    name: 'Facebook Landscape',
    width: 1920,
    height: 1080,
    ratio: '16:9',
    use: 'Landscape video for Facebook',
    recommended: false
  }
];

export const DEFAULT_PRESET_ID = 'reels';

export function findPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || null;
}

export function ratioLabel(width, height) {
  const w = Math.max(1, Math.round(Number(width) || 1));
  const h = Math.max(1, Math.round(Number(height) || 1));
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const divisor = gcd(w, h);
  return `${Math.round(w / divisor)}:${Math.round(h / divisor)}`;
}
