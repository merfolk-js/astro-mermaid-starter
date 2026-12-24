---
title: Code blocks
description: Code highlighted at build time in the theme's own light and dark colours, with diffs, Mermaid source and inline code.
order: 5
group: example
---

A fenced code block is highlighted when the site is built, by
[Expressive Code](https://expressive-code.com/), which adds a title bar and a copy button. The colours are the theme's own, in `src/lib/code-theme.ts`: one
palette for the light theme and one for the dark, and a colour means the same in both. Switch the
theme with the button in the header to compare them.

## Languages and titles

Name the language after the opening fence. Add `title="..."` to name the file the code belongs
in, and the block gets a tab with that name:

````markdown title="Markdown"
```ts title="src/lib/nav.ts"
export function tocHeadings(headings) {}
```
````

That fence gives this block:

```ts title="src/lib/nav.ts"
import type { MarkdownHeading } from "astro";

/** The headings to list under "On this page": h2 and h3 only. */
export function tocHeadings(headings: readonly MarkdownHeading[]) {
  const MAX_DEPTH = 3;
  return headings
    .filter(({ depth, slug }) => depth >= 2 && depth <= MAX_DEPTH && slug !== "")
    .map(({ depth, slug, text }) => ({ depth, slug, text }));
}
```

An Astro component, with its frontmatter, markup and expressions:

```astro
---
import { withBase } from "@/lib/url";

const { title, href } = Astro.props;
---

<a href={withBase(href)} class="card">
  <h2>{title}</h2>
  <slot />
</a>
```

CSS:

```css
/* One name per colour, with a light and a dark value. */
:root {
  --theme-accent: #0b7568;
}

html[data-theme="dark"] {
  --theme-accent: #5fd4b3;
}

a:hover {
  color: var(--theme-accent);
}
```

Shell commands:

```bash
# Create a site from the template and start it.
pnpm create astro --template merfolk-js/astro-mermaid-starter my-site
cd my-site && pnpm install
pnpm dev --port 4321
```

JSON and YAML:

```json
{
  "name": "my-site",
  "private": true,
  "scripts": { "build": "astro build && pagefind --site dist" },
  "engines": { "node": ">=22.23.4" }
}
```

```yaml
# .github/workflows/ci.yml
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  verify:
    runs-on: ubuntu-latest
    timeout-minutes: 15
```

## Copy button and terminals

Every block has a button in its corner that copies the code. A shell block is drawn as a terminal
window, with or without a title:

```bash title="Start the dev server"
pnpm install
pnpm dev
```

## Marked lines

Mark the lines to look at with their numbers in braces: `{4}` after the language marks line 4, and
`{2-3}` a range.

```ts {4}
import { getCollection } from "astro:content";

const docs = await getCollection("docs");
const examples = docs.filter(({ data }) => data.group === "example");
```

## Diffs

A `diff` block tints the lines that were added and removed. The `+` and `-` at the start of each
line say which is which, so the tint is not the only sign, and the copy button leaves them out.

```diff
 flowchart LR
-    Write --> Ship
+    Write --> Lint
+    Lint --> Ship
```

## Mermaid source

A `mermaid` fence is drawn as a diagram. To show Mermaid source as code instead, wrap it in a
`markdown` fence one backtick longer:

````markdown
```mermaid caption="a page goes through lint before it ships"
flowchart LR
    Write --> Lint --> Ship
```
````

Every diagram on the site also has a button that shows its source, highlighted the same way. See
[Mermaid diagrams](../diagram-gallery/).

## Long lines

A line longer than the block scrolls sideways inside it, and the page stays put:

```ts
const description =
  "A line that is much too long to fit: it keeps going past the edge of the block, so the block scrolls and the page does not.";
```

## Inline code

Code in a sentence, such as `pnpm verify` or `src/site.config.ts`, takes a dotted outline, not a
filled chip, so a paragraph with several stays calm. Inside a link it keeps the link's colour:
[`astro.config.ts`](https://docs.astro.build/en/reference/configuration-reference/).

## No language

A fence with no language is left plain:

<!-- markdownlint-disable MD040 -- the point of the example -->

```
dist/
├── index.html
├── docs/
└── pagefind/
```

<!-- markdownlint-enable MD040 -->
