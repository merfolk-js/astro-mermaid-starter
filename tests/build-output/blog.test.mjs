import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { siteConfig } from '../../src/site.config.ts';
import { builtPages, decodeEntities, dist, readBuilt, readMetaTags } from './helpers.mjs';

const SITE_ORIGIN = new URL(siteConfig.url).origin;
const POSTS_DIR = new URL('../../src/content/blog/', import.meta.url);

// The posts, read from their files' frontmatter, so the tests follow the sample content.
const posts = fs
  .readdirSync(POSTS_DIR)
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => {
    const source = fs.readFileSync(new URL(file, POSTS_DIR), 'utf8');
    const field = (name) => source.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1];
    return {
      slug: file.replace(/\.mdx?$/, ''),
      title: field('title'),
      description: field('description'),
      pubDate: field('pubDate'),
      updatedDate: field('updatedDate'),
      draft: field('draft') === 'true',
    };
  });
const drafts = posts.filter((post) => post.draft);
// Newest first, as the list and the feed order them.
const published = posts
  .filter((post) => !post.draft)
  .sort((a, b) => b.pubDate.localeCompare(a.pubDate));

const pageOf = (post) => readBuilt(`blog/${post.slug}/index.html`);
/** The text of each `<tag>` in a piece of XML. */
const xmlText = (xml, tag) =>
  [...xml.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, 'g'))].map(([, text]) =>
    decodeEntities(text),
  );

describe('sample posts', () => {
  it('include published posts and a draft, which the tests below rely on', () => {
    expect(published.length).toBeGreaterThan(1);
    expect(drafts.length).toBeGreaterThan(0);
  });
});

describe('blog list', () => {
  it('links every published post, newest first', () => {
    const links = [...readBuilt('blog/index.html').matchAll(/href="\/blog\/([^"/]+)\/"/g)].map(
      ([, slug]) => slug,
    );
    expect(links).toEqual(published.map(({ slug }) => slug));
  });

  it('is linked from the header on every page', () => {
    const missing = builtPages().filter(
      (page) => !/<nav id="site-nav"[^]*?href="\/blog\/"/.test(readBuilt(page)),
    );
    expect(missing).toEqual([]);
  });
});

describe('search', () => {
  it("leaves the list's cards out of the index, so a search does not find a post twice", () => {
    expect(readBuilt('blog/index.html')).toMatch(/<ul [^>]*data-pagefind-ignore/);
  });
});

describe('footer', () => {
  it('links the blog and its feed on every page', () => {
    for (const page of builtPages()) {
      const footer = readBuilt(page).match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';
      expect(footer, page).toMatch(/<a [^>]*href="\/blog\/"[^>]*>\s*All posts\s*<\/a>/);
      expect(footer, page).toMatch(/<a [^>]*href="\/blog\/rss\.xml"[^>]*>\s*RSS feed\s*<\/a>/);
    }
  });
});

describe('post pages', () => {
  it.each(published)('$slug shows its title and its dates in <time>', (post) => {
    const html = pageOf(post);
    expect(decodeEntities(html)).toContain(`${post.title}</h1>`);
    expect(html).toContain(`<time datetime="${post.pubDate}">`);
    if (post.updatedDate) expect(html).toContain(`<time datetime="${post.updatedDate}">`);
  });

  it.each(published)('$slug is an article, with the times it was published and changed', (post) => {
    const meta = readMetaTags(pageOf(post));
    expect(meta['og:type']).toBe('article');
    expect(meta['article:published_time']).toBe(`${post.pubDate}T00:00:00.000Z`);
    expect(meta['article:modified_time']).toBe(
      post.updatedDate ? `${post.updatedDate}T00:00:00.000Z` : undefined,
    );
  });

  it.each(published)('$slug has its own share image', (post) => {
    const image = new URL(readMetaTags(pageOf(post))['og:image']);
    expect(image.pathname).toBe(`/og/blog/${post.slug}.png`);
    expect(fs.existsSync(path.join(dist, image.pathname))).toBe(true);
  });

  it('marks the Blog link as the current section', () => {
    expect(pageOf(published[0])).toMatch(/<a href="\/blog\/" aria-current="true"/);
    expect(readBuilt('blog/index.html')).toMatch(/<a href="\/blog\/" aria-current="page"/);
  });

  it('links the post before and the post after', () => {
    const [newest, second] = published;
    const pager = (post) => pageOf(post).match(/<nav aria-label="More posts"[^]*?<\/nav>/)?.[0];
    expect(pager(newest)).toContain(`href="/blog/${second.slug}/"`);
    expect(pager(newest)).not.toContain('Next');
    expect(pager(second)).toMatch(new RegExp(`href="/blog/${newest.slug}/"[^]*Next`));
  });

  it('leaves other pages as og:type website', () => {
    for (const page of ['index.html', 'blog/index.html', 'docs/getting-started/index.html']) {
      const meta = readMetaTags(readBuilt(page));
      expect(meta['og:type'], page).toBe('website');
      expect(meta['article:published_time'], page).toBeUndefined();
    }
  });
});

