---
title: Markdown
description: How the theme sets ordinary Markdown, from headings, lists and links to quotes, tables, footnotes and keyboard keys.
order: 3
group: example
---

Everything on this page is plain Markdown in `src/content/docs/markdown.md`. Open the file beside
the page to see what each piece is written as.

## Text

Body text is set in a serif, at a measure that is comfortable to read. **Bold** marks what matters,
_italic_ adds emphasis, ~~strikethrough~~ withdraws something, and `inline code` names a file, a
command or a value. A [link to another page](../getting-started/) stays in this tab, and a
[link to another site](https://docs.astro.build/) opens in a new one.

Press <kbd>⌘</kbd> <kbd>K</kbd>, or <kbd>Ctrl</kbd> <kbd>K</kbd>, to search the site from any page.

## Headings

A page's title is its only `h1`. Sections start at `h2`, and `h2` and `h3` headings are listed
under "On this page".

### A third-level heading

Use one to split a long section. It is indented under its section in "On this page".

#### A fourth-level heading

Smaller again, and left out of "On this page", for a detail that needs a name but not a link.

## Lists

An unordered list:

- Write the page in Markdown.
- Add a diagram as a `mermaid` fence.
  - Give it a caption on the fence's first line.
  - Let Prettier lay out its source.
- Run the checks.

An ordered list, for steps that happen in sequence:

1. Create a site from the template.
2. Replace the sample pages with your own.
3. Publish it.

A task list:

- [x] Pick a title
- [x] Write the first page
- [ ] Tell someone about it

## Quotes

> A diagram that lives beside the prose it explains gets reviewed with it, and stays true for
> longer than one exported from a drawing tool.

A quote can hold more than one paragraph, and other Markdown:

> **On captions.** Say what the diagram shows, not what kind it is.
>
> The theme writes the kind for you.

A quote that starts with a marker such as `[!NOTE]` becomes a [callout](../callouts/).

## Tables

Columns can be aligned left, centre or right. A table wider than the page scrolls sideways in its
own box, so it never widens the page on a phone.

| Check      | Command             | What it catches                           |
| ---------- | ------------------- | ----------------------------------------- |
| Format     | `pnpm format:check` | Source that Prettier would lay out again  |
| Lint       | `pnpm lint`         | Broken diagrams, unused code and typos    |
| Types      | `pnpm check`        | Type errors in `.astro` and `.ts` files   |
| Tests      | `pnpm test`         | Regressions in plugins and scripts        |
| Everything | `pnpm verify`       | All of the above, the build and the links |

| Diagram type | Pages using it | Share |
| :----------- | :------------: | ----: |
| Flowchart    |       12       |   48% |
| Sequence     |       7        |   28% |
| State        |       4        |   16% |
| Other        |       2        |    8% |

## Footnotes

A footnote keeps an aside out of the sentence.[^aside] The number links to the note at the foot of
the page, and the note links back.[^back]

## Rules

Three dashes on a line of their own draw a rule, for a break in the subject that a heading would
overstate.

---

The text carries on below it.

[^aside]: Such as where a figure comes from, or a caveat that most readers can skip.

[^back]: Select the arrow at the end of a note to return to where you were reading.
