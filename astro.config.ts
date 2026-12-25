import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import expressiveCode from 'astro-expressive-code';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { definePalette } from '@merfolk-js/astro-mermaid-kit/palettes';
import draftCovers from './src/components/blog/draft-covers';
import { ICON_PACKS } from './src/lib/mermaid-icons';
import { satteriCalloutsPlugin } from './src/plugins/callouts';
import { satteriExternalLinksPlugin } from './src/plugins/external-links';
import { satteriTablesPlugin, satteriTaskListsPlugin } from './src/plugins/tables';
import { siteConfig } from './src/site.config';

// The diagram colours: the kit's rose-teal preset, with the dark page set to this site's dark
// background (`--theme-page` in src/styles/global.css; src/styles/theme.test.ts checks they
// match). `page` colours pie slice gaps and git label backgrounds, so it must match the page.
const palette = definePalette({ preset: 'rose-teal', dark: { page: '#18181b' } });

// https://astro.build/config
export default defineConfig({
  site: siteConfig.url,
  // Astro 7 defaults to 'jsx', which removes whitespace at line breaks. That joins words in
  // .astro prose, so keep the lossless behavior.
  compressHTML: true,
  // The sitemap lists every page but the 404 page, from `site`; src/pages/robots.txt.ts links it.
  // astro-mermaid-kit turns `mermaid` fences into captioned figures, draws them in the browser
  // in the light or dark palette, and adds the Enlarge and source buttons. It adds its Markdown
  // plugin itself. `not-prose` keeps Tailwind Typography's
  // styles off the figure and caption. `inject: { styles: false }` leaves the kit's stylesheet to
  // src/styles/global.css, which imports it into Tailwind's `components` layer; the palette
  // variables and the runtime are still injected.
  integrations: [
    // Code blocks, with a title bar and a copy button. Before mdx(), so MDX pages get them too.
    // Its options are in ec.config.mjs; docs/customizing.md ("Code blocks") covers them.
    expressiveCode(),
    mdx(),
    sitemap(),
    mermaidKit({
      palette,
      figureClass: 'not-prose',
      inject: { styles: false },
      // Only the icons the About page's diagram uses, inline: no request for an icon set.
      iconPacks: ICON_PACKS,
    }),
    // The blog's: a build leaves out a draft's cover, as it does the draft.
    draftCovers(),
  ],
  markdown: {
    processor: satteri({
      // `> [!NOTE]` quotes become callouts.
      mdastPlugins: [satteriCalloutsPlugin()],
      hastPlugins: [satteriExternalLinksPlugin(), satteriTablesPlugin(), satteriTaskListsPlugin()],
    }),
  },
  vite: {
    build: {
      // The browser support target, Baseline Widely available. Without it, part of the CSS is built
      // for `esnext` and skips the prefixes and fallbacks that older Safari needs. See "Browser
      // support" in docs/customizing.md.
      target: 'baseline-widely-available',
    },
    plugins: [tailwind()],
  },
});
