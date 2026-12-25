// The blog's RSS feed, at /blog/rss.xml. An item is a post's title, description, date and link,
// not its text: diagrams are drawn in the browser, so a feed reader would show their source.
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getPosts, postHref } from '@/components/blog/get-posts';
import { withBase } from '@/lib/url';
import { siteConfig } from '@/site.config';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: a feed needs absolute links.');
  const posts = await getPosts();
  return rss({
    title: `${siteConfig.title} blog`,
    description: siteConfig.description,
    // The feed's own link, to the blog. Both this and the items' links include Astro's `base`.
    site: new URL(withBase('blog/'), site).href,
    items: posts.map(({ id, data }) => ({
      title: data.title,
      description: data.description,
      pubDate: data.pubDate,
      link: new URL(postHref(id), site).href,
      categories: data.tags,
    })),
  });
};
