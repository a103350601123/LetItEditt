'use strict';
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:4173';
const OUT = path.join(process.env.TEMP, 'opencode', 'final-visual');
fs.mkdirSync(OUT, { recursive: true });

const cats = fs
  .readdirSync('categories', { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => `/categories/${e.name}/`);
cats.push('/categories/');
const tools = fs
  .readdirSync('media-and-motion', { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => `/media-and-motion/${e.name}/`);
const urls = [...cats, ...tools];

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
  const rows = [];
  for (const width of [1440, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    const page = await ctx.newPage();
    for (const url of urls) {
      const slug = url.replace(/^\//, '').replace(/\/$/, '').replace(/\//g, '__') || 'home';
      const file = path.join(OUT, `${slug}-${width}.png`);
      const row = { url, width, screenshot: file };
      try {
        await page.goto(BASE + url, { waitUntil: 'load', timeout: 45000 });
        await page.waitForTimeout(250);
        const audit = await page.evaluate(() => {
          const de = document.documentElement;
          const hero = document.querySelector('.cat-hero, .saas-hero');
          const footer = document.querySelector('footer.site-footer');
          const heroRect = hero ? hero.getBoundingClientRect() : null;
          const footerRect = footer ? footer.getBoundingClientRect() : null;
          return {
            scrollW: de.scrollWidth,
            clientW: de.clientWidth,
            h1: document.querySelectorAll('h1').length,
            main: document.querySelectorAll('main').length,
            hero: hero ? hero.className : null,
            heroHeight: heroRect ? Math.round(heroRect.height) : 0,
            footer: !!footer,
            footerTop: footerRect ? Math.round(footerRect.top) : 0,
            docHeight: de.scrollHeight,
            saas: [...document.styleSheets].some((s) => (s.href || '').includes('saas.css'))
          };
        });
        Object.assign(row, audit);
        row.ok =
          audit.scrollW <= audit.clientW + 1 &&
          audit.h1 === 1 &&
          audit.main === 1 &&
          Boolean(audit.hero) &&
          audit.footer &&
          audit.saas;
        await page.screenshot({ path: file, fullPage: true });
      } catch (err) {
        row.ok = false;
        row.error = err.message.split('\n')[0];
      }
      rows.push(row);
      console.log(width, url, row.ok ? 'OK' : 'FAIL', row.error || `${row.scrollW}/${row.clientW} hero ${row.heroHeight} doc ${row.docHeight}`);
      await page.waitForTimeout(60);
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(process.env.TEMP, 'opencode', 'final-visual-checklist.json'), JSON.stringify(rows, null, 2));
  console.log('TOTAL', rows.length, 'OK', rows.filter((r) => r.ok).length, 'FAIL', rows.filter((r) => !r.ok).length);
})();
