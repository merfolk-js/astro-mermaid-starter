import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { builtPages, count, dist, readBuilt } from './helpers.mjs';

// What the theme adds to Markdown, checked in the built example pages.

describe('callouts', () => {
  const html = readBuilt('docs/callouts/index.html');
  const kinds = ['note', 'tip', 'important', 'warning', 'caution'];

  it('turns each `> [!KIND]` quote into a note named for its kind', () => {
    for (const kind of kinds) {
      const title = kind[0].toUpperCase() + kind.slice(1);
      expect(html, kind).toMatch(
        new RegExp(
          `<div class="callout" role="note" data-callout="${kind}" aria-label="${title}"><p class="callout-title" aria-hidden="true">${title}</p><div class="callout-body">`,
        ),
      );
    }
  });

  it('keeps the marker out of the text', () => {
    const starts =
      html.match(/<p class="callout-title"[^>]*>[^<]*<\/p><div class="callout-body"><p>[^<]*/g) ??
      [];
    expect(starts.length).toBeGreaterThanOrEqual(kinds.length);
    for (const start of starts) expect(start).not.toMatch(/\[!/);
  });

  it('keeps lists and code inside a callout', () => {
    expect(html).toMatch(
      /<div class="callout-body"><p>To add a page.*?<ol>.*?<pre class="astro-code/s,
    );
  });

  it('leaves an ordinary quote a quote', () => {
    expect(html).toMatch(/<blockquote>\s*<p>A quote is for someone else/);
  });
});

describe('tables', () => {
  const html = readBuilt('docs/markdown/index.html');

  it('wraps each one in a box that scrolls and takes focus', () => {
    expect(count(html, /<table>/g)).toBe(2);
    expect(
      count(
        html,
        /<div class="table-scroll" role="group" aria-label="Table" tabindex="0"><table>/g,
      ),
    ).toBe(2);
  });
});

describe('task lists', () => {
  it("name each checkbox after its item's text", () => {
    const html = readBuilt('docs/markdown/index.html');
    expect(html).toMatch(/<input [^>]*aria-label="Pick a title"[^>]*>/);
    expect(count(html, /<input [^>]*type="checkbox"[^>]*>/g)).toBe(3);
    expect(count(html, /<input [^>]*type="checkbox"[^>]*aria-label="[^"]+"[^>]*>/g)).toBe(3);
  });
});

describe('code blocks', () => {
  const html = readBuilt('docs/code-blocks/index.html');

  it("are highlighted in the site's own light and dark themes", () => {
    const blocks = html.match(/<pre class="astro-code[^>]*>/g) ?? [];
    expect(blocks.length).toBeGreaterThan(5);
    for (const block of blocks) {
      expect(block).toContain('astro-code-themes starter-light starter-dark');
      expect(block).toMatch(/background-color:#f3f6f8;--shiki-dark-bg:#182238/i);
    }
  });

  it('marks the added and removed lines of a diff', () => {
    const diff = html.match(/<pre class="astro-code[^>]*data-language="diff".*?<\/pre>/s)?.[0];
    expect(diff).toBeDefined();
    expect(count(diff, /<span class="line diff-add">/g)).toBe(2);
    expect(count(diff, /<span class="line diff-remove">/g)).toBe(1);
    // The line that did not change has no mark.
    expect(count(diff, /<span class="line">/g)).toBe(1);
  });

  it('gives a block a header that names its language', () => {
    expect(html).toMatch(
      /<figure class="code-figure"><figcaption class="code-header"><span class="code-language" data-pagefind-ignore(="")?>JSON<\/span><\/figcaption><pre class="astro-code/,
    );
  });

  it("puts a fence's title in the header, before the language", () => {
    expect(html).toMatch(
      /<figcaption class="code-header"><span class="code-title">src\/lib\/nav\.ts<\/span><span class="code-language"[^>]*>TypeScript<\/span><\/figcaption>/,
    );
  });

  it('gives a block with no language no header', () => {
    expect(html).toMatch(/<pre class="astro-code[^>]*data-language="plaintext"/);
    expect(html).not.toMatch(/<\/figcaption><pre class="astro-code[^>]*data-language="plaintext"/);
  });

  it("leaves a diagram's source view without one", () => {
    const gallery = readBuilt('docs/diagram-gallery/index.html');
    expect(gallery).toContain('data-language="mermaid"');
    expect(gallery).not.toContain('code-figure');
  });

  it('leaves the lines of other languages unmarked', () => {
    const others = html.replace(/<pre class="astro-code[^>]*data-language="diff".*?<\/pre>/s, '');
    expect(others).not.toMatch(/diff-(add|remove)/);
  });
});

describe('search', () => {
  it('has a button and a dialog on every page', () => {
    for (const page of builtPages()) {
      const html = readBuilt(page);
      expect(count(html, /<button [^>]*id="search-open"/g), page).toBe(1);
      expect(count(html, /<dialog [^>]*id="search-dialog"/g), page).toBe(1);
    }
  });

  it('indexes every page but the 404 page, by its article', () => {
    for (const page of builtPages()) {
      const indexed = /<article [^>]*data-pagefind-body/.test(readBuilt(page));
      expect(indexed, page).toBe(page !== '404.html');
    }
  });

  it('gives each indexed page its description, for a result to quote', () => {
    const html = readBuilt('docs/callouts/index.html');
    expect(html).toMatch(
      /data-pagefind-meta="description\[data-description\]" data-description="Five kinds of callout/,
    );
  });

  it('builds the index after the site', () => {
    expect(fs.existsSync(path.join(dist, 'pagefind', 'pagefind.js'))).toBe(true);
    expect(fs.existsSync(path.join(dist, 'pagefind', 'pagefind-entry.json'))).toBe(true);
  });
});
