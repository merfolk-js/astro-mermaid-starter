import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';
import { THEME_SELECTORS, parseTokens } from '../lib/theme-tokens';

const css = readFileSync(resolve('src/styles/global.css'), 'utf8');

const themes = [
  ['light', parseTokens(css, THEME_SELECTORS.light)],
  ['dark', parseTokens(css, THEME_SELECTORS.dark)],
] as const;

// What is drawn as text, and so needs 4.5:1 on the page and on a surface (WCAG AA).
const TEXT = [
  '--theme-heading',
  '--theme-body',
  '--theme-muted',
  '--theme-accent',
  '--theme-accent-strong',
  '--callout-note',
  '--callout-tip',
  '--callout-important',
  '--callout-warning',
  '--callout-caution',
];

describe('theme colours', () => {
  it.each(themes)('%s theme defines every colour', (_name, theme) => {
    for (const name of [...TEXT, '--theme-page', '--theme-surface', '--theme-rule']) {
      expect(theme[name], name).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it.each(themes)('%s theme keeps text at 4.5:1 on the page and on a surface', (_name, theme) => {
    for (const name of TEXT) {
      for (const background of ['--theme-page', '--theme-surface']) {
        expect(
          contrastRatio(theme[name]!, theme[background]!),
          `${name} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(themes)('%s theme keeps a filled button readable', (_name, theme) => {
    for (const fill of ['--theme-accent', '--theme-accent-strong']) {
      expect(contrastRatio(theme['--theme-on-accent']!, theme[fill]!), fill).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  // The theme toggle's icon under the mouse: a moon in the accent colour on the light page, and an
  // amber sun on the dark one.
  it('draws the theme toggle at 3:1 or more on the page', () => {
    const [[, light], [, dark]] = themes;
    expect(contrastRatio(light['--theme-accent']!, light['--theme-page']!)).toBeGreaterThan(3);
    expect(contrastRatio(dark['--logo-amber']!, dark['--theme-page']!)).toBeGreaterThan(3);
  });

  it("matches the dark page to the diagram palette's, so pie gaps and label boxes blend in", () => {
    const config = readFileSync(resolve('astro.config.ts'), 'utf8');
    expect(config).toContain(`dark: { page: '${themes[1][1]['--theme-page']}' }`);
  });
});
