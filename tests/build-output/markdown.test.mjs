import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { count, diagramAttributes, readBuilt } from './helpers.mjs';

const docsDir = fileURLToPath(new URL('../../src/content/docs/', import.meta.url));
// A `mermaid` fence inside a longer fence is an example shown as code, not a diagram, so the
// longer fences are dropped before counting.
const fencesIn = (file) =>
  count(
    fs.readFileSync(`${docsDir}${file}`, 'utf8').replace(/^(````+)[^\n]*\n.*?\n\1$/gms, ''),
    /^```mermaid$/gm,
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

  it('captions each diagram with a link to the Mermaid docs', () => {
    expect(
      count(html, /<p class="mermaid-caption not-prose">An? <a href="https:\/\/mermaid\.js\.org/g),
    ).toBe(fencesIn('diagram-gallery.md'));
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

  it('shows the fence as code beside its figure, highlighted as Mermaid', () => {
    const fence = snippets.find((snippet) => snippet.includes('```mermaid'));
    expect(fence).toBeDefined();
    expect(fence).toMatch(/<span style="color:#[0-9A-F]{6}">flowchart<\/span>/);
    expect(fence).not.toContain('<span style="color:#E1E4E8">flowchart');
  });

  // Needs the TSX grammar that astro.config.ts loads: without it these are the plain text colour.
  it('highlights the imports, exports and JSX in an mdx code block', () => {
    const component = snippets.find((snippet) => snippet.includes('MermaidDiagram'));
    expect(component).toBeDefined();
    for (const keyword of ['import', 'export', 'const']) {
      const colour = component.match(
        new RegExp(`<span style="color:(#[0-9A-F]{6})"> ?${keyword}<`),
      );
      expect(colour?.[1], keyword).toBeDefined();
      expect(colour?.[1], keyword).not.toBe('#E1E4E8');
    }
  });
});
