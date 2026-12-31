import { markdownToHtml } from 'satteri';
import { describe, expect, it } from 'vitest';
import { satteriExternalLinksPlugin } from './external-links';

async function render(source: string): Promise<string> {
  const { html } = await markdownToHtml(source, {
    hastPlugins: [satteriExternalLinksPlugin({ site: 'https://site.example' })],
  });
  return html;
}

describe('external links plugin', () => {
  it('opens an external link in a new tab without a referrer', async () => {
    const html = await render('[a](https://example.com)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noreferrer noopener"');
  });

  it('treats a protocol-relative link as external', async () => {
    expect(await render('[a](//example.com/a)')).toContain('target="_blank"');
  });

  it('leaves relative, hash and mailto links alone', async () => {
    const html = await render('[b](/about/) [c](#x) [d](mailto:me@example.com)');
    expect(html).not.toContain('target=');
    expect(html).not.toContain('rel=');
  });

  it("leaves full addresses on the site's own host alone", async () => {
    const html = await render('[a](https://site.example/about/) [b](//site.example/about/)');
    expect(html).not.toContain('target=');
    expect(html).not.toContain('rel=');
  });
});
