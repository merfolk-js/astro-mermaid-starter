# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- A screen reader hears "(opens in a new tab)" on every link to another site. A full address on the
  site's own host now stays in the same tab, in Markdown too. Components take the attributes from
  `NEW_TAB` in `src/lib/new-tab.ts`, and a test checks every link on every built page. If you call
  `satteriExternalLinksPlugin()` yourself, pass it `{ site }`.
- From 1280px the text of a page is centred under the header, and "On this page" hangs in the
  right margin. Below that the two sit side by side, as before.
- The header's links have more room: wider gaps between them on wide screens, and taller rows,
  larger text and a rule above and below in the menu on narrow ones.
- The footer is roomier: the logo over the credits, beside the site's links in columns (the guides
  and a few examples, the blog and its feed, About and the repository), in place of one line. It moved from
  `src/layouts/Base.astro` to `src/components/SiteFooter.astro`; a site that edited the old footer
  carries its changes over there.
- The dark theme is a neutral near-black with neutral grays and a brighter teal, in place of
  navy. Code blocks, the search dialog and the diagrams' dark page colour follow it. To keep the
  old colours, restore the `html[data-theme='dark']` block of `src/styles/global.css`, `DARK_CODE`
  in `src/lib/code-theme.ts` and the palette's dark `page` in `astro.config.ts`.
- The starter is now presented as an Astro docs theme, and its site shows the theme off. The header
  links Examples in place of each sample page, the home page lists the example pages, and the
  "Diagram gallery" page is titled "Mermaid diagrams". Its address has not changed.
- Colours have names. `src/styles/global.css` defines `--theme-page`, `--theme-surface`,
  `--theme-heading`, `--theme-body`, `--theme-muted`, `--theme-rule` and `--theme-accent`, each
  with a light and a dark value, and markup uses the matching Tailwind utility (`bg-page`,
  `text-muted`) in place of `text-slate-600 dark:text-slate-300` pairs. A site built from an
  earlier version keeps working; to adopt the names, copy the `@theme` block and the variables.
- Links, the current nav link, focus rings and the main button are teal, the logo's green, in
  place of Tailwind's blue.
- Code blocks are drawn by Expressive Code (`ec.config.mjs`), not plain Shiki, in the theme's own
  light and dark colours (`src/lib/code-theme.ts`) in place of GitHub Light and GitHub Dark. Each
  page with a code block loads one more stylesheet and a small script, about 5 KB gzipped
  together. `markdown.shikiConfig` is gone from `astro.config.ts`; "Code blocks" in
  `docs/customizing.md` says how to go back.
- `pnpm build` runs Pagefind after Astro, to build the search index.
- The theme toggle's icon is one drawing: the sun turns into the moon as a shadow slides over it.
  Under the mouse it shows the icon of the theme a click switches to, the moon in the accent colour
  or the sun in amber. After a click it keeps the new theme's icon until the mouse leaves. A touch
  has no preview, and with reduced motion the icon changes at once.
- The footer credits Mermaid, mermaid-lint and astro-mermaid-kit; Astro is named in "A free Astro
  theme" beside them, and mermaid-lightbox comes with the kit.
- `@merfolk-js/astro-mermaid-kit` is now 0.9, with the lightbox built in. The Enlarge and source
  buttons are faint icons with no border, and show their names in the browser's tooltips;
  `tooltips: false` turns those off.
- Captions say what each diagram shows, after its type: "A Mermaid `flowchart`: how a page gets
  published". Write that part as `caption="..."` on the fence, or as the `caption` prop on
  `MermaidDiagram`. The word "Mermaid" is no longer a link. This comes with
  `@merfolk-js/astro-mermaid-kit` 0.6, which replaces the `captions.mermaidLink` option with
  `captions.mermaid`; a site that sets `mermaidLink` has to rename it.

### Added

- A "Back to top" button in the bottom corner of long pages (`src/components/BackToTop.astro`).
  It appears once the header is out of view, scrolls smoothly unless the reader's system asks for
  reduced motion, and stays hidden without JavaScript.
