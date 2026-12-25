import { type CollectionEntry, getCollection } from 'astro:content';
import { withBase } from '@/lib/url';
import { byPubDate, isListed } from './posts';

export type Post = CollectionEntry<'blog'>;

/** The posts to build, newest first. Drafts are among them only outside a production build. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (post) => isListed(post, import.meta.env.PROD));
  return posts.sort(byPubDate);
}

/** A post's address on the site. */
export function postHref(id: string): string {
  return withBase(`blog/${id}/`);
}
