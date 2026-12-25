// Builds each post's share image, og/blog/<id>.png: its cover, cropped to the card's size, or a
// card drawn from its title. The cards of the other pages are built by ../[...key].png.ts.
import { fileURLToPath } from 'node:url';
import type { APIRoute, GetStaticPaths } from 'astro';
import { root } from 'astro:config/server';
import { coverFile, coverPng } from '@/components/blog/cover-image';
import { getPosts } from '@/components/blog/get-posts';
import { renderOgImage } from '@/lib/og-image';

// A type rather than an interface: Astro's props must be assignable to an index signature.
type Props = {
  title: string;
  description: string;
  cover: string | undefined;
};

export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({
    params: { slug: post.id },
    props: {
      title: post.data.title,
      description: post.data.description,
      cover: post.data.cover && coverFile(post, fileURLToPath(root)),
    },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props, site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: share images need an absolute URL.');
  const png = props.cover
    ? await coverPng(props.cover)
    : await renderOgImage(props.title, props.description, site);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
