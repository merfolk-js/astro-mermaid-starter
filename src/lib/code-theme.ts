import type { ShikiTransformer, ThemeRegistration } from 'shiki';

// The site's code colours: a light and a dark theme in VS Code's format, which astro.config.ts
// passes to Shiki. A colour means the same in both: pink for keywords, blue for keys and tags, teal
// for functions and commands, amber for strings and violet for numbers and constants. They are the
// logo's hues, and the callouts' (src/styles/global.css). src/lib/code-theme.test.ts holds every
// one to 4.5:1 on its background. "Code blocks" in docs/customizing.md says how to change them.

export interface CodePalette {
  /** The block's background: the theme's --theme-surface in global.css. */
  background: string;
  text: string;
  punctuation: string;
  comment: string;
  keyword: string;
  key: string;
  function: string;
  string: string;
  number: string;
  /** A diff's added and removed lines. */
  inserted: string;
  deleted: string;
}

export const LIGHT_CODE: CodePalette = {
  background: '#f3f6f8',
  text: '#1f2937',
  punctuation: '#55606e',
  comment: '#5b6676',
  keyword: '#b8245f',
  key: '#1d5fa8',
  function: '#0b7568',
  string: '#8a5200',
  number: '#6d3fb5',
  inserted: '#00705d',
  deleted: '#b3204f',
};

export const DARK_CODE: CodePalette = {
  background: '#182238',
  text: '#e6ebf5',
  punctuation: '#a3adc2',
  comment: '#93a0b8',
  keyword: '#f590b8',
  key: '#8dbdff',
  function: '#5fd4b3',
  string: '#f2c56b',
  number: '#c9a4ff',
  inserted: '#5fdcc0',
  deleted: '#ff8fb0',
};

function codeTheme(type: 'light' | 'dark', c: CodePalette): ThemeRegistration {
  // A longer scope wins over a shorter one; between equals, the later rule does.
  const rule = (scope: string[], foreground: string) => ({ scope, settings: { foreground } });
  return {
    name: `starter-${type}`,
    type,
    colors: {
      'editor.background': c.background,
      'editor.foreground': c.text,
    },
    tokenColors: [
      rule(['comment', 'punctuation.definition.comment'], c.comment),
      rule(['punctuation', 'meta.brace', 'keyword.operator'], c.punctuation),
      rule(
        ['string', 'punctuation.definition.string', 'markup.inline.raw', 'support.constant'],
        c.string,
      ),
      // A command's arguments have no quotes and would all be amber. YAML's plain values stay so.
      rule(['string.unquoted', 'meta.object-literal.key'], c.text),
      rule(['string.unquoted.plain.out.yaml', 'string.unquoted.plain.in.yaml'], c.string),
      rule(['keyword', 'storage', 'punctuation.definition.keyword', 'markup.heading'], c.keyword),
      rule(
        ['entity.name.tag', 'support.type.property-name', 'punctuation.support.type.property-name'],
        c.key,
      ),
      rule(
        [
          'entity.name.function',
          'support.function',
          'entity.name.type',
          'support.class',
          'entity.other.attribute-name',
          'punctuation.definition.entity',
          'markup.underline.link',
        ],
        c.function,
      ),
      rule(['constant', 'variable.language', 'keyword.other.unit'], c.number),
      rule(['meta.object-literal.key punctuation'], c.punctuation),
      rule(['markup.inserted', 'punctuation.definition.inserted'], c.inserted),
      rule(['markup.deleted', 'punctuation.definition.deleted'], c.deleted),
    ],
  };
}

/** The Shiki themes, for `markdown.shikiConfig.themes`. */
export const CODE_THEMES = {
  light: codeTheme('light', LIGHT_CODE),
  dark: codeTheme('dark', DARK_CODE),
};

/**
 * Marks the added and removed lines of a `diff` code block with a class, so
 * src/styles/components/code.css can tint the whole line. The `+` and `-` still say which is which
 * without colour.
 */
export function diffLines(): ShikiTransformer {
  return {
    name: 'diff-lines',
    line(node, line) {
      if (this.options.lang !== 'diff') return;
      const sign = this.source.split('\n')[line - 1]?.[0];
      if (sign === '+') this.addClassToHast(node, 'diff-add');
      if (sign === '-') this.addClassToHast(node, 'diff-remove');
    },
  };
}
