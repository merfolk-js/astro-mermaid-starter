// The blog's rules, with no Astro imports so they can be unit-tested: which posts are listed, in
// what order, and how a date is written. get-posts.ts applies them to the collection.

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
