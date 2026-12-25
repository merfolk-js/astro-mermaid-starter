// A post's share image, when it has a cover: the cover's file, cut to size. No Astro imports, so
// it can be unit-tested.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from '../../lib/og-image.ts';

/**
 * The file a post's cover is, from the path its frontmatter gives. The image on a post names only
 * its built address, and reading even that, or importing the folder's images, would copy originals
 * into `dist/`, drafts' among them.
 */
export function coverFile({ id, filePath }: { id: string; filePath?: string | undefined }): string {
  if (filePath) {
    const frontmatter = readFileSync(filePath, 'utf8').split(/^---\s*$/m)[1] ?? '';
    // `cover:` in either YAML style, down to its `src`, which may be quoted.
    const src = /^cover:[^]*?\bsrc:[ \t]*(["']?)(.+?)\1[ \t]*(?:[,}]|[ \t]#|$)/m.exec(
      frontmatter,
    )?.[2];
    const file = src && path.resolve(path.dirname(filePath), src);
    if (file && existsSync(file)) return file;
  }
  throw new Error(
    `Post "${id}": no file for its cover. Write \`src\` as a path from the post's file, such as ` +
      './covers/name.webp, not as an import alias.',
  );
}

/** The image at `file` as a PNG: turned upright, cropped to the centre, and opaque. */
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
