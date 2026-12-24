import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import {
  CODE_THEMES,
  type CodePalette,
  DARK_CODE,
  LIGHT_CODE,
  codeHeading,
  fenceTitle,
} from './code-theme';

const palettes = [
  ['light', LIGHT_CODE],
  ['dark', DARK_CODE],
] as const;

/** Each value of --theme-surface in global.css: the light theme's, then the dark theme's. */
const surfaces = [
  ...readFileSync(resolve('src/styles/global.css'), 'utf8').matchAll(
    /--theme-surface: (#[0-9a-f]{6});/g,
  ),
].map(([, value]) => value);

describe('code themes', () => {
  it.each(palettes)('%s gives every text colour at least 4.5:1 contrast', (_type, palette) => {
    for (const [role, color] of Object.entries(palette) as [keyof CodePalette, string][]) {
      expect(color, role).toMatch(/^#[0-9a-f]{6}$/);
      if (role === 'background') continue;
      expect(contrastRatio(color, palette.background), role).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(palettes)("%s sets a block on the theme's surface colour", (type, palette) => {
    expect(surfaces).toHaveLength(2);
    expect(palette.background).toBe(surfaces[type === 'light' ? 0 : 1]);
  });

  it('has one theme of each kind, with the palette as its colours', () => {
    expect(CODE_THEMES.light.type).toBe('light');
    expect(CODE_THEMES.dark.type).toBe('dark');
    expect(CODE_THEMES.light.colors?.['editor.background']).toBe(LIGHT_CODE.background);
    expect(CODE_THEMES.dark.colors?.['editor.foreground']).toBe(DARK_CODE.text);
  });
});

describe('fenceTitle', () => {
  it('reads a title in double or single quotes', () => {
    expect(fenceTitle('title="astro.config.ts"')).toBe('astro.config.ts');
    expect(fenceTitle("wrap title='src/a b.ts'")).toBe('src/a b.ts');
  });

  it('finds nothing without one', () => {
    expect(fenceTitle(undefined)).toBeUndefined();
    expect(fenceTitle('caption="how it works"')).toBeUndefined();
    expect(fenceTitle('subtitle="no"')).toBeUndefined();
    expect(fenceTitle('title=""')).toBeUndefined();
  });
});

describe('codeHeading', () => {
  it('names the language', () => {
    expect(codeHeading('ts', undefined)).toEqual({ language: 'TypeScript' });
    expect(codeHeading('bash', undefined)).toEqual({ language: 'Shell' });
  });

  it('shows a language it has no name for as written', () => {
    expect(codeHeading('rust', undefined)).toEqual({ language: 'rust' });
  });

  it('adds the title', () => {
    expect(codeHeading('ts', 'title="a.ts"')).toEqual({ title: 'a.ts', language: 'TypeScript' });
  });

  it('gives a block with no language a header only for a title', () => {
    expect(codeHeading('plaintext', undefined)).toEqual({});
    expect(codeHeading('text', 'title="dist/"')).toEqual({ title: 'dist/' });
  });
});
