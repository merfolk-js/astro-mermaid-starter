import { describe, expect, it } from 'vitest';
import { builtPages, count, readBuilt } from './helpers.mjs';

/** The inner HTML of each `<nav aria-label="…">` with that label. */
function navs(html, label) {
  return [
    ...html.matchAll(new RegExp(`<nav [^>]*aria-label="${label}"[^>]*>(.*?)</nav>`, 'gs')),
  ].map(([, inner]) => inner);
}

const docPages = builtPages().filter((page) => /^docs\/[^/]+\/index\.html$/.test(page));
const tocPages = [...docPages, 'about/index.html'];

describe('site nav', () => {
  it('is on every page', () => {
    for (const page of builtPages()) {
      expect(navs(readBuilt(page), 'Site'), page).toHaveLength(1);
    }
  });

  it('links Home, then every doc in order', () => {
    const [nav] = navs(readBuilt('index.html'), 'Site');
    const labels = [...nav.matchAll(/<a href="\/[^>]*>\s*([^<]*?)\s*<\/a>/g)].map(
      ([, label]) => label,
    );
    expect(labels).toEqual(['Home', 'Getting started', 'Diagram gallery', 'MDX components']);
  });

  it('ends with a GitHub link that opens in a new tab', () => {
    const [nav] = navs(readBuilt('index.html'), 'Site');
    expect(nav).toMatch(
      /<a href="https:\/\/github\.com\/merfolk-js\/astro-mermaid-starter" target="_blank" rel="noopener noreferrer"[^>]*>.*<span[^>]*>GitHub<\/span>\s*<\/a>\s*<\/li>\s*<\/ul>\s*$/s,
    );
  });

  it.each([
    ['index.html', 'Home'],
    ['docs/getting-started/index.html', 'Getting started'],
    ['docs/diagram-gallery/index.html', 'Diagram gallery'],
  ])('marks %s as the current page', (page, label) => {
    const [nav] = navs(readBuilt(page), 'Site');
    expect(nav).toMatch(new RegExp(`aria-current="page"[^>]*>\\s*${label}\\s*<`));
    expect(count(nav, /aria-current=/g)).toBe(1);
  });

  it('has an icon menu button named "Menu" for assistive tech', () => {
    const button = readBuilt('index.html').match(
      /<button type="button" aria-controls="site-nav"[^>]*>(.*?)<\/button>/s,
    )?.[1];
    expect(button).toBeDefined();
    expect(button).toMatch(/<span class="sr-only">Menu<\/span>/);
    expect(count(button, /<svg aria-hidden="true"/g)).toBe(2);
  });

  it('has a skip link to <main>', () => {
    const html = readBuilt('index.html');
    expect(html).toContain('href="#main"');
    expect(html).toMatch(/<main id="main"/);
  });
});

describe('"On this page" nav', () => {
  it('covers every doc page', () => {
    expect(docPages.length).toBeGreaterThanOrEqual(3);
  });

  it.each(tocPages)('%s has it as a sidebar and a bar that drops down', (page) => {
    const html = readBuilt(page);
    expect(navs(html, 'On this page')).toHaveLength(2);
    expect(html).toMatch(
      /<details data-toc-bar[^>]*>\s*<summary[^>]*>.*?On this page.*?<\/summary>/s,
    );
    expect(html).toMatch(/<aside class="hidden lg:block">/);
  });

  it.each(tocPages)('%s links only to headings that exist', (page) => {
    const html = readBuilt(page);
    const ids = new Set([...html.matchAll(/<h[23][^>]* id="([^"]+)"/g)].map(([, id]) => id));
    const [toc] = navs(html, 'On this page');
    const targets = [...toc.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
    expect(targets.length).toBeGreaterThan(0);
    expect(targets).toEqual([...ids]);
  });

  it('lists all 14 sections of the diagram gallery', () => {
    const [toc] = navs(readBuilt('docs/diagram-gallery/index.html'), 'On this page');
    expect(count(toc, /href="#/g)).toBe(14);
  });
});

describe('footer', () => {
  const footer = readBuilt('index.html').match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';

  it('credits Astro, Mermaid, mermaid-lint, astro-mermaid-kit and mermaid-lightbox', () => {
    expect(footer).toMatch(
      /Built with <a [^>]*>Astro<\/a>,\s+<a [^>]*>Mermaid<\/a>,\s+<a [^>]*>mermaid-lint<\/a>,\s+<a [^>]*>astro-mermaid-kit<\/a> and\s+<a [^>]*>mermaid-lightbox<\/a>\./,
    );
    expect(footer).toContain('href="https://mermaidlint.com"');
    expect(footer).toContain('href="https://merfolk-astro.jasonworden.com"');
    expect(footer).toContain('href="https://merfolk-mermaid-lightbox.jasonworden.com"');
  });

  it('marks About as the current page only on the About page', () => {
    expect(footer).not.toMatch(/aria-current/);
    const aboutFooter = readBuilt('about/index.html').match(/<footer\b.*?<\/footer>/s)?.[0] ?? '';
    expect(aboutFooter).toMatch(/<a [^>]*href="\/about\/"[^>]*aria-current="page"[^>]*>About<\/a>/);
  });

  it('links About and the source repository', () => {
    expect(footer).toMatch(/<a [^>]*href="\/about\/"[^>]*>About<\/a>/);
    expect(footer).toMatch(
      /<a [^>]*href="https:\/\/github\.com\/merfolk-js\/astro-mermaid-starter"[^>]*target="_blank"[^>]*>\s*GitHub Source\s*<\/a>/,
    );
  });
});
