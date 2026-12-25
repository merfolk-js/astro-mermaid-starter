import { describe, expect, it, vi } from 'vitest';
import { coverHtml, feedHtml } from './feed-html';

// The kit's feed helper needs the state its integration writes during a build.
vi.mock('@merfolk-js/astro-mermaid-kit/feed', () => ({
  feedFigure: (_figure: unknown, { url, mode }: { url: string; mode: string }) =>
    Promise.resolve([
      {
        type: 'element',
        tagName: 'p',
        properties: {},
        children: [
          {
            type: 'element',
            tagName: 'a',
            properties: { href: url },
            children: [{ type: 'text', value: `A flowchart (${mode})` }],
          },
        ],
      },
    ]),
}));

const URL_ = 'https://example.com/blog/a-post/';
const clean = (html: string) => feedHtml(html, URL_);

describe('feedHtml', () => {
  it('removes scripts, styles, stylesheets, buttons, comments and hidden elements', async () => {
    const html = await clean(
      '<p>Text</p><script>go()</script><style>p{}</style><link rel="stylesheet" href="/a.css">' +
        '<button type="button">Copy</button><!-- note --><div hidden><p>Source</p></div>',
    );
    expect(html).toBe('<p>Text</p>');
  });

  it("drops classes, styles and data attributes, but keeps a code block's language", async () => {
    const html = await clean(
      '<p class="a" style="color:red" data-x="1">A <code class="language-js b">x</code></p>',
    );
    expect(html).toBe('<p>A <code class="language-js">x</code></p>');
  });

  const line = (code: string, extra = '') =>
    `<div class="ec-line ${extra}"><div class="gutter"><div class="ln">1</div></div>` +
    `<div class="code">${code}</div></div>`;
  const block = (title: string, lines: string) =>
    '<div class="expressive-code"><link rel="stylesheet" href="/_astro/ec.css">' +
    '<script type="module" src="/_astro/ec.js"></script><figure class="frame has-title">' +
    `<figcaption class="header"><span class="title">${title}</span></figcaption>` +
    `<pre data-language="js"><code>${lines}</code></pre>` +
    '<div class="copy"><button data-code="x"><div></div></button></div></figure></div>';

  it('reduces an Expressive Code block to its title and plain code', async () => {
    const lines = [
      line('<span style="--0:#fff">const</span><span> a = "&lt;b>";</span>', 'highlight mark'),
      line('\n'),
      line('<span class="indent"><span>  </span></span><span>a();</span>', 'highlight mark'),
    ].join('');
    expect(await clean(block('src/a.js', lines))).toBe(
      '<p><strong>src/a.js</strong></p>' +
        '<pre><code class="language-js">const a = "&#x3C;b>";\n\n  a();</code></pre>',
    );
  });

  it('gives a block without a title only its code', async () => {
    expect(await clean(block('', line('<span>a</span>')))).toBe(
      '<pre><code class="language-js">a</code></pre>',
    );
  });

  it('marks the added and removed lines of a diff with + and -, and lines up the rest', async () => {
    const lines = [
      line('<span>old();</span>', 'highlight del'),
      line('<span>new();</span>', 'highlight ins'),
      line('<span>same();</span>'),
      line('\n'),
      line('\n', 'highlight ins'),
    ].join('');
    expect(await clean(block('', lines))).toBe(
      '<pre><code class="language-js">- old();\n+ new();\n  same();\n\n+</code></pre>',
    );
  });

  it('removes event handlers', async () => {
    const html = await clean(
      '<img src="/a.png" alt="" onerror="go()" onload="go()"><p onclick="go()" onmade-up="x">A</p>',
    );
    expect(html).toBe('<img src="https://example.com/a.png" alt=""><p>A</p>');
  });

  it.each(['<a href="http://[">x</a>', '<img srcset="/a.png 1x, http://[ 2x" alt="">'])(
    'names the post when an address is not a URL: %s',
    async (html) => {
      await expect(clean(html)).rejects.toThrow(
        `${URL_} has an address that is not a URL: "http://["`,
      );
    },
  );

  it('makes links and images absolute against the post', async () => {
    const html = await clean(
      '<a href="../other/">1</a><a href="/blog/x/">2</a><a href="#heading">3</a>' +
        '<a href="https://other.example/">4</a><a href="mailto:a@example.com">5</a>' +
        '<img src="/_astro/a.webp" srcset="/_astro/a.webp 1x, /_astro/b.webp 2x" alt="">',
    );
    expect(html).toContain('href="https://example.com/blog/other/"');
    expect(html).toContain('href="https://example.com/blog/x/"');
    expect(html).toContain(`href="${URL_}#heading"`);
    expect(html).toContain('href="https://other.example/"');
    expect(html).toContain('href="mailto:a@example.com"');
    expect(html).toContain('src="https://example.com/_astro/a.webp"');
    expect(html).toContain(
      'srcset="https://example.com/_astro/a.webp 1x, https://example.com/_astro/b.webp 2x"',
    );
  });

  it("turns a diagram into the kit's link to the post, above its caption", async () => {
    const html = await clean(
      '<div class="mermaid-figure"><pre class="mermaid" data-diagram="flowchart LR">flowchart LR' +
        '</pre><button></button></div>\n<p class="mermaid-caption"><span>A to B</span></p>',
    );
    expect(html).toBe(
      `<figure><p><a href="${URL_}">A flowchart (link)</a></p>` +
        '<figcaption><span>A to B</span></figcaption></figure>',
    );
  });

  it('keeps a diagram without a caption as the link alone', async () => {
    const html = await clean('<div class="mermaid-figure"></div><p>Next</p>');
    expect(html).toBe(
      `<figure><p><a href="${URL_}">A flowchart (link)</a></p></figure><p>Next</p>`,
    );
  });

  it('keeps a callout and a table readable', async () => {
    const callout = await clean(
      '<div class="callout" role="note" data-callout="note" aria-label="Note">' +
        '<p class="callout-title" aria-hidden="true">Note</p>' +
        '<div class="callout-body"><p>Read this.</p></div></div>',
    );
    expect(callout).toBe('<div><p>Note</p><div><p>Read this.</p></div></div>');
    const table = await clean(
      '<div class="table-scroll" role="group" aria-label="Table" tabindex="0">' +
        '<table><thead><tr><th>Check</th></tr></thead><tbody><tr><td>Lint</td></tr></tbody>' +
        '</table></div>',
    );
    expect(table).toBe(
      '<div><table><thead><tr><th>Check</th></tr></thead><tbody><tr><td>Lint</td></tr></tbody>' +
        '</table></div>',
    );
  });
});

describe('coverHtml', () => {
  it('is a paragraph with the image, its alt escaped', () => {
    expect(coverHtml('https://example.com/og/blog/a.png', 'A "b" & c')).toBe(
      '<p><img src="https://example.com/og/blog/a.png" alt="A &#x22;b&#x22; &#x26; c"></p>',
    );
  });
});
