# Customizing

## Diagram palette

Diagrams are drawn by [astro-mermaid-kit](https://github.com/merfolk-js/astro-mermaid-kit), set up
in `astro.config.ts`. Their colors are its `palette` option: the kit's `rose-teal` preset, with the
dark `page` color set to this site's dark background. A palette has 27 named roles per mode, such
as `text`, `node`, `accent` and `note`, plus `series`, eight distinct hues for pie slices, git
branches and xychart plots. To restyle every diagram, override roles per mode in the
`definePalette()` call, or switch to the kit's `neutral` preset:

```ts
const palette = definePalette({
  preset: "rose-teal",
  light: { accent: "#2563eb" },
  dark: { page: "#18181b", accent: "#60a5fa" },
});
```

Use hex colors: Mermaid's theming engine cannot parse `oklch()`. Keep each mode's `page` equal to
the page background in `src/layouts/Base.astro`. The kit's README lists the roles and where each is
used.

The kit's stylesheet styles the `pre.mermaid` layout, the cluster title, the caption and the
enlarged view. `src/styles/global.css` imports it into Tailwind's `components` layer
(`inject: { styles: false }` in `astro.config.ts` stops the kit injecting it too), so rules of your
own in `global.css` win over it. It takes their colors from the palette, which the kit writes out as `--mermaid-*`
CSS variables for both themes (`--mermaid-accent`, `--mermaid-line`, `--mermaid-series-0` and so
on), so your own CSS can use them too. `src/styles/global.css` keeps only this site's own touches:
the caption link's hover color and the dotted outline on inline code.

`src/site.config.ts` holds the site title, description and address (`url`), and
`src/layouts/Base.astro` is the page shell to replace with your own layout.

## Diagram icons

The About page's diagram puts an icon on each node with flowchart icon shapes
(`node@{ icon: "simple-icons:astro", form: "rounded", label: "…", pos: "b" }`). Logos come from
Iconify's `simple-icons` set and symbols from `mdi`. Both are one colour, which Mermaid draws in
the palette's accent, so they read in light and dark mode; full-colour logos, such as Iconify's
`logos` set, keep their own colours and dark ones vanish in dark mode.

`src/lib/mermaid-icons.ts` takes only the icons in its `DIAGRAM_ICONS` list from
`@iconify-json/simple-icons` and `@iconify-json/mdi` at build time and passes them as
`mermaidKit({ iconPacks })`, inline, so the browser downloads no icon set. To use another icon, add
it to `DIAGRAM_ICONS`: the build fails on a name its set doesn't have, and
`src/lib/mermaid-icons.test.ts` fails if the About diagram uses an icon that isn't listed. To drop
icons altogether, remove `iconPacks` from `astro.config.ts`, delete `src/lib/mermaid-icons.ts` and
its test, and write the nodes as `id["label"]` again.

## Home page hero

The top of the home page (the large heading with the wavy underline, the buttons and the drawing
beside them, or below them on a narrow screen) is a hero for this template's demo site. It lives in `src/components/home-hero/` and
fills the `hero` slot of `DocPage`, which stands in for the plain heading and description. To
remove it, delete that folder and the two `HomeHero` lines in `src/pages/index.astro`; the home page
then opens with the `heading` and `description` it passes to `DocPage`, like every other page. To
keep it, change the heading, the links and the drawing in `HomeHero.astro`.

## Home page demo

The home page's "Try it" section is a demo of this template, not something your site needs. It
lives in `src/components/home-demo/`: `HomeDemo.astro` (markup, styles and script), `examples.ts`
(the three diagrams to try, and a file with one broken line and the lint finding for it) and a test
that runs the linter over them. To remove it, delete that folder and
`tests/e2e/home-demo.spec.ts`, then take the `HomeDemo` import and the "Try it" section out of
`src/pages/index.astro`.

## Blog

The site has a small blog beside its docs: a list at `/blog/`, a page per post, pages for tags and
an RSS feed at `/blog/rss.xml`. It is a docs theme first, so the blog is one header link and a
footer column, and nothing on the home page.

### Writing a post

Add a Markdown or MDX file to `src/content/blog/`. Its file name is its address:
`hello-world.md` is published at `/blog/hello-world/`.

```md
---
title: Hello, world
description: One or two sentences. Lists, search results and share images show them.
pubDate: 2026-10-06
updatedDate: 2026-10-20
author: Your name
tags: [news, releases]
series:
  name: Getting set up
  part: 1
cover:
  src: ./covers/hello.webp
  alt: What the picture shows, for readers who can't see it.
draft: true
---
```

`title`, `description` and `pubDate` are required; the schema is in `src/content.config.ts`. Posts
are listed newest first. A post shows its dates, author and tags under its title, an "On this page"
list of its headings, and links to the posts before and after it. Dates are written in UTC, so a
post never shows the day before its `pubDate`.

The blog uses some addresses itself, so a post's address cannot be a number alone (as `2.md` would
be), `tags`, anything under `tags/`, or `rss.xml`: the build stops and names the post.

