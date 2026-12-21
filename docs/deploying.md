# Deploying

`pnpm build` writes a plain static site to `dist/`, so any static host can serve it. The template
ships no deploy workflow or host config, so you add the files for the host you pick. This page
covers Cloudflare and GitHub Pages; for other hosts see Astro's
[deploy guides](https://docs.astro.build/en/guides/deploy/).

Every setup below needs the same two things from your project:

- **Node 26.** The template requires it, and `.node-version` pins it. Most build images default to
  an older Node, so check that yours reads `.node-version` or set the version yourself.
- **pnpm 10.** `package.json` names the exact version in `packageManager`, and `pnpm-lock.yaml`
  must be committed.

## Choosing a setup

Pick by where your repository lives. What matters is whether GitHub can stop a change that fails
the template's `ci` workflow from reaching `main`: whatever reaches `main` gets deployed.

| Your repository                       | Use                                                                                    | In the repository               | Cloudflare token in GitHub |
| ------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------- | -------------------------- |
| Public, or private on GitHub Pro/Team | [Cloudflare Workers Builds](#cloudflare), or [GitHub Pages](#github-pages)             | `wrangler.jsonc` or a workflow  | None                       |
| Private on GitHub Free                | [Cloudflare from GitHub Actions](#cloudflare-from-github-actions-private-repositories) | `wrangler.jsonc` and a workflow | Yes, scoped to Workers     |

- **Public repository: let the host build from Git.** First require the `ci` check on `main` (a
  branch protection rule or ruleset), so only changes that pass it can merge. Then Cloudflare
  Workers Builds deploys each push to `main` with no token stored anywhere, as
  [Astro recommends](https://docs.astro.build/en/guides/deploy/cloudflare/). GitHub Pages is the
  alternative when you want everything on GitHub.
- **Private repository on GitHub Free: deploy from GitHub Actions, after `ci` passes.** GitHub Free
  can't require checks on a private repository, so a host that builds from Git would publish
  whatever lands on `main`, failing tests included. GitHub Pages isn't available either: it needs a
  paid plan for private repositories. A workflow that runs only after `ci` succeeds is the one gate
  you have, and it needs a Cloudflare API token as a repository secret.

Cloudflare Pages, Cloudflare's older product, can also build from Git and needs no file in the
repository, which suits a repository that must stay free of host config, such as a template: this
template's own demo at <https://merfolk-astro-starter.jasonworden.com> uses it. For your own site, prefer Workers.

For the reasoning behind these choices and the problems you may hit along the way, see
[Deploying an Astro Site to Cloudflare: Which Setup, and Why](https://jasonworden.com/blog/deploying-astro-to-cloudflare/).

## Cloudflare

Cloudflare recommends Workers with static assets for new projects, rather than Pages. A static
Astro site needs no adapter.

1. Add Wrangler as a dev dependency:

   ```bash
   pnpm add -D wrangler
   ```

2. Add `wrangler.jsonc` at the repository root. Set `name` to your project and
   `compatibility_date` to the day you first deploy:

   ```jsonc
   {
     "name": "my-site",
     "compatibility_date": "2026-12-10",
     "assets": {
       "directory": "./dist",
     },
   }
   ```

   If you add a `src/pages/404.astro`, also set `"not_found_handling": "404-page"` inside
   `assets`, so unknown paths get your 404 page.

3. Try it locally, then deploy from your machine:

   ```bash
   pnpm build && pnpm exec wrangler dev
   ```

   ```bash
   pnpm build && pnpm exec wrangler deploy
   ```

To deploy on every push instead, connect the repository with Workers Builds: in the Cloudflare
dashboard go to **Compute > Workers & Pages**, select **Create application**, then
**Import a repository**. Set the **Build command** to `pnpm build` and the **Deploy command** to
`pnpm exec wrangler deploy`. Give the Worker the same name as `name` in `wrangler.jsonc`, or
change `name` to match it. The output directory comes from `assets.directory` in
`wrangler.jsonc`. Workers Builds deploys every push to `main` without waiting for `ci`, so require
the `ci` check on `main` first (see [Choosing a setup](#choosing-a-setup)).

The Workers Builds image reads `.node-version`, so it builds with Node 26, and it takes the pnpm
version from `packageManager`. To pin Node another way, set a `NODE_VERSION` build variable.

The site is served from the root of its `workers.dev` address or your custom domain, so leave
`base` unset. Set Astro's [`site`](https://docs.astro.build/en/reference/configuration-reference/#site)
to the final URL if you add anything that needs absolute URLs, such as a sitemap or canonical links.

### Cloudflare from GitHub Actions (private repositories)

Use this instead of Workers Builds when your repository is private on GitHub Free. It deploys only
after the template's `ci` workflow passes on a push to `main`.

1. Follow steps 1 and 2 above to add Wrangler and `wrangler.jsonc`.
2. In the Cloudflare dashboard, create a custom API token with only **Workers Scripts (Legacy):
   Edit**, limited to your account. If `wrangler.jsonc` sets up a custom domain, also add
   **Workers Routes: Edit** for that zone. The **Edit Cloudflare Workers** template grants much
   more than a deploy needs, and the token sits in GitHub, so keep it narrow in case it ever
   leaks. In the repository's **Settings > Secrets and variables > Actions**, add it as
   `CLOUDFLARE_API_TOKEN`, and your account ID as `CLOUDFLARE_ACCOUNT_ID`.
3. Add `.github/workflows/deploy.yml`:

   ```yaml
   name: deploy

   on:
     workflow_run:
       workflows: [ci]
       types: [completed]
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read

   concurrency:
     group: deploy
     cancel-in-progress: false

   jobs:
     deploy:
       # Only a successful ci run from a push to this repository, or a manual run on main. A
       # fork's pull request from a branch named main also reports head_branch main, so check the
       # event and repository too.
       if: >-
         (github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main') ||
         (github.event.workflow_run.conclusion == 'success' &&
         github.event.workflow_run.event == 'push' &&
         github.event.workflow_run.head_repository.full_name == github.repository)
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v7
           with:
             # Deploy the commit ci tested, not whatever main points at now.
             ref: ${{ github.event.workflow_run.head_sha || github.sha }}
             persist-credentials: false
         - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
         - uses: actions/setup-node@v7
           with:
             node-version: 26
             cache: pnpm
         - run: pnpm install --frozen-lockfile
         - run: pnpm build
         - uses: cloudflare/wrangler-action@9acf94ace14e7dc412b076f2c5c20b8ce93c79cd # v3.15.0
           with:
             apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
             accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
             command: deploy
   ```

   The third-party actions are pinned to commit SHAs because the job can read your Cloudflare
   token. Dependabot's `github-actions` updates, which the template already enables, keep the pins
   current.

## GitHub Pages

GitHub Pages builds the site with GitHub Actions and Astro's
[`withastro/action`](https://github.com/withastro/action). It needs a public repository, or a
private one on a paid GitHub plan.

1. Set `site`, and `base` if needed, in `astro.config.ts` for the address you will serve from:

   | Where the site lives                               | `site`                       | `base`      |
   | -------------------------------------------------- | ---------------------------- | ----------- |
   | Project site, `https://<user>.github.io/<repo>/`   | `'https://<user>.github.io'` | `'/<repo>'` |
   | User or organization site, repo `<user>.github.io` | `'https://<user>.github.io'` | leave unset |
   | Custom domain, such as `https://docs.example.com`  | `'https://docs.example.com'` | leave unset |

   For a project site:

   ```ts
   export default defineConfig({
     site: "https://<user>.github.io",
     base: "/<repo>",
     // ...the rest of the existing config
   });
   ```

   Internal links honor `base`: pages build them with `withBase()` from `src/lib/url.ts`, and
   Markdown content uses relative links. Use `withBase()` for any link you add in a page or
   component, too. The template's tests only build with the default base, so check a base-path
   build yourself with `pnpm build && pnpm preview`, which serves it under the base.

   For a custom domain, also add `public/CNAME` containing the domain, such as
   `docs.example.com`, and point your DNS at GitHub Pages.

2. Add `.github/workflows/deploy.yml`:

   ```yaml
   name: Deploy to GitHub Pages

   on:
     push:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read
     pages: write
     id-token: write

   concurrency:
     group: pages
     cancel-in-progress: false

   jobs:
     build:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v7
         - uses: withastro/action@v6
           with:
             node-version: 26
             # Match packageManager in package.json exactly: the pnpm setup step fails when
             # the two name different versions.
             package-manager: pnpm@10.26.1

     deploy:
       needs: build
       runs-on: ubuntu-latest
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       steps:
         - id: deployment
           uses: actions/deploy-pages@v5
   ```

   `withastro/action` defaults to Node 24 and the latest pnpm, so the workflow sets both. Keep
   `package-manager` in step with `packageManager` in `package.json` when you upgrade pnpm.

3. In the repository on GitHub, open **Settings > Pages** and set **Source** to
   **GitHub Actions**.

Push to `main`, or run the workflow from the **Actions** tab, and the site appears at the address
from step 1. The deploy does not wait for the template's `ci` workflow, so require the `ci` check
on `main` to keep failing changes from being published.
