import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { builtPages, builtStylesheets, count, dist, readBuilt } from './helpers.mjs';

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
      /<div class="callout-body"><p>To add a page.*?<ol>.*?<div class="expressive-code">/s,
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
  const blocks = html.match(/<div class="expressive-code">.*?<\/figure><\/div>/gs) ?? [];
  const blockIn = (language) =>
    blocks.find((block) => block.includes(`<pre data-language="${language}">`));

  it('are drawn by Expressive Code', () => {
    expect(blocks.length).toBeGreaterThan(8);
    expect(html).not.toContain('astro-code');
  });

  it('have room above and below, so two in a row do not touch', () => {
    expect(builtStylesheets(html)).toMatch(
      /:where\(\.prose\) \.expressive-code\{margin-block:1\.75em\}/,
    );
  });

  it("put a fence's title in a tab", () => {
    expect(html).toMatch(
      /<figure class="frame has-title"><figcaption class="header"><span class="title">src\/lib\/nav\.ts<\/span><\/figcaption><pre data-language="ts">/,
    );
  });

  it('draw a shell block as a terminal window', () => {
    expect(blockIn('bash')).toMatch(/<figure class="frame (?:has-title )?is-terminal">/);
  });

  it('mark the added and removed lines of a diff', () => {
    const diff = blockIn('diff');
    expect(diff).toBeDefined();
    expect(count(diff, /<div class="ec-line highlight ins">/g)).toBe(2);
    expect(count(diff, /<div class="ec-line highlight del">/g)).toBe(1);
    // The line that did not change has no mark.
    expect(count(diff, /<div class="ec-line">/g)).toBe(1);
  });

  it('mark the lines a fence names', () => {
    expect(count(html, /<div class="ec-line highlight mark">/g)).toBe(1);
  });

  it('leave a block with no language plain', () => {
    expect(blockIn('plaintext')).toBeDefined();
    expect(blockIn('plaintext')).toMatch(/<figure class="frame">/);
  });
});

describe('colours and type', () => {
  const html = readBuilt('docs/colours-and-type/index.html');

  it("shows each theme colour with the stylesheet's light and dark values", () => {
    expect(html).toMatch(
      /<span class="swatch"[^>]*style="background-color: var\(--theme-accent\)"[^>]*><\/span>\s*<code[^>]*>--theme-accent<\/code>.*?<code[^>]*>text-accent<\/code>.*?<code[^>]*>#0b7568<\/code>.*?<code[^>]*>#5fd4b3<\/code>/s,
    );
    // Nine theme colours, five callout colours and the logo's three.
    expect(count(html, /<span class="swatch"/g)).toBe(17);
  });
});

describe('theme toggle', () => {
  it('has masks with ids no other drawing on the page uses', () => {
    for (const page of builtPages()) {
      const html = readBuilt(page);
      const ids = [...html.matchAll(/<mask id="([^"]+)"/g)].map(([, id]) => id);
      expect(ids.length, page).toBeGreaterThanOrEqual(2);
      for (const id of ids) {
        expect(html.split(`id="${id}"`).length - 1, `${id} on ${page}`).toBe(1);
        expect(html, page).toContain(`mask="url(#${id})"`);
      }
    }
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

  it('indexes every page but the 404 page and repeated lists, by its article', () => {
    for (const page of builtPages()) {
      const indexed = /<article [^>]*data-pagefind-body/.test(readBuilt(page));
      // A tag's page, or a later page of the blog's list, only repeats posts.
      const repeats = /^blog\/(\d+|tags\/[^/]+(\/\d+)?)\/index\.html$/.test(page);
      expect(indexed, page).toBe(page !== '404.html' && !repeats);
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
