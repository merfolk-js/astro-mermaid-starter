---
title: Getting started
description: Create your own site from this template, add a page with a Mermaid diagram, and see how it is rendered and linted.
order: 1
---

This template is a ready-made Astro site for writing about things you can draw: you write Mermaid
diagrams as plain text in Markdown, and it renders, themes and checks them for you.

- **Source code:** [merfolk-js/astro-mermaid-starter on GitHub](https://github.com/merfolk-js/astro-mermaid-starter)
- **Introduction:** [Introducing astro-mermaid-starter](https://jasonworden.com/blog/introducing-astro-mermaid-starter/),
  a post on why it exists and what it gives you.

## Create your site

You need [Node](https://nodejs.org/) 26 (22.23.4+ and 24.16+ also work) and
[pnpm](https://pnpm.io/) 10. Scaffold a new project from the template, install it and start the dev
server:

```bash
pnpm create astro --template merfolk-js/astro-mermaid-starter my-site
cd my-site
pnpm install
pnpm dev
```

Open the address it prints (usually `http://localhost:4321`) to see this site running locally.

To keep your site on GitHub instead, select
[**Use this template**](https://github.com/merfolk-js/astro-mermaid-starter/generate) on the
repository page, then clone your new repository and run `pnpm install` and `pnpm dev` in it.

## Make it yours

Start with `src/site.config.ts`: set your site's `title` and `description`, and point `repoUrl` at
your own repository (or remove it to drop the GitHub link from the header). The
[`README.md`](https://github.com/merfolk-js/astro-mermaid-starter#use-this-template) lists the other
template details to replace, such as the license holder and `CODEOWNERS`.

## Add your first diagram

Every Markdown file in `src/content/docs/` becomes a page and a link in the header. Create
`src/content/docs/my-first-page.md`:

````markdown
---
title: My first page
description: A page with a Mermaid diagram.
---

Diagrams are fenced code blocks with the `mermaid` language:

```mermaid caption="how a page gets published"
flowchart LR
    Write --> Lint --> Build --> Publish
```
````

Save it and the dev server shows the page at `/docs/my-first-page/`, with the diagram drawn in the
current theme. Its caption reads "A Mermaid `flowchart`: how a page gets published". The build writes
the first part and links the type to its Mermaid docs; `caption="..."` on the fence adds the rest.

The page is a guide, linked from the header by its title. Add `group: example` to the frontmatter
to list it under [Examples](../../examples/) instead. To choose where it sits among the others, add
a number such as `order: 4`: lower numbers come first, and pages without one come last.

## What happens to a diagram

At build time the fence becomes a figure with the diagram source and an enlarge button. In the
browser, Mermaid renders the source into SVG, follows the light or dark theme, and opens a zoomable
view when you select the enlarge button.

```mermaid caption="from a Markdown fence to a zoomable view"
flowchart LR
    Source[Markdown fence] --> Figure[Figure markup at build time]
    Figure --> Render[Mermaid renders SVG in the browser]
    Render --> Zoom[Zoomable lightbox]
```

## Catch mistakes early

`pnpm lint:markdown` validates every Mermaid block in your content. A diagram with a syntax error
fails the lint step, with its line and column, instead of showing a broken figure to readers.
`pnpm format` lays out diagram source consistently. Before you push, run every check CI runs.
The spelling, link and workflow checks use tools that are not on npm, so install them once with
[Homebrew](https://brew.sh/), and install the browser the smoke tests run in:

```bash
brew bundle
pnpm exec playwright install chromium
pnpm verify
```

## Publish your site

`pnpm build` writes a plain static site to `dist/`, so any static host can serve it. For a public
GitHub repository, the quickest route is Cloudflare:

1. Add Wrangler (`pnpm add -D wrangler`) and a short `wrangler.jsonc` that points Cloudflare at
   `dist/`.
2. In the Cloudflare dashboard, import your repository with Workers Builds, with `pnpm build` as the
   build command.
3. Require the `ci` check on `main` in your repository's settings, so only changes that pass it are
   published.

From then on, every push to `main` deploys, with no token to store. The
[Deploying](https://github.com/merfolk-js/astro-mermaid-starter#deploying) section of `README.md`
links the full guide, with the exact files, GitHub Pages, and what to do for a private repository.

## Next steps

- Browse the [examples](../../examples/) to see what the theme renders: [Mermaid diagrams](../diagram-gallery/),
  [Markdown](../markdown/), [callouts](../callouts/) and [code blocks](../code-blocks/).
- See [MDX components](../mdx-components/) to build a diagram from data or use a component.
