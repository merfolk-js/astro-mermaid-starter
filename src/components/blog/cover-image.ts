// A post's share image, when it has a cover: the cover's file, cut to size. No Astro imports, so
// it can be unit-tested.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from 'astro/markdown';
import sharp from 'sharp';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from '../../lib/og-image.ts';

/**
 * The file a post's cover is, from the path its frontmatter gives. The image on a post names only
 * its built address, and reading even that, or importing the folder's images, would copy originals
 * into `dist/`, drafts' among them. `root` is the project's folder, where `filePath` starts.
 */
export function coverFile(
  { id, filePath = '' }: { id: string; filePath?: string | undefined },
  root: string,
): string {
  const postFile = path.resolve(root, filePath);
  let source: string;
  try {
    source = readFileSync(postFile, 'utf8');
  } catch (cause) {
    throw new Error(`Post "${id}": could not read its file, ${postFile}, to find its cover.`, {
      cause,
    });
  }
  // The parser Astro reads the post with, so this is the `src` the schema saw.
  const { cover } = parseFrontmatter(source).frontmatter as { cover?: { src?: unknown } };
  const src = typeof cover?.src === 'string' ? cover.src : '';
  const file = path.resolve(path.dirname(postFile), src);
  if (src && existsSync(file)) return file;
  const alias = /^[@~#]/.test(src) ? ' Import aliases are not supported.' : '';
  throw new Error(
    `Post "${id}": no cover file at ${file}. Write \`src\` as a path from the post's file, such ` +
      `as ./covers/name.webp.${alias}`,
  );
}

/**
 * The image at `file` as a PNG: turned upright, cropped to the centre, and opaque. sharp draws an
 * SVG at the size asked for, so a small one stays sharp.
 */
export function coverPng(file: string): Promise<Buffer> {
  return (
    sharp(file, { autoOrient: true })
      .resize(OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT, { fit: 'cover', position: 'centre' })
      // Apps draw a clear share image on colours of their own.
      .flatten({ background: '#ffffff' })
      .png()
      .toBuffer()
  );
}
