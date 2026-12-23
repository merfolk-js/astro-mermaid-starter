# AGENTS.md

Guidance for AI agents and contributors working in this repository.

## What this is

`astro-mermaid-starter` is a public GitHub template for Astro 7 content sites with many Mermaid
diagrams. It shows one recommended setup: the `astro-mermaid-kit` integration, which turns
`mermaid` fences into captioned figures and renders them in the browser (light and dark, with a
lightbox), and Mermaid validation and formatting in the lint and Prettier steps. The Mermaid code
itself lives in astro-mermaid-kit, not in this repository. It is a template, so keep it
small, generic and free of personal content, themes, analytics and deploy configuration.

## Layout

- `astro.config.ts`: registers `mermaidKit()` from `@merfolk-js/astro-mermaid-kit`, with the diagram palette
  (the kit's `rose-teal` preset, dark `page` set to the site's dark background) and
  `figureClass: 'not-prose'` and `inject: { styles: false }`. The kit adds its Sätteri plugin, the
  Mermaid grammar for Shiki, the browser runtime and the palette variables itself;
  `src/styles/global.css` imports its stylesheet into Tailwind's `components` layer.
- `src/plugins/external-links.ts`: a Sätteri plugin that opens outside links in a new tab.
  Registered in `astro.config.ts`.
- `src/lib/mermaid-icons.ts`: the few Iconify icons the About diagram uses, passed to the kit as
  `iconPacks` (see "Diagram icons" in `docs/customizing.md`).
- `src/lib/url.ts`: `withBase()` for internal links, so they honor Astro's `base`.
  `src/lib/og-image.ts`: the share image (Open Graph card), built per page by
  `src/pages/og/[...key].png.ts`. `src/lib/logo.ts`: the wordmark's drawing, for `SiteLogo.astro`
  and the share image. `src/lib/page-title.ts`: `pageTitle()`, the `<title>` with the site's name.
- `src/pages/robots.txt.ts`: `robots.txt`, naming the sitemap that `@astrojs/sitemap` builds.
- `src/components/`: `ThemeProvider.astro`, `ThemeToggle.astro` and `SiteLogo.astro` (the header
  wordmark; the favicon is `public/favicon.svg`).
- `src/components/home-hero/`: the home page's hero, in `DocPage`'s `hero` slot, kept in one folder
  so a site built from the template can delete it.
- `src/components/home-demo/`: the home page's "Try it" demo, kept in one folder so a site built
  from the template can delete it (`docs/customizing.md` lists the steps).
- `src/scripts/`: the theme toggle (`theme-toggle.ts`) and the site menu.
- `src/content/docs/`: sample Markdown and MDX pages, a content collection (`src/content.config.ts`).
- `src/layouts/`, `src/pages/`, `src/styles/global.css`, `src/site.config.ts`: the minimal site.
- `tests/build-output/`: Vitest checks against the built `dist/`. `tests/e2e/`: Playwright smoke
  tests in Chromium against `astro preview`, for what only runs in a browser. `tests/lint/`: proves the
  Mermaid lint gate fails on a broken diagram.
- `docs/`: `architecture.md`, `customizing.md` and `deploying.md` (Cloudflare and GitHub Pages
  steps; the template itself ships no deploy config).

## Commands

Node 22.23.4+, 24.16+ or 26.3+ (26 is the default, in `.node-version`) and pnpm 10 are required;
CI's `compat` job checks 22 and 24. typos, lychee, actionlint and zizmor are not on npm:
`brew bundle` installs them from the `Brewfile`. Run
`pnpm exec playwright install chromium` once for the browser tests.

| Command                  | Purpose                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `pnpm dev`               | Dev server.                                                                                    |
| `pnpm build`             | Build to `dist/`.                                                                              |
| `pnpm format`            | Format everything, diagram source included.                                                    |
| `pnpm lint`              | ESLint, Stylelint, markdownlint (with Mermaid validation), typos, knip, actionlint and zizmor. |
| `pnpm lint:links`        | lychee over `dist/` and the docs; run `pnpm build` first.                                      |
| `pnpm check`             | `astro check`.                                                                                 |
| `pnpm test`              | Unit tests.                                                                                    |
| `pnpm test:build-output` | Tests against `dist/`; run `pnpm build` first.                                                 |
| `pnpm test:e2e`          | Browser smoke tests (Playwright, Chromium) against `astro preview`; run `pnpm build` first.    |
| `pnpm verify`            | Everything CI runs. Run it before opening a PR.                                                |