- A blog, which a site that has no use for one can delete. Posts are Markdown or MDX files in
  `src/content/blog/`, with `title`, `description` and `pubDate`, and optional `updatedDate`,
  `author`, `tags`, `series`, `cover` and `draft`. `/blog/` lists them newest first, six to a page,
  and a post shows its dates, author, tags, an "On this page" list and links to the posts before
  and after it. A draft shows under `pnpm dev` and is left out of a build, with its images. "Blog" in
  `docs/customizing.md` covers writing a post and removing the blog. The build stops for a post
  file named with a number alone, `tags`, or under `tags/`, which the blog's own pages use.
- Tag pages: `/blog/tags/` lists every tag with its number of posts, and `/blog/tags/<slug>/` the
  posts with one. Search leaves out tag pages and the later pages of the post list.
- Series: posts that share a `series.name` form a series, in the order of `series.part`. Each says
  which part it is under its byline, and ends with a list of every part, the next one as a taller row
  labelled "Next", in place of the links to the posts before and after.
- Cover images: a post's `cover` tops its card and its page, and is its share image. The build
  refuses a bitmap under 1200 pixels wide; 2400×1260 is the size to make.
- An RSS feed at `/blog/rss.xml`, linked from every page's `<head>`. Each item carries the post's
  whole text, with code as plain code and each diagram as a link to the post above its caption.
- Posts have `og:type` "article" with their published and modified times, and a share image each.
- A Blog link in the header.

- Search: a button in the header, and <kbd>⌘</kbd> <kbd>K</kbd>, open a dialog that searches every
  page with Pagefind. A result quotes the line that matched and opens at its section.
  With a mouse, the arrow keys move a highlight through the results while you go on typing, Enter
  opens the highlighted one, and a line at the bottom says so. With a mouse and room, that line also
  holds the close button, Esc, in place of the one at the top.
- Callouts: a quote that starts with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or
  `[!CAUTION]`, as on GitHub, is drawn in its kind's colour with an icon.
- Example pages for Markdown, callouts, code blocks and the theme's colours and type, beside the
  ones for Mermaid diagrams and MDX. The Colours and type page reads its swatches from
  `src/styles/global.css`. A doc with `group: example` in its frontmatter joins them: it is listed on `/examples/` and
  links to the examples before and after it.
- Code blocks have a copy button, a tab that names the file when the fence has `title="..."`, a
  terminal frame for shell blocks, marked lines (`{4}`), and tinted added and removed lines in a
  `diff` block.
- A Markdown table scrolls sideways in its own box when it is wider than the page, and a
  task-list checkbox is named after its item for assistive tech.
- Tests that hold the theme's text colours and the code colours to 4.5:1 contrast.
- `THIRD-PARTY-LICENSES`, with the notices for the Iconoir and Tabler icons in the theme toggle,
  and for the Cactus theme, which the toggle started from.
- The template targets Baseline Widely available. Stylelint (`stylelint-plugin-use-baseline`) and
  ESLint (`eslint-plugin-baseline-js`) flag CSS and JavaScript features outside it, and
  `vite.build.target` follows it, so the CSS gets the prefixes and fallbacks older Safari needs.
  "Browser support" in `docs/customizing.md` says what is checked and how to change the target.
- ESLint now checks the `<script>` blocks in `.astro` files, without type information. Before,
  they failed to parse and went unchecked.
- The link check (`pnpm lint:links`) also fails on a link to a heading that isn't there.

### Fixed

- A page opened at a `#heading` stays there when the diagrams above it are drawn, and every drawn
  diagram has an accessible name. Both come with `@merfolk-js/astro-mermaid-kit` 0.5.2.
- The home page hero's outline buttons, "Diagram gallery" and "GitHub", are filled with the
  page colour, so the dotted backdrop no longer shows through them.

## [0.2.0] - 2026-12-21

### Added

- The browser tests run axe (`@axe-core/playwright`) on the home, About, a docs and the 404 page,
  in the light and the dark theme, and fail on any accessibility violation.
- Below the `lg` breakpoint, "On this page" is a bar that sticks to the top of the screen, in
  place of the collapsed block above the text. It names the section being read, and its button
  drops the list down over the page. The sidebar marks the current section too.
