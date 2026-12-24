import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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

export const collections = { docs };
