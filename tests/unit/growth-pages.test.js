import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const require = createRequire(import.meta.url);
const { pages } = require('../../scripts/growth-content.js');
const root = new URL('../../', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');
const exists = (relative) => existsSync(new URL(relative, root));

const index = JSON.parse(
  read('js/search-index.js')
    .replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '')
    .replace(/;\s*$/, '')
);
const sitemap = read('sitemap.xml');
const liveCategories = new Set(index.tools.map((tool) => tool.category));

function sitemapPaths() {
  return [...sitemap.matchAll(/<loc>https:\/\/letitedit\.com([^<]*)<\/loc>/g)].map(
    (match) => match[1]
  );
}

function fileFor(pathname) {
  if (pathname === '/') return 'index.html';
  return pathname.replace(/^\//, '') + 'index.html';
}

describe('growth content', () => {
  it('publishes a substantive, self-canonical page for every how-to guide', () => {
    const titles = new Set();

    for (const page of pages) {
      const file = `how-to/${page.slug}/index.html`;
      expect(exists(file), file).toBe(true);
      const html = read(file);

      expect((html.match(/<h1/g) || []).length, page.slug).toBe(1);
      expect(html, page.slug).toContain(
        `<link rel="canonical" href="https://letitedit.com/how-to/${page.slug}/">`
      );
      expect(html, page.slug).toContain(
        `<title>${page.title.replace(/&/g, '&amp;')}</title>`
      );
      expect(html, page.slug).toContain(`href="${page.tool.path}"`);
      expect(html, page.slug).toContain('"@type":"FAQPage"');
      expect(html, page.slug).toContain('"@type":"HowTo"');
      expect((html.match(/class="howto-faq"/g) || []).length, page.slug).toBe(
        page.faq.length
      );
      expect(page.description.length, page.slug).toBeGreaterThanOrEqual(120);
      expect(page.description.length, page.slug).toBeLessThanOrEqual(170);
      expect(titles.has(page.title), page.title).toBe(false);
      titles.add(page.title);
    }
  });

  it('links the hub to every guide and keeps the hub canonical', () => {
    const hub = read('how-to/index.html');
    expect(hub).toContain(
      '<link rel="canonical" href="https://letitedit.com/how-to/">'
    );
    for (const page of pages) {
      expect(hub, page.slug).toContain(`href="/how-to/${page.slug}/"`);
    }
  });

  it('links every tool page back to its matching guide', () => {
    for (const page of pages) {
      const file = `${page.tool.path.replace(/^\//, '')}index.html`;
      expect(read(file), page.slug).toContain(`href="/how-to/${page.slug}/"`);
    }
  });

  it('noindexes only category pages without a live tool', () => {
    for (const category of index.categories) {
      const file = `categories/${category.path.split('/')[2]}/index.html`;
      const html = read(file);
      const noindex = html.includes('<meta name="robots" content="noindex,follow">');
      if (liveCategories.has(category.name)) {
        expect(noindex, category.path).toBe(false);
      } else {
        expect(noindex, category.path).toBe(true);
      }
    }
  });

  it('lists every live tool and guide in the sitemap, and no empty categories', () => {
    const paths = sitemapPaths();

    for (const tool of index.tools) {
      expect(paths, tool.path).toContain(tool.path);
    }
    for (const page of pages) {
      expect(paths, page.slug).toContain(`/how-to/${page.slug}/`);
    }
    expect(paths).toContain('/how-to/');

    for (const category of index.categories) {
      if (!liveCategories.has(category.name)) {
        expect(paths, category.path).not.toContain(category.path);
      }
    }

    expect(sitemap).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  });

  it('keeps every sitemap URL resolvable in the static build', () => {
    for (const pathname of sitemapPaths()) {
      expect(exists(fileFor(pathname)), pathname).toBe(true);
    }
  });

  it('keeps llms.txt aligned with the live inventory', () => {
    const llms = read('llms.txt');
    for (const page of pages) {
      expect(llms, page.slug).toContain(
        `https://letitedit.com/how-to/${page.slug}/`
      );
    }
    expect(llms).toContain(`${index.tools.length} published tools`);
    expect(llms).toContain('Roadmap categories are noindexed');
  });
});
