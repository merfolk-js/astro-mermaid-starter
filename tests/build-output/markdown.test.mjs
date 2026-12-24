import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { builtStylesheets, count, diagramAttributes, readBuilt } from './helpers.mjs';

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

  it('gives each diagram a hidden source block that Shiki highlights as Mermaid', () => {
    expect(
      count(
        html,
        /<div class="mermaid-source" hidden(?:="")?><pre class="astro-code[^"]*"[^>]*data-language="mermaid"/g,
      ),
    ).toBe(fencesIn('diagram-gallery.md'));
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

  const snippets = html.match(/<pre class="astro-code[^>]*data-language="mdx".*?<\/pre>/gs) ?? [];

  // A token's light colour, and the block's plain text colour, from Shiki's inline styles.
  const tokenColour = (snippet, token) =>
    snippet.match(new RegExp(`<span style="color:(#[0-9A-F]{6})[;"][^>]*> ?${token}<`, 'i'))?.[1];
  const textColour = (snippet) =>
    snippet.match(/^<pre [^>]*style="[^"]*;color:(#[0-9a-f]{6})/i)?.[1];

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
    expect(tokenColour(fence, 'flowchart')?.toLowerCase()).not.toBe(
      textColour(fence)?.toLowerCase(),
    );
  });

  // Needs the TSX grammar that astro.config.ts loads: without it these are the plain text colour.
  it('highlights the imports, exports and JSX in an mdx code block', () => {
    const component = snippets.find((snippet) => snippet.includes('MermaidDiagram'));
    expect(component).toBeDefined();
    expect(textColour(component)).toBeDefined();
    for (const keyword of ['import', 'export', 'const']) {
      const colour = tokenColour(component, keyword);
      expect(colour, keyword).toBeDefined();
      expect(colour?.toLowerCase(), keyword).not.toBe(textColour(component)?.toLowerCase());
    }
  });
});

// shikiConfig.themes in astro.config.ts: each code block carries the light colours inline and
// the dark ones as --shiki-dark variables, which src/styles/global.css applies under the dark theme.
describe('built code blocks', () => {
  const html = readBuilt('docs/getting-started/index.html');
  const blocks = html.match(/<pre class="astro-code[^"]*"[^>]*>/g) ?? [];

  it('carry a light and a dark theme', () => {
    expect(blocks.length).toBeGreaterThan(0);
    for (const block of blocks) {
      expect(block).toContain('astro-code-themes starter-light starter-dark');
      expect(block).toMatch(/--shiki-dark:#[0-9a-f]{6}/i);
      expect(block).toMatch(/--shiki-dark-bg:#[0-9a-f]{6}/i);
    }
  });

  it('carry both themes in a <MermaidDiagram> source view too', () => {
    // astro-mermaid-kit 0.5.1 gives the component's source view the site's code themes.
    const page = readBuilt('docs/mdx-components/index.html');
    const sources =
      page.match(/<div class="mermaid-source"[^>]*>\s*<pre class="astro-code[^"]*"[^>]*>/g) ?? [];
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(source).toContain('astro-code-themes starter-light starter-dark');
      expect(source).toMatch(/--shiki-dark:#[0-9a-f]{6}/i);
    }
  });

  it('switch to the dark colours under the dark site theme', () => {
    const css = builtStylesheets(html);
    expect(css).toMatch(
      /html\[data-theme=(["'])?dark\1?\] \.astro-code-themes[^{]*\{[^}]*color:\s*var\(--shiki-dark\)\s*!important/,
    );
    expect(css).toMatch(/background-color:\s*var\(--shiki-dark-bg\)\s*!important/);
  });

  it("sit on the theme's surface colour in both themes", () => {
    for (const block of blocks) {
      expect(block).toMatch(/background-color:#f3f6f8;--shiki-dark-bg:#182238/i);
    }
  });
});