- Hovering the header wordmark, or tabbing to it, tips each initial's little diagram a few degrees
  with a springy ease, odd words one way and even words the other. Reduced motion turns it off.
- A "Try it" demo on the home page, in place of the one-line "How it works" diagram: a detailed
  flowchart, sequence diagram or state diagram, under three labelled buttons that enlarge it, show
  its source and switch the theme. Below it, a Markdown file with one bad line sits beside the lint
  finding for it. It lives in `src/components/home-demo/` so it is easy to delete;
  `docs/customizing.md` lists the steps. The benefit cards drop the three the demo now shows.
- SEO basics: each page's `<title>` names the site after the page's own title (the home page
  keeps the site's title alone), and pages get an absolute canonical link with a matching `og:url`.
  `@astrojs/sitemap` builds a sitemap of every page but the 404 page, `robots.txt` points crawlers
  at it, and the 404 page is `noindex, follow` through a new `noindex` prop on `Base`. The
  build-output tests check all of it and keep descriptions between 70 and 160 characters; the home
  page's is shorter to fit. `docs/customizing.md` covers it in a "Search engines" section.
- Share images: a link to any page now previews with a card showing the site's wordmark and the
  page's title and description, built as a PNG for each doc plus a site-wide one, with the Open Graph and Twitter
  tags that point to it. Set `url` in `src/site.config.ts` to your site's address, which Astro's
  `site` now comes from; `docs/customizing.md` covers the card. The wordmark's drawing moves from
  `SiteLogo.astro` to `src/lib/logo.ts`, so the header and the card share it.
- An About page that describes the site's stack and checks, with an architecture diagram and links
  to further reading, and a 404 page. The About page gets the "On this page" sidebar, and the footer links Astro,
  Mermaid and mermaid-lint, plus About and the source repository. About moves from the header to
  the footer.
- A logo and favicon: the header shows a wordmark with each initial drawn as a small diagram
  (`src/components/SiteLogo.astro`), and `public/favicon.svg` is the favicon.
  `docs/customizing.md` says how to replace both. The home page gets its own headline and a card
  grid for "Why use it", and uses the full page width without the "On this page" sidebar.
- Site navigation: a header nav linking every doc and the GitHub repository (`repoUrl` in
  `src/site.config.ts`), with the current page marked, which folds into a hamburger menu button
  below `lg`; and an "On this page" list of each doc's `h2` and `h3` headings, as a sticky sidebar
  on wide screens and a collapsible block on narrow ones. An optional `order` frontmatter field
  sets the doc order, and a skip link and visible focus styles help keyboard users.
- Stylelint (`pnpm lint:styles`), a typos spell check (`pnpm lint:spelling`) and a lychee link check
  of the built site (`pnpm lint:links`), all in `pnpm verify` and CI. A `Brewfile` installs typos
  and lychee.
- knip (`pnpm lint:unused`) and actionlint and zizmor (`pnpm lint:workflows`) in `pnpm lint` and CI.
- Playwright smoke tests in Chromium (`pnpm test:e2e`, in `pnpm verify` and a CI `e2e` job): every
  docs page renders its diagrams without console errors, the theme toggle re-renders them in the
  dark palette, Enlarge opens and closes by mouse and keyboard, and the menu and "On this page"
  links work on narrow screens.
- A deploying guide (`docs/deploying.md`) that recommends a setup by repository type: public
  repositories build from Git with Cloudflare Workers Builds or GitHub Pages, and private ones on
  GitHub Free deploy to Cloudflare from GitHub Actions after `ci` passes. It includes both
  workflows and when to set `site` and `base`, and links to a blog post that explains the choices.
- A `</>` button beside Enlarge shows each diagram's Mermaid source under it, highlighted by Shiki
  like the page's other code blocks, from mermaid-lightbox 0.5. The Markdown plugin and
  `MermaidDiagram` put a hidden `div.mermaid-source` in each figure for the button to show.
- A live demo at <https://astro-starter.merfolkjs.com>, built by Cloudflare Pages from `main` through
  its Git integration. It adds no files to the template.

### Changed

- The home page hero keeps its drawing on phones and tablets, centred below the buttons, where it
  was hidden below 1024px wide. Wide screens are unchanged.
- Code blocks follow the site theme: light code on the light theme and dark code on the dark one
  (`github-light` and `github-dark`), where they were dark on both. Light code sits on a slate-100
  background, so it stands out from the white page. A "Code blocks" section in
  `docs/customizing.md` explains why the starter highlights with Shiki rather than Expressive
  Code, how to add grammars, and how to switch.
- The MDX components page shows the `mermaid` fence as code above the figure it becomes.
- `@mermaid-lint/prettier-plugin` and `@mermaid-lint/markdownlint` are at 0.84.2 or later. From
  that version Prettier leaves an `mmd` fence alone, so Mermaid source shown as an unformatted
  example stays as written.
- Mermaid 13: `mermaid` `^13.0.0` and `@merfolk-js/astro-mermaid-kit` `^0.5.0`, the first kit
  release that runs on it. Diagrams are still drawn in the browser. Mermaid 13 draws labels as SVG
  text, takes its colours from CSS variables and has its own layout engine, so diagrams look a
  little different. `@mermaid-lint/markdownlint` and `@mermaid-lint/prettier-plugin` move to
  `^0.84.1`.
- The repositories moved to the [merfolk-js](https://github.com/merfolk-js) organization, and the kit
  with them: `astro-mermaid-kit` 0.2.0 is replaced by `@merfolk-js/astro-mermaid-kit` 0.4.0, the
  same integration under its new name, which brings in `@merfolk-js/mermaid-lightbox` 0.9.
  Imports change from `astro-mermaid-kit/...` to `@merfolk-js/astro-mermaid-kit/...` in
  `astro.config.ts`, `src/styles/global.css`, the pages, the tests and the docs, and the Dependabot
  `mermaid` group names the scoped lightbox. Built pages are unchanged apart from their links: the
  figure markup is identical, and the stylesheet gains only the rules for the kit's new fence
  options and the lightbox's non-diagram items, which the template does not use. Kit 0.3.0 added
  written captions (` ```mermaid caption="..." `), per-diagram `width` and `align`, and an opt-in
  ELK layout; see its [changelog](https://github.com/merfolk-js/mermaid-kit/blob/main/CHANGELOG.md).
  GitHub links, `package.json`'s `repository`, `repoUrl` in `src/site.config.ts` and the
  `pnpm create astro --template` command now point to `merfolk-js/astro-mermaid-starter`.

- `astro-mermaid-kit` moves from 0.1.0 to 0.2.0. Pages are unchanged in current Chromium: the figure
  markup is identical, and the built CSS gains only a fallback that keeps figures laid out in
  browsers without CSS `:has()`.

- Diagrams now come from the `astro-mermaid-kit` integration, registered in `astro.config.ts` with
  its `rose-teal` palette (this template's colors, with the dark page background kept) and
  `figureClass: 'not-prose'`. The site's own Mermaid code is gone: the Sätteri plugin
  (`src/plugins/mermaid.ts`), `src/lib/mermaid-meta.ts`, `src/lib/mermaid-grammar.mjs`,
  `MermaidDiagram.astro`, `MermaidRuntime.astro`, `src/scripts/mermaid/` and the diagram rules in
  `global.css`, with their unit tests. Import the component with
  `import { MermaidDiagram } from 'astro-mermaid-kit/components'`. Figures and captions are
  unchanged. The `rose-teal` preset darkens three light-mode colors so every contrast check passes:
  the third and sixth series colors (`#b0661c` to `#ac641b`, `#2e8a4e` to `#2c844b`) and the done-task
  border (`#9aa4ac` to `#8b949b`); the palette's CSS variables now ship in the page stylesheet instead of an inline
  `<style>`, and component figures no longer have whitespace between their tags. The kit's stylesheet
  is imported by `src/styles/global.css` into Tailwind's `components` layer, where the
  mermaid-lightbox styles were before; it includes mermaid-lightbox's styles. `mermaid-lightbox` and `shiki` are no longer direct dependencies. Palette, caption and lightbox changes now go
  through the kit's options; `docs/customizing.md` covers them.

- The home page opens with a hero: a larger heading with a wavy accent, pill buttons and a drawing
  of a small diagram in the logo's colors. The wavy line draws itself in when the page loads, then
  "zoomable" zooms in, and again under the pointer. It lives in `src/components/home-hero/` and fills a new
  `hero` slot on `DocPage`, so it is easy to delete; `docs/customizing.md` says how.
- The home page's "Why use it" cards each open with a small picture of the benefit: a diagram
  diff, a formatted line with its caption, and the checks `pnpm verify` runs.
- In the home page demo, the diagram picker is a row of tabs along the top of the box.
- In the home page demo, Enlarge, View source and Switch theme are drawn as raised buttons, and the
  diagram's own buttons sit the same distance from the top and the side of its box.
- The header has a thin rule between the GitHub icon and the theme toggle on wide screens, so the
  two icons' different sizes no longer look like a mistake.
- `docs/deploying.md` now has the GitHub Actions route use a custom Cloudflare API token with
  only Workers Scripts edit access, instead of the broader **Edit Cloudflare Workers** template.
- mermaid-lightbox 0.3 to 0.7. The source button's icon is now `</>`. The library now reserves the space above each diagram for its
  buttons, so `global.css` drops its own padding for them; it also drops the library's padding
  below the diagram, where the caption already leaves room.
- The footer credits mermaid-lightbox alongside Astro, Mermaid and mermaid-lint, and mermaid-lint
  links to its page on jasonworden.com.
- Diagram captions, subgraph titles and the lightbox take their colors from the palette, through
  `--mermaid-*` CSS variables that `MermaidRuntime.astro` writes at build time, instead of
  repeating them in `global.css`. The dark lightbox panel now matches the page.
- The Mermaid client code moved to `src/scripts/mermaid/`. Diagram colors are in `palette.ts`,
  about 25 named roles per mode; `theme-variables.ts` maps them to Mermaid's theme variables,
  `theme.ts` keeps only the runtime, and `interactions.ts` is the lightbox. Diagrams look the same;
  restyle them by editing the palette.
- The home page explains what the starter gives you, with links to get started and to the
  diagram gallery. The MDX sample page explains what MDX is, when to use it instead of Markdown,
  and builds a diagram from data.
- The Getting started page walks through creating a site from the template (`pnpm create astro`
  or **Use this template**), what to change first, and adding a first page with a diagram. It links
  to the GitHub repository and the introductory blog post.
- CI: actions are pinned to commit SHAs, checkouts drop their credentials, Node comes from
  `.node-version`, a composite action holds the shared setup, each lint is its own step, and
  `astro check` moved to the `tests` job. Dependabot groups action updates and waits seven days
  before proposing a new release.
- Node 22.23.4+ and 24.16+ are supported as well as 26, which stays the default. A `compat` CI job
  runs the npm-based checks, tests and build on Node 22 and 24.
- `CLAUDE.md` and `CODE_OF_CONDUCT.md` are now linted by markdownlint.
- A `scaffold` CI job creates a site with `pnpm create astro --template` from the commit under test
  and runs the checks in it. The `compat` jobs drop Prettier, Stylelint and markdownlint, which
  don't depend on the Node version.
- `DIAGRAM_TYPES` and `SYNTAX_REFERENCE_URL` in `src/lib/mermaid-meta.ts` are no longer exported;
  edit them in place.
- ESLint uses type-aware typescript-eslint rules (`recommendedTypeChecked`) for TS files.
- The pre-commit hook runs lint-staged on staged files instead of checking the whole tree.

### Fixed

- Code blocks in the light theme meet WCAG AA contrast: four GitHub Light token colours that fell
  below 4.5:1 on the grey code background (red, orange, green and comment grey) are replaced with
  GitHub's darker shades of the same colours, through the theme's `colorReplacements` in
  `astro.config.ts`. The dark theme is unchanged, and the axe browser test no longer skips the
  contrast check on code. "Light and dark code" in `docs/customizing.md` lists the colours.
- The wavy line under a word of the home page heading has no breaks along it and no flattened
  crests. It was a short wave repeated across the word, with a small gap at each join; it is now
  one long wave.
- Text on the home page meets the 4.5:1 contrast minimum in the light theme: the unselected tabs
  of the "Try it" demo, and the struck-out code in two "Why use it" cards.
- The source view under a `<MermaidDiagram>` component follows the site theme like other code
  blocks: astro-mermaid-kit 0.5.1 gives it the site's code themes, where 0.5.0 always used
  `github-dark`.
- The `mdx` code block on the MDX components page was almost uncoloured: Shiki's MDX grammar
  highlights imports, exports and JSX with the TSX grammar, which was not loaded.
  `astro.config.ts` now loads it, from a new `shiki` dependency.
- The source under a `timeline`, `kanban` or other diagram of a type that Shiki's Mermaid grammar
  has no rule for is now highlighted, instead of showing in one color. `src/lib/mermaid-grammar.mjs`
  extends the grammar, and a build-output test fails if any diagram's source is a single color.
- Light-mode subgraph titles were 4.1:1 against the subgraph fill, under the 4.5:1 WCAG AA minimum.
  A new `clusterTitle` palette role sets them to a darker pink (4.8:1), and the palette tests now
  check the contrast of every text color against its background.
- In dark mode, pie slice outlines and git label backgrounds matched an old page color rather than
  the slate-900 page, so they showed as faint outlines. The palette's dark `page` is now slate-900.
- A site created with `pnpm create astro --template` no longer fails `pnpm format:check` and CI on
  its first push: create-astro writes `package.json` without a final newline, so Prettier now
  ignores that file.
- Gantt task states (done, active, critical, excluded days, markers), notes in sequence, state and
  class diagrams, and xychart plots now use the theme palette in both modes. Mermaid's fixed light
  defaults made done tasks and notes unreadable in dark mode.
- The Enlarge button no longer covers part of a diagram that fills the page width, as most do on
  a phone: figures reserve a strip above the diagram for it.
- Dark-mode diagrams now tell Mermaid they are dark (`darkMode: true`), so colours the theme
  does not set (ER rows, git branches) are derived for a dark page instead of a light one.
- `MermaidDiagram` captions no longer underline a trailing space after the keyword: the
  component left whitespace inside the caption link.

## [0.1.0] - 2026-12-10

### Added

- Astro 7 starter for Mermaid-heavy content sites, with sample Markdown and MDX pages styled by
  Tailwind Typography. Internal links honor Astro's `base`.
- Build-time Sätteri plugin that turns `mermaid` fences into a figure, an Enlarge button and a
  generated caption, and a `MermaidDiagram` component for `.astro` and MDX pages.
- Client runtime that renders diagrams with Mermaid, follows the light and dark theme without a
  reload (from the toggle, an OS theme change or a back/forward cache restore), and opens a
  zoomable view with mermaid-lightbox.
- Mermaid validation in the Markdown lint step with `@mermaid-lint/markdownlint`, and diagram
  formatting in Prettier with `@mermaid-lint/prettier-plugin`.
- ESLint, `astro check`, Vitest unit tests, build-output tests and a single `pnpm verify` gate.
- GitHub Actions CI, CodeQL and Dependabot.
- Diagram gallery covering 14 stable diagram types, with light and dark palettes that fix
  Mermaid's dark-mode gaps (Gantt, ER rows, pie slices, git branches), sequence labels that stay
  readable over lifelines, centred diagrams and medium-weight labels.
- Captions that show the exact Mermaid keyword as code, such as "A `kanban` board in Mermaid".
- Charter body text with sans headings and diagrams, and boxy dotted inline code.
- README, architecture and customization guides, contributor and agent docs, security policy,
  issue and pull request templates.

[Unreleased]: https://github.com/merfolk-js/astro-mermaid-starter/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/merfolk-js/astro-mermaid-starter/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/merfolk-js/astro-mermaid-starter/releases/tag/v0.1.0
