'use strict';
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const specs = [
    ['bgr', '/media-and-motion/background-remover/'],
    ['image-editor', '/media-and-motion/image-photo-editor/'],
    ['audio-trimmer', '/media-and-motion/audio-trimmer/'],
    ['video-editor', '/media-and-motion/video-editor/']
  ];
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    for (const [name, url] of specs) {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4173' + url, { waitUntil: 'load' });
      const m = await page.evaluate(() => {
        const pick = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) };
        };
        return {
          scrollY: window.scrollY,
          hero: pick('.saas-hero'),
          canvas: pick('[data-canvas]'),
          stage: pick('[data-app], .editor-shell, .se-app, .bgr-stage-card'),
          header: pick('header.topbar'),
          crumb: pick('.breadcrumbs, nav[aria-label="Breadcrumb"]')
        };
      });
      console.log(width + 'x' + height, name, JSON.stringify(m));
      await ctx.close();
    }
  }
  await browser.close();
})();
