# Contributing

Thanks for helping improve astro-mermaid-starter. This project follows the
[Code of Conduct](CODE_OF_CONDUCT.md).

## Scope

The template shows one recommended Astro setup for Mermaid-heavy content sites, and it is meant to
stay small. It ships a theme, search, share images and a small blog with tags, series, cover
images and an RSS feed. These are out of scope: personal content, analytics, deploy workflows,
cross-browser or visual-regression testing, an npm package or Astro integration, cover art
generation, and more blog features (comments, a newsletter form, author pages, pinned posts,
reading time or a CMS). Bug fixes,
accuracy and clarity improvements to docs, and keeping the setup current with Astro, Mermaid and
mermaid-lint are welcome. For anything larger, open an issue first.

The Mermaid rendering code (the Markdown plugin, the `MermaidDiagram` component, the browser
runtime, the palettes and the diagram styles) lives in
[astro-mermaid-kit](https://github.com/merfolk-js/astro-mermaid-kit). Changes to how diagrams are
built, captioned or drawn belong there.

Problems with Mermaid diagnostics or formatting belong in the
[mermaid-lint repository](https://github.com/jasonworden/mermaid-lint/issues).

## Set up

You need Node 26 (the default, in `.node-version`; 22.23.4+ and 24.16+ also work) and pnpm 10.
Node 25 and later no longer bundle Corepack: run `npm install --global corepack@latest` and then
`corepack enable` to use the pnpm version pinned in `packageManager`, or install pnpm 10 any other
way.

The spelling, link and workflow checks use [typos](https://github.com/crate-ci/typos),
[lychee](https://lychee.cli.rs), [actionlint](https://github.com/rhysd/actionlint) and
[zizmor](https://docs.zizmor.sh), which are not on npm; `brew bundle` installs them.

The browser smoke tests run in Chromium through Playwright. Install it once:

```bash
pnpm install
brew bundle
pnpm exec playwright install chromium
pnpm dev
```

`pnpm install` also sets up a Husky pre-commit hook that runs lint-staged: Prettier, ESLint and
Stylelint fix the staged files, and markdownlint checks the Markdown when any is staged. Spelling,
links and `astro check` run in `pnpm verify` and CI.

## Make a change

1. Fork the repository and create a branch from `main`.
2. Make the change, with tests for new or changed behavior. See [AGENTS.md](AGENTS.md) for the
   layout and conventions.
3. Run `pnpm format` if the format check fails, then `pnpm verify`. It runs format check, lint,
   `astro check`, unit tests, a build, the build-output tests and the browser smoke tests, which are
   the same checks CI runs.
4. Add a line under Unreleased in [CHANGELOG.md](CHANGELOG.md) for user-visible changes.
5. Open a pull request and fill in the template. Pull requests are squash-merged and need the `ci`
   check to pass.

Commit messages and pull request titles should say what changed in the imperative mood. A
[Conventional Commits](https://www.conventionalcommits.org/) prefix (`feat:`, `fix:`, `docs:`,
`chore:`) is used in this repository's history.

## Releasing

In one pull request, bump `version` in `package.json` and rename the Unreleased section of
[CHANGELOG.md](CHANGELOG.md) to `[<version>] - <date>`, with a new empty Unreleased above it and
updated links at the bottom. Once it merges, the `release` workflow tags the merge commit
`v<version>` and creates a GitHub Release with that section as its notes.

## Reporting problems

- Bugs and feature ideas: use the issue templates.
- Security issues: follow [SECURITY.md](SECURITY.md). Do not open a public issue.
