// Keeps a draft's cover out of a build. The blog schema's image() imports every post's cover, so
// Vite copies each original into dist/. Astro deletes a published post's once it has resized it;
// nothing resizes a draft's, so this removes it. No project imports, so astro.config.ts can load it
// and it can be unit-tested.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { parseFrontmatter } from 'astro/markdown';

const filesIn = (folder: string) =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((f) => path.join(folder, f))
    : [];

/** The cover files of the drafts among the posts in `postsDir`. */
function draftCoverFiles(postsDir: string): string[] {
  return filesIn(postsDir)
    .filter((file) => /\.mdx?$/.test(file))
    .flatMap((file) => {
      const { draft, cover } = parseFrontmatter(readFileSync(file, 'utf8')).frontmatter as {
        draft?: unknown;
        cover?: { src?: unknown };
      };
      return draft === true && typeof cover?.src === 'string'
        ? [path.resolve(path.dirname(file), cover.src)]
        : [];
    });
}

/**
 * Deletes each copy of a draft's cover in the build's assets folder, unless a built page,
 * stylesheet or script names it, as one would if a published page used the same image.
 */
export function removeDraftCovers(postsDir: string, dist: string, assets: string): void {
  const originals = draftCoverFiles(postsDir).map((file) => readFileSync(file));
  if (originals.length === 0) return;
  const copies = filesIn(path.join(dist, assets)).filter((file) =>
    originals.some((bytes) => isCopy(file, bytes)),
  );
  if (copies.length === 0) return;
  const text = filesIn(dist)
    .filter((file) => /\.(html|xml|css|js|json)$/.test(file))
    .map((file) => readFileSync(file, 'utf8'));
  for (const copy of copies) {
    if (!text.some((source) => source.includes(path.basename(copy)))) rmSync(copy);
  }
}

/** Whether the file holds exactly these bytes. A folder never does. */
function isCopy(file: string, bytes: Buffer): boolean {
  const stats = statSync(file);
  return stats.isFile() && stats.size === bytes.length && readFileSync(file).equals(bytes);
}

/** Runs removeDraftCovers() on the posts in src/content/blog/ after each build. */
export default function draftCovers(): AstroIntegration {
  let postsDir = '';
  let assets = '';
  return {
    name: 'draft-covers',
    hooks: {
      'astro:config:done': ({ config }) => {
        postsDir = fileURLToPath(new URL('content/blog/', config.srcDir));
        assets = config.build.assets;
      },
      'astro:build:done': ({ dir }) => {
        removeDraftCovers(postsDir, fileURLToPath(dir), assets);
      },
    },
  };
}