A post with `draft: true` shows under `pnpm dev`, marked "Draft". `pnpm build` leaves it out of the
list, the tag pages, any series, the feed, the sitemap, the search index and the share images. Its
cover and the images its text names by a relative path are not published either, unless a published
post uses them too; a file in `public/` always is. The sample draft is
`src/content/blog/an-unfinished-idea.md`; delete it when you have seen it.

### Tags

Each tag under a post's title, and on its card, links to `/blog/tags/<slug>/`, the posts with that
tag. `/blog/tags/` lists every tag on one wrapped line, the most used first. A tag is larger the
more posts have it, and a tag with more than one post shows its number.

Tags are trimmed and lower-cased, and repeats are dropped. A tag's address is its slug: its letters
and digits, with the spaces and punctuation between words turned into one hyphen, so
`Writing tips` is at `/blog/tags/writing-tips/`. The build stops if two different tags share a slug
(`c` and `c++`), or if a tag has no letter or digit.

### Series

Posts with the same `series.name` form a series, and you can have any number of them. `part` is a
positive whole number that orders them; readers see them counted 1, 2, 3 and so on, whatever gaps
you leave. A post in a series says which part it is under its byline, and ends with the series
nav: the series' name over a line of stops, which are the part before, this one and the part
after, each with its own title, and dashes where the series goes on past them. The line runs the full width, so the first part sits at its left end and the
last at its right end. That nav takes the place of the links to the posts before and after, so a
reader has one way on. Its card says "Part 2 · <name>".

Two posts of one series with the same `part` stop the build. A series with only one built post
shows none of this, so a first part can go out before the second is ready. The name must match
exactly, capitals included: a misspelling starts a second series.

The sample posts hold two series: "Writing a series" has two parts, and "Mermaid by example" has
five, so you can see the nav at a first part, a last part and the parts between.

### Pages of posts

`/blog/` and each tag page hold six posts; the rest follow at `/blog/2/`, `/blog/tags/<slug>/2/`
and so on, with "Newer" and "Older" links between them. To change the number, set `POSTS_PER_PAGE`
in `src/components/blog/posts.ts`.

### Cover images

`cover` is optional. Its `alt` is required. Its `src` is a path from the post's own file, such as
`./covers/name.webp` or `../../assets/name.jpg`. Import aliases such as `@/assets/name.webp` are not
supported: the build stops and names the post.

Make a cover 2400×1260 pixels, the share image's 1.91:1 shape at twice its size. Other shapes are
accepted and cropped to the centre. A bitmap under 1200 pixels wide stops the build. An SVG is
accepted at any size, and the card and post use the file as it is, without resizing it.

The one file is used in three places:

- on the post's card, on `/blog/` and tag pages;
- under the byline on the post's page;
- as the post's share image, cropped to a 1200×630 PNG, with any transparency filled white.

A post without a cover keeps a plain card and a share image drawn from its title. The theme does
not make cover art: bring your own image. The sample covers are in `src/content/blog/covers/`.

### The feed

`src/pages/blog/rss.xml.ts` builds the feed with `@astrojs/rss`, and every page links it from its
`<head>` (in `src/layouts/Base.astro`), so a feed reader finds it from any address. An item is the
post's title, description, date, tags, absolute link and whole text. The links are built from
`url` in `src/site.config.ts` and Astro's `base`.

The route renders each post with Astro's container API, which is marked experimental, so check the
feed when you upgrade Astro. `src/components/blog/feed-html.ts` then cleans the HTML for a reader:

- scripts, styles, buttons, hidden elements, event handlers and the site's classes go, and links and
  images become absolute;
- a code block becomes plain code, after its file name if it has one, and added and removed lines
  start with `+` and `-`;
- a diagram becomes a link to the post, followed by its caption. The link reads as the diagram's
  `accTitle` and `accDescr` if it has them, otherwise its type, such as "A flowchart";
