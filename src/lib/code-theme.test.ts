import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { CODE_THEMES, type CodePalette, DARK_CODE, LIGHT_CODE, TEXT_MARKERS } from './code-theme';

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

  it('has a dark theme, then a light one, with the palette as its colours', () => {
    const [dark, light] = CODE_THEMES;
    expect(dark?.type).toBe('dark');
    expect(light?.type).toBe('light');
    expect(light?.colors?.['editor.background']).toBe(LIGHT_CODE.background);
    expect(dark?.colors?.['editor.foreground']).toBe(DARK_CODE.text);
  });

  it('gives each line marker a dark and a light colour, as hex', () => {
    for (const [name, colours] of Object.entries(TEXT_MARKERS)) {
      expect(colours, name).toHaveLength(2);
      for (const colour of colours) expect(colour, name).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
    }
  });
});
