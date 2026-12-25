---
title: Tags that go somewhere
description: Each tag on a post is a link to every post that shares it. Here is how to add tags, and what the theme builds from them.
pubDate: 2026-12-08
author: The docs team
tags: [blog, tags]
cover:
  src: ./covers/tags.webp
  alt: Label shapes in green, pink and amber scattered across a pale background.
---

A list by date answers "what is new?". Tags answer "what else is there about this?". Add them to a
post's frontmatter, and the theme does the rest.

```yaml
tags: [blog, tags]
```

## What you get

Every tag under a post's title, and on its card in a list, is a link. It leads to a page of the
posts with that tag, newest first. All the tags are listed at [`/blog/tags/`](../tags/), the most
used first, each with the number of posts that have it.

A long list is split into pages of six posts, on the blog and on each tag's page.

## Keeping them tidy

Tags are lower-cased and trimmed, and repeats are dropped, so `RSS` and `rss` are one tag. In the
address, the spaces and punctuation between words become one hyphen: `Writing tips` is found at
[`/blog/tags/writing-tips/`](../tags/writing-tips/). If two different tags would end up at the same
address, the build stops and names them, so you can pick one spelling.

A tag that only a draft has gets no page in the built site, and is left off the list of tags.

> [!TIP]
> A few broad tags that posts share are more use to a reader than a new tag for every post.
