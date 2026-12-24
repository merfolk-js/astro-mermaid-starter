import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import tsxGrammar from 'shiki/langs/tsx.mjs';
import mermaidKit from '@merfolk-js/astro-mermaid-kit';
import { definePalette } from '@merfolk-js/astro-mermaid-kit/palettes';
import { CODE_THEMES, codeHeader, diffLines } from './src/lib/code-theme';
import { ICON_PACKS } from './src/lib/mermaid-icons';
import { satteriCalloutsPlugin } from './src/plugins/callouts';
import { satteriExternalLinksPlugin } from './src/plugins/external-links';
import { satteriTablesPlugin, satteriTaskListsPlugin } from './src/plugins/tables';
import { siteConfig } from './src/site.config';

// The diagram colours: the kit's rose-teal preset, with the dark page set to this site's dark
// background (`--theme-page` in src/styles/global.css; src/styles/theme.test.ts checks they
// match). `page` colours pie slice gaps and git label backgrounds, so it must match the page.
const palette = definePalette({ preset: 'rose-teal', dark: { page: '#0f172b' } });

// https://astro.build/config
export default defineConfig({
  site: siteConfig.url,
  // Astro 7 defaults to 'jsx', which removes whitespace at line breaks. That joins words in
  // .astro prose, so keep the lossless behavior.
  compressHTML: true,
  // The sitemap lists every page but the 404 page, from `site`; src/pages/robots.txt.ts links it.
  // astro-mermaid-kit turns `mermaid` fences into captioned figures, draws them in the browser
  // in the light or dark palette, and adds the Enlarge and source buttons. It adds its Markdown
  // plugin and the Mermaid grammar for Shiki itself. `not-prose` keeps Tailwind Typography's
  // styles off the figure and caption. `inject: { styles: false }` leaves the kit's stylesheet to
  // src/styles/global.css, which imports it into Tailwind's `components` layer; the palette
  // variables and the runtime are still injected.
  integrations: [
    mdx(),
    sitemap(),
    mermaidKit({
      palette,
      figureClass: 'not-prose',
      inject: { styles: false },
      // Only the icons the About page's diagram uses, inline: no request for an icon set.
      iconPacks: ICON_PACKS,
    }),
  ],
  markdown: {
    processor: satteri({
      // `> [!NOTE]` quotes become callouts.
      mdastPlugins: [satteriCalloutsPlugin()],
      hastPlugins: [satteriExternalLinksPlugin(), satteriTablesPlugin(), satteriTaskListsPlugin()],
    }),
    // Code blocks are highlighted by Shiki at build time; docs/customizing.md ("Code blocks")
    // says why, and how to switch to Expressive Code.
    shikiConfig: {
      // One theme per site theme. Shiki writes the light colours inline and the dark ones as
      // --shiki-dark variables, which src/styles/global.css switches to under data-theme="dark".
      // The site's own pair, in src/lib/code-theme.ts.
      themes: CODE_THEMES,
      // Tints the added and removed lines of a `diff` block, and gives each block a header that
      // names its language, and its file when the fence has `title="..."`.
      transformers: [diffLines(), codeHeader()],
      // The MDX grammar highlights imports, exports and JSX with the TSX grammar, which Shiki
      // doesn't load with it. Without this, an `mdx` code block is almost uncoloured.
      langs: tsxGrammar,
    },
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
