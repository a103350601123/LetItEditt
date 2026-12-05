/* Editable starting designs for the animated text studio.
 *
 * A template is a full project fragment: canvas, background, one text layer
 * and an animation preset. Applying one replaces the current project, so the
 * result is a real editable document rather than a picture.
 */

export const TEMPLATES = [
  {
    id: 'youtube-intro',
    name: 'YouTube Intro',
    tags: ['youtube', 'intro', 'channel'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#0f172a', to: '#1d4ed8', angle: 135 },
    preset: 'punch-in',
    text: 'YOUR CHANNEL',
    layer: { font: 'Anton', weight: 400, size: 128, letterSpacing: 4, color: '#ffffff', uppercase: true }
  },
  {
    id: 'youtube-outro',
    name: 'YouTube Outro',
    tags: ['youtube', 'outro', 'end'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#111827', to: '#0b1220', angle: 160 },
    preset: 'cinematic-title',
    text: 'THANKS FOR WATCHING',
    layer: { font: 'Bebas Neue', weight: 400, size: 112, letterSpacing: 6, color: '#f8fafc' }
  },
  {
    id: 'gaming-title',
    name: 'Gaming Title',
    tags: ['gaming', 'stream', 'title'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#04110f', to: '#0f766e', angle: 120 },
    preset: 'gaming-title',
    text: 'GAME OVER',
    layer: { font: 'Orbitron', weight: 800, size: 120, color: '#f0fdfa', stroke: { width: 3, color: '#14b8a6' } }
  },
  {
    id: 'stream-alert',
    name: 'Stream Alert',
    tags: ['stream', 'alert', 'twitch'],
    size: [1280, 720],
    background: { type: 'solid', color: '#2e1065' },
    preset: 'streamer-alert',
    text: 'NEW FOLLOWER!',
    layer: { font: 'Bungee', weight: 400, size: 96, color: '#fef08a' }
  },
  {
    id: 'instagram-story',
    name: 'Instagram Story Headline',
    tags: ['instagram', 'story', 'social'],
    size: [1080, 1920],
    background: { type: 'gradient', from: '#fdf2f8', to: '#c026d3', angle: 160 },
    preset: 'social-media-hook',
    text: 'BIG NEWS',
    layer: { font: 'Archivo Black', weight: 400, size: 150, color: '#ffffff', align: 'center' }
  },
  {
    id: 'reels-hook',
    name: 'Reels Hook',
    tags: ['reels', 'instagram', 'hook'],
    size: [1080, 1920],
    background: { type: 'solid', color: '#0b1220' },
    preset: 'bold-caption-reveal',
    text: 'WAIT FOR IT…',
    layer: { font: 'Anton', weight: 400, size: 160, color: '#fef08a', uppercase: true }
  },
  {
    id: 'tiktok-title',
    name: 'TikTok Title',
    tags: ['tiktok', 'vertical', 'hook'],
    size: [1080, 1920],
    background: { type: 'gradient', from: '#111827', to: '#be123c', angle: 140 },
    preset: 'impact-reveal',
    text: 'POV: YOU FOUND IT',
    layer: { font: 'Montserrat', weight: 900, size: 128, color: '#ffffff' }
  },
  {
    id: 'podcast-title',
    name: 'Podcast Title',
    tags: ['podcast', 'audio', 'cover'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#111827' },
    preset: 'minimal-logo-reveal',
    text: 'THE DAILY SIGNAL',
    layer: { font: 'DM Serif Display', weight: 400, size: 96, color: '#f8fafc', letterSpacing: 2 }
  },
  {
    id: 'cinematic-title',
    name: 'Cinematic Title',
    tags: ['cinematic', 'film', 'trailer'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#050505', to: '#1c1917', angle: 120 },
    preset: 'movie-trailer-title',
    text: 'THE LAST LIGHT',
    layer: { font: 'Cinzel', weight: 600, size: 104, color: '#f5f5f4', letterSpacing: 8 }
  },
  {
    id: 'luxury-brand',
    name: 'Luxury Brand Title',
    tags: ['luxury', 'brand', 'logo'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#0c0a06' },
    preset: 'luxury-brand-reveal',
    text: 'MAISON NOIR',
    layer: { font: 'Cormorant Garamond', weight: 500, size: 92, letterSpacing: 10, color: '#f7e7b4' }
  },
  {
    id: 'sale-announcement',
    name: 'Sale Announcement',
    tags: ['sale', 'promo', 'commerce'],
    size: [1080, 1080],
    background: { type: 'gradient', from: '#c2410c', to: '#7c2d12', angle: 135 },
    preset: 'sale-announcement',
    text: '50% OFF',
    layer: { font: 'Alfa Slab One', weight: 400, size: 160, color: '#fff7ed' }
  },
  {
    id: 'product-promotion',
    name: 'Product Promotion',
    tags: ['product', 'promo', 'brand'],
    size: [1080, 1350],
    background: { type: 'gradient', from: '#f8fafc', to: '#dbeafe', angle: 160 },
    preset: 'product-promotion-title',
    text: 'NEW DROP',
    layer: { font: 'Outfit', weight: 800, size: 130, color: '#0f172a' }
  },
  {
    id: 'event-announcement',
    name: 'Event Announcement',
    tags: ['event', 'live', 'announcement'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#1a0b1e', to: '#c026d3', angle: 130 },
    preset: 'event-announcement',
    text: 'LIVE TONIGHT',
    layer: { font: 'Poppins', weight: 700, size: 108, color: '#fdf4ff' }
  },
  {
    id: 'birthday',
    name: 'Birthday Greeting',
    tags: ['birthday', 'greeting', 'celebration'],
    size: [1080, 1080],
    background: { type: 'gradient', from: '#fef3c7', to: '#f9a8d4', angle: 140 },
    preset: 'sparkle-reveal',
    text: 'HAPPY BIRTHDAY',
    layer: { font: 'Pacifico', weight: 400, size: 104, color: '#9d174d' }
  },
  {
    id: 'congratulations',
    name: 'Congratulations',
    tags: ['congrats', 'celebration', 'greeting'],
    size: [1080, 1080],
    background: { type: 'gradient', from: '#0f172a', to: '#a16207', angle: 140 },
    preset: 'congratulations-title',
    text: 'CONGRATULATIONS',
    layer: { font: 'Playfair Display', weight: 700, size: 96, letterSpacing: 2, color: '#fef3c7' }
  },
  {
    id: 'thank-you',
    name: 'Thank-You Message',
    tags: ['thank you', 'outro', 'message'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#1a0b1e', to: '#be185d', angle: 150 },
    preset: 'thank-you-animation',
    text: 'THANK YOU',
    layer: { font: 'Fraunces', weight: 600, size: 130, color: '#ffe4e6' }
  },
  {
    id: 'quote-card',
    name: 'Quote Card',
    tags: ['quote', 'typography', 'social'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#f6efe4' },
    preset: 'quote-reveal',
    text: '“STAY CURIOUS.”',
    layer: { font: 'Playfair Display', weight: 500, size: 92, color: '#1f2937' }
  },
  {
    id: 'motivational',
    name: 'Motivational Quote',
    tags: ['motivation', 'quote', 'vertical'],
    size: [1080, 1920],
    background: { type: 'gradient', from: '#0b1220', to: '#1d4ed8', angle: 160 },
    preset: 'bold-caption-reveal',
    text: 'KEEP GOING',
    layer: { font: 'Montserrat', weight: 900, size: 170, color: '#f8fafc' }
  },
  {
    id: 'music-title',
    name: 'Music Title',
    tags: ['music', 'album', 'cover'],
    size: [1080, 1080],
    background: { type: 'gradient', from: '#170b2e', to: '#4c1d95', angle: 130 },
    preset: 'neon-glow',
    text: 'MIDNIGHT EP',
    layer: { font: 'Syncopate', weight: 700, size: 84, color: '#e0f2fe', letterSpacing: 6 }
  },
  {
    id: 'sports-headline',
    name: 'Sports Headline',
    tags: ['sports', 'headline', 'news'],
    size: [1280, 720],
    background: { type: 'solid', color: '#0b0f19' },
    preset: 'sports-headline',
    text: 'GAME DAY',
    layer: { font: 'Teko', weight: 700, size: 170, color: '#f8fafc', stroke: { width: 3, color: '#dc2626' } }
  },
  {
    id: 'news-headline',
    name: 'News Headline',
    tags: ['news', 'breaking', 'headline'],
    size: [1280, 720],
    background: { type: 'solid', color: '#f4efe6' },
    preset: 'newspaper-headline',
    text: 'BREAKING NEWS',
    layer: { font: 'Playfair Display', weight: 800, size: 116, color: '#111827', uppercase: true }
  },
  {
    id: 'lower-third',
    name: 'Lower Third',
    tags: ['lower third', 'name', 'broadcast'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#0b1220', to: '#1e293b', angle: 120 },
    preset: 'lower-third-reveal',
    text: 'ALEX MORGAN\nDESIGNER',
    layer: { font: 'Barlow', weight: 600, size: 58, color: '#f8fafc', align: 'left', x: 0.32, y: 0.78, width: 0.5, lineHeight: 1.25 }
  },
  {
    id: 'minimal-logo',
    name: 'Minimal Logo Reveal',
    tags: ['logo', 'minimal', 'brand'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#f8fafc' },
    preset: 'minimal-logo-reveal',
    text: 'north.',
    layer: { font: 'Instrument Sans', weight: 600, size: 150, color: '#0f172a', letterSpacing: -2 }
  },
  {
    id: 'neon-title',
    name: 'Neon Title',
    tags: ['neon', 'night', 'vertical'],
    size: [1080, 1920],
    background: { type: 'solid', color: '#03131c' },
    preset: 'neon-flicker',
    text: 'OPEN LATE',
    layer: { font: 'Monoton', weight: 400, size: 132, color: '#ecfeff', letterSpacing: 2 }
  },
  {
    id: 'glitch-title',
    name: 'Glitch Title',
    tags: ['glitch', 'cyber', 'title'],
    size: [1280, 720],
    background: { type: 'solid', color: '#04070f' },
    preset: 'digital-glitch',
    text: 'SYSTEM ERROR',
    layer: { font: 'Chakra Petch', weight: 700, size: 112, color: '#f8fafc', letterSpacing: 4 }
  },
  {
    id: 'retro-title',
    name: 'Retro Title',
    tags: ['retro', 'arcade', 'title'],
    size: [1024, 768],
    background: { type: 'gradient', from: '#1e1b4b', to: '#701a75', angle: 150 },
    preset: 'retro-vhs-title',
    text: 'ARCADE CLUB',
    layer: { font: 'Press Start 2P', weight: 400, size: 64, color: '#fef08a' }
  },
  {
    id: 'gradient-title',
    name: 'Gradient Title',
    tags: ['gradient', 'colour', 'social'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#170b2e' },
    preset: 'shimmer',
    text: 'CREATE EVERY DAY',
    layer: { font: 'Sora', weight: 800, size: 104, gradient: { enabled: true, from: '#fef08a', via: '#fb7185', to: '#818cf8', angle: 90 } }
  },
  {
    id: 'countdown',
    name: 'Countdown',
    tags: ['countdown', 'launch', 'vertical'],
    size: [1080, 1920],
    background: { type: 'solid', color: '#0b0f19' },
    preset: 'countdown-title',
    text: '3 2 1',
    layer: { font: 'Archivo Black', weight: 400, size: 220, color: '#fef08a', letterSpacing: 12 }
  },
  {
    id: 'subscribe',
    name: 'Subscribe Reminder',
    tags: ['subscribe', 'youtube', 'outro'],
    size: [1280, 720],
    background: { type: 'solid', color: '#c2410c' },
    preset: 'subscribe-animation',
    text: 'SUBSCRIBE',
    layer: { font: 'Bebas Neue', weight: 400, size: 150, letterSpacing: 6, color: '#fff7ed' }
  },
  {
    id: 'end-screen',
    name: 'End Screen',
    tags: ['end screen', 'youtube', 'outro'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#0b1220', to: '#0f172a', angle: 140 },
    preset: 'end-card-title',
    text: 'SEE YOU NEXT TIME',
    layer: { font: 'Barlow Condensed', weight: 600, size: 92, color: '#e2e8f0', letterSpacing: 3 }
  },
  {
    id: 'story-quote',
    name: 'Story Quote',
    tags: ['story', 'quote', 'minimal'],
    size: [1080, 1920],
    background: { type: 'solid', color: '#f6efe4' },
    preset: 'editorial-title',
    text: 'LESS, BUT BETTER.',
    layer: { font: 'Instrument Serif', weight: 400, size: 130, color: '#1f2937', align: 'center' }
  },
  {
    id: 'webinar',
    name: 'Webinar Promo',
    tags: ['webinar', 'business', 'event'],
    size: [1280, 720],
    background: { type: 'gradient', from: '#eff6ff', to: '#bfdbfe', angle: 140 },
    preset: 'slide-up',
    text: 'LIVE WEBINAR',
    layer: { font: 'Public Sans', weight: 800, size: 110, color: '#1e3a8a' }
  },
  {
    id: 'wedding',
    name: 'Wedding Save the Date',
    tags: ['wedding', 'invitation', 'date'],
    size: [1080, 1350],
    background: { type: 'solid', color: '#fdf2f8' },
    preset: 'golden-reveal',
    text: 'SAVE THE DATE',
    layer: { font: 'Great Vibes', weight: 400, size: 118, color: '#9d174d' }
  },
  {
    id: 'flash-sale',
    name: 'Flash Sale',
    tags: ['sale', 'commerce', 'flash'],
    size: [1080, 1080],
    background: { type: 'solid', color: '#facc15' },
    preset: 'explosive-pop',
    text: 'FLASH SALE',
    layer: { font: 'Anton', weight: 400, size: 170, color: '#111827', uppercase: true }
  }
];

export const TEMPLATE_MAP = Object.fromEntries(TEMPLATES.map((template) => [template.id, template]));
