import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { POSTS_PER_PAGE, tagSlug } from '../../src/components/blog/posts.ts';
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
      // An inline YAML array, lower-cased with repeats dropped, as the schema does.
      tags: [
        ...new Set(
          (field('tags')?.match(/^\[(.*)\]$/)?.[1] ?? '')
            .split(',')
            .map((tag) =>
              tag
                .trim()
                .replace(/^(["'])(.*)\1$/, '$2')
                .trim()
                .toLowerCase(),
            )
            .filter(Boolean),
        ),
      ],
    };
  });
const drafts = posts.filter((post) => post.draft);
// Newest first, as the list and the feed order them.
const published = posts
  .filter((post) => !post.draft)
  .sort((a, b) => b.pubDate.localeCompare(a.pubDate));

const draftOnlyTags = [...new Set(drafts.flatMap((post) => post.tags))].filter(
  (tag) => !published.some((post) => post.tags.includes(tag)),
);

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

/** The posts a list page's cards link to, in order. */
const cardsOf = (file) =>
  [...readBuilt(file).matchAll(/<a href="\/blog\/([^"/]+)\/" data-title/g)].map(([, slug]) => slug);
const slugsOf = (list) => list.map(({ slug }) => slug);
const exists = (href) => fs.existsSync(path.join(dist, decodeURI(href), 'index.html'));
const pagesNav = (file) => readBuilt(file).match(/<nav aria-label="Pages"[^]*?<\/nav>/)?.[0];

// Every tag of a built post, and the posts that carry it.
const tagged = new Map();
for (const post of published) {
  for (const tag of post.tags) tagged.set(tag, [...(tagged.get(tag) ?? []), post]);
}
const tags = [...tagged].map(([tag, list]) => ({ tag, slug: tagSlug(tag), list }));

describe('blog list', () => {
  const lastPage = Math.ceil(published.length / POSTS_PER_PAGE);
  const listFile = (page) => (page === 1 ? 'blog/index.html' : `blog/${page}/index.html`);
  const listHref = (page) => (page === 1 ? '/blog/' : `/blog/${page}/`);

  it('has more posts than one page holds, which the tests below rely on', () => {
    expect(lastPage).toBeGreaterThan(1);
  });

  it('splits every published post into pages, newest first', () => {
    for (let page = 1; page <= lastPage; page++) {
      expect(cardsOf(listFile(page)), `page ${page}`).toEqual(
        slugsOf(published.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE)),
      );
    }
    expect(fs.existsSync(path.join(dist, `blog/${lastPage + 1}/index.html`))).toBe(false);
  });

  it('links the pages to each other', () => {
    for (let page = 1; page <= lastPage; page++) {
      const nav = pagesNav(listFile(page));
      expect(nav).toContain(`Page ${page} of ${lastPage}`);
      expect(nav.match(/<a href="([^"]+)" rel="prev"/)?.[1]).toBe(
        page === 1 ? undefined : listHref(page - 1),
      );
      expect(nav.match(/<a href="([^"]+)" rel="next"/)?.[1]).toBe(
        page === lastPage ? undefined : listHref(page + 1),
      );
    }
  });

  it('numbers the titles of later pages', () => {
    expect(readBuilt('blog/index.html')).toContain('<title>Blog · ');
    expect(readBuilt('blog/2/index.html')).toContain('<title>Blog, page 2 · ');
  });

  it('links the tag index', () => {
    expect(readBuilt('blog/index.html')).toContain('href="/blog/tags/"');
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

  it('indexes the first page of the list and the tag index', () => {
    for (const page of ['blog/index.html', 'blog/tags/index.html']) {
      expect(readBuilt(page), page).toContain('data-pagefind-body');
    }
  });

  it("leaves tag pages and the list's later pages out, as they only repeat posts", () => {
    const lists = builtPages().filter((file) =>
      /^blog\/(\d+|tags\/[^/]+(\/\d+)?)\/index\.html$/.test(file),
    );
    expect(lists.length).toBeGreaterThan(1);
    expect(lists.filter((file) => readBuilt(file).includes('data-pagefind-body'))).toEqual([]);
  });
});

describe('tags', () => {
  it('has tags to check, and a draft with a tag of its own', () => {
    expect(tags.length).toBeGreaterThan(1);
    expect(draftOnlyTags.length).toBeGreaterThan(0);
  });

  it.each(tags)('$tag has a page listing exactly its posts', ({ tag, slug, list }) => {
    const file = `blog/tags/${slug}/index.html`;
    expect(cardsOf(file)).toEqual(slugsOf(list.slice(0, POSTS_PER_PAGE)));
    expect(decodeEntities(readBuilt(file))).toContain(`Posts tagged "${tag}"</h1>`);
  });

  it.each(tags)('$tag has its own share image', ({ slug }) => {
    const image = new URL(readMetaTags(readBuilt(`blog/tags/${slug}/index.html`))['og:image']);
    expect(image.pathname).toBe(`/og/blog/tags/${slug}.png`);
    expect(fs.existsSync(path.join(dist, image.pathname))).toBe(true);
  });

  it('counts each tag on the tag index, the most used first', () => {
    const rows = [
      ...readBuilt('blog/tags/index.html').matchAll(
        /<a href="\/blog\/tags\/([^"/]+)\/"[^>]*>[^]*?(\d+) posts?\b/g,
      ),
    ].map(([, slug, count]) => [slug, Number(count)]);
    expect(rows).toEqual(
      [...tags]
        .sort((a, b) => b.list.length - a.list.length || a.tag.localeCompare(b.tag, 'en'))
        .map(({ slug, list }) => [slug, list.length]),
    );
  });

  it.each(draftOnlyTags)('%s, only on a draft, has no page and no entry', (tag) => {
    const slug = tagSlug(tag);
    expect(fs.existsSync(path.join(dist, `blog/tags/${slug}`))).toBe(false);
    expect(readBuilt('blog/tags/index.html')).not.toContain(`/blog/tags/${slug}/`);
  });

  /** The links of the tag list in a piece of HTML. */
  const pills = (html) =>
    [...html.matchAll(/<ul aria-label="Tags"[^]*?<\/ul>/g)].flatMap(([list]) =>
      [...list.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href),
    );

  it.each(published)('$slug links each of its tags, on its page and its card', (post) => {
    const hrefs = post.tags.map((tag) => `/blog/tags/${tagSlug(tag)}/`);
    expect(pills(pageOf(post))).toEqual(hrefs);
    expect(hrefs.filter((href) => !exists(href))).toEqual([]);
    // Each card starts with its own `<li style="--c: ...">`; its tags are `<li>`s without one.
    const card = builtPages()
      .filter((file) => /^blog\/(\d+\/)?index\.html$/.test(file))
      .flatMap((file) => readBuilt(file).split('<li style="--c:').slice(1))
      .find((html) => html.includes(`href="/blog/${post.slug}/"`));
    expect(pills(card)).toEqual(hrefs);
  });

  it('draws no empty tag list', () => {
    const empty = builtPages().filter((page) =>
      /<ul aria-label="Tags"[^>]*>\s*<\/ul>/.test(readBuilt(page)),
    );
    expect(empty).toEqual([]);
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
