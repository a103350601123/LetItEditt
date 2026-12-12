import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const require = createRequire(import.meta.url);
const posts = require('../../scripts/blog-content');
const root = new URL('../../', import.meta.url);
const read = (relative) => readFileSync(new URL(relative, root), 'utf8');
const exists = (relative) => existsSync(new URL(relative, root));

const index = JSON.parse(
  read('js/search-index.js')
    .replace(/^window\.LETITEDIT_SEARCH\s*=\s*/, '')
    .replace(/;\s*$/, '')
);
const blogIndex = read('blog/index.html');
const sitemap = read('sitemap.xml');
const feed = read('feed.xml');

function fileFor(pathname) {
  if (pathname === '/') return 'index.html';
  if (pathname === '/feed.xml') return 'feed.xml';
  return pathname.replace(/^\//, '') + 'index.html';
}

function localLinks(html) {
  return [...html.matchAll(/href="(\/[^"#?]*)/g)].map((match) => match[1]);
}

describe('blog content', () => {
  it('has unique, complete metadata and enough substance for every post', () => {
    const slugs = new Set();
    const titles = new Set();
    const descriptions = new Set();

    for (const post of posts) {
      expect(post.slug, post.h1).toMatch(/^[a-z0-9-]+$/);
      expect(slugs.has(post.slug), post.slug).toBe(false);
      slugs.add(post.slug);

      expect(post.title.length, post.slug).toBeLessThanOrEqual(70);
      expect(post.description.length, post.slug).toBeLessThanOrEqual(165);
      expect(post.description.length, post.slug).toBeGreaterThan(80);
      expect(titles.has(post.title), post.title).toBe(false);
      titles.add(post.title);
      expect(descriptions.has(post.description), post.description).toBe(false);
      descriptions.add(post.description);

      expect(post.date, post.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(post.blocks.length, post.slug).toBeGreaterThanOrEqual(6);
      expect(post.faq.length, post.slug).toBeGreaterThanOrEqual(3);
      expect(post.category, post.slug).toBeTruthy();
      expect(post.excerpt, post.slug).toBeTruthy();
    }
  });

  it('publishes a generated article with canonical, schema and metadata', () => {
    for (const post of posts) {
      const file = `blog/${post.slug}/index.html`;
      expect(exists(file), file).toBe(true);
      const html = read(file);
      expect(html).toContain(`<link rel="canonical" href="https://letitedit.com/blog/${post.slug}/">`);
      expect(html).toContain(`<title>${post.title}</title>`);
      expect(html).toContain('<meta name="description"');
      expect(html).toContain('"@type":"BlogPosting"');
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain('"@type":"FAQPage"');
      expect(html).toContain(`<h1>${post.h1}</h1>`);
      expect(html).toContain('Written and reviewed by the LetitEdit team.');
    }
  });

  it('lists every post on the blog hub and in the RSS feed', () => {
    for (const post of posts) {
      expect(blogIndex).toContain(`href="/blog/${post.slug}/"`);
      expect(feed).toContain(`https://letitedit.com/blog/${post.slug}/`);
    }
    expect(blogIndex).toContain('<link rel="alternate" type="application/rss+xml"');
  });

  it('adds every post to the sitemap and the search index', () => {
    for (const post of posts) {
      expect(sitemap).toContain(`https://letitedit.com/blog/${post.slug}/`);
    }
    expect(index.posts).toHaveLength(posts.length);
    for (const post of posts) {
      const item = index.posts.find((entry) => entry.path === `/blog/${post.slug}/`);
      expect(item, post.slug).toBeTruthy();
      expect(item.name).toBe(post.h1);
      expect(item.description).toBe(post.excerpt);
    }
  });

  it('has no broken local links in generated blog pages', () => {
    const pages = ['blog/index.html', ...posts.map((post) => `blog/${post.slug}/index.html`)];
    for (const page of pages) {
      for (const href of localLinks(read(page))) {
        if (!href.endsWith('/') && href !== '/feed.xml') continue;
        expect(exists(fileFor(href)), `${page} -> ${href}`).toBe(true);
      }
    }
  });

  it('keeps the updated site note accurate about live tools', () => {
    const html = read('blog/a-smaller-category-first-letitedit/index.html');
    expect(html).toContain('A smaller set of tools has since returned');
    expect(html).toContain('dateModified');
    expect(html).not.toContain('The published site is a content site.');
  });
});
