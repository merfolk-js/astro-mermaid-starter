import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { builtPages, count, dist, readBuilt } from './helpers.mjs';

// Any `base` prefix is skipped: dist/ holds `_astro/` at its root either way.
const moduleScriptPattern = /<script type="module" src="[^"]*?\/(_astro\/[^"]+\.js)"/g;
// astro-mermaid-kit injects its runtime as a page script, which Astro bundles under a generic
// name (`page.*.js`). Find it by what it does instead: it is the page's module script whose
// static imports include the kit's client, which imports the lightbox and the mermaid library
// on demand. Mermaid 13's own chunks have generic names (`dist.*.js`), so the lightbox's is the
// one to look for.
const lazyMermaidImport = /import\(\s*[`"]\.\/mermaid-lightbox\.[^`"]+\.js[`"]\s*\)/;

// Follows static imports only (`import "./x.js"`, `from"./x.js"`): those download as soon
// as the page loads, whereas a dynamic `import(...)` waits until the code asks for it.
function staticImportClosure(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const source = fs.readFileSync(file, 'utf8');
  for (const [, specifier] of source.matchAll(/(?:from|import)\s*[`"](\.\/[^`"]+\.js)[`"]/g)) {
    staticImportClosure(path.join(path.dirname(file), specifier), seen);
  }
  return seen;
}

function runtimeEntry(html) {
  return [...html.matchAll(moduleScriptPattern)]
    .map(([, file]) => file)
    .find((file) =>
      [...staticImportClosure(path.join(dist, file))].some((chunk) =>
        lazyMermaidImport.test(fs.readFileSync(chunk, 'utf8')),
      ),
    );
}

describe('built Mermaid runtime', () => {
  it.each(builtPages())('keeps the mermaid library out of the page-load imports of %s', (page) => {
    const entry = runtimeEntry(readBuilt(page));
    expect(entry, `${page} loads the Mermaid runtime`).toBeDefined();
    const bytes = [...staticImportClosure(path.join(dist, entry))].reduce(
      (sum, file) => sum + fs.statSync(file).size,
      0,
    );
    expect(bytes).toBeLessThan(20_000);
  });
});

// Every page ships the small runtime entry, and that entry necessarily contains a
// dynamic `import()` of the mermaid chunk, so "no reference to mermaid" cannot be
// checked by searching text. What matters is that a page without diagrams has no
// diagram markup and does not load any mermaid chunk itself, whether through a
// script tag or a modulepreload link; only the runtime entry may be loaded, and its
// bundle name does not mention mermaid.
describe('built page without diagrams', () => {
  const html = readBuilt('404.html');

  it('has no diagram markup', () => {
    expect(count(html, /<pre class="mermaid"/g)).toBe(0);
    expect(count(html, /mermaid-figure/g)).toBe(0);
  });

  it('does not load a mermaid chunk, apart from the small runtime entry', () => {
    const loaded = [
      ...[...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)].map(([, src]) => src),
      ...[...html.matchAll(/<link\b[^>]*\srel="modulepreload"[^>]*>/g)].map(([link]) => link),
    ];
    expect(loaded.length).toBeGreaterThan(0);
    const entry = runtimeEntry(html);
    expect(entry, 'the Mermaid runtime entry').toBeDefined();
    expect(loaded.filter((resource) => resource.endsWith(`/${entry}`))).toHaveLength(1);
    expect(loaded.filter((resource) => /mermaid/i.test(resource))).toEqual([]);
    // The chunk file names, not the footer's link to mermaid-lightbox.merfolkjs.com.
    expect(html).not.toMatch(/mermaid-lightbox\.[\w-]+\.js/);
    // Mermaid 13 and its diagram chunks, which the client imports on demand.
    expect(loaded.filter((resource) => /\/dist\.[\w-]+\.js/.test(resource))).toEqual([]);
  });
});

// The kit's MermaidDiagram component builds its markup separately from its Markdown plugin.
describe('built MermaidDiagram component', () => {
  const html = readBuilt('index.html');

  it('wraps the diagram and its Enlarge button in a figure', () => {
    expect(html).toMatch(
      /<div class="mermaid-figure not-prose">\s*<pre class="mermaid" data-diagram="/,
    );
  });

  it('holds a hidden source block that Shiki highlights as Mermaid', () => {
    expect(html).toMatch(
      /<div class="mermaid-source" hidden>\s*<pre class="astro-code[^"]*"[^>]*data-language="mermaid"/,
    );
  });

  it("names the Enlarge button after the diagram's type", () => {
    expect(html).toContain(
      '<button type="button" class="mermaid-enlarge" aria-haspopup="dialog" data-label="flowchart" aria-label="Enlarge flowchart"></button>',
    );
  });

  // Whitespace inside the link would be underlined past the keyword, unlike the
  // Markdown plugin's caption, so the type link must hug its contents.
  it('captions like the Markdown plugin, with nothing but the type inside the link', () => {
    const caption = html.match(/<p class="mermaid-caption not-prose">(.*?)<\/p>/s)?.[1];
    expect(caption, 'a caption on the home page').toBeDefined();
    expect(caption?.trim()).toMatch(
      /^<span class="mermaid-caption-type">A Mermaid <a href="https:\/\/mermaid\.js\.org\/syntax\/flowchart\.html"[^>]*><code>flowchart<\/code><\/a><\/span><span class="mermaid-caption-separator">: <\/span><span class="mermaid-caption-text">[^<]+<\/span>$/,
    );
  });
});