For a quick loop, run one test file with `pnpm exec vitest run path/to/file.test.ts`.

## Conventions

- Run `pnpm verify` before a pull request. CI runs the same checks and `ci` is the required status
  check.
- Mermaid validation lives in markdownlint (`@mermaid-lint/markdownlint`), not in the Astro build or
  in custom scripts. Do not add a second validator. New Markdown outside the folders in
  `.markdownlint-cli2.mjs` `globs` needs a glob added.
- Give every sample diagram a short caption that says what it shows: `caption="..."` on the fence, or
  the `caption` prop on `MermaidDiagram`. Do not name the diagram type in it: astro-mermaid-kit
  writes that part ("A Mermaid `flowchart`: "). Start in lowercase, and leave off the final period.
  Change the generated wording or docs links per diagram type with the kit's `captions` option in
  `astro.config.ts`.
- Let Prettier lay out diagram source: run `pnpm format` instead of re-indenting by hand.
- Code blocks are highlighted by Shiki (`markdown.shikiConfig` in `astro.config.ts`), with a light
  and a dark theme that `src/styles/global.css` switches between. Keep both when you change one.
  Don't add Expressive Code to the template: "Code blocks" in `docs/customizing.md` says why, and
  how a site built from it can switch.
- Keep `compressHTML: true` in `astro.config.ts`. Astro 7's default joins words in `.astro` prose.
- astro-mermaid-kit pins Mermaid's layout, look and flowchart sizing, which the palette is tuned
  for. Do not override them through its `mermaidConfig` option without checking every diagram.
- The browser support target is Baseline Widely available. Stylelint (`plugin/use-baseline`) and
  ESLint (`baseline-js/use-baseline`, on `src/`) flag features outside it. Write a CSS feature that a
  browser can skip as a plain declaration with a one-line exception and a reason; use `@supports`
  only when the CSS without it must differ.
  "Browser support" in `docs/customizing.md` has the details.
- ESLint uses type-aware typescript-eslint rules for TS. Fix a `no-floating-promises` or
  `no-unsafe-*` report with a type or an `await` rather than disabling the rule.
- Add a real word that typos flags to `[default.extend-words]` in `_typos.toml`.
- Prettier settings are in `prettier.config.mjs` (single quotes, 100 columns, double quotes in
  Markdown). Do not reformat unrelated files.
- Write tests for behavior changes. Plugin and script tests sit next to the code; rendered-HTML
  checks go in `tests/build-output/`, and checks that need scripts to run (rendering, the toggle,
  Enlarge, the menu) in `tests/e2e/`. Keep the browser suite a small smoke test in Chromium: the
  lightbox's own cross-browser tests live in mermaid-lightbox.
- Workflow actions are pinned to commit SHAs with a version comment; Dependabot bumps both. The
  versions of typos, actionlint, zizmor and lychee in `ci.yml` are bumped by hand. Shared setup
  (pnpm, Node from `.node-version`, install) lives in `.github/actions/setup`.
- CI's `scaffold` job creates a site with `pnpm create astro --template` from the commit under test
  and runs the npm-based checks in it. create-astro renames the package, drops `"private": true`,
  `CHANGELOG.md` and the final newline of `package.json`; keep the template working despite that
  (it is why Prettier ignores `package.json`).
- knip fails on unused files, dependencies and exports: delete them, or un-export a value used only
  in its own module.
- Update `CHANGELOG.md` under Unreleased for user-visible changes. Releasing is in
  `CONTRIBUTING.md`. Never add email addresses or
  secrets to the repository.
- Dependency versions track the maintainer's site; bump them through Dependabot PRs rather than by
  hand unless asked.

## Adding a diagram

1. Add a fence with the `mermaid` language to a page in `src/content/docs/`:

   ````markdown
   ```mermaid caption="A leads to B"
   flowchart LR
       A --> B
   ```
   ````

2. Run `pnpm format`, then `pnpm lint:markdown`. Fix any reported syntax error: it is reported
   with line and column.
3. Run `pnpm dev` and check the diagram in both themes, and that Enlarge works.
4. Run `pnpm verify`. To render a diagram from code in an MDX or `.astro` page, use
   `<MermaidDiagram code={...} caption="..." />` from `@merfolk-js/astro-mermaid-kit/components`
   instead.
5. A diagram type astro-mermaid-kit does not know is captioned "A Mermaid diagram". To name its
   type, add it under `captions.types` in `mermaidKit()` (see `docs/customizing.md`), and a
   build-output test for it.
