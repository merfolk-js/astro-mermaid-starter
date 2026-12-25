// The blog collection's loader. A production build drops drafts as soon as they are read: the
// schema's image() and images in a post's text are imported for every entry the collection holds,
// so a draft left in it would have its images copied into dist/.
import { glob, type Loader } from 'astro/loaders';

/** `loader`, with drafts taken out of what it loaded when `production` is true. */
export function leaveOutDrafts(loader: Loader, production: boolean): Loader {
  return {
    ...loader,
    load: async (context) => {
      await loader.load(context);
      if (!production) return;
      for (const [id, { data }] of [...context.store.entries()]) {
        if (data['draft'] === true) context.store.delete(id);
      }
    },
  };
}

/** The posts in src/content/blog/. */
export function postsLoader(): Loader {
  return leaveOutDrafts(
    glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
    import.meta.env.PROD,
  );
}
