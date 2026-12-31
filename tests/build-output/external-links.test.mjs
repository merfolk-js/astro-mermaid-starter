import { describe, expect, it } from 'vitest';
import { siteConfig } from '../../src/site.config.ts';
import { builtPages, readBuilt } from './helpers.mjs';

const attribute = (anchor, name) =>
  anchor
    .match(new RegExp(`\\s${name}=(?:"([^"]*)"|([^"\\s>]+))`))
    ?.slice(1)
    .find(Boolean);

// A copy button holds its code sample's text, which can have an `<a>` of its own.
const withoutSamples = (html) => html.replace(/\sdata-code="[^"]*"/g, '');

const links = builtPages().flatMap((page) =>
  (withoutSamples(readBuilt(page)).match(/<a\s[^>]*>/g) ?? []).map((anchor) => ({
    page,
    anchor,
    href: attribute(anchor, 'href') ?? '',
  })),
);

/** Whether a link leads to another host. A full address on this site's own host doesn't. */
function isExternal({ href }) {
  const url = new URL(href, siteConfig.url);
  return /^https?:$/.test(url.protocol) && url.host !== new URL(siteConfig.url).host;
}

const external = links.filter(isExternal);
const describeLink = ({ page, anchor }) => `${page}: ${anchor}`;

describe('links', () => {
  it('to another site open in a new tab, with noopener, on every page', () => {
    expect(external.length).toBeGreaterThan(0);
    const opensInNewTab = ({ anchor }) =>
      attribute(anchor, 'target') === '_blank' &&
      /\bnoopener\b/.test(attribute(anchor, 'rel') ?? '');
    expect(external.filter((link) => !opensInNewTab(link)).map(describeLink)).toEqual([]);
  });

  // global.css adds the words to the other links; an `aria-label` replaces what it adds.
  it('to another site say so in their label, where they have one', () => {
    const unsaid = external.filter(({ anchor }) => {
      const label = attribute(anchor, 'aria-label');
      return label !== undefined && !label.includes('(opens in a new tab)');
    });
    expect(unsaid.map(describeLink)).toEqual([]);
  });

  it('within the site stay in the same tab', () => {
    const internal = links.filter((link) => !isExternal(link));
    expect(internal.length).toBeGreaterThan(0);
    expect(internal.filter(({ anchor }) => attribute(anchor, 'target')).map(describeLink)).toEqual(
      [],
    );
  });
});
