// Builds each tag page's share image, og/blog/tags/<slug>.png.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts } from '@/components/blog/get-posts';
import { tagCounts } from '@/components/blog/posts';
import { renderOgImage } from '@/lib/og-image';

// A type rather than an interface: Astro's props must be assignable to an index signature.
type Props = {
  title: string;
  description: string;
};

export const getStaticPaths = (async () =>
  tagCounts(await getPosts()).map(({ tag, slug, count }) => ({
    params: { tag: slug },
    props: {
      title: `Posts tagged "${tag}"`,
      description: `${String(count)} ${count === 1 ? 'post' : 'posts'}`,
    },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props, site }) => {
  if (!site) throw new Error('Set `url` in src/site.config.ts: share images need an absolute URL.');
  const png = await renderOgImage(props.title, props.description, site);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
