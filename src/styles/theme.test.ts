import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';

const css = readFileSync(resolve('src/styles/global.css'), 'utf8');

/** The custom properties a rule declares, by name. */
function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  expect(start, selector).toBeGreaterThanOrEqual(0);
  const block = css.slice(start, css.indexOf('\n}', start));
  const theme: Record<string, string> = {};
  for (const [, name = '', value = ''] of block.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)) {
    theme[name] = value;
  }
  return theme;
}

const themes = [
  ['light', tokens(':root')],
  ['dark', tokens("html[data-theme='dark']")],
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

  it("matches the dark page to the diagram palette's, so pie gaps and label boxes blend in", () => {
    const config = readFileSync(resolve('astro.config.ts'), 'utf8');
    expect(config).toContain(`dark: { page: '${themes[1][1]['--theme-page']}' }`);
  });
});
