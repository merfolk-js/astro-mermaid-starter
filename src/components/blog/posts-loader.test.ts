// @vitest-environment node
import type { Loader, LoaderContext } from 'astro/loaders';
import { describe, expect, it } from 'vitest';
import { leaveOutDrafts } from './posts-loader';

/** Loads a draft and a published post through `leaveOutDrafts`, and gives the ids kept. */
async function idsAfterLoading(production: boolean): Promise<string[]> {
  const entries = new Map<string, { data: { draft: boolean } }>();
  const inner: Loader = {
    name: 'two-posts',
    load: () => {
      entries.set('a-draft', { data: { draft: true } });
      entries.set('a-post', { data: { draft: false } });
      return Promise.resolve();
    },
  };
  const store = {
    entries: () => [...entries],
    delete: (id: string) => entries.delete(id),
  };
  await leaveOutDrafts(inner, production).load({ store } as unknown as LoaderContext);
  return [...entries.keys()];
}

describe('leaveOutDrafts', () => {
  it('takes drafts out of the store in a production build, once the posts are loaded', async () => {
    expect(await idsAfterLoading(true)).toEqual(['a-post']);
  });

  it('keeps them otherwise, so `pnpm dev` shows them', async () => {
    expect(await idsAfterLoading(false)).toEqual(['a-draft', 'a-post']);
  });
});
