import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { parseFrontmatter } from 'astro/markdown';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  isoDate,
  normaliseTags,
  POSTS_PER_PAGE,
  tagSlug,
} from '../../src/components/blog/posts.ts';
import { siteConfig } from '../../src/site.config.ts';
import { builtPages, decodeEntities, dist, readBuilt, readMetaTags } from './helpers.mjs';

const SITE_ORIGIN = new URL(siteConfig.url).origin;
const POSTS_DIR = new URL('../../src/content/blog/', import.meta.url);

// The posts, read from their files' frontmatter, so the tests follow the sample content.
const posts = fs
  .readdirSync(POSTS_DIR)
  .filter((file) => /\.mdx?$/.test(file))
  .map((file) => {
    // The parser Astro reads posts with, so any way of writing the YAML reads the same here.
    const source = fs.readFileSync(new URL(file, POSTS_DIR), 'utf8');
    const { frontmatter, content } = parseFrontmatter(source);
    const day = (value) => value && isoDate(new Date(value));
    return {
      ...frontmatter,
      source,
      // The cover, and each image the text names by a relative path.
      images: [
        frontmatter.cover?.src,
        ...[...content.matchAll(/!\[[^\]]*\]\((\.[^)\s]+)\)/g)].map(([, src]) => src),
      ].filter(Boolean),
      slug: file.replace(/\.mdx?$/, ''),
      pubDate: day(frontmatter.pubDate),
      updatedDate: day(frontmatter.updatedDate),
      draft: frontmatter.draft === true,
      tags: normaliseTags(frontmatter.tags ?? []),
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

/** A draft's images that no published post uses, so none of them belongs in the build. */
const ownImages = (draft) =>
  draft.images.filter((src) => !published.some((post) => post.source.includes(path.basename(src))));

describe('sample posts', () => {
  it('include published posts and a draft, which the tests below rely on', () => {
    expect(published.length).toBeGreaterThan(1);
    expect(drafts.length).toBeGreaterThan(0);
    // A cover and an image in the text of its own, for the check that neither is published.
    expect(drafts.some((draft) => draft.cover && ownImages(draft).includes(draft.cover.src))).toBe(
      true,
    );
    expect(drafts.some((draft) => ownImages(draft).some((src) => src !== draft.cover?.src))).toBe(
      true,
    );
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
    // With no space inside the link, which would be underlined past its text.
    expect(readBuilt('blog/index.html')).toMatch(/href="\/blog\/tags\/"[^>]*>Browse by tag<\/a>/);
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
        /<a href="\/blog\/tags\/([^"/]+)\/"[^>]*>[^]*?(\d+)\s*<span class="sr-only"[^>]*>\s*posts?\b/g,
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

  it('draws no empty tag list, though a post has no tags', () => {
    expect(published.filter((post) => post.tags.length === 0).length).toBeGreaterThan(0);
    const empty = builtPages().filter((page) =>
      /<ul aria-label="Tags"[^>]*>\s*<\/ul>/.test(readBuilt(page)),
    );
    expect(empty).toEqual([]);
  });
});

describe('series', () => {
  // The parts of each series that are built, in order.
  const seriesNames = [...new Set(published.flatMap((post) => post.series?.name ?? []))];
  const parts = seriesNames.flatMap((name) => {
    const members = published
      .filter((post) => post.series?.name === name)
      .sort((a, b) => a.series.part - b.series.part);
    if (members.length < 2) return [];
    return members.map((post, i) => ({
      ...post,
      name,
      number: i + 1,
      total: members.length,
      previous: members[i - 1],
      next: members[i + 1],
    }));
  });
  const outside = published.filter((post) => !parts.some(({ slug }) => slug === post.slug));

  const seriesNavs = (post) =>
    [...pageOf(post).matchAll(/<nav aria-label="[^"]*, part \d+ of \d+[^"]*"[^]*?<\/nav>/g)].map(
      ([nav]) => nav,
    );
  const textOf = (html) =>
    decodeEntities(html.replace(/<[^>]*>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  /** The links of a series box with a `rel`, as `[href, text]`. */
  const linkOf = (nav, rel) => {
    const link = nav.match(new RegExp(`<a href="([^"]+)" rel="${rel}"[^>]*>([^]*?)</a>`));
    return link ? [link[1], textOf(link[2])] : undefined;
  };
  /** A post's card among the cards of a built list. */
  const cardOf = (file, post) =>
    readBuilt(file)
      .split('<li style="--c:')
      .slice(1)
      .find((html) => html.includes(`href="/blog/${post.slug}/"`));
  const listFiles = () => builtPages().filter((file) => /^blog\/(\d+\/)?index\.html$/.test(file));

  it('has a series to check, and a post outside one', () => {
    expect(parts.length).toBeGreaterThan(1);
    expect(outside.length).toBeGreaterThan(0);
  });

  it('has a series of two parts, and one long enough to have parts beyond both links', () => {
    // Between them the samples draw every shape of the series nav: a first and a last part, a
    // part with both links, and dashes for more parts before, after and on both sides.
    const totals = new Set(parts.map(({ total }) => total));
    expect(totals).toContain(2);
    expect(Math.max(...totals)).toBeGreaterThanOrEqual(5);
  });

  it.each(parts)('$slug says its part above its text, and has the series nav after it', (post) => {
    const navs = seriesNavs(post);
    expect(navs.map((nav) => decodeEntities(nav.match(/aria-label="([^"]*)"/)[1]))).toEqual([
      `${post.name}, part ${post.number} of ${post.total}`,
    ]);
    const html = pageOf(post);
    const text = html.indexOf('id="page-text"');
    expect(text).toBeGreaterThan(-1);
    const line = html.match(/<p [^>]*data-series-line[^>]*>[^]*?<\/p>/)?.[0];
    expect(line).toMatch(/data-pagefind-ignore/);
    expect(textOf(line)).toBe(`Part ${post.number} of ${post.total} in ${post.name}`);
    expect(html.indexOf(line)).toBeLessThan(text);
    expect(html.indexOf(navs[0])).toBeGreaterThan(text);
    // The series nav is the only way on: no second "previous" and "next" beside it.
    expect(html).not.toContain('<nav aria-label="More posts"');

    const members = parts.filter(({ name }) => name === post.name);
    for (const nav of navs) {
      expect(nav).toMatch(/^<nav [^>]*data-pagefind-ignore/);
      // The series' name is over the list, and every part is in it, in order.
      expect(textOf(nav)).toMatch(
        new RegExp(`^Series ${post.name} Part ${post.number} of ${post.total}\\b`),
      );
      const rows = nav.split('<li ').slice(1);
      expect(rows).toHaveLength(members.length);
      rows.forEach((row, i) => {
        expect(textOf(`<li ${row}`), `part ${i + 1}`).toContain(members[i].title);
      });
      // This part is marked and is not a link. Every other part is one.
      const here = rows[post.number - 1];
      expect(here).toContain('aria-current="page"');
      expect(here).not.toContain('<a ');
      expect(textOf(`<li ${here}`)).toContain('This post');
      expect([...nav.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href)).toEqual(
        members.filter(({ slug }) => slug !== post.slug).map(({ slug }) => `/blog/${slug}/`),
      );
      // The neighbours say which way they are, and the next part says so in words.
      const previous = linkOf(nav, 'prev');
      expect(previous?.[0]).toBe(post.previous && `/blog/${post.previous.slug}/`);
      if (post.previous) expect(previous[1]).toContain('Previous');
      const next = linkOf(nav, 'next');
      expect(next?.[0]).toBe(post.next && `/blog/${post.next.slug}/`);
      if (post.next) {
        expect(next[1]).toContain(`Next: Part ${post.number + 1} ${post.next.title}`);
      }
    }
  });

  it.each(outside)('$slug, outside a series, has no series box', (post) => {
    expect(seriesNavs(post)).toEqual([]);
    expect(pageOf(post)).not.toMatch(/rel="(prev|next)"/);
  });

  it.each(parts)("$slug's card says which part it is", (post) => {
    const card = listFiles()
      .map((file) => cardOf(file, post))
      .find(Boolean);
    expect(card).toBeDefined();
    expect(textOf(`<li style="--c:${card}`)).toContain(`Part ${post.number} · ${post.name}`);
  });

  it('counts the whole series on a tag page', () => {
    // A tag only some of the series' parts carry, so the page is given a subset of the series.
    const onlySome = (post, tag) =>
      parts.some((other) => other.name === post.name && !other.tags.includes(tag));
    const [post, tag] = parts
      .flatMap((post) => post.tags.map((tag) => [post, tag]))
      .find(([post, tag]) => onlySome(post, tag));
    const card = builtPages()
      .filter((file) => new RegExp(`^blog/tags/${tagSlug(tag)}/(\\d+/)?index\\.html$`).test(file))
      .map((file) => cardOf(file, post))
      .find(Boolean);
    expect(card).toBeDefined();
    expect(textOf(`<li style="--c:${card}`)).toContain(`Part ${post.number} · ${post.name}`);
  });

  it('has no part line on the card of a post outside a series', () => {
    for (const post of outside) {
      const card = listFiles()
        .map((file) => cardOf(file, post))
        .find(Boolean);
      expect(card, post.slug).toBeDefined();
      expect(textOf(`<li style="--c:${card}`), post.slug).not.toMatch(/Part \d+ ·/);
    }
  });
});

describe('covers', () => {
  const covered = published.filter((post) => post.cover);
  const plain = published.filter((post) => !post.cover);

  /** The `<img>` tags in a piece of HTML, as their attributes. */
  const images = (html) =>
    [...html.matchAll(/<img\b[^>]*>/g)].map(([tag]) =>
      Object.fromEntries(
        [...tag.matchAll(/ ([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, decodeEntities(v)]),
      ),
    );
  // A post page's cover comes before the text, where a post's own images cannot.
  const coverOf = (post) => images(pageOf(post).split('id="page-text"')[0]);
  const cardImages = (post) =>
    images(
      builtPages()
        .filter((file) => /^blog\/(\d+\/)?index\.html$/.test(file))
        .flatMap((file) => readBuilt(file).split('<li style="--c:').slice(1))
        .find((html) => html.includes(`href="/blog/${post.slug}/"`))
        .split('</li>')[0],
    );
  /** Every file a srcset names is in the build. */
  const missingFrom = (srcset) =>
    srcset
      .split(',')
      .map((candidate) => candidate.trim().split(' ')[0])
      .filter((url) => !fs.existsSync(path.join(dist, url)));

  it('has posts with and without a cover, which the tests below rely on', () => {
    expect(covered.length).toBeGreaterThan(0);
    expect(plain.length).toBeGreaterThan(0);
  });

  it.each(covered)('$slug shows its cover on its page, loaded at once', (post) => {
    const found = coverOf(post);
    expect(found).toHaveLength(1);
    const [img] = found;
    expect(img.alt).toBe(post.cover.alt);
    expect(img.loading).toBe('eager');
    expect(img.fetchpriority).toBe('high');
    expect(Number(img.width)).toBeGreaterThan(0);
    expect(Number(img.height)).toBeGreaterThan(0);
    expect(img.srcset).toMatch(/ 768w,.* 1536w/);
    expect(missingFrom(img.srcset)).toEqual([]);
    // Under the byline and the series line.
    const html = pageOf(post);
    expect(html.indexOf('<time')).toBeLessThan(html.indexOf('<img'));
    if (post.series) {
      expect(html.indexOf('<img')).toBeLessThan(html.indexOf(`aria-label="${post.series.name},`));
    }
  });

  it.each(covered)('$slug shows its cover on its card, loaded lazily', (post) => {
    const found = cardImages(post);
    expect(found).toHaveLength(1);
    const [img] = found;
    expect(img.alt).toBe(post.cover.alt);
    expect(img.loading).toBe('lazy');
    expect(Number(img.width)).toBeGreaterThan(0);
    expect(Number(img.height)).toBeGreaterThan(0);
    expect(img.srcset).toMatch(/ 480w,.* 960w/);
    expect(missingFrom(img.srcset)).toEqual([]);
  });

  it.each(covered)('$slug has its cover, at 1200×630, as its share image', (post) => {
    const meta = readMetaTags(pageOf(post));
    expect(meta['og:image:alt']).toBe(post.cover.alt);
    const png = fs.readFileSync(path.join(dist, new URL(meta['og:image']).pathname));
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(png.subarray(12, 16).toString('latin1')).toBe('IHDR');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  /** The channel means of an image, which tell one picture from another. */
  const meansOf = async (image) =>
    (await image.stats()).channels.slice(0, 3).map(({ mean }) => mean);
  /** A post's cover file, cut to the size of a share image as the build should cut it. */
  const coverMeans = async (post) => {
    const file = fileURLToPath(new URL(post.cover.src, POSTS_DIR));
    const cut = await sharp(file).resize(1200, 630).flatten({ background: '#ffffff' }).png();
    return meansOf(sharp(await cut.toBuffer()));
  };
  const shareMeans = (post) => {
    const image = new URL(readMetaTags(pageOf(post))['og:image']);
    return meansOf(sharp(path.join(dist, image.pathname)));
  };
  /** How far apart two images' means are, at most, over the three channels. */
  const distance = (a, b) => Math.max(...a.map((mean, i) => Math.abs(mean - b[i])));

  it.each(covered)("$slug's share image is its cover", async (post) => {
    expect(distance(await shareMeans(post), await coverMeans(post))).toBeLessThan(1);
  });

  it.each(plain)("$slug's share image, drawn from its title, is no post's cover", async (post) => {
    const card = await shareMeans(post);
    for (const other of covered) {
      expect(distance(card, await coverMeans(other)), other.slug).toBeGreaterThan(3);
    }
  });

  it.each(plain)('$slug, without a cover, has no cover image', (post) => {
    expect(coverOf(post)).toEqual([]);
    expect(cardImages(post)).toEqual([]);
    expect(readMetaTags(pageOf(post))['og:image:alt']).toBe(post.title);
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
    // Two posts outside a series, next to each other: a part of a series has its series nav instead.
    const at = published.findIndex(
      (post, i) => !post.series && !published[i + 1]?.series && published[i + 1],
    );
    expect(at).toBeGreaterThan(-1);
    const newest = published[at];
    const second = published[at + 1];
    const pager = (post) => pageOf(post).match(/<nav aria-label="More posts"[^]*?<\/nav>/)?.[0];
    expect(pager(newest)).toContain(`href="/blog/${second.slug}/"`);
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

  /** An item's post text, as the HTML a reader is given. */
  const contentOf = (item) =>
    decodeEntities(item.match(/<content:encoded>([^]*?)<\/content:encoded>/)?.[1] ?? '');
  const itemOf = (post) => contentOf(items[published.indexOf(post)]);
  const urlOf = (post) => `${SITE_ORIGIN}/blog/${post.slug}/`;

  it("carries each post's text", () => {
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(contentOf(item)).toMatch(/<p>/);
  });

  it('carries nothing that only works on the site', () => {
    for (const item of items) {
      const html = contentOf(item);
      expect(html).not.toMatch(/<(script|style|button|link)\b/);
      expect(html).not.toContain('expressive-code');
      expect(html).not.toMatch(/ (style|data-[\w-]+)="/);
      expect(html.match(/ class="(?!language-)[^"]*"/g)).toBeNull();
    }
  });

  it('gives code as plain text, under its title', () => {
    const html = itemOf(published.find(({ slug }) => slug === 'following-along-with-rss'));
    expect(html).toMatch(
      /<p><strong>src\/pages\/blog\/rss\.xml\.ts<\/strong><\/p><pre><code class="language-ts">/,
    );
    expect(decodeEntities(html)).toContain('return {\n  title: data.title,\n');
  });

  it('gives a diagram as its caption and a link to the post, not its source', () => {
    const post = published.find(({ slug }) => slug === 'diagrams-in-posts');
    const figure = itemOf(post).match(/<figure>[^]*?<\/figure>/)?.[0];
    expect(figure).toContain(`<a href="${urlOf(post)}">`);
    expect(figure).toMatch(/<figcaption>[^]*a post goes from a draft[^]*<\/figcaption>/);
    expect(itemOf(post)).not.toContain('flowchart LR');
    expect(itemOf(post)).not.toContain('<svg');
  });

  it('gives only absolute links and addresses', () => {
    const addresses = items.flatMap((item) =>
      [...contentOf(item).matchAll(/<[a-z][^>]*? (?:href|src)="([^"]*)"/g)].map(([, url]) => url),
    );
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses.filter((url) => !/^(https?:\/\/|mailto:)/.test(url))).toEqual([]);
  });

  it("resolves a relative link against the post's own address", () => {
    const post = published.find(({ slug }) => slug === 'tags-that-go-somewhere');
    expect(itemOf(post)).toContain(`<a href="${SITE_ORIGIN}/blog/tags/">`);
  });

  it("opens a covered post's text with its share image, and no other post's", () => {
    const covered = published.filter((post) => post.cover);
    expect(covered.length).toBeGreaterThan(0);
    for (const post of published) {
      const [, src, alt] = itemOf(post).match(/^<p><img src="([^"]*)" alt="([^"]*)"><\/p>/) ?? [];
      expect(src, post.slug).toBe(
        post.cover ? `${SITE_ORIGIN}/og/blog/${post.slug}.png` : undefined,
      );
      // The item's HTML still escapes the alt once the XML around it is decoded.
      expect(alt === undefined ? alt : decodeEntities(alt), post.slug).toBe(post.cover?.alt);
    }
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

  // A build names a copied image after its file, with a hash added.
  const unpublished = drafts.flatMap((draft) =>
    ownImages(draft).map((src) => path.parse(src).name),
  );
  it.each(unpublished)("a draft's image, %s, is not in the build", (name) => {
    expect(files.filter((file) => path.basename(file).includes(name))).toEqual([]);
    const mentions = files.filter(
      (file) => /\.(html|xml)$/.test(file) && textOf(file).includes(name),
    );
    expect(mentions).toEqual([]);
  });
});
