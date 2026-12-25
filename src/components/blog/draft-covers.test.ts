// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { removeDraftCovers } from './draft-covers';

let folder: string;
let posts: string;
let dist: string;

/** Writes a file in the temporary folder, making its folders, and gives its path. */
function write(name: string, data: string): string {
  const file = path.join(folder, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
  return file;
}

const post = (name: string, draft: boolean, src: string) =>
  write(`posts/${name}`, `---\ndraft: ${String(draft)}\ncover:\n  src: ${src}\n  alt: A.\n---\n`);

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'draft-covers-'));
  posts = path.join(folder, 'posts');
  dist = path.join(folder, 'dist');
  write('posts/covers/draft.webp', 'draft art');
  write('posts/covers/live.webp', 'live art');
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

describe('removeDraftCovers', () => {
  it("removes the build's copy of a draft's cover, and no other file", () => {
    post('a.md', true, './covers/draft.webp');
    post('nested/b.mdx', false, '../covers/live.webp');
    const copy = write('dist/_astro/draft.abc.webp', 'draft art');
    const live = write('dist/_astro/live.abc.webp', 'live art');
    const other = write('dist/_astro/other.abc.webp', 'other art');
    removeDraftCovers(posts, dist, '_astro');
    expect([copy, live, other].map((file) => existsSync(file))).toEqual([false, true, true]);
  });

  it('keeps a copy that a built page names', () => {
    post('a.md', true, './covers/draft.webp');
    const copy = write('dist/_astro/draft.abc.webp', 'draft art');
    write('dist/about/index.html', '<img src="/_astro/draft.abc.webp">');
    removeDraftCovers(posts, dist, '_astro');
    expect(existsSync(copy)).toBe(true);
  });

  it('does nothing for a site with no posts or no assets', () => {
    expect(() => {
      removeDraftCovers(path.join(folder, 'none'), dist, '_astro');
    }).not.toThrow();
    post('a.md', true, './covers/draft.webp');
    expect(() => {
      removeDraftCovers(posts, dist, '_astro');
    }).not.toThrow();
  });
});
