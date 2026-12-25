# astro-mermaid-starter

[![ci](https://github.com/merfolk-js/astro-mermaid-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/merfolk-js/astro-mermaid-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live demo: [merfolk-astro-starter.jasonworden.com](https://merfolk-astro-starter.jasonworden.com)**, deployed from `main`.

A free [Astro](https://astro.build/) docs theme for sites with lots of
[Mermaid](https://mermaid.js.org/) diagrams. It comes with a light and a dark palette, search,
callouts, its own code colours and
[example pages](https://merfolk-astro-starter.jasonworden.com/examples/) for each. Authors write a
plain `mermaid` fence in Markdown or MDX. The build turns it into a
captioned figure, the browser renders it as SVG in the current light or dark theme with a zoomable
view, and the same fence is validated and formatted before it can ship.

```mermaid
flowchart LR
    Fence["mermaid fence in Markdown"] --> Lint["markdownlint and Prettier check the source"]
    Lint --> Build["Astro build emits a figure and caption"]
    Build --> Render["Mermaid draws the SVG in the browser"]
    Render --> Zoom["Enlarge opens a zoomable view"]
```

## Use this template

On GitHub, select **Use this template** to create a repository from it. Or scaffold a project
locally:

```bash
pnpm create astro --template merfolk-js/astro-mermaid-starter my-site
cd my-site
pnpm install
pnpm dev
```

It needs Node 22.23.4+, 24.16+ or 26.3+ (26 is the default, in `.node-version`) and pnpm 10 (see
`engines` and `packageManager` in `package.json`). CI tests all three.

After creating your repository, replace the template's details with your own:

- `.github/CODEOWNERS`: your user or team.
- `package.json`: `name`, `version`, `description` and `repository`.
- `LICENSE`: the copyright holder.
- `SECURITY.md`, `.github/ISSUE_TEMPLATE/config.yml` and `CODE_OF_CONDUCT.md`: the reporting and
  contact links.
- `CHANGELOG.md`: clear the template's history.
- `.github/workflows/release.yml`: runs only in this template's repository. Set your repository's
  name in its `if` to release your own site the same way (see CONTRIBUTING.md), or delete it.
- `src/site.config.ts`: the site title, description and address (`url`), which canonical links,
  the sitemap and share images use. Change the same address in `lychee.toml`'s `exclude`.
- `README.md`: the title and the CI badge URL.

## What's included

- **Rendering:** the [astro-mermaid-kit](https://github.com/merfolk-js/astro-mermaid-kit)
  integration, set up in `astro.config.ts`. It turns `mermaid` fences into captioned figures, and
  its `MermaidDiagram` component (for `.astro` and MDX pages) produces identical ones. A client
  runtime follows the light and dark theme, and an Enlarge button comes from
  [mermaid-lightbox](https://www.npmjs.com/package/@merfolk-js/mermaid-lightbox).
- **Theme:** named colours with a light and a dark value each, in one place
  (`src/styles/global.css`), held to WCAG AA contrast by a test. Markup needs no `dark:` pairs.
- **Search:** a <kbd>⌘</kbd> <kbd>K</kbd> dialog over a [Pagefind](https://pagefind.app/) index
  built with the site. Results quote the line that matched and open at its section, and nothing is
  downloaded until a reader reaches for it.
- **Callouts:** `> [!NOTE]` and GitHub's four other kinds, each with its own colour and icon.
- **Code blocks:** drawn by [Expressive Code](https://expressive-code.com/) in the theme's own
  light and dark colours, with file-name tabs, terminal frames, a copy button, marked lines and
  tinted `diff` lines.
- **Blog:** optional, and easy to delete. Posts are Markdown or MDX in `src/content/blog/`, with
  drafts, tag pages, series, a paged list, optional cover images, a byline, previous and next
  links, a share image each and a full-text RSS feed at `/blog/rss.xml`. Diagrams, callouts and
  code blocks work in a post as they do in the docs.
- **Navigation:** a header nav (Home, each guide, Examples and Blog) that folds into a menu button on small screens, a
  footer that maps the site in columns of links, a "Back to top" button on long pages, and an "On this
  page" list of each doc's `h2` and `h3`
  headings: a sticky sidebar on wide screens, a collapsible block above the content on narrow ones.
  Both work without JavaScript.
- **Validation:** [`@mermaid-lint/markdownlint`](https://github.com/jasonworden/mermaid-lint) runs
  inside `markdownlint-cli2`, so a diagram with a syntax error fails the lint step.
- **Formatting:** Prettier with `prettier-plugin-astro` and `@mermaid-lint/prettier-plugin`, which
  lays out diagram source consistently.
- **Browser support:** [Baseline](https://web.dev/baseline) Widely available. ESLint and
  Stylelint flag features outside it, and the build adds the CSS fallbacks it needs.
- **Checks:** type-aware ESLint, Stylelint, `astro check`, Vitest unit tests, build-output tests
  that inspect the built HTML, Playwright smoke tests in Chromium for rendering, the theme toggle,
  Enlarge and the menu, a [typos](https://github.com/crate-ci/typos) spell check and a
  [lychee](https://lychee.cli.rs) link check of the built site.
- **Automation:** a Husky pre-commit hook that runs lint-staged on staged files, GitHub Actions CI,
  CodeQL and Dependabot.
- **Sample content:** a getting started guide and six example pages under `src/content/docs/`:
  fourteen stable Mermaid diagram types, Markdown, callouts, code blocks, MDX components, and the
  theme's colours and type. Seven short blog posts, including a two-part series and some with cover art, and a
  draft under `src/content/blog/`.

## Scripts

| Script                   | What it does                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------ |
| `pnpm dev`               | Starts the Astro dev server.                                                         |
| `pnpm build`             | Builds the static site into `dist/`, then its search index.                          |
| `pnpm preview`           | Serves the built `dist/` locally.                                                    |
| `pnpm check`             | Runs `astro check` (types and Astro diagnostics).                                    |
| `pnpm format`            | Formats everything with Prettier, including diagram source.                          |
| `pnpm format:check`      | Fails if anything is unformatted.                                                    |
| `pnpm lint`              | Runs every `lint:*` script below except `lint:links`.                                |
| `pnpm lint:code`         | Runs ESLint on JS, TS and Astro files.                                               |
| `pnpm lint:styles`       | Runs Stylelint on CSS files.                                                         |
| `pnpm lint:markdown`     | Runs markdownlint, including Mermaid syntax validation.                              |
| `pnpm lint:spelling`     | Runs typos over the repository (needs `brew bundle`).                                |
| `pnpm lint:unused`       | Runs knip: unused files, dependencies and exports.                                   |
| `pnpm lint:workflows`    | Runs actionlint and zizmor on `.github/` (needs `brew bundle`).                      |
| `pnpm lint:links`        | Runs lychee over `dist/` and the docs (needs `brew bundle`; run `pnpm build` first). |
| `pnpm test`              | Runs the unit tests.                                                                 |
| `pnpm test:build-output` | Checks the HTML in `dist/` (run `pnpm build` first).                                 |
| `pnpm test:e2e`          | Runs the browser smoke tests in Chromium (run `pnpm build` first).                   |
| `pnpm verify`            | Runs every check above in order. CI runs the same checks.                            |

typos, lychee, actionlint and zizmor are not on npm. `brew bundle` installs them from the `Brewfile`; on other systems,
see their install guides. `pnpm exec playwright install chromium` installs the browser for
`pnpm test:e2e`.

## Adding a diagram

Add a `mermaid` fence to any page under `src/content/docs/`:

````markdown
```mermaid caption="how a page gets published"
flowchart LR
    Write --> Lint --> Build --> Publish
```
````

Then run `pnpm format` to lay the source out, `pnpm lint:markdown` to validate it, and `pnpm dev` to
see it. Its caption reads "A Mermaid `flowchart`: how a page gets published". The build writes the
first part and links the type to its Mermaid docs, so `caption` only says what the diagram shows.

In an MDX or `.astro` page, use the component when the source comes from code:

```mdx
import { MermaidDiagram } from "@merfolk-js/astro-mermaid-kit/components";

<MermaidDiagram code={"flowchart LR\n    A --> B"} caption="A leads to B" />
```

To add Markdown files outside the folders markdownlint already covers, add them to `globs` in
`.markdownlint-cli2.mjs`. See [docs/customizing.md](docs/customizing.md).

## Editor setup

Open the project in VS Code and accept the recommended extensions from `.vscode/extensions.json`:
the [mermaid-lint extension](https://marketplace.visualstudio.com/items?itemName=mermaid-lint.mermaid-lint-vscode)
(live diagnostics inside Markdown and MDX fences), Astro, ESLint, Prettier and markdownlint. Set
Prettier as the default formatter to format diagrams on save.

## Deploying

The live demo of this template is at <https://merfolk-astro-starter.jasonworden.com>, built by
[Cloudflare Pages' Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
rather than Workers, so the template carries no host config
([Choosing a setup](docs/deploying.md#choosing-a-setup) explains the trade-off).

`pnpm build` writes a plain static site to `dist/`, so any static host works. This template has no
deploy workflow and sets no `site` or `base`.
[docs/deploying.md](docs/deploying.md) walks through deploying to Cloudflare (Workers with static
assets) and to GitHub Pages (a GitHub Actions workflow), including when to set Astro's
[`base`](https://docs.astro.build/en/reference/configuration-reference/#base) for a GitHub Pages
project site. Internal links honor `base`: pages build them with `withBase()` from
`src/lib/url.ts`, and Markdown content uses relative links. The tests only build with the default
base, so base-path builds are not covered.

## Documentation

- [Architecture](docs/architecture.md): how a fence becomes a rendered diagram, and where validation
  happens.
- [Customizing](docs/customizing.md): palette, captions, the lightbox, markdownlint rules, the
  mermaid-lint config file and the browser support target.
- [Deploying](docs/deploying.md): Cloudflare and GitHub Pages setup, and when to set `base`.
- [Contributing](CONTRIBUTING.md), [Code of Conduct](CODE_OF_CONDUCT.md),
  [Security policy](SECURITY.md) and [Changelog](CHANGELOG.md).

## Relationship to mermaid-lint

This repository is the concrete example for the
[mermaid-lint Astro guide](https://github.com/jasonworden/mermaid-lint/blob/main/docs/integrations/astro.md):
Astro owns rendering and build correctness, and mermaid-lint owns Mermaid authoring correctness. If
your repository does not use markdownlint, mermaid-lint also ships a standalone CLI:
`npx mermaid-lint check` lints and checks formatting in one run, and `npx mermaid-lint fix` applies
the fixes. Wrong or missing diagnostics belong in the
[mermaid-lint issue tracker](https://github.com/jasonworden/mermaid-lint/issues).

## License

[MIT](LICENSE). Notices for work from other projects are in
[THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES): keep that file in a site built from this template.
