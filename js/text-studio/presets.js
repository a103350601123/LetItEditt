/* Animation preset catalogue for the LetitEdit animated text studio.
 *
 * Every entry is a parameterised recipe, not a hand-written effect. The
 * renderer implements a small set of primitives (fade, slide, glitch, wave,
 * extrude, ...) and each preset supplies its own unit, timing, direction,
 * easing and styling defaults. Selecting a preset copies those defaults into
 * the layer, where every value remains editable.
 */

const STYLES = {
  clean: {},
  soft: {
    color: '#f8fafc',
    background: '#1d4ed8',
    glow: { color: '#60a5fa', blur: 18 }
  },
  neon: {
    color: '#ecfeff',
    glow: { color: '#22d3ee', blur: 28 },
    stroke: { width: 1, color: '#a5f3fc' },
    background: '#03131c'
  },
  pinkNeon: {
    color: '#fff1f2',
    glow: { color: '#fb7185', blur: 26 },
    stroke: { width: 1, color: '#fecdd3' },
    background: '#1a0612'
  },
  glitch: {
    color: '#f8fafc',
    glow: { color: '#22d3ee', blur: 8 },
    background: '#04070f'
  },
  gold: {
    gradient: { enabled: true, from: '#fff3c4', via: '#f5c542', to: '#a16207', angle: 100 },
    stroke: { width: 1, color: '#fde68a' },
    background: '#0f0d08'
  },
  chrome: {
    gradient: { enabled: true, from: '#f8fafc', via: '#94a3b8', to: '#e2e8f0', angle: 100 },
    stroke: { width: 1, color: '#e2e8f0' },
    background: '#0b1220'
  },
  cinematic: {
    color: '#f5f5f4',
    background: '#080808',
    letterSpacing: 6,
    shadow: { blur: 24, color: 'rgba(0,0,0,.7)', x: 0, y: 10 }
  },
  luxury: {
    color: '#f7e7b4',
    gradient: { enabled: true, from: '#fdf6dc', via: '#d4af37', to: '#8a6d1d', angle: 100 },
    background: '#0c0a06',
    letterSpacing: 8
  },
  minimal: {
    color: '#0f172a',
    background: '#f8fafc',
    letterSpacing: 2
  },
  gaming: {
    color: '#f0fdfa',
    glow: { color: '#2dd4bf', blur: 22 },
    stroke: { width: 2, color: '#0f766e' },
    background: '#04110f'
  },
  editorial: {
    color: '#111827',
    background: '#f4efe6',
    letterSpacing: 1
  },
  paper: {
    color: '#1f2937',
    background: '#f6efe4',
    shadow: { blur: 0, color: 'rgba(31,41,55,.18)', x: 3, y: 4 }
  },
  sale: {
    color: '#fff7ed',
    background: '#c2410c',
    glow: { color: '#fb923c', blur: 16 }
  },
  mono: {
    color: '#d1fae5',
    background: '#04140d'
  },
  candy: {
    gradient: { enabled: true, from: '#fef08a', via: '#fb7185', to: '#818cf8', angle: 90 },
    background: '#170b2e'
  },
  sport: {
    color: '#f8fafc',
    stroke: { width: 3, color: '#dc2626' },
    background: '#0b0f19'
  },
  vhs: {
    color: '#fef9c3',
    glow: { color: '#22d3ee', blur: 10 },
    background: '#160b2b'
  },
  night: {
    color: '#e2e8f0',
    background: '#0b1220'
  },
  sunset: {
    gradient: { enabled: true, from: '#fde68a', via: '#fb7185', to: '#c026d3', angle: 90 },
    background: '#1a0b1e'
  }
};

function P(id, name, group, entrance, opts = {}) {
  const style = STYLES[opts.style || 'clean'] || {};
  const base = {
    id,
    name,
    group,
    entrance,
    exit: 'fade',
    unit: 'all',
    duration: 1.1,
    delay: 0,
    stagger: 0,
    easing: 'easeOutCubic',
    direction: 'up',
    distance: 90,
    fromScale: 0.6,
    toScale: 1,
    rotate: 0,
    blur: 12,
    glow: 0,
    bounce: 1,
    loop: false,
    hold: 2,
    style
  };
  delete opts.style;
  return Object.assign(base, opts);
}

