import { defineEcConfig } from 'astro-expressive-code';
import { mermaidGrammar, mermaidInMarkdown } from '@merfolk-js/astro-mermaid-kit/grammar';
import { CODE_THEMES, TEXT_MARKERS } from './src/lib/code-theme.ts';

const BAR = 'color-mix(in srgb, var(--theme-rule) 35%, var(--theme-surface))';

// Code blocks: https://expressive-code.com/reference/configuration/
// The options are in this file, not in astro.config.ts, because astro-mermaid-kit draws each
// diagram's source view with Expressive Code's `<Code>` component, which reads them from here.
export default defineEcConfig({
  // The site's own dark and light themes, from src/lib/code-theme.ts.
  themes: CODE_THEMES,
  // Follow the site's theme toggle (data-theme on <html>), not the system setting.
  themeCssSelector: (theme) => `[data-theme='${theme.type}']`,
  useDarkModeMediaQuery: false,
  // WCAG AA. The default, 5.5, would shift the themes' colours. Expressive Code still adjusts one
  // that falls below this, such as on a diff's tinted line.
  minSyntaxHighlightingColorContrast: 4.5,
  useThemedScrollbars: false,
  // Shiki's own Mermaid grammar leaves some diagram types plain, such as `timeline`. The kit's
  // adds them, for each diagram's source view, and `mermaidInMarkdown` highlights a `mermaid`
  // fence shown inside a Markdown code block.
  shiki: { langs: [mermaidGrammar, mermaidInMarkdown] },
  styleOverrides: {
    borderRadius: '0.5rem',
    borderColor: 'var(--theme-rule)',
    codeFontSize: '0.875rem',
    codeLineHeight: '1.7',
    codePaddingInline: '1.25rem',
    uiFontFamily: 'var(--font-sans)',
    uiLineHeight: 'inherit',
    // The title bar and terminal bar in the site's own colours (src/styles/global.css), so they
    // follow both themes: a step darker than the block, with a hairline under it.
    frames: {
      frameBoxShadowCssValue: 'none',
      editorTabBarBackground: BAR,
      editorTabBarBorderBottomColor: 'var(--theme-rule)',
      editorActiveTabBackground: 'var(--theme-surface)',
      editorActiveTabForeground: 'var(--theme-heading)',
      editorActiveTabIndicatorTopColor: 'var(--theme-accent)',
      editorActiveTabIndicatorBottomColor: 'var(--theme-surface)',
      editorBackground: 'var(--theme-surface)',
      terminalBackground: 'var(--theme-surface)',
      terminalTitlebarBackground: BAR,
      terminalTitlebarBorderBottomColor: 'var(--theme-rule)',
      terminalTitlebarForeground: 'var(--theme-heading)',
      terminalTitlebarDotsForeground: 'var(--theme-muted)',
      terminalTitlebarDotsOpacity: '0.6',
    },
    textMarkers: TEXT_MARKERS,
  },
});
