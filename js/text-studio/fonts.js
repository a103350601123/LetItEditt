/* On-demand Google Fonts loader and custom font registry.
 *
 * Only the families actually used by the editor or visible in the font
 * browser are fetched. A family is requested once, then cached by the browser
 * and by this module. Nothing is bundled or uploaded.
 */

import { GOOGLE_FONTS, SYSTEM_FONTS, FONT_CATEGORIES } from './fonts-data.js';
import { bumpFontEpoch } from './render.js';

const GOOGLE = new Map(GOOGLE_FONTS.map((font) => [font.family, font]));
const SYSTEM = new Map(SYSTEM_FONTS.map((font) => [font.family, font]));
const loaded = new Map();
const pending = new Map();
const customFonts = new Map();
const RECENT_KEY = 'letitedit:text-studio:recent-fonts';

export { FONT_CATEGORIES };

export function allFonts() {
  return [...SYSTEM_FONTS, ...GOOGLE_FONTS, ...customFonts.values()];
}

export function fontInfo(family) {
  return SYSTEM.get(family) || GOOGLE.get(family) || customFonts.get(family) || null;
}

export function isCustomFont(family) {
  return customFonts.has(family);
}

function googleCssUrl(family, weights) {
  const name = family.trim().replace(/ /g, '+');
  const unique = [...new Set(weights.map((w) => Number(w)).filter((w) => w >= 100 && w <= 900))];
  const axis = unique.length ? ':wght@' + unique.sort((a, b) => a - b).join(';') : '';
  return 'https://fonts.googleapis.com/css2?family=' + name + axis + '&display=swap&subset=latin';
}

function waitForStylesheet(link) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
    setTimeout(finish, 12000);
  });
}

/* Load one Google family. Returns a promise that resolves to true when the
 * font is usable, false when the network or the font server refused it. */
export function loadGoogleFont(family, weights = [400]) {
  const info = GOOGLE.get(family);
  if (!info) return Promise.resolve(false);
  if (loaded.get(family) === 'ready') return Promise.resolve(true);
  if (pending.has(family)) return pending.get(family);

  const promise = (async () => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = googleCssUrl(family, weights.length ? weights : info.weights);
    link.setAttribute('data-font-family', family);
    document.head.appendChild(link);
    await waitForStylesheet(link);
    try {
      await Promise.all(
        (weights.length ? weights : [400]).map((weight) =>
          document.fonts.load(weight + ' 24px "' + family + '"')
        )
      );
    } catch (error) {
      /* The stylesheet may still have loaded; the canvas will use fallback. */
    }
    const available = document.fonts.check('24px "' + family + '"');
    loaded.set(family, available ? 'ready' : 'error');
    if (available) bumpFontEpoch();
    return available;
  })();

  pending.set(family, promise);
  promise.finally(() => pending.delete(family));
  return promise;
}

/* Make sure a family is available before drawing. System fonts resolve at
 * once; custom uploads are already registered through the FontFace API. */
export async function ensureFont(family, weights = [400]) {
  const info = fontInfo(family);
  if (!info) return false;
  if (!info.google) {
    loaded.set(family, 'ready');
    return true;
  }
  return loadGoogleFont(family, weights);
}

export function fontStatus(family) {
  return loaded.get(family) || (SYSTEM.has(family) ? 'ready' : 'idle');
}

export async function registerCustomFont(file) {
  if (!file) throw new Error('No font file was selected.');
  const allowed = /\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/;
  if (!allowed.test(file.name)) {
    throw new Error('Choose a TTF, OTF, WOFF or WOFF2 font file.');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('That font is larger than 8 MB. Try a smaller file.');
  }
  const buffer = await file.arrayBuffer();
  const family =
    'Custom ' +
    file.name
      .replace(/\.(ttf|otf|woff2?)$/i, '')
      .replace(/[^a-z0-9]+/gi, ' ')
      .trim()
      .slice(0, 40) +
    ' ' +
    Math.random().toString(36).slice(2, 6);
  const face = new FontFace(family, buffer, { weight: '100 900' });
  await face.load();
  document.fonts.add(face);
  const entry = {
    family,
    category: 'custom',
    label: 'Uploaded',
    weights: [400, 500, 600, 700, 800, 900],
    google: false,
    custom: true,
    fileName: file.name,
    stack: '"' + family + '", system-ui, sans-serif'
  };
  customFonts.set(family, entry);
  loaded.set(family, 'ready');
  bumpFontEpoch();
  return entry;
}

export function recentFonts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((name) => fontInfo(name)) : [];
  } catch (error) {
    return [];
  }
}

export function rememberFont(family) {
  if (!fontInfo(family)) return;
  const recent = recentFonts().filter((name) => name !== family);
  recent.unshift(family);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 8)));
  } catch (error) {
    /* Private mode: recent fonts are a convenience, not a requirement. */
  }
}

export function closestWeight(family, weight) {
  const info = fontInfo(family);
  if (!info || !info.weights || !info.weights.length) return Number(weight) || 400;
  const target = Number(weight) || 400;
  return info.weights.reduce((best, current) =>
    Math.abs(current - target) < Math.abs(best - target) ? current : best
  );
}

export function fontCategoryLabel(id) {
  const found = FONT_CATEGORIES.find((category) => category.id === id);
  return found ? found.label : 'Font';
}