- a post with a cover opens with its share image.

#### Diagrams as images in the feed

To send a picture of each diagram instead of a link, change `mode: 'link'` to `mode: 'image'` in
the `feedFigure()` call in `feed-html.ts`, and update the unit test beside it that expects `link`.
The kit then draws each diagram with Playwright's Chromium at build time, into `dist/_mermaid/`, so
every machine that builds the site needs `pnpm exec playwright install chromium`: your deploy
host, and each CI job that builds. In `.github/workflows/ci.yml` only `e2e` installs it, so add the
step to `site`, `compat` and `scaffold`, which build without it. Without Chromium the feed carries the diagram's source and the
build logs a warning; pass `feed: { onUnavailable: 'error' }` to `mermaidKit()` to fail the build
instead. The kit's README, under "Feeds", lists the other modes and options.

### Changing how it looks

The blog's own code is in `src/components/blog/`: `PostList.astro` draws the cards, `PostMeta.astro`
the byline under a post's title, `TagList.astro` the tags, `SeriesNav.astro` a series post's place and
`Pagination.astro` the links between pages. The pages are in `src/pages/blog/`. A post page is the
docs layout, `src/layouts/DocPage.astro`, so a change there changes both. To list recent posts
somewhere else, such as the home page, pass `(await getPosts()).slice(0, 3)` to `PostList`.

### Removing the blog

1. Delete `src/content/blog/`, `src/components/blog/`, `src/pages/blog/`, `src/pages/og/blog/`,
   `tests/build-output/blog.test.mjs` and `tests/e2e/blog.spec.ts`.
2. In `src/content.config.ts`, delete the `blog` collection and the `normaliseTags` and `postsLoader`
   imports, and take `blog` out of `collections`.
3. In `src/components/SiteHeader.astro`, delete the Blog entry of `links`.
4. In `src/components/SiteFooter.astro`, delete the Blog column of `columns`.
5. In `src/layouts/Base.astro`, delete the `<link rel="alternate">` to the feed.
6. In `tests/e2e/a11y.spec.ts`, delete the entries of `PAGES` whose path starts with `/blog/`.
7. Run `pnpm remove @astrojs/rss hast-util-from-html hast-util-to-html`.

The `article` prop, the `meta` slot, `search` and `ogImageAlt` of `DocPage` can stay: they do
nothing until a page uses them. Run `pnpm verify` to check that nothing else pointed at the blog.

## Share images

When a page's link is pasted into a chat app or a social site, the preview shows a share image (an
Open Graph card): the site's wordmark over the page's title and description, with a stripe in the
logo's colors along the bottom. The
build makes one PNG per doc (`og/docs/<id>.png`) and one site-wide card (`og/default.png`) for the
home, About and 404 pages, from `src/pages/og/[...key].png.ts`; one per blog post
(`og/blog/<id>.png`: its cover, or a drawn card) from `src/pages/og/blog/[...slug].png.ts`; and one
per tag page (`og/blog/tags/<slug>.png`) from `src/pages/og/blog/tags/[tag].png.ts`. `Base.astro` links the page's image
in its `og:image` tag; pass `ogImage={ogImagePath('…')}` to `Base` or `DocPage` to use another one.

Set `url` in `src/site.config.ts` to your site's address before you deploy. Astro's `site` comes
from it, and chat apps only load a share image from an absolute URL, so a wrong `url` gives every
link a broken preview. The card's layout and colors are in `src/lib/og-image.ts`; the text uses the
Nunito font from `@fontsource/nunito`, since the card is drawn at build time with no system fonts.
Chat apps cache previews, so a changed card can take a while to show for a link already shared.

## Search engines

`src/layouts/Base.astro` gives every page the basics search engines look for:

