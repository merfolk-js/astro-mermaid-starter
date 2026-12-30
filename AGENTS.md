# AGENTS.md

Guidance for AI agents and contributors working in this repository.

## What this is

`astro-mermaid-starter` is a free Astro 7 theme, and a public GitHub template, for content sites
with many Mermaid diagrams. Its own site is the theme's showcase: the pages under
`src/content/docs/` with `group: example` show what it renders (diagrams, Markdown, callouts, code
blocks, MDX), and are listed on `/examples/`. It shows one recommended setup: the `astro-mermaid-kit` integration, which turns
`mermaid` fences into captioned figures and renders them in the browser (light and dark, with a
lightbox), and Mermaid validation and formatting in the lint and Prettier steps. The Mermaid code
itself lives in astro-mermaid-kit, not in this repository. It is a template, so keep it
small, generic and free of personal content, analytics and deploy configuration.

## Layout

- `astro.config.ts`: registers `mermaidKit()` from `@merfolk-js/astro-mermaid-kit`, with the diagram palette
  (the kit's `rose-teal` preset, dark `page` set to the site's dark background) and
  `figureClass: 'not-prose'` and `inject: { styles: false }`. The kit adds its Sätteri plugin, the
  browser runtime and the palette variables itself;
  `src/styles/global.css` imports its stylesheet into Tailwind's `components` layer.
- `src/plugins/`: Sätteri plugins, registered in `astro.config.ts`. `external-links.ts` opens
  outside links in a new tab, `callouts.ts` turns `> [!NOTE]` quotes into callouts, and `tables.ts`
  wraps tables in a box that scrolls and names task-list checkboxes.
- `ec.config.mjs`: Expressive Code's options, for code blocks. `src/lib/code-theme.ts` holds
  their light and dark colours, as themes, and the colours of marked and diff lines.
- `src/lib/search-results.ts`: what a search result says. `src/components/Search.astro`,
  `src/scripts/search.ts` and `pagefind.yml` are the rest of search; `pnpm build` runs Pagefind
  after Astro, so search works under `pnpm preview`, not `pnpm dev`.
- `src/lib/mermaid-icons.ts`: the few Iconify icons the About diagram uses, passed to the kit as
  `iconPacks` (see "Diagram icons" in `docs/customizing.md`).
- `src/lib/url.ts`: `withBase()` for internal links, so they honor Astro's `base`.
  `src/lib/new-tab.ts`: `NEW_TAB`, for links to other sites.
  `src/lib/og-image.ts`: the share image (Open Graph card), built per page by
  `src/pages/og/[...key].png.ts`. `src/lib/logo.ts`: the wordmark's drawing, for `SiteLogo.astro`
  and the share image. `src/lib/page-title.ts`: `pageTitle()`, the `<title>` with the site's name.
- `src/pages/robots.txt.ts`: `robots.txt`, naming the sitemap that `@astrojs/sitemap` builds.
- `src/components/`: `ThemeProvider.astro`, `ThemeToggle.astro` and `SiteLogo.astro` (the header
  wordmark; the favicon is `public/favicon.svg`), `SiteFooter.astro` (the footer's link columns
  and credits), `BackToTop.astro` (the corner button, run by `src/scripts/back-to-top.ts`), `ExampleCards.astro` (the list of example pages)
  and `Pager.astro` (an example's links to its neighbours).
- `src/components/home-hero/`: the home page's hero, in `DocPage`'s `hero` slot, kept in one folder
  so a site built from the template can delete it.
- `src/components/home-demo/`: the home page's "Try it" demo, kept in one folder so a site built
  from the template can delete it (`docs/customizing.md` lists the steps).
- The blog, which a site built from the template can also delete ("Blog" in `docs/customizing.md`
  lists the steps): `src/content/blog/` (the posts, a content collection, and their covers),
  `src/components/blog/` (`posts.ts` has the rules with no Astro imports: the draft filter, the
  date sort and format, tags, series and what fails the build; `get-posts.ts` reads the collection
  through them; `PostList`, `PostMeta`, `TagList`, `SeriesNav` and `Pagination` draw the pages;
  `cover-image.ts` cuts a cover into a share image; `posts-loader.ts`, the collection's loader, drops
  drafts from a production build, so their images are not published; `feed-html.ts` cleans a post
  for the feed),
  `src/pages/blog/` (the paged list, a post, the tag index and tag pages, and the feed at
  `rss.xml`) and `src/pages/og/blog/` (the share images of posts and tag pages). Get posts with
  `getPosts()`, never `getCollection('blog')`, so a draft stays out of a production build. A post
  page is `DocPage` with its `meta` slot and `article` prop.
- `src/scripts/`: the theme toggle (`theme-toggle.ts`) and the site menu.
- `src/content/docs/`: sample Markdown and MDX pages, a content collection (`src/content.config.ts`).
- `src/layouts/`, `src/pages/`, `src/site.config.ts`: the minimal site. `src/styles/global.css`
  names the theme's colours (`--theme-*`, each with a light and a dark value) and gives Tailwind a
  utility for each; `src/lib/theme-tokens.ts` reads them for the Colours and type page
  (`src/components/TokenSwatches.astro`) and the contrast test; `src/styles/components/` holds the code block, callout and search styles.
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
| `pnpm build`             | Build to `dist/`, then its search index.                                                       |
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
- Colour markup with the theme's utilities (`bg-page`, `text-muted`, `border-rule`, `text-accent`),
  not Tailwind's palette (`text-slate-600 dark:text-slate-300`), and CSS with the `--theme-*`
  variables. A new colour gets a light and a dark value in `global.css`, a line in
  `src/styles/theme.test.ts`, which holds text colours to 4.5:1, and an entry in `TOKEN_GROUPS`
  (`src/lib/theme-tokens.ts`), which puts it on the Colours and type page.
- Open every link to another host in a new tab, and keep links to this site in the same tab, full
  addresses included. Markdown links need nothing extra: `src/plugins/external-links.ts` does it. In
  a component, add `{...NEW_TAB}` from `src/lib/new-tab.ts`. `global.css` tells a screen reader
  "(opens in a new tab)"; a link with an `aria-label` needs those words in the label.
  `tests/build-output/external-links.test.mjs` checks every link on every built page.
- Write a date with `formatDate()` and `isoDate()` from `src/components/blog/posts.ts`, which use
  UTC. A frontmatter date is midnight UTC, so the machine's own time zone can show the day before.
- Each kind of content the theme styles has an example page. When you add or change one, update
  its page, and add a page (`group: example`) for a new kind.
- Let Prettier lay out diagram source: run `pnpm format` instead of re-indenting by hand.
- Code blocks are drawn by Expressive Code (`ec.config.mjs`), with a light and a dark theme from
  `src/lib/code-theme.ts`. Change a colour in both palettes. Don't hand-write code block chrome
  (headers, copy buttons): use Expressive Code's options and plugins. After changing
  `ec.config.mjs` or the themes, delete `.astro/` and `node_modules/.astro/` before a local
  build, or cached pages point at the old stylesheet. "Code blocks" in `docs/customizing.md` has
  the rest.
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
  lightbox's own cross-browser tests live in astro-mermaid-kit's repository.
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
