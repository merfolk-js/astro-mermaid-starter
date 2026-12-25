import { type CollectionEntry, getCollection } from 'astro:content';
import { withBase } from '@/lib/url';
import {
  byPubDate,
  checkCover,
  checkPostId,
  isListed,
  seriesPlace,
  tagCounts,
  tagSlug,
} from './posts';

export type Post = CollectionEntry<'blog'>;

/**
 * The posts to build, newest first. Drafts are among them only outside a production build. Throws
 * for a post that would break the blog's pages, so it fails the build.
 */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (post) => isListed(post, import.meta.env.PROD));
  posts.sort(byPubDate);
  // Over the built posts only: in production a draft joins no tag or series.
  tagCounts(posts);
  for (const post of posts) {
    checkPostId(post.id);
    if (post.data.cover) checkCover(post.id, post.data.cover.src);
    seriesPlace(post.id, posts);
  }
  return posts;
}

/** A post's address on the site. */
export function postHref(id: string): string {
  return withBase(`blog/${id}/`);
}

/** The address of a tag's list of posts, or of a later page of it. */
export function tagHref(tag: string, page = 1): string {
  return withBase(`blog/tags/${tagSlug(tag)}/${page > 1 ? `${String(page)}/` : ''}`);
}
