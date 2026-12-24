---
title: Callouts
description: Five kinds of callout, written as GitHub writes them, each with its own colour and icon in the light and dark themes.
order: 4
group: example
---

A callout sets a short passage apart from the text around it. Write one as a quote whose first line
names its kind. GitHub reads the same syntax, so a `README.md` and a page on this site can share
it.

```markdown title="Markdown"
> [!NOTE]
> Diagrams are drawn in the browser, so the build never runs Mermaid.
```

That Markdown gives this callout:

> [!NOTE]
> Diagrams are drawn in the browser, so the build never runs Mermaid.

## The five kinds

### Note

> [!NOTE]
> Something worth knowing, that the reader could still skip. Each diagram on this site has a
> button that shows its source.

### Tip

> [!TIP]
> A way to do it better or faster. Run `pnpm format` and let Prettier lay out diagram source,
> instead of indenting it by hand.

### Important

> [!IMPORTANT]
> What the reader needs for the rest to work. Set `url` in `src/site.config.ts` before you publish:
> canonical links, the sitemap and share images are built from it.

### Warning

> [!WARNING]
> Something that needs care, now. Mermaid's `*-beta` diagram types can change in any release, so
> the lint step rejects them.

### Caution

> [!CAUTION]
> What could go wrong, and can't easily be undone. Changing a page's file name changes its address,
> and every link to the old one breaks.

## What can go inside

A callout holds any Markdown: more than one paragraph, lists, links and code.

> [!TIP]
> To add a page to the site:
>
> 1. Create a `.md` file in `src/content/docs/`.
> 2. Give it a `title` and a `description`.
> 3. Add `group: example` to list it with the [examples](../../examples/).
>
> ```bash
> pnpm dev
> ```

## When not to use one

A page where everything is a callout has no callouts. Use one for the passage a reader must not
miss, and leave the rest as text. An ordinary quote, with no marker, stays a quote:

> A quote is for someone else's words.

## How they are built

`src/plugins/callouts.ts` turns the quote into a note named for its kind, and
`src/styles/components/callout.css` styles it. Each kind's colour is a variable in
`src/styles/global.css`, with a light and a dark value, and a test holds each to a 4.5:1 contrast
ratio on the page.