- A `<title>` of the page's title, a middle dot and the site's `title` ("Getting started · Astro
  Mermaid Starter"). The home page passes the site's title, so it keeps that alone. `og:title` stays
  the bare page title. `pageTitle()` in `src/lib/page-title.ts` holds the separator.
- An absolute canonical link and a matching `og:url`, built from the page's path and Astro's `site`.
- A meta description. Keep each between 70 and 160 characters, so search results show it whole;
  the build-output tests fail outside that range.
- `<meta name="robots" content="noindex, follow">` on the 404 page, which passes `noindex` to
  `Base`. Pass it on any page you want kept out of search results; it also drops the canonical link.

`@astrojs/sitemap` writes `sitemap-index.xml` and `sitemap-0.xml` with every page but the 404 page,
and `src/pages/robots.txt.ts` serves a `robots.txt` that allows every crawler and names the sitemap.
A page you mark `noindex` is still in the sitemap until you add a `filter` to `sitemap()` in
`astro.config.ts`.

All of these are absolute URLs on the `url` in `src/site.config.ts`, so set it to your real domain
before you deploy: with the template's address, search engines would treat your pages as copies of
the demo site's. Change the matching `exclude` entry in `lychee.toml` too, so the link check
doesn't test your deployed site for pages that aren't live yet. Crawlers read `robots.txt` only at the root of a domain, so a site served under a
`base` subpath needs the domain's own `robots.txt` to name its sitemap.

## Logo and favicon

The header shows `src/components/SiteLogo.astro`, a wordmark that spells "Astro Mermaid Starter"
with each initial drawn as a small diagram. The drawing is in `src/lib/logo.ts`, which the share
images use too. It does not follow `title` in `src/site.config.ts`, so replace it for your own
site: put your logo in that component, or swap `<SiteLogo />` in `src/components/SiteHeader.astro`
for `{siteConfig.title}` to show the title as plain text. Then change `wordmark()` in
`src/lib/og-image.ts` to match, so share images don't keep the template's logo. The
logo's colors are the `--logo-*` variables at the top of the component's styles, one set per theme.
The rest of each word is live text in the system's rounded font where there is one, so nothing is
downloaded.

The favicon is `public/favicon.svg`, linked from `src/layouts/Base.astro`. Replace the file to
change it.

## Colours

Every colour the site draws with has a name in `src/styles/global.css`, with a light value under
`:root` and a dark one under `html[data-theme='dark']`. Markup uses the Tailwind utility of the
same name (`bg-page`, `text-muted`, `border-rule`, `text-accent`), so nothing needs a `dark:` pair.
To re-colour the site, change the values there.

| Variable                | Utility                  | What it paints                                           |
| ----------------------- | ------------------------ | -------------------------------------------------------- |
| `--theme-page`          | `bg-page`                | The page                                                 |
| `--theme-surface`       | `bg-surface`             | Code blocks, table headings and cards: a step off it     |
| `--theme-heading`       | `text-heading`           | Headings, bold text and the current nav link             |
| `--theme-body`          | `text-body`              | Body text                                                |
| `--theme-muted`         | `text-muted`             | Descriptions, captions, the footer and nav links at rest |
| `--theme-rule`          | `border-rule`            | Hairlines and borders                                    |
| `--theme-accent`        | `text-accent`            | Links, hover, focus rings and the filled button          |
| `--theme-accent-strong` | `hover:bg-accent-strong` | A link or filled button under the pointer                |
| `--theme-on-accent`     | `text-on-accent`         | Text on a filled button                                  |
| `--callout-*`           |                          | One per kind of callout; diffs use two of them           |

`src/styles/theme.test.ts` holds every text colour to 4.5:1 on the page and on a surface, in both
themes, so `pnpm test` fails on a value that is too faint.

The site shows all of this on its Colours and type page (`src/content/docs/colours-and-type.mdx`):
a swatch of each colour with its light and dark value, the three font stacks, and the radii and
widths in use. `src/components/TokenSwatches.astro` draws the tables from the values in
`global.css`, and `TOKEN_GROUPS` in `src/lib/theme-tokens.ts` lists what each colour paints. Add a
colour to `global.css` and a test fails until it is in that list, so the page stays complete.
Delete the page, the component and the list if your site has no use for them. Two colours are repeated elsewhere, and
tests check that they agree: the dark page is the diagram palette's dark `page` in
`astro.config.ts`, and the surface is the code themes' background in `src/lib/code-theme.ts`. The
logo's three colours, `--logo-*`, are separate, and decorate. The theme toggle's sun is also
`--logo-amber` when it shows under the mouse, on the dark page, where a test holds it to 3:1.

## Navigation

The header links Home, then every guide in the docs collection, then Examples and Blog; About is
linked from the footer. A doc is a guide unless its frontmatter says `group: example`. Adding a guide adds its
link; set `order` in its frontmatter to place it (docs without one come last, by file name).
The fixed links live in the `links` array in `src/components/SiteHeader.astro`; pass each href
through `withBase()`. A GitHub icon link ends the nav (the word "GitHub" in the narrow-screen menu);
set `repoUrl` in `src/site.config.ts` to your repository, or remove it to drop the link. The current
page's link gets `aria-current="page"` (`navCurrent()` in `src/lib/nav.ts`). Below the `lg`
breakpoint `src/scripts/site-menu.ts` folds the links behind a hamburger menu button; without
JavaScript they stay visible as a list.

The footer (`src/components/SiteFooter.astro`) shows the logo over a line of credits, beside the
site's links in columns: Docs (every guide, the first two example pages and a link to the rest),
Blog (the list and the feed) and Project (About and the repository). It is a map of the site, so it
names pages the header leaves out. Adding a guide adds its link, and `FEATURED_EXAMPLES` sets how
many examples show; edit the `columns` array to add, remove or reorder the rest. The credits are plain markup in the same file: swap them for a line about your own site.

A round "Back to top" button (`src/components/BackToTop.astro`) appears in the bottom corner once
the header has scrolled out of view, so a page that fits the screen never shows it. It scrolls
smoothly unless the reader's system asks for reduced motion, and stays hidden without JavaScript.
To drop it, delete its line in `src/layouts/Base.astro`, the component,
`src/scripts/back-to-top.ts` and `tests/e2e/back-to-top.spec.ts`, and the "back to top" test in
`tests/build-output/navigation.test.mjs`.

### Example pages

A doc with `group: example` is listed as a card on `/examples/` and on the home page
(`src/components/ExampleCards.astro`), in `order`. Its page links back to the list above its title,
and to the examples before and after it at its foot (`src/components/Pager.astro`). The header marks
Examples as the current section while one is open. To drop the section, delete
`src/pages/examples/`, the Examples entry in `SiteHeader.astro` and the cards on the home page, and
remove `group` from the docs: every doc is then a guide, linked from the header.

## Callouts

A quote whose first line is `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` becomes
a callout. It is GitHub's syntax, so the same Markdown reads right in a README.
`src/plugins/callouts.ts` does it, and `src/styles/components/callout.css` styles the result; each
kind's colour is a `--callout-*` variable in `global.css`. To add a kind, add its name to `KINDS` in
the plugin, a colour to both themes, and a rule with its colour and icon to the stylesheet. To remove
callouts, delete the plugin from `astro.config.ts`, the stylesheet's `@import` in `global.css` and
the sample page.

## Search

The header's search button, or <kbd>⌘</kbd> <kbd>K</kbd>, opens a dialog that searches every page.
[Pagefind](https://pagefind.app/) builds the index from `dist/` after Astro, as the second half of
`pnpm build`, so search answers under `pnpm preview` and on the published site, not under
`pnpm dev`. Nothing of it is downloaded until a reader reaches for the button.

- **What is indexed:** the `<article>` of every page that uses `src/layouts/DocPage.astro`, which
  marks it `data-pagefind-body`, unless the page passes `search={false}`, as the blog's tag pages and
  later list pages do. `pagefind.yml` leaves out diagram source. Add
  `data-pagefind-ignore` to anything else a result should not quote.
- **What a result shows:** `src/lib/search-results.ts` picks one line that says why the page
  matched, and links to the section it came from. It has no DOM, and its tests sit beside it.
- **How it looks and behaves:** `src/components/Search.astro`, `src/scripts/search.ts` and
  `src/styles/components/search.css`.

To remove search, delete those five files and `pagefind.yml`, the `<Search />` line in
`SiteHeader.astro`, the `data-pagefind-*` attributes and `PAGE_TEXT_ID` in `DocPage.astro`, the
stylesheet's `@import` in `global.css`, `&& pagefind --site dist` from the `build` script and
`pagefind` from `package.json`, and `tests/e2e/search.spec.ts`. Delete the `search` prop of
`DocPage` too, which ESLint would report as unused, and where `src/pages/blog/[...page].astro` and
`src/pages/blog/tags/[tag]/[...page].astro` pass it.

## Tables and task lists

`src/plugins/tables.ts` wraps each Markdown table in a box that scrolls sideways, so a wide table
never widens the page on a phone, and names the checkbox of each task-list item after its text.

Doc pages get an "On this page" nav from the headings `render()` returns. `tocHeadings()` in
`src/lib/nav.ts` keeps `h2` and `h3`; change it to list other levels. `src/layouts/DocPage.astro`
shows the list as a sticky sidebar from `lg` up, letting the content use the full page width only
then. From `xl` the text is centred under the header and the list hangs in the page's right margin;
to keep the two side by side at every width, delete the `xl:` classes in that file and `xl:mx-auto`
in `src/layouts/Base.astro`. Below `lg` the list sits in a bar that sticks to the top of the screen: a `<details>` whose
panel drops down over the page, styled by `.toc-bar` in `src/styles/global.css`.
`src/scripts/toc.ts` marks the section being read in both lists, shows its name in the bar, and
closes the panel on a link, Escape or a click outside; without JavaScript both are plain lists of
links. A doc with no `h2` or `h3` gets neither, and keeps the narrow layout.

## Captions

A caption has two parts: "A Mermaid `kanban` board: documentation tasks by status". The build writes
the first, so every diagram's type is named the same way: it shows the exact keyword from the source
as code, with descriptive words around it, inside a link to the Mermaid docs for that type. You write
the second, on the fence:

````markdown
```mermaid caption="documentation tasks by status"
kanban
  todo[To do]
```
````

`MermaidDiagram` takes the same text as its `caption` prop. It can hold inline Markdown, such as a
link. A diagram without one shows only the generated part.

Inline code, in captions and prose, uses a boxy dotted outline (`src/styles/global.css`), and code
inside a link is underlined with the rest of the link.

The wording and the documentation links come from astro-mermaid-kit's table of diagram types, for
both fences and the `MermaidDiagram` component. To change them, pass an object as `captions` to
`mermaidKit()` in `astro.config.ts`:

```ts
mermaidKit({
  palette,
  figureClass: "not-prose",
  inject: { styles: false },
  captions: {
    // "A flowchart" instead of "A Mermaid flowchart".
    mermaid: false,
    types: {
      // Reword a built-in type: only the fields given change.
      kanban: { label: "task board", before: "task ", after: "" },
    },
  },
});
```

`types` rewords a built-in diagram type or adds one the kit does not know yet (a new type needs a
`label`): `before` and `after` are the words around the keyword, `label` is the spoken name used for
the Enlarge button, `article` overrides "A"/"An" when the word "Mermaid" is off, and `docUrl` sets
the link. `mermaid: false` leaves out that word. This wording is per diagram type, for the whole
site. `order`, `separator` and `generated` set how the two parts share the line. The kit's README,
under "Caption wording" and "Captions written per diagram", lists the keys and every field. Update
the tests that check caption text when you change it.

To remove captions, pass `captions: false` and update the tests that look for `.mermaid-caption`. The figure and caption
carry `not-prose` (the `figureClass` option) so the Tailwind Typography styles on Markdown pages
leave them alone; keep it.

## Code blocks

Code blocks are drawn by [Expressive Code](https://expressive-code.com/), the same highlighter
[Starlight](https://starlight.astro.build/) uses. It highlights with Shiki at build time, and adds
what a plain Shiki block lacks: a title tab, a terminal frame for shell blocks, a copy button and
marked lines. Its options are in `ec.config.mjs`, and `expressiveCode()` in `astro.config.ts` turns
it on, before `mdx()` so MDX pages get it too. `src/content/docs/code-blocks.md` shows each feature.

It adds one stylesheet and one small script (about 5 KB gzipped together) to each page with a code
block. The script runs the copy button and makes a block that scrolls sideways focusable.

The options are in `ec.config.mjs`, not inline in `astro.config.ts`, because astro-mermaid-kit
draws each diagram's source view with Expressive Code's `<Code>` component, which reads them from
that file.

### Light and dark code

The colours are the site's own: `src/lib/code-theme.ts` holds a light and a dark palette, and
builds a theme from each. A colour means the same in both: pink for keywords, blue for keys and
tags, teal for functions and commands, amber for strings and violet for numbers and constants.
`themeCssSelector` in `ec.config.mjs` ties each theme to the site's `data-theme`, so a block
follows the theme toggle, not the system setting.

To change a colour, edit it in both palettes. `src/lib/code-theme.test.ts` holds each one to the
4.5:1 contrast that WCAG AA asks of text, and checks that a block's background is the site's
`--theme-surface`. To use ready-made themes instead, set `themes` in `ec.config.mjs` to the names
of two of [Expressive Code's themes](https://expressive-code.com/guides/themes/), dark first, and
delete the palettes.

The title bar and terminal bar take the site's colours through `styleOverrides.frames` in
`ec.config.mjs`, as `var(--theme-*)` values.

### Titles, terminals and marked lines

Write these after a fence's language:

| Fence                        | What it does                                     |
| ---------------------------- | ------------------------------------------------ |
| ` ```ts title="src/nav.ts" ` | Names the file in a tab above the block          |
| ` ```bash `                  | Draws a terminal window (`sh`, `zsh` and others) |
| ` ```ts {4} ` or `{2-3}`     | Marks lines                                      |
| ` ```diff `                  | Tints added and removed lines                    |

`TEXT_MARKERS` in `code-theme.ts` holds the colours of marked, added and removed lines, a dark and
a light value each. Expressive Code's docs cover the rest:
[frames](https://expressive-code.com/key-features/frames/) and
[text markers](https://expressive-code.com/key-features/text-markers/).

### Languages

A code block in any language [Shiki bundles](https://shiki.style/languages) is highlighted with no
setup, and so is a language inside another one, such as the JSX in an `mdx` block. A `mermaid`
fence shown inside a Markdown or MDX code block is covered too: `ec.config.mjs` loads
astro-mermaid-kit's grammars for it, and for each diagram's source view. Add a grammar of your own
to `shiki.langs` there.

### After changing `ec.config.mjs`

Astro keeps rendered Markdown between builds, with the address of Expressive Code's stylesheet in
it. After a change to `ec.config.mjs` or `code-theme.ts`, a local build can show unstyled blocks
until you delete `.astro/` and `node_modules/.astro/` and build again. A fresh checkout, such as
CI, is not affected.

### Going back to plain Shiki

For blocks with no script at all:

1. Remove `expressiveCode()` from `integrations` in `astro.config.ts`, delete `ec.config.mjs` and
   uninstall `astro-expressive-code`.
2. Set `markdown.shikiConfig` in `astro.config.ts`: `themes: { light, dark }` with the two themes
   from `code-theme.ts` (or two theme names), and `langs` with `shiki/langs/tsx.mjs` for `mdx`
   blocks. astro-mermaid-kit adds its Mermaid grammar there itself.
3. In `src/styles/components/code.css`, switch to the dark colours under the dark theme:
   `html[data-theme='dark'] .astro-code-themes, html[data-theme='dark'] .astro-code-themes span { color: var(--shiki-dark) !important; }`,
   and the same for `background-color` with `--shiki-dark-bg` on the block.
4. Update the tests in `tests/build-output/` that match Expressive Code's markup.

Titles, terminals, marked lines and the copy button go with it.

## Removing the lightbox

The Enlarge button, the source button and the zoomable view come from `@merfolk-js/mermaid-lightbox`, through
astro-mermaid-kit. To keep the lightbox but drop the source button, pass `sourceView: false` to
`mermaidKit()` in `astro.config.ts`. To remove the lightbox, pass `lightbox: false`, then run
`pnpm verify` to find any test that still expects the button.

## markdownlint rules

Everything is configured in `.markdownlint-cli2.mjs`:

- `globs` lists the files to lint: `README.md`, `docs/**/*.md`, `src/content/**/*.md`,
  `src/content/**/*.mdx`, `AGENTS.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md` and
  `.github/**/*.md`. Add a path here to cover more Markdown.
- `config` holds the markdownlint rule settings. The template turns off line length (`MD013`),
  inline HTML (`MD033`) and first-line heading (`MD041`), allows hard tabs in code blocks
  (`MD010`), and allows repeated headings in different sections (`MD024`), as the changelog needs.
- `customRules: mermaid` registers the `recommended` Mermaid rules from
  `@mermaid-lint/markdownlint`. To enable every check, including the off-by-default ones such as
  `mermaid-no-orphan-nodes` and `mermaid-format`, import the named `all` export instead:

  ```js
  import { all } from "@mermaid-lint/markdownlint";

  export default {
    customRules: [...all],
    // ...
  };
  ```

- To turn one Mermaid check off, set it to `false` under `config`, for example
  `'mermaid-no-self-loop': false`, or disable it inline with
  `<!-- markdownlint-disable mermaid-no-self-loop -->`.

markdownlint has no severity levels: a registered rule reports as an error. See the
[`@mermaid-lint/markdownlint` README](https://github.com/jasonworden/mermaid-lint/tree/main/packages/markdownlint)
for the rule list.

## mermaid-lint config file

mermaid-lint reads an optional config file from the project root, and the Prettier plugin and the
standalone CLI use it. Supported names include `.mermaidlintrc.json`, `mermaid-lint.config.js` and a
`"mermaidLint"` field in `package.json`. The template ships without one, so the defaults apply.

The most useful setting for this template is the diagram indentation, which the Prettier plugin
reads from `fmt.indent` rather than Prettier's `tabWidth`:

```json
{
  "fmt": { "indent": 2 }
}
```

Save that as `.mermaidlintrc.json`, then run `pnpm format` to reformat existing diagrams. A
JavaScript config is not executed by the Prettier plugin unless you set
`mermaidLintAllowJsConfig: true` in `prettier.config.mjs`; prefer a JSON config. The full list of
options is in the
[mermaid-lint configuration docs](https://github.com/jasonworden/mermaid-lint#configuration).

## Formatting rules

`prettier.config.mjs` sets a 100-column width, single quotes (double quotes in Markdown) and
`proseWrap: 'preserve'`, so your Markdown line breaks stay as written. `.prettierignore` excludes
build output, the lockfile and the lint fixture.

## Browser support

The template targets [Baseline](https://web.dev/baseline) **Widely available**: features that
have worked in all of Chrome, Edge, Firefox and Safari, on desktop and mobile, for at least 30
months. It is a safe default while you don't yet know who your readers are.

What follows the target:

| Where                                             | What it does                                                                           |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `plugin/use-baseline` in `stylelint.config.mjs`   | Flags CSS features outside the target in `.css` files                                  |
| `baseline-js/use-baseline` in `eslint.config.mjs` | Flags JavaScript features outside it in `src/`: `.ts` modules and `.astro` `<script>`s |
| `vite.build.target` in `astro.config.ts`          | `'baseline-widely-available'`: Lightning CSS adds the prefixes and fallbacks it needs  |

`pnpm lint` runs both rules. Some things don't follow the target:

- **Not linted:** `<style>` blocks in `.astro` files (Stylelint reads only `.css` files), HTML
  elements and attributes, and code that runs in Node at build time, such as `.astro` frontmatter,
  config files and tests.
- **Imported modules aren't lowered.** Code written in a `<script>` block is lowered to
  `vite.build.target`, but the modules it imports are built for `esnext`, so the lint is what keeps
  the site's own scripts inside the target.
  Dependencies such as Mermaid ship as their authors built them.
- Vite's `baseline-widely-available` is a list of browser versions fixed in each Vite release, a
  little older than today's Widely available, so the CSS gets a few more fallbacks than it needs.

There is no `browserslist` field in `package.json`, because nothing in the template reads one. If
you add a tool that does, such as Autoprefixer, give it the same target:
`"browserslist": ["baseline widely available"]`.

### A feature outside the target

If a browser can just skip it, write it plainly. A browser drops a declaration it doesn't
understand and keeps the rest of the rule, so a property or value that only adds to the page needs
no guard. The rule still flags it, so add a one-line exception that says what happens without it:

```css
.toc-bar-panel {
  overflow-y: auto;
  /* stylelint-disable-next-line plugin/use-baseline -- Not Widely available yet; without it, scrolling past the list's end scrolls the page. */
  overscroll-behavior: contain;
}
```

Use `@supports` when support changes what else the CSS says: a different rule for browsers without
the feature, declarations that only make sense together, or a new selector, since a browser that
doesn't know a selector drops the whole rule. The rule accepts a feature inside an `@supports`
block that tests for it. A see-through panel, for example, is only readable with the blur behind
it:

```css
.panel {
  background: white;
}

@supports (backdrop-filter: blur(8px)) {
  .panel {
    background: rgb(255 255 255 / 60%);
    backdrop-filter: blur(8px);
  }
}
```

In TypeScript, the rule flags a feature even behind a check such as `'requestIdleCallback' in
window`, so give it a fallback and a one-line exception that says what happens without it:

```ts
// eslint-disable-next-line baseline-js/use-baseline -- Limited availability; setTimeout stands in.
const onIdle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1));
```

### Changing the target

Set `available` in both `stylelint.config.mjs` and `eslint.config.mjs` to the same value:

- `'newly'` for Newly available: features in the current version of every one of those browsers,
  without the 30 months' wait.
- A year, such as `2025`, for features that became Baseline in that year or earlier.

Leaving `vite.build.target` as it is stays safe: the build only adds fallbacks the newer target
doesn't need. To make the build follow too, give it the oldest version of each browser in Vite's
form, such as `['chrome141', 'edge141', 'firefox145', 'safari26.2', 'ios26.2']`;
`npx browserslist "baseline 2025"` lists them.
