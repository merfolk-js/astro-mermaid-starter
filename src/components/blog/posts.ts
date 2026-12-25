// The blog's rules, with no Astro imports so they can be unit-tested: which posts are listed, in
// what order, how a date is written, how tags and series group them, and what fails the build.
// get-posts.ts applies them to the collection.

/** How many posts one page of a list holds. */
export const POSTS_PER_PAGE = 6;

/** The fields of a post that decide its place in the list. */
interface Dated {
  id: string;
  data: { pubDate: Date };
}

/** Sort comparator for posts: newest first, then by id, so posts of one day keep a fixed order. */
export function byPubDate(a: Dated, b: Dated): number {
  return b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id);
}

/**
 * Whether a post is built. A draft is, outside a production build, so it can be read under
 * `pnpm dev`. Everything that lists posts (the pages, the feed, the share images) goes through
 * this, so a draft leaves no trace in `dist/`.
 */
export function isListed(post: { data: { draft: boolean } }, production: boolean): boolean {
  return !(production && post.data.draft);
}

const dateFormat = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  // A date in frontmatter is midnight UTC. Written in the machine's own zone, it would be the day
  // before on any machine west of Greenwich.
  timeZone: 'UTC',
});

/** A date as readers see it: "November 3, 2026". */
export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

/** A date for `<time datetime>`: "2026-11-03". */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** A post's tags as the blog keeps them: trimmed and lower-cased, with repeats dropped. */
export function normaliseTags(tags: string[]): string[] {
  return [...new Set(tags.map((tag) => tag.normalize('NFC').trim().toLowerCase()))];
}

/** A tag as its address writes it: "Getting Started" is `getting-started`. */
export function tagSlug(tag: string): string {
  // A word is letters and digits, with the marks, such as accents, that belong to them.
  const words = tag
    .normalize('NFC')
    .toLowerCase()
    .match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu);
  return words?.join('-') ?? '';
}

/** The path of a tag's list of posts, or of a later page of it, without the site's `base`. */
export function tagPath(tag: string, page = 1): string {
  return `blog/tags/${tagSlug(tag)}/${page > 1 ? `${String(page)}/` : ''}`;
}

/** The heading of a tag's list of posts, also on its share image. */
export function tagTitle(tag: string): string {
  return `Posts tagged "${tag}"`;
}

/** A number of posts in words: "1 post", "2 posts". */
export function postCount(count: number): string {
  return `${String(count)} ${count === 1 ? 'post' : 'posts'}`;
}

export interface TagCount {
  tag: string;
  slug: string;
  count: number;
}

/**
 * The tags of the posts, the most used first, then by name. Throws if two tags would share an
 * address, or a tag has none.
 */
export function tagCounts(posts: { id: string; data: { tags: string[] } }[]): TagCount[] {
  const bySlug = new Map<string, TagCount & { id: string }>();
  for (const { id, data } of posts) {
    for (const tag of data.tags) {
      const slug = tagSlug(tag);
      if (!slug) throw new Error(`Post "${id}" has the tag "${tag}", with no letter or digit.`);
      const seen = bySlug.get(slug);
      if (!seen) {
        bySlug.set(slug, { tag, slug, count: 1, id });
      } else if (seen.tag === tag) {
        seen.count += 1;
      } else {
        throw new Error(
          `The tags "${seen.tag}" (in ${seen.id}) and "${tag}" (in ${id}) share the address ` +
            `"${slug}". Use one spelling, or rename one.`,
        );
      }
    }
  }
  return [...bySlug.values()]
    .map(({ tag, slug, count }) => ({ tag, slug, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'en'));
}

/** The fields of a post that place it in a series. */
interface SeriesPost {
  id: string;
  data: { title: string; series?: { name: string; part: number } | undefined };
}

export interface SeriesPart {
  number: number;
  id: string;
  title: string;
}

export interface SeriesPlace {
  name: string;
  number: number;
  total: number;
  previous?: SeriesPart;
  next?: SeriesPart;
}

/**
 * Where a post stands in its series. Parts are numbered 1 to `total` in the order of their `part`,
 * so gaps (a draft, or parts numbered in tens) do not show. Nothing for a post outside a series,
 * or the only built part of one. Throws if two posts of the series have the same `part`.
 */
export function seriesPlace(id: string, posts: SeriesPost[]): SeriesPlace | undefined {
  const name = posts.find((post) => post.id === id)?.data.series?.name;
  if (name === undefined) return undefined;

  const members = posts
    .flatMap(({ id, data: { title, series } }) =>
      series?.name === name ? [{ id, title, part: series.part }] : [],
    )
    .sort((a, b) => a.part - b.part || a.id.localeCompare(b.id));
  members.forEach((member, index) => {
    const before = members[index - 1];
    if (before?.part === member.part) {
      throw new Error(
        `Posts "${before.id}" and "${member.id}" are both part ${String(member.part)} of the ` +
          `series "${name}".`,
      );
    }
  });
  if (members.length < 2) return undefined;

  const parts = members.map(({ id, title }, index) => ({ number: index + 1, id, title }));
  const index = parts.findIndex((part) => part.id === id);
  const previous = parts[index - 1];
  const next = parts[index + 1];
  return {
    name,
    number: index + 1,
    total: parts.length,
    ...(previous && { previous }),
    ...(next && { next }),
  };
}

/** Throws for a file name whose address the blog's own pages use: a page number, tags, the feed. */
export function checkPostId(id: string): void {
  if (/^(\d+|tags(\/.*)?|rss\.xml)$/.test(id)) {
    throw new Error(`Post "${id}" has an address the blog uses itself. Rename the file.`);
  }
}

/** Throws for a cover too narrow to stay sharp. An SVG has no width that matters. */
export function checkCover(id: string, cover: { format: string; width: number }): void {
  if (cover.format !== 'svg' && cover.width < 1200) {
    throw new Error(
      `Post "${id}" has a cover ${String(cover.width)} pixels wide. Make it at least 1200.`,
    );
  }
}
