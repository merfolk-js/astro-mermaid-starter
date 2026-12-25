---
title: A blog for your docs
description: The theme now has a blog beside its docs. Here is where posts live, what goes in their frontmatter and how drafts work.
pubDate: 2026-10-06
author: The docs team
tags: [blog, writing]
---

Docs say how something works today. A blog is where you say what changed, why you built it that
way, and what you learned along the way. This theme has room for both: the docs stay in
`src/content/docs/`, and posts go in `src/content/blog/`.

## Writing a post

A post is a Markdown or MDX file. Its file name is its address, so
`src/content/blog/hello-world.md` is published at `/blog/hello-world/`. Everything a docs page
renders works in a post too: diagrams, callouts, code blocks and tables.

```md title="src/content/blog/hello-world.md"
---
title: Hello, world
description: One or two sentences. Lists, search results and share images show them.
pubDate: 2026-10-06
author: Your name
tags: [news]
---

The post starts here.
```

`title`, `description` and `pubDate` are required. The rest are optional:

| Field         | What it does                                                    |
| ------------- | --------------------------------------------------------------- |
| `updatedDate` | Adds "Updated" and a second date under the title                |
| `author`      | Adds a byline                                                   |
| `tags`        | Links under the title to [lists of posts](../tags/) with them   |
| `series`      | Links the parts of a series to each other                       |
| `cover`       | A picture for the post, its card and its share image            |
| `draft`       | Keeps the post out of the built site until you remove the field |

## Drafts

Add `draft: true` and the post shows under `pnpm dev`, marked "Draft", so you can read it as
readers will. `pnpm build` leaves it out everywhere: the list, the feed, the sitemap, the search
index and the share images.

> [!TIP]
> Posts are listed newest first by `pubDate`, so to schedule one, give it a draft flag and the date
> you plan to publish it. Remove the flag on the day.

## Removing the blog

Not every docs site wants one. The blog's code sits in a few folders of its own, and
`docs/customizing.md` lists what to delete.
