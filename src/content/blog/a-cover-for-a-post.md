---
title: A cover for a post
description: One image can top a post, its card and the preview people see when the link is shared. Here is the size to make it.
pubDate: 2026-12-14
author: The docs team
tags: [images, Writing tips]
cover:
  src: ./covers/covers.webp
  alt: A framed panel of overlapping circles in pink, amber and green.
---

A cover is optional. Put the image near your posts, point to it from the frontmatter and describe
it for readers who can't see it:

```yaml
cover:
  src: ./covers/covers.webp
  alt: A framed panel of overlapping circles in pink, amber and green.
```

The path starts from the post's own file, and `alt` is required.

## Where it shows

- On the post's card in the blog list and on tag pages.
- Under the byline at the top of the post.
- As the share image, the picture shown when someone posts the link. It is cropped to 1200×630.

A post without a cover keeps its plain card, and gets a share image drawn from its title.

## The size to make

Make it 2400×1260 pixels. That is the shape of a share image at twice its size, so it stays sharp
on dense screens. Other shapes are accepted and cropped to the centre, so keep what matters away
from the edges.

A photo or other bitmap narrower than 1200 pixels stops the build, with a message naming the post.
An SVG has no fixed size, so that check skips it.

## Where to keep the files

A folder beside the posts, such as `src/content/blog/covers/`, keeps everything about the blog in
one place. Astro resizes a bitmap for each use, so there's no need to prepare copies yourself. An
SVG is used on the card and the post as it is.
