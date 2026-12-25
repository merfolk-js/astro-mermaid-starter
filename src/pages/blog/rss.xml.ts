// The blog's RSS feed, at /blog/rss.xml. An item is a post's title, description, date, link and
// whole text. Each post is rendered here and cleaned for a feed reader by
// src/components/blog/feed-html.ts: diagrams are drawn in the browser, so one arrives as its
// caption and a link to the post, and a code block arrives as plain code.
import mdxRenderer from '@astrojs/mdx/server.js';
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { render } from 'astro:content';
import { coverHtml, feedHtml } from '@/components/blog/feed-html';
import { getPosts, postHref } from '@/components/blog/get-posts';
import { ogImagePath } from '@/lib/og-image';
import { withBase } from '@/lib/url';
import { siteConfig } from '@/site.config';

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: a feed needs absolute links.');
  const posts = await getPosts();
  // Renders a post's content outside a page. An `.mdx` post needs MDX's renderer.
  const container = await AstroContainer.create();
  container.addServerRenderer({ renderer: mdxRenderer });

  const items = await Promise.all(
    posts.map(async (post) => {
      const { id, data } = post;
      const link = new URL(postHref(id), site).href;
      const { Content } = await render(post);
      const text = await feedHtml(await container.renderToString(Content), link);
      // A covered post opens with its share image: a PNG at one size, whatever the cover is.
      const cover = data.cover
        ? coverHtml(new URL(withBase(ogImagePath(`blog/${id}`)), site).href, data.cover.alt)
        : '';
      return {
        title: data.title,
        description: data.description,
        pubDate: data.pubDate,
        link,
        categories: data.tags,
        content: cover + text,
      };
    }),
  );

  return rss({
    title: `${siteConfig.title} blog`,
    description: siteConfig.description,
    // The feed's own link, to the blog. Both this and the items' links include Astro's `base`.
    site: new URL(withBase('blog/'), site).href,
    items,
  });
};
