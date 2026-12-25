// Builds each post's share image, og/blog/<id>.png. The cards of the other pages are built by
// ../[...key].png.ts.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts } from '@/components/blog/get-posts';
import { renderOgImage } from '@/lib/og-image';

// A type rather than an interface: Astro's props must be assignable to an index signature.
type Props = {
  title: string;
  description: string;
};

export const getStaticPaths = (async () =>
  (await getPosts()).map(({ id, data }) => ({
    params: { slug: id },
    props: { title: data.title, description: data.description },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props, site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: share images need an absolute URL.');
  const png = await renderOgImage(props.title, props.description, site);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
