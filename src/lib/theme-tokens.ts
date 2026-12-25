// The theme's colours, read from the stylesheet that defines them (src/styles/global.css), so the
// page that shows them and the test that checks their contrast can't drift from the real values.

/** The selector of each theme's block of colours in global.css. */
export const THEME_SELECTORS = { light: ':root', dark: "html[data-theme='dark']" } as const;

/** The hex colours a rule declares as custom properties, by name. */
export function parseTokens(css: string, selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`No "${selector}" rule in the stylesheet.`);
  const block = css.slice(start, css.indexOf('\n}', start));
  const tokens: Record<string, string> = {};
  for (const [, name = '', value = ''] of block.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)) {
    tokens[name] = value;
  }
  return tokens;
}

export interface TokenInfo {
  /** The custom property, such as `--theme-accent`. */
  name: string;
  /** The Tailwind utility that uses it, if it has one. */
  utility?: string;
  /** What it paints. */
  use: string;
}

/** The colours the Colours and type page shows, in groups. */
export const TOKEN_GROUPS = {
  theme: [
    { name: '--theme-page', utility: 'bg-page', use: 'The page' },
    { name: '--theme-surface', utility: 'bg-surface', use: 'Code blocks, table headings, cards' },
    { name: '--theme-heading', utility: 'text-heading', use: 'Headings and bold text' },
    { name: '--theme-body', utility: 'text-body', use: 'Body text' },
    { name: '--theme-muted', utility: 'text-muted', use: 'Descriptions, captions, the footer' },
    { name: '--theme-rule', utility: 'border-rule', use: 'Hairlines and borders' },
    { name: '--theme-accent', utility: 'text-accent', use: 'Links, focus rings, the main button' },
    {
      name: '--theme-accent-strong',
      utility: 'bg-accent-strong',
      use: 'A link or button under the pointer',
    },
    { name: '--theme-on-accent', utility: 'text-on-accent', use: 'Text on a filled button' },
  ],
  callout: [
    { name: '--callout-note', use: 'Note' },
    { name: '--callout-tip', use: "Tip, and a diff's added lines" },
    { name: '--callout-important', use: 'Important' },
    { name: '--callout-warning', use: 'Warning' },
    { name: '--callout-caution', use: "Caution, and a diff's removed lines" },
  ],
  logo: [
    { name: '--logo-pink', use: 'The logo, home page icons, example cards' },
    { name: '--logo-green', use: 'The logo, home page icons, example cards' },
    {
      name: '--logo-amber',
      use: "The logo, home page icons, example cards, the dark theme toggle's sun under the mouse",
    },
  ],
} satisfies Record<string, TokenInfo[]>;
