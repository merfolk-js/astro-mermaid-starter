// Builds each post's share image, og/blog/<id>.png: its cover, cropped to the card's size, or a
// card drawn from its title. The cards of the other pages are built by ../[...key].png.ts.
import path from 'node:path';
import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { getPosts, type Post } from '@/components/blog/get-posts';
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH, renderOgImage } from '@/lib/og-image';

// A type rather than an interface: Astro's props must be assignable to an index signature.
type Props = {
  title: string;
  description: string;
  cover: string | undefined;
};

/** The source file of a post's cover. */
function coverFile({ filePath = '', data: { cover } }: Post): string | undefined {
  if (!cover) return undefined;
  // Astro keeps a bitmap's source path on the image, unlisted in its type. It drops it from an
  // SVG, whose path is the frontmatter's, from the post's own folder.
  const { fsPath } = cover.src as { fsPath?: string };
  return fsPath ?? path.resolve(path.dirname(filePath), cover.file);
}

export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({
    params: { slug: post.id },
    props: {
      title: post.data.title,
      description: post.data.description,
      cover: coverFile(post),
    },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props, site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: share images need an absolute URL.');
  const png = props.cover
    ? await sharp(props.cover, { autoOrient: true })
        .resize(OG_IMAGE_WIDTH, OG_IMAGE_HEIGHT, { fit: 'cover', position: 'centre' })
        .png()
        .toBuffer()
    : await renderOgImage(props.title, props.description, site);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