export const PRESET_GROUPS = [
  { id: 'basic', label: 'Basic & Elegant' },
  { id: 'typing', label: 'Typing & Kinetic' },
  { id: 'glitch', label: 'Glitch & Digital' },
  { id: 'neon', label: 'Neon & Light' },
  { id: 'threeD', label: '3D & Dimensional' },
  { id: 'dynamic', label: 'Dynamic & Energetic' },
  { id: 'creative', label: 'Creative & Artistic' },
  { id: 'social', label: 'Social & Creator' },
  { id: 'cinematic', label: 'Cinematic & Broadcast' },
  { id: 'branding', label: 'Brand & Logo' }
];

export const PRESETS = [
  /* ---------- Basic and elegant ---------- */
  P('fade-in', 'Fade In', 'basic', 'fade', { duration: 1 }),
  P('fade-out', 'Fade Out', 'basic', 'fade', { duration: 1, reverse: true }),
  P('fade-in-out', 'Fade In and Out', 'basic', 'fade', { duration: 1, hold: 1.2, exit: 'fade' }),
  P('slide-up', 'Slide Up', 'basic', 'slide', { direction: 'up', distance: 110, duration: 0.9 }),
  P('slide-down', 'Slide Down', 'basic', 'slide', { direction: 'down', distance: 110, duration: 0.9 }),
  P('slide-left', 'Slide Left', 'basic', 'slide', { direction: 'left', distance: 140, duration: 0.9 }),
  P('slide-right', 'Slide Right', 'basic', 'slide', { direction: 'right', distance: 140, duration: 0.9 }),
  P('zoom-in', 'Zoom In', 'basic', 'zoom', { fromScale: 0.45, duration: 0.9 }),
  P('zoom-out', 'Zoom Out', 'basic', 'zoom', { fromScale: 1.8, duration: 0.9 }),
  P('smooth-reveal', 'Smooth Reveal', 'basic', 'smooth', { fromScale: 0.88, distance: 34, duration: 1.3 }),
  P('soft-blur-reveal', 'Soft Blur Reveal', 'basic', 'blur', { blur: 22, duration: 1.4, style: 'night' }),
  P('focus-in', 'Focus In', 'basic', 'blur', { blur: 30, fromScale: 1.18, duration: 1.2 }),
  P('float-in', 'Float In', 'basic', 'float', { distance: 46, duration: 1.6, loop: true, style: 'soft' }),
  P('gentle-scale', 'Gentle Scale', 'basic', 'scale', { fromScale: 0.82, duration: 1.6, easing: 'easeInOutCubic' }),
  P('elegant-rise', 'Elegant Rise', 'basic', 'rise', { distance: 70, rotate: -2, duration: 1.5, style: 'luxury' }),

  /* ---------- Typing and kinetic typography ---------- */
  P('typewriter', 'Typewriter', 'typing', 'type', { unit: 'char', stagger: 0.055, duration: 0.05, easing: 'linear', style: 'mono' }),
  P('reverse-typewriter', 'Reverse Typewriter', 'typing', 'type', { unit: 'char', stagger: 0.055, duration: 0.05, reverse: true, easing: 'linear', style: 'mono' }),
  P('character-by-character', 'Character by Character', 'typing', 'fade', { unit: 'char', stagger: 0.05, duration: 0.5, direction: 'up', distance: 18 }),
  P('word-by-word', 'Word by Word', 'typing', 'fade', { unit: 'word', stagger: 0.16, duration: 0.6, direction: 'up', distance: 24 }),
  P('line-by-line', 'Line by Line', 'typing', 'slide', { unit: 'line', stagger: 0.25, duration: 0.8, direction: 'up', distance: 40 }),
  P('letter-stagger', 'Letter Stagger', 'typing', 'stagger', { unit: 'char', stagger: 0.04, duration: 0.7, distance: 40 }),
  P('word-stagger', 'Word Stagger', 'typing', 'stagger', { unit: 'word', stagger: 0.12, duration: 0.7, distance: 30 }),
  P('split-text-reveal', 'Split Text Reveal', 'typing', 'reveal', { unit: 'char', stagger: 0.025, duration: 0.8, direction: 'up' }),
  P('kinetic-pop', 'Kinetic Pop', 'typing', 'pop', { unit: 'char', stagger: 0.045, duration: 0.5, fromScale: 0.2, style: 'candy' }),
  P('bounce-words', 'Bounce Words', 'typing', 'bounce', { unit: 'word', stagger: 0.14, duration: 0.9, distance: 60, style: 'soft' }),
  P('elastic-words', 'Elastic Words', 'typing', 'elastic', { unit: 'word', stagger: 0.13, duration: 1, fromScale: 0.3 }),
  P('rolling-text', 'Rolling Text', 'typing', 'roll', { unit: 'word', stagger: 0.14, duration: 0.9, rotate: 180 }),
  P('flip-characters', 'Flip Characters', 'typing', 'flip', { unit: 'char', stagger: 0.035, duration: 0.6 }),
  P('wave-letters', 'Wave Letters', 'typing', 'wave', { unit: 'char', stagger: 0.04, duration: 1, loop: true, distance: 22 }),
  P('text-cascade', 'Text Cascade', 'typing', 'cascade', { unit: 'word', stagger: 0.1, duration: 0.8, distance: 80, rotate: 8 }),

  /* ---------- Glitch and digital ---------- */
  P('digital-glitch', 'Digital Glitch', 'glitch', 'glitch', { duration: 0.9, loop: true, style: 'glitch' }),
  P('rgb-split', 'RGB Split', 'glitch', 'rgb', { duration: 0.9, loop: true, style: 'glitch' }),
  P('cyber-glitch', 'Cyber Glitch', 'glitch', 'glitch', { unit: 'char', stagger: 0.02, duration: 0.8, distance: 18, style: 'glitch' }),
  P('pixel-reveal', 'Pixel Reveal', 'glitch', 'pixel', { duration: 1.2, style: 'glitch' }),
  P('digital-decode', 'Digital Decode', 'glitch', 'decode', { duration: 1.4, style: 'mono' }),
  P('scramble-text', 'Scramble Text', 'glitch', 'decode', { duration: 1.6, scramble: true, style: 'mono' }),
  P('terminal-typing', 'Terminal Typing', 'glitch', 'type', { unit: 'char', stagger: 0.05, duration: 0.04, cursor: true, easing: 'linear', style: 'mono' }),
  P('matrix-reveal', 'Matrix Reveal', 'glitch', 'decode', { unit: 'char', stagger: 0.02, duration: 1.2, scramble: true, style: 'mono' }),
  P('scanline-reveal', 'Scanline Reveal', 'glitch', 'scanline', { duration: 1.3, style: 'mono' }),
  P('holographic-flicker', 'Holographic Flicker', 'glitch', 'flicker', { duration: 1.4, loop: true, style: 'neon' }),
  P('digital-distortion', 'Digital Distortion', 'glitch', 'distort', { duration: 1, loop: true, style: 'glitch' }),
  P('signal-interference', 'Signal Interference', 'glitch', 'glitch', { duration: 1.2, loop: true, unit: 'word', style: 'vhs' }),

  /* ---------- Neon and light ---------- */
  P('neon-glow', 'Neon Glow', 'neon', 'neon', { duration: 1.2, loop: true, style: 'neon' }),
  P('neon-flicker', 'Neon Flicker', 'neon', 'flicker', { duration: 1, loop: true, style: 'pinkNeon' }),
  P('light-sweep', 'Light Sweep', 'neon', 'sweep', { duration: 1.4, loop: true, style: 'chrome' }),
  P('shimmer', 'Shimmer', 'neon', 'shine', { duration: 1.4, loop: true, style: 'gold' }),
  P('metallic-shine', 'Metallic Shine', 'neon', 'shine', { duration: 1.6, loop: true, style: 'chrome' }),
  P('golden-reveal', 'Golden Reveal', 'neon', 'gold', { duration: 1.5, style: 'gold' }),
  P('chrome-reveal', 'Chrome Reveal', 'neon', 'shine', { duration: 1.4, style: 'chrome' }),
  P('laser-reveal', 'Laser Reveal', 'neon', 'laser', { duration: 1.1, style: 'neon' }),
  P('glow-pulse', 'Glow Pulse', 'neon', 'glowPulse', { duration: 1.2, loop: true, style: 'neon' }),
  P('radiant-reveal', 'Radiant Reveal', 'neon', 'neon', { duration: 1.6, fromScale: 0.7, style: 'sunset' }),
  P('sparkle-reveal', 'Sparkle Reveal', 'neon', 'sparkle', { duration: 1.4, style: 'gold' }),
  P('flash-reveal', 'Flash Reveal', 'neon', 'flash', { duration: 1, style: 'clean' }),

  /* ---------- 3D and dimensional ---------- */
  P('3d-flip', '3D Flip', 'threeD', 'flip3d', { duration: 1.2, style: 'night' }),
  P('perspective-rotate', 'Perspective Rotate', 'threeD', 'perspective', { duration: 1.2, rotate: 16, style: 'night' }),
  P('rotate-x', 'Rotate X', 'threeD', 'flip3d', { duration: 1, axis: 'x', style: 'night' }),
  P('rotate-y', 'Rotate Y', 'threeD', 'flip3d', { duration: 1, axis: 'y', style: 'night' }),
  P('rotate-z', 'Rotate Z', 'threeD', 'rotateZ', { duration: 1, rotate: 25, style: 'night' }),
  P('depth-zoom', 'Depth Zoom', 'threeD', 'depth', { duration: 1.2, fromScale: 2.2, blur: 16, style: 'night' }),
  P('perspective-slide', 'Perspective Slide', 'threeD', 'perspective', { duration: 1.1, direction: 'left', distance: 120, style: 'night' }),
  P('layered-shadow-reveal', 'Layered Shadow Reveal', 'threeD', 'layered', { duration: 1.3, distance: 18, style: 'sunset' }),
  P('extruded-text', 'Extruded Text', 'threeD', 'extrude', { duration: 1.2, distance: 14, style: 'sport' }),
  P('floating-3d', 'Floating 3D Style', 'threeD', 'float3d', { duration: 1.4, loop: true, distance: 14, style: 'night' }),
  P('3d-bounce', '3D Bounce', 'threeD', 'bounce3d', { duration: 1.1, distance: 70, style: 'candy' }),
  P('tilt-reveal', 'Tilt Reveal', 'threeD', 'tilt', { duration: 1.1, rotate: 10, style: 'night' }),

  /* ---------- Dynamic and energetic ---------- */
  P('slam-in', 'Slam In', 'dynamic', 'slam', { duration: 0.55, distance: 260, easing: 'easeOutBack', style: 'sport' }),
  P('punch-in', 'Punch In', 'dynamic', 'punch', { duration: 0.5, fromScale: 1.9, style: 'sale' }),
  P('bounce-in', 'Bounce In', 'dynamic', 'bounce', { duration: 0.9, distance: 130, style: 'candy' }),
  P('elastic-pop', 'Elastic Pop', 'dynamic', 'elastic', { duration: 1, fromScale: 0.1, style: 'candy' }),
  P('overshoot-scale', 'Overshoot Scale', 'dynamic', 'pop', { duration: 0.7, fromScale: 0.3, style: 'soft' }),
  P('shake', 'Shake', 'dynamic', 'shake', { duration: 1, loop: true, distance: 8, style: 'sport' }),
  P('wiggle', 'Wiggle', 'dynamic', 'wiggle', { duration: 1.2, loop: true, rotate: 4, style: 'candy' }),
  P('swing', 'Swing', 'dynamic', 'swing', { duration: 1.4, loop: true, rotate: 10, style: 'soft' }),
  P('rubber-band', 'Rubber Band', 'dynamic', 'rubber', { duration: 1, loop: true, style: 'candy' }),
  P('spin-in', 'Spin In', 'dynamic', 'spin', { duration: 1, rotate: 300, style: 'sunset' }),
  P('spiral-reveal', 'Spiral Reveal', 'dynamic', 'spiral', { duration: 1.3, distance: 180, rotate: 260, style: 'sunset' }),
  P('fast-zoom', 'Fast Zoom', 'dynamic', 'zoom', { duration: 0.45, fromScale: 0.2, style: 'sale' }),
  P('impact-reveal', 'Impact Reveal', 'dynamic', 'slam', { duration: 0.6, distance: 180, fromScale: 1.4, style: 'sport' }),
  P('explosive-pop', 'Explosive Pop', 'dynamic', 'pop', { duration: 0.8, fromScale: 0.05, unit: 'char', stagger: 0.03, style: 'sale' }),

  /* ---------- Creative and artistic ---------- */
  P('wave-motion', 'Wave Motion', 'creative', 'wave', { unit: 'char', duration: 1.2, loop: true, distance: 18, style: 'sunset' }),
  P('liquid-reveal', 'Liquid Reveal', 'creative', 'liquid', { duration: 1.4, style: 'sunset' }),
  P('mask-reveal', 'Mask Reveal', 'creative', 'mask', { duration: 1.3, style: 'night' }),
  P('circular-reveal', 'Circular Reveal', 'creative', 'circle', { duration: 1.3, style: 'sunset' }),
  P('wipe-reveal', 'Wipe Reveal', 'creative', 'wipe', { duration: 1.1, direction: 'right', style: 'editorial' }),
  P('brush-reveal', 'Brush Reveal', 'creative', 'brush', { duration: 1.2, style: 'paper' }),
  P('handwriting-reveal', 'Handwriting Reveal', 'creative', 'handwriting', { duration: 2, unit: 'char', stagger: 0.04, style: 'paper' }),
  P('path-reveal', 'Path Reveal', 'creative', 'path', { duration: 1.4, distance: 120, style: 'soft' }),
  P('morph-transition', 'Text Morph-style Transition', 'creative', 'morph', { duration: 1.2, unit: 'char', stagger: 0.03, fromScale: 0.4, rotate: 20, style: 'candy' }),
  P('ribbon-reveal', 'Ribbon Reveal', 'creative', 'ribbon', { duration: 1.2, style: 'sale' }),
  P('vertical-stretch', 'Vertical Stretch', 'creative', 'stretch', { duration: 1, axis: 'y', fromScale: 0.2, style: 'sport' }),
  P('horizontal-stretch', 'Horizontal Stretch', 'creative', 'stretch', { duration: 1, axis: 'x', fromScale: 0.2, style: 'sport' }),
  P('distorted-wave', 'Distorted Wave', 'creative', 'distort', { unit: 'char', duration: 1.4, loop: true, distance: 10, style: 'vhs' }),
  P('floating-letters', 'Floating Letters', 'creative', 'floatLetters', { unit: 'char', duration: 1.6, loop: true, distance: 14, style: 'sunset' }),

  /* ---------- Social, cinematic and branding ---------- */
  P('cinematic-title', 'Cinematic Title', 'cinematic', 'cinematic', { duration: 2, style: 'cinematic' }),
  P('movie-trailer-title', 'Movie Trailer Title', 'cinematic', 'cinematic', { duration: 2.4, fromScale: 1.25, style: 'cinematic' }),
  P('gaming-title', 'Gaming Title', 'cinematic', 'gaming', { duration: 0.9, style: 'gaming' }),
  P('streamer-alert', 'Streamer Alert', 'cinematic', 'subscribe', { duration: 1.1, unit: 'char', stagger: 0.02, style: 'gaming' }),
  P('social-media-hook', 'Social Media Hook', 'social', 'hook', { duration: 0.8, fromScale: 0.7, style: 'candy' }),
  P('bold-caption-reveal', 'Bold Caption Reveal', 'social', 'caption', { duration: 0.8, unit: 'word', stagger: 0.08, style: 'clean' }),
  P('lower-third-reveal', 'Lower Third Reveal', 'social', 'lowerThird', { duration: 1, direction: 'left', distance: 120, style: 'clean' }),
  P('quote-reveal', 'Quote Reveal', 'social', 'quote', { duration: 1.6, style: 'paper' }),
  P('luxury-brand-reveal', 'Luxury Brand Reveal', 'branding', 'cinematic', { duration: 2, style: 'luxury' }),
  P('minimal-logo-reveal', 'Minimal Logo Reveal', 'branding', 'logo', { duration: 1.6, style: 'minimal' }),
  P('sports-headline', 'Sports Headline', 'cinematic', 'slam', { duration: 0.6, distance: 160, style: 'sport' }),
  P('retro-vhs-title', 'Retro VHS Title', 'cinematic', 'glitch', { duration: 1.4, loop: true, style: 'vhs' }),
  P('newspaper-headline', 'Newspaper Headline', 'cinematic', 'type', { duration: 0.9, style: 'editorial' }),
  P('magazine-title', 'Magazine Title', 'cinematic', 'cinematic', { duration: 1.5, style: 'editorial' }),
  P('editorial-title', 'Editorial Title', 'cinematic', 'rise', { duration: 1.4, distance: 40, style: 'editorial' }),
  P('youtube-intro-title', 'YouTube Intro Title', 'social', 'punch', { duration: 0.9, fromScale: 0.6, style: 'sale' }),
  P('youtube-outro-title', 'YouTube Outro Title', 'social', 'zoom', { duration: 1, fromScale: 0.8, style: 'clean' }),
  P('product-promotion-title', 'Product Promotion Title', 'social', 'slide', { duration: 0.9, direction: 'up', distance: 70, style: 'minimal' }),
  P('sale-announcement', 'Sale Announcement', 'social', 'punch', { duration: 0.8, fromScale: 0.4, style: 'sale' }),
  P('event-announcement', 'Event Announcement', 'social', 'rise', { duration: 1.2, distance: 60, style: 'sunset' }),
  P('countdown-title', 'Countdown Title', 'social', 'countdown', { duration: 1, unit: 'char', stagger: 0.1, style: 'sport' }),
  P('subscribe-animation', 'Subscribe Animation', 'social', 'subscribe', { duration: 0.9, style: 'sale' }),
  P('welcome-title', 'Welcome Title', 'social', 'smooth', { duration: 1.4, distance: 30, style: 'soft' }),
  P('congratulations-title', 'Congratulations Title', 'cinematic', 'sparkle', { duration: 1.6, style: 'gold' }),
  P('thank-you-animation', 'Thank You Animation', 'social', 'fade', { duration: 1.4, unit: 'word', stagger: 0.18, style: 'sunset' }),
  P('end-card-title', 'End Card Title', 'cinematic', 'cinematic', { duration: 1.8, style: 'night' }),
  /* ---------- Brand and logo ---------- */
  P('brand-sting', 'Brand Sting', 'branding', 'punch', { duration: 0.7, fromScale: 0.35, style: 'luxury' }),
  P('tagline-reveal', 'Tagline Reveal', 'branding', 'rise', { duration: 1.5, distance: 46, style: 'editorial' }),
  P('monogram-reveal', 'Monogram Reveal', 'branding', 'logo', { duration: 1.4, fromScale: 0.55, style: 'chrome' }),
  P('hero-title', 'Hero Title', 'branding', 'smooth', { duration: 1.3, distance: 38, style: 'night' }),
  P('business-card-title', 'Business Card Title', 'branding', 'slide', { duration: 0.9, direction: 'up', distance: 50, style: 'paper' }),
  P('logo-shimmer', 'Logo Shimmer', 'branding', 'shine', { duration: 1.8, loop: true, style: 'gold' }),
  P('signature-reveal', 'Signature Reveal', 'branding', 'handwriting', { duration: 2.2, unit: 'char', stagger: 0.05, style: 'paper' }),


  /* ---------- Additional genuinely distinct designs ---------- */
  P('spotlight-reveal', 'Spotlight Reveal', 'creative', 'circle', { duration: 1.5, direction: 'up', style: 'cinematic' }),
  P('neon-outline', 'Neon Outline', 'neon', 'neon', { duration: 1.3, loop: true, style: 'pinkNeon', strokeOnly: true }),
  P('paper-cut', 'Paper Cut', 'creative', 'layered', { duration: 1.2, distance: 10, style: 'paper' }),
  P('liquid-metal', 'Liquid Metal', 'neon', 'shine', { duration: 1.8, loop: true, style: 'chrome' })
];

export const PRESET_MAP = Object.fromEntries(PRESETS.map((preset) => [preset.id, preset]));
