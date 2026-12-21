import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const root = new URL('../../', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');

const index = JSON.parse(
  read('js/search-index.js')
    .replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '')
    .replace(/;\s*$/, '')
);
const sitemap = read('sitemap.xml');
const page = read('media-and-motion/voice-enhancer/index.html');

describe('AI voice enhancer release', () => {
  it('publishes the tool once in the search index', () => {
    const matches = index.tools.filter((tool) => tool.path === '/media-and-motion/voice-enhancer/');
    expect(matches).toHaveLength(1);
    expect(matches[0].name).toBe('AI Voice Enhancer');
    expect(matches[0].category).toBe('Audio & Music Editing');
    expect(matches[0].keywords).toEqual(
      expect.arrayContaining(['ai voice enhancer', 'voice enhancer free', 'voice cleaner'])
    );
    expect(index.tools).toHaveLength(127);
  });

  it('lists every search-index tool in the sitemap exactly once', () => {
    for (const tool of index.tools) {
      const loc = `<loc>https://letitedit.com${tool.path}</loc>`;
      expect(sitemap.split(loc).length - 1, tool.path).toBe(1);
    }
  });

  it('keeps one canonical URL and the primary keyword in the title and description', () => {
    expect(page.match(/<link rel="canonical"/g) || []).toHaveLength(1);
    expect(page).toContain(
      '<link rel="canonical" href="https://letitedit.com/media-and-motion/voice-enhancer/">'
    );
    expect(page).toMatch(/<title>AI Voice Enhancer Online[^<]*<\/title>/);
    expect(page).toMatch(/<meta name="description" content="[^"]*AI voice enhancer online/i);
  });
});
