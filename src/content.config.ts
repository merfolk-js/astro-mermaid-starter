import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { normaliseTags } from './components/blog/posts';
import { postsLoader } from './components/blog/posts-loader';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** Position in the header nav and doc lists; docs without one follow, by file name. */
    order: z.number().optional(),
    /**
     * `guide` pages are linked from the header by name. `example` pages show what the theme
     * renders: they are listed on /examples/, which the header links once, and each links to the
     * one before and after it.
     */
    group: z.enum(['guide', 'example']).default('guide'),
  }),
});

// The blog: src/content/blog/. "Blog" in docs/customizing.md says how to remove it.
const blog = defineCollection({
  loader: postsLoader(),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      /** The day the post was published, as `2026-11-03`. Posts are listed newest first. */
      pubDate: z.coerce.date(),
      /** The day it last changed in a way readers should know about. */
      updatedDate: z.coerce.date().optional(),
      author: z.string().optional(),
      /** Lower-cased and trimmed, with repeats dropped. Each has a page at `/blog/tags/<tag>/`. */
      tags: z.array(z.string()).default([]).transform(normaliseTags),
      /** Posts with one series `name` link to each other, in the order of `part`. */
      series: z
        .object({ name: z.string().trim().min(1), part: z.number().int().positive() })
        .optional(),
      /** A draft shows under `pnpm dev`, marked as one, and is left out of `pnpm build`. */
      draft: z.boolean().default(false),
      /** An image beside the post, at least 1200 pixels wide unless it is an SVG. */
      cover: z.object({ src: image(), alt: z.string().trim().min(1) }).optional(),
    }),
});

export const collections = { docs, blog };
