/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-recommended'],
  plugins: ['stylelint-plugin-use-baseline'],
  // Stylelint does not read .gitignore.
  ignoreFiles: ['dist/**', '.astro/**', '.worktrees/**'],
  rules: {
    // The browser support target, Baseline Widely available: flags CSS features outside it. See
    // "Browser support" in docs/customizing.md.
    'plugin/use-baseline': [true, { available: 'widely' }],
    // Tailwind 4 directives.
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'theme',
          'plugin',
          'custom-variant',
          'utility',
          'variant',
          'apply',
          'source',
        ],
      },
    ],
  },
};
