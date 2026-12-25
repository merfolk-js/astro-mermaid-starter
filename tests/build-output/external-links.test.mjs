import { describe, expect, it } from 'vitest';
import { builtPages, readBuilt } from './helpers.mjs';

const links = builtPages().flatMap((page) =>
  (readBuilt(page).match(/<a\s[^>]*>/g) ?? []).map((anchor) => ({
    page,
    anchor,
    href: anchor.match(/\shref=["']?([^"'\s>]+)/)?.[1] ?? '',
  })),
);

const isExternal = ({ href }) => /^(https?:)?\/\//i.test(href);
const describeLink = ({ page, anchor }) => `${page}: ${anchor}`;
// Attribute order differs between the Markdown plugin and the Astro component.
const opensInNewTab = ({ anchor }) =>
  /\starget="_blank"/.test(anchor) && /\srel="[^"]*\bnoopener\b/.test(anchor);

describe('external links', () => {
  it('open in a new tab, with noopener, on every page', () => {
    const external = links.filter(isExternal);
    expect(external.length).toBeGreaterThan(0);
    expect(external.filter((link) => !opensInNewTab(link)).map(describeLink)).toEqual([]);
  });

  it('are left alone for links within the site, which stay in the same tab', () => {
    const internal = links.filter((link) => !isExternal(link));
    expect(internal.length).toBeGreaterThan(0);
    // `rel="prev"` and `rel="next"` are how a list's pages name each other.
    expect(
      internal
        .filter(({ anchor }) => /\s(target=|rel=(?!"(prev|next)"))/.test(anchor))
        .map(describeLink),
    ).toEqual([]);
  });
});