function builtCss() {
  return fs
    .readdirSync(path.join(dist, '_astro'))
    .filter((file) => file.endsWith('.css'))
    .map((file) => fs.readFileSync(path.join(dist, '_astro', file), 'utf8'))
    .join('\n');
}

describe('built diagram styles', () => {
  // Tailwind's preflight makes every svg display:block, which defeats
  // text-align:center on the <pre>; auto inline margins are what centre it.
  it('centres the rendered diagram SVG', () => {
    const rule = builtCss().match(/pre\.mermaid svg\{([^}]*)\}/)?.[1];
    expect(rule, 'a pre.mermaid svg rule in the built CSS').toBeDefined();
    expect(rule).toMatch(/margin-inline:auto|margin-left:auto[^}]*margin-right:auto/);
  });

  // Sequence message labels sit on lifelines; a halo in the surface colour keeps
  // them readable on the page and in the enlarged view.
  it('haloes sequence message labels in the surface colour', () => {
    const css = builtCss();
    expect(css).toMatch(/\.messageText\{[^}]*paint-order:stroke fill/);
    expect(css).toMatch(/\.messageText\{[^}]*stroke:var\(--diagram-surface\)/);
    expect(css).toMatch(
      /\.mermaid-lightbox-inner\{--diagram-surface:var\(--mermaid-lightbox-bg\)\}/,
    );
  });

  // Captions, subgraph titles and the lightbox read their colours from the
  // palette variables astro-mermaid-kit writes into the page's stylesheet, so every
  // page needs both themes' variables.
  it.each(builtPages())('ships the palette variables for both themes on %s', (page) => {
    const css = [
      ...readBuilt(page).matchAll(/<link rel="stylesheet" href="[^"]*?\/(_astro\/[^"]+\.css)"/g),
    ]
      .map(([, file]) => fs.readFileSync(path.join(dist, file), 'utf8'))
      .join('\n');
    expect(css).toMatch(/:root\{[^}]*--mermaid-accent:#[0-9a-f]{6}[;}]/);
    expect(css).toMatch(
      /html\[data-theme=["']?dark["']?\]\{[^}]*--mermaid-accent:#[0-9a-f]{6}[;}]/,
    );
  });

  it('uses the palette variables for captions, subgraph titles and the lightbox', () => {
    const css = builtCss();
    expect(css).toMatch(/\.mermaid-caption\{[^}]*color:var\(--mermaid-line\)/);
    expect(css).toMatch(/\.cluster-label>text\)\{[^}]*fill:var\(--mermaid-cluster-title\)/);
    expect(css).toMatch(/--mermaid-lightbox-bg:var\(--mermaid-page\)/);
  });
});

// Shiki's Mermaid grammar has no rule for some diagram types, such as `timeline`
// and `kanban`, and leaves their source one color. astro-mermaid-kit's grammar adds them.
describe('every built diagram source', () => {
  const sources = builtPages().flatMap((page) =>
    [...readBuilt(page).matchAll(/<div class="mermaid-source" hidden(?:="")?>(.*?)<\/pre>/gs)].map(
      ([, block], index) => [`${page} #${index + 1}`, block],
    ),
  );

  it('is found on the site', () => {
    expect(sources.length).toBeGreaterThan(15);
  });

  it.each(sources)('has more than one color: %s', (_name, block) => {
    const code = block.slice(block.indexOf('<code'));
    const colors = new Set([...code.matchAll(/<span style="([^"]*)"/g)].map(([, style]) => style));
    expect(colors.size).toBeGreaterThan(1);
  });
});
