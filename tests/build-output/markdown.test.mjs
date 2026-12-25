import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { builtStylesheets, count, diagramAttributes, readBuilt } from './helpers.mjs';

/** A diagram's source view: hidden, and drawn by Expressive Code as Mermaid. */
const SOURCE_VIEW =
  /<div class="mermaid-source" hidden(?:="")?>\s*<div class="expressive-code">(?:<link [^>]*>)?(?:<script [^>]*><\/script>)?<figure class="frame"><figcaption class="header"><\/figcaption><pre data-language="mermaid">/g;

/** The light code theme's plain text colour (`LIGHT_CODE.text` in src/lib/code-theme.ts). */
const LIGHT_CODE_TEXT = '#1f2937';

const docsDir = fileURLToPath(new URL('../../src/content/docs/', import.meta.url));
// A `mermaid` fence inside a longer fence is an example shown as code, not a diagram, so the
// longer fences are dropped before counting.
const fencesIn = (file) =>
  count(
    fs.readFileSync(`${docsDir}${file}`, 'utf8').replace(/^(````+)[^\n]*\n.*?\n\1$/gms, ''),
    /^```mermaid(?: .*)?$/gm,
  );

// A plugin that stops working usually still builds, so check its output in real pages.
describe('built diagram gallery', () => {
  const html = readBuilt('docs/diagram-gallery/index.html');

  it('renders one pre.mermaid per Mermaid fence', () => {
    const fences = fencesIn('diagram-gallery.md');
    expect(fences).toBe(14);
    expect(count(html, /<pre class="mermaid" data-diagram="/g)).toBe(fences);
    expect(count(html, /<div class="mermaid-figure not-prose">/g)).toBe(fences);
    expect(count(html, /<button [^>]*class="mermaid-enlarge"/g)).toBe(fences);
  });

  it('gives each diagram a hidden source block, highlighted as Mermaid', () => {
    expect(count(html, SOURCE_VIEW)).toBe(fencesIn('diagram-gallery.md'));
  });

  it('captions each diagram with its type, linked to the Mermaid docs, and what it shows', () => {
    const captions = html.match(/<p class="mermaid-caption not-prose">.*?<\/p>/gs) ?? [];
    expect(captions).toHaveLength(fencesIn('diagram-gallery.md'));
    for (const caption of captions) {
      expect(caption).toMatch(/A Mermaid <a href="https:\/\/mermaid\.js\.org\/syntax\//);
      expect(caption).toMatch(/<span class="mermaid-caption-text">[^<\s]/);
    }
  });

  describe('nested mindmap', () => {
    const mindmap = diagramAttributes(html).find((code) => code.startsWith('mindmap'));

    it('keeps its newlines and the leading spaces that express nesting', () => {
      expect(mindmap).toBeDefined();
      expect(mindmap.split('\n')).toEqual([
        'mindmap',
        '  root((Docs))',
        '    Authoring',
        '      Markdown',
        '      MDX &amp; components',
        '    Checks',
        '      Lint < build',
        '      Tests',
      ]);
    });

    it('escapes ampersands in the attribute, and shows the code as text', () => {
      expect(mindmap).toContain('MDX &amp; components');
      // Astro leaves `<` as is inside a quoted attribute; the visible copy escapes it.
      expect(mindmap).toContain('Lint < build');
      expect(html).toContain('      MDX &amp; components\n');
      expect(html).toContain('      Lint &lt; build\n');
    });
  });
});

describe('built MDX page', () => {
  const html = readBuilt('docs/mdx-components/index.html');

  it('renders the Markdown fence and the component as figures', () => {
    expect(fencesIn('mdx-components.mdx')).toBe(1);
    expect(count(html, /<div class="mermaid-figure not-prose">/g)).toBe(2);
    expect(count(html, /<pre class="mermaid" data-diagram="/g)).toBe(2);
  });

  const snippets = html.match(/<pre data-language="mdx">.*?<\/pre>/gs) ?? [];

  // A token's light colour, from the inline style Expressive Code gives each token: `--0` is the
  // dark theme's colour and `--1` the light theme's.
  const tokenColour = (snippet, token) =>
    snippet.match(
      new RegExp(`<span style="--0:#[0-9A-F]{6};--1:(#[0-9A-F]{6})"> ?${token}<`, 'i'),
    )?.[1];

  it('shows the fence as code beside its figure, highlighted as Mermaid', () => {
    // The fence's backticks and its language are separate tokens, so look at the text.
    const fence = snippets.find((snippet) =>
      snippet
        .split(/<[^>]+>/)
        .join('')
        .includes('```mermaid'),
    );
    expect(fence).toBeDefined();
    expect(tokenColour(fence, 'flowchart')).toBeDefined();
    expect(tokenColour(fence, 'flowchart')?.toLowerCase()).not.toBe(LIGHT_CODE_TEXT);
  });

  // Needs the TSX grammar, which Expressive Code loads with MDX: without it these are the plain
  // text colour.
  it('highlights the imports, exports and JSX in an mdx code block', () => {
    const component = snippets.find((snippet) => snippet.includes('MermaidDiagram'));
    expect(component).toBeDefined();
    for (const keyword of ['import', 'export', 'const']) {
      const colour = tokenColour(component, keyword);
      expect(colour, keyword).toBeDefined();
      expect(colour?.toLowerCase(), keyword).not.toBe(LIGHT_CODE_TEXT);
    }
  });
});

// ec.config.mjs: each token carries the dark theme's colour as `--0` and the light theme's as
// `--1`, and Expressive Code's stylesheet picks one by the site's data-theme.
describe('built code blocks', () => {
  const html = readBuilt('docs/getting-started/index.html');
  const blocks = html.match(/<div class="expressive-code">.*?<\/figure><\/div>/gs) ?? [];

  it('carry a light and a dark colour on each token', () => {
    expect(blocks.length).toBeGreaterThan(0);
    for (const block of blocks) {
      expect(block).toMatch(/<span style="--0:#[0-9A-F]{6};--1:#[0-9A-F]{6}">/i);
    }
  });

  it('carry both in a <MermaidDiagram> source view too', () => {
    const page = readBuilt('docs/mdx-components/index.html');
    const sources = page.match(SOURCE_VIEW) ?? [];
    expect(sources.length).toBeGreaterThan(0);
    expect(page).toMatch(
      /<pre data-language="mermaid"><code><div class="ec-line"><div class="code"><span style="--0:#[0-9A-F]{6};--1:#[0-9A-F]{6}">/i,
    );
  });

  it("follow the site's theme switch, on the theme's surface colour", () => {
    const css = builtStylesheets(html);
    expect(css).toMatch(/\.expressive-code\[data-theme=(["'])?dark\1?\]/);
    expect(css).toMatch(/\[data-theme=(["'])?light\1?\]\)?[^{]*\{[^}]*--ec-codeBg:\s*#f3f6f8/i);
    expect(css).toMatch(/--ec-codeBg:\s*#1f1f22/i);
    // Not the system setting: the toggle decides.
    expect(css).not.toMatch(/prefers-color-scheme:\s*light\)[^{]*\{[^}]*\.expressive-code/);
  });

  it('have a button that copies the code', () => {
    for (const block of blocks) {
      expect(block).toMatch(/<button title="Copy to clipboard"[^>]*data-code="[^"]+"/);
    }
  });
});
