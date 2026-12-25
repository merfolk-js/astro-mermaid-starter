---
title: Diagrams in posts
description: A post can hold Mermaid diagrams, drawn and checked just as they are in the docs. This one follows a post from draft to published.
pubDate: 2026-11-03
updatedDate: 2026-11-17
author: The docs team
tags: [diagrams, writing]
---

A diagram in a post is the same fence as in the docs: a code block with the `mermaid` language and
a caption. It is drawn in the browser in the page's theme, and the Enlarge button opens it full
size.

## From draft to published

This is the path a post takes in a site built from this theme.

```mermaid caption="a post goes from a draft, through the checks, to the built site"
flowchart LR
    accTitle: The path of a post from draft to published
    draft["Draft<br>draft: true"] --> preview["Read it under<br>pnpm dev"]
    preview --> lint{"pnpm lint<br>passes?"}
    lint -- no --> fix["Fix the diagram<br>or the Markdown"]
    fix --> lint
    lint -- yes --> publish["Remove the<br>draft flag"]
    publish --> build["pnpm build"]
    build --> site["Post, feed and<br>share image"]
```

## Checked like the docs

The lint step reads the posts too. A diagram with a syntax error fails `pnpm lint`, with the file,
line and column, before it can reach a reader as an error box.

> [!NOTE]
> The feed carries the whole post. A feed reader can't draw a diagram, so it gets the caption
> and a link to the post, where readers see it drawn.

## One diagram, one point

A post is read from top to bottom, often on a phone. A diagram earns its place when it replaces a
paragraph you would otherwise have to write, so keep each one to a single idea and say in its
caption what the reader should see.