describe('feed', () => {
  const feed = readBuilt('blog/rss.xml');
  const items = feed.match(/<item>[^]*?<\/item>/g) ?? [];

  it('is RSS 2.0 that links the blog', () => {
    expect(feed).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?><rss version="2\.0"/);
    expect(xmlText(feed.replace(/<item>[^]*<\/item>/, ''), 'link')).toEqual([
      `${SITE_ORIGIN}/blog/`,
    ]);
  });

  it('has an item per published post, newest first, with an absolute link', () => {
    expect(items.map((item) => xmlText(item, 'link')[0])).toEqual(
      published.map(({ slug }) => `${SITE_ORIGIN}/blog/${slug}/`),
    );
  });

  it("gives each item the post's title, description and date", () => {
    items.forEach((item, i) => {
      const post = published[i];
      expect(xmlText(item, 'title')).toEqual([post.title]);
      expect(xmlText(item, 'description')).toEqual([post.description]);
      expect(new Date(xmlText(item, 'pubDate')[0]).toISOString()).toBe(
        `${post.pubDate}T00:00:00.000Z`,
      );
    });
  });

  it("leaves out the posts' text, which a feed reader could not draw diagrams from", () => {
    expect(feed).not.toContain('content:encoded');
    // No markup, escaped or not, and no diagram source.
    expect(feed).not.toMatch(/<pre|&lt;|<!\[CDATA\[|flowchart/);
  });

  it('is linked from the head of every page', () => {
    const missing = builtPages().filter(
      (page) =>
        !/<link rel="alternate" type="application\/rss\+xml"[^>]*href="\/blog\/rss\.xml"/.test(
          readBuilt(page),
        ),
    );
    expect(missing).toEqual([]);
  });
});

describe('drafts', () => {
  // Every built file: pages, the feed, the sitemap, the share images and the search index.
  const files = fs
    .readdirSync(dist, { recursive: true, encoding: 'utf8' })
    .filter((file) => fs.statSync(path.join(dist, file)).isFile());
  /** A built file's text. Pagefind gzips its index, so those files are unpacked first. */
  const textOf = (file) => {
    const bytes = fs.readFileSync(path.join(dist, file));
    const gzipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
    return (gzipped ? zlib.gunzipSync(bytes) : bytes).toString('latin1');
  };

  it('reads the search index, so the check below covers it', () => {
    const fragments = files.filter((file) => file.endsWith('.pf_fragment'));
    expect(fragments.length).toBeGreaterThan(0);
    expect(fragments.some((file) => textOf(file).includes(published[0].title))).toBe(true);
  });

  it.each(drafts)('$slug leaves no trace in the build', ({ slug, title }) => {
    expect(files.filter((file) => file.includes(slug))).toEqual([]);
    const mentions = files.filter((file) => {
      const text = textOf(file);
      return text.includes(slug) || text.includes(title);
    });
    expect(mentions).toEqual([]);
  });
});
