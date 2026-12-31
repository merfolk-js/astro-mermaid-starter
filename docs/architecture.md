# Architecture

A diagram goes through four stages: authoring and validation, a build-time transform, client-side
rendering and the zoomable view. The server never runs Mermaid. The build emits the diagram source
as HTML, and the browser draws it.

```mermaid
flowchart TB
    subgraph Authoring
        Fence["mermaid fence in .md or .mdx"] --> Gate["pnpm lint:markdown and pnpm format:check"]
    end
    subgraph Build ["Build (astro build)"]
        Plugin["astro-mermaid-kit's Markdown plugin"] --> Figure["div.mermaid-figure with pre.mermaid and Enlarge button"]
        Plugin --> Caption["p.mermaid-caption"]
    end
    subgraph Browser
        Runtime["astro-mermaid-kit's runtime"] --> Svg["Mermaid replaces the pre contents with SVG"]
        Svg --> Lightbox["The kit's lightbox opens the Enlarge view"]
    end
    Gate --> Plugin
    Figure --> Runtime
```

The Mermaid code lives in the [astro-mermaid-kit](https://github.com/merfolk-js/mermaid-kit)
package, an Astro integration. Its README is the reference for its options and markup; this page
says how this site uses it.

## Build-time plugin

`astro.config.ts` sets Astro's Markdown processor to `@astrojs/markdown-satteri` and adds two
things to it:

- `mermaidKit({ palette, figureClass: 'not-prose' })` in `integrations`. The integration adds its
  Sätteri plugin first in the processor's `mdastPlugins`, so the order of `integrations` does not
  matter. The plugin replaces every code block whose language is `mermaid` with:
  - a `div.mermaid-figure` holding `pre.mermaid`, an Enlarge `button` and a hidden
    `div.mermaid-source` with the same source as a `mermaid` code block, which Expressive Code highlights, and
  - a `p.mermaid-caption` after it, such as "A Mermaid `flowchart`: how a page gets published". The
    type links to its Mermaid docs, in a new tab, and the text after the colon is the fence's
    `caption="..."`.

  Shiki's own Mermaid grammar has no rule for some diagram types, such as `timeline` and `kanban`,
  and leaves their source one color. The kit has its own grammar, Shiki's plus a rule for
  `timeline` and a looser one for any type without a rule of its own. Code blocks are drawn by
  Expressive Code, and `ec.config.mjs` loads that grammar, with a light and a dark code theme (the
  site's own pair, from `src/lib/code-theme.ts`). "Code blocks" in `docs/customizing.md` covers
  both, and how to go back to plain Shiki.

  `figureClass: 'not-prose'` puts `not-prose` on the figure and caption, so the Tailwind Typography
  `prose` styles on Markdown pages (`src/layouts/DocPage.astro`) leave them alone.

- `satteriExternalLinksPlugin` (`src/plugins/external-links.ts`) in `hastPlugins`. It adds
  `target="_blank"` and `rel="noreferrer noopener"` to links that point at other sites, and leaves
  full addresses on this site's own host alone. The caption links already have both, and the plugin
  sets each attribute rather than adding a second one. Links in components take the same two from
  `NEW_TAB` (`src/lib/new-tab.ts`).

The figure keeps the diagram source in a leaf node, so its indentation survives, and indentation is
syntax in diagrams such as mindmaps. The same source is copied into the `pre`'s `data-diagram`
attribute so the client can re-render it later. The caption's type and documentation link come from
the diagram's first keyword (`flowchart`, `sequenceDiagram`, `mindmap` and so on). An unrecognized
keyword gets the label "diagram" and a link to the syntax reference.

The kit's `MermaidDiagram` component (`import { MermaidDiagram } from '@merfolk-js/astro-mermaid-kit/components'`)
emits the same figure and caption for `.astro` and MDX pages. Use it when the diagram source comes
from code. MDX pages also accept plain fences.

Astro 7's default `compressHTML` setting removes whitespace at line breaks, which joins words in
`.astro` prose. `astro.config.ts` sets `compressHTML: true` to keep the lossless behavior. Diagram
source does not depend on it: the kit keeps fences and the `MermaidDiagram` component's `code`
prop intact under either setting. The build-output tests check that diagram source survives.

## Client runtime

The integration adds its runtime to every page as a script, and the palette's `--mermaid-*` CSS
variables to the page's CSS. Its stylesheet is not injected (`inject: { styles: false }`):
`src/styles/global.css` imports `@merfolk-js/astro-mermaid-kit/styles.css` into Tailwind's `components` layer,
so it goes through the site's CSS pipeline and the site's own rules win over it. The runtime renders all `pre.mermaid` elements with
Mermaid, in the light or dark colors of the palette set in `astro.config.ts`: the kit's `rose-teal`
preset, with the dark `page` color set to this site's dark background. It watches `<html>` and
re-renders when it starts or stops matching the kit's dark selector, `html[data-theme='dark']`,
restoring each diagram's source from `data-diagram` first, so a theme change never needs a reload.
It also sets up its lightbox: the Enlarge button is already in the markup, the kit's
stylesheet hides it until Mermaid has drawn the diagram, and the lightbox adds a `</>` button beside
Enlarge that shows and hides the figure's `div.mermaid-source`. The `mermaid` package and the
lightbox are imported only when the page has a diagram.

The theme itself comes from `ThemeProvider.astro`, which sets `data-theme` on `<html>` before first
paint from `localStorage` or `prefers-color-scheme`, and again when the OS theme changes or the page
is restored from the back/forward cache. `ThemeToggle.astro` and `src/scripts/theme-toggle.ts`
dispatch a `theme-change` event; `ThemeProvider` sets `data-theme` and saves the choice, and the
kit closes the lightbox, because its copy keeps the previous theme's colors. Because diagrams and
the toggle's `aria-checked` follow the `data-theme` attribute rather than the event, they update for
every one of those changes, and a toggle click renders once.

The kit runs on Mermaid 13 and pins its flowchart sizing. Mermaid 13 draws labels as SVG text and
has one layout engine and no `look`, so the kit no longer pins those.

## Where validation happens

Nothing in the Astro build validates diagram syntax. A bad diagram reaches the browser, where
Mermaid fails to render it and the source stays visible. The checks run earlier:

| Check                    | Where                                                 | What it catches                                                                            |
| ------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `pnpm lint:markdown`     | `markdownlint-cli2` with `@mermaid-lint/markdownlint` | Mermaid syntax errors, with line and column, in `.md` and `.mdx` fences.                   |
| `pnpm format:check`      | Prettier with `@mermaid-lint/prettier-plugin`         | Diagram source that is not laid out in mermaid-lint's format.                              |
| `pnpm test`              | Vitest and happy-dom                                  | The external-links plugin, the theme toggle, the menu and other site helpers.              |
| `pnpm test:build-output` | Vitest against `dist/`                                | Figure markup, runtime scripts, external links, and preserved diagram source.              |
| `pnpm test:e2e`          | Playwright, Chromium, against `astro preview`         | Render failures, console errors, the theme switch, Enlarge, the menu, TOC and axe reports. |

`tests/lint/markdownlint.test.mjs` proves the gate works: it lints a deliberately broken diagram in
`tests/lint/fixtures/` and expects a `mermaid-syntax` failure. The kit has its own unit tests, and the
build-output tests read HTML before any script runs, so `tests/e2e/` checks the client side in a
real browser: every diagram on every docs page becomes an SVG, the toggle re-renders it in the dark
palette, and Enlarge and the narrow-screen menu work. `a11y.spec.ts` runs axe on the home, About,
a docs and the 404 page in both themes; a known issue from a dependency is skipped for that rule
and element only, with a comment naming where to fix it. It is a Chromium-only smoke test; the
lightbox is tested across browsers in astro-mermaid-kit's repository.

`pnpm verify` runs all of these, and CI runs them as parallel jobs (hygiene, site, tests and e2e, plus compat on older Node)
behind a single required `ci` check.
