---
title: Following along with RSS
description: The blog publishes a feed at /blog/rss.xml. Here is what is in it, and how to change what it sends.
pubDate: 2026-12-01
tags: [blog, rss]
---

Every build writes the blog's feed to `/blog/rss.xml`. Each page of the site points to it from its
`<head>`, so a feed reader finds it from any address on the site.

## What an item holds

An item is a post's title, description, date, tags and an absolute link. The route that builds it
is short enough to read in one go:

```ts title="src/pages/blog/rss.xml.ts" {4-10}
return rss({
  title: `${siteConfig.title} blog`,
  description: siteConfig.description,
  site: new URL(withBase("blog/"), site).href,
  items: posts.map(({ id, data }) => ({
    title: data.title,
    description: data.description,
    pubDate: data.pubDate,
    link: new URL(postHref(id), site).href,
    categories: data.tags,
  })),
});
```

The links are built from `url` in `src/site.config.ts`, and they honour Astro's `base`, so the feed
is right when the site is served from a subpath.

## Sending the whole post

To send a post's text as well, add a `content` field to each item. Render the post to HTML first,
and leave diagrams out or replace them with a link: they are drawn by a script in the browser, and
a feed reader runs none.
