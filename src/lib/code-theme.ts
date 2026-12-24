import type { Element } from 'hast';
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

/** What a block's header calls its language. A language not listed is shown as written. */
const LANGUAGE_NAMES: Record<string, string> = {
  astro: 'Astro',
  bash: 'Shell',
  css: 'CSS',
  diff: 'Diff',
  html: 'HTML',
  js: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  markdown: 'Markdown',
  md: 'Markdown',
  mdx: 'MDX',
  mermaid: 'Mermaid',
  sh: 'Shell',
  shell: 'Shell',
  toml: 'TOML',
  ts: 'TypeScript',
  tsx: 'TSX',
  yaml: 'YAML',
  yml: 'YAML',
  zsh: 'Shell',
};

/** Languages that mean "no language": a block in one gets a header only for a title. */
const PLAIN = new Set(['', 'plaintext', 'text', 'txt', 'plain']);

/** The `title="..."` of a fence, such as ```` ```ts title="astro.config.ts" ````. */
export function fenceTitle(meta: string | undefined): string | undefined {
  return /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')/
    .exec(meta ?? '')
    ?.slice(1)
    .find(Boolean);
}

/** What a block's header says: its title, its language, both or neither. */
export function codeHeading(
  lang: string,
  meta: string | undefined,
): { title?: string; language?: string } {
  const title = fenceTitle(meta);
  const language = PLAIN.has(lang) ? undefined : (LANGUAGE_NAMES[lang] ?? lang);
  return { ...(title && { title }), ...(language && { language }) };
}

const span = (className: string, text: string, properties = {}): Element => ({
  type: 'element',
  tagName: 'span',
  properties: { className: [className], ...properties },
  children: [{ type: 'text', value: text }],
});

/**
 * Gives a block a header that names its file, its language or both, so a reader can tell a block
 * of Markdown source from the thing it produces. The block becomes a `<figure>`, and the header
 * its caption. A diagram's source view (astro-mermaid-kit's, the only `mermaid` code Shiki sees:
 * a `mermaid` fence becomes a diagram) already sits under its own label, so it is left as it is.
 */
export function codeHeader(): ShikiTransformer {
  return {
    name: 'code-header',
    root(root) {
      // Astro passes the fence's meta as the string after the language; Shiki's own callers pass
      // an object that holds it.
      const given: unknown = this.options.meta;
      const meta = typeof given === 'string' ? given : this.options.meta?.__raw;
      const { title, language } = codeHeading(this.options.lang, meta);
      if (!title && (!language || this.options.lang === 'mermaid')) return;
      const pre = root.children[0];
      if (pre?.type !== 'element') return;

      const header: Element = {
        type: 'element',
        tagName: 'figcaption',
        properties: { className: ['code-header'] },
        children: [
          ...(title ? [span('code-title', title)] : []),
          // The language is a label, not something a reader searches for.
          ...(language ? [span('code-language', language, { 'data-pagefind-ignore': '' })] : []),
        ],
      };
      root.children = [
        {
          type: 'element',
          tagName: 'figure',
          properties: { className: ['code-figure'] },
          children: [header, pre],
        },
      ];
    },
  };
}
