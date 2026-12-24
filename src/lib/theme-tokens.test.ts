import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_SELECTORS, TOKEN_GROUPS, parseTokens } from './theme-tokens';

const css = readFileSync(resolve('src/styles/global.css'), 'utf8');

describe('parseTokens', () => {
  it("reads a rule's hex custom properties", () => {
    const sample =
      ':root {\n  color-scheme: light;\n  --a: #ffffff;\n  /* note */\n  --b-c: #0b7568;\n}\n';
    expect(parseTokens(sample, ':root')).toEqual({ '--a': '#ffffff', '--b-c': '#0b7568' });
  });

  it('stops at the end of the rule', () => {
    const sample = ':root {\n  --a: #ffffff;\n}\n.x {\n  --b: #000000;\n}\n';
    expect(parseTokens(sample, ':root')).toEqual({ '--a': '#ffffff' });
  });

  it('fails on a rule the stylesheet does not have', () => {
    expect(() => parseTokens(':root {\n}\n', '.missing')).toThrow(/No "\.missing" rule/);
  });
});

describe('the colours the Colours and type page shows', () => {
  const shown = Object.values(TOKEN_GROUPS)
    .flat()
    .map(({ name }) => name);

  it.each(Object.entries(THEME_SELECTORS))('each have a %s value', (_theme, selector) => {
    const tokens = parseTokens(css, selector);
    for (const name of shown) expect(tokens[name], name).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('are every colour the stylesheet defines, so a new one is not left off the page', () => {
    expect(shown.toSorted()).toEqual(
      Object.keys(parseTokens(css, THEME_SELECTORS.light)).toSorted(),
    );
  });
});
