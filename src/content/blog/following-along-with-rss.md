---
title: Following along with RSS
description: The blog publishes a feed at /blog/rss.xml. Here is what is in it, and how to change what it sends.
pubDate: 2026-12-01
tags: [blog, rss]
---

Every build writes the blog's feed to `/blog/rss.xml`. Each page of the site points to it from its
`<head>`, so a feed reader finds it from any address on the site.

## What an item holds

An item is a post's title, description, date, tags, absolute link and whole text. The route that
builds it renders each post, then cleans it up for a feed reader:

```ts title="src/pages/blog/rss.xml.ts" {9}
const { Content } = await render(post);
const link = new URL(postHref(id), site).href;
return {
  title: data.title,
  description: data.description,
  pubDate: data.pubDate,
  link,
  categories: data.tags,
  content: await feedHtml(await container.renderToString(Content), link),
};
```

The links are built from `url` in `src/site.config.ts`, and they honour Astro's `base`, so the feed
is right when the site is served from a subpath.

## What changes on the way

A diagram is drawn by a script in the browser, and a feed reader runs none, so it arrives as its
caption with a link to the post. Code blocks arrive as plain code, without their colours or copy
buttons, and a post with a cover opens with its share image.
