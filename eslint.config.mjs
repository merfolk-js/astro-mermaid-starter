import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import eslintConfigPrettier from 'eslint-config-prettier';
import astro from 'eslint-plugin-astro';
import baselineJs from 'eslint-plugin-baseline-js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  {
    ignores: [
      '.astro/**',
      'dist/**',
      'node_modules/**',
      'tests/lint/fixtures/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  // Type-aware rules (floating promises, unsafe `any`, ...) read types through the project service.
  ...tseslint.configs.recommendedTypeChecked,
  ...astro.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // astro-eslint-parser cannot resolve virtual modules such as `astro:content`, so their values
    // read as error types. `astro check` type-checks these files instead.
    files: ['**/*.astro'],
    // astro-eslint-parser does not support the project service; it reads tsconfig.json instead.
    languageOptions: { parserOptions: { projectService: false, project: true } },
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    // The <script> blocks in .astro files, which eslint-plugin-astro lints as virtual files such as
    // `Foo.astro/1_1.ts`. The project service can't open those, so without this they'd fail to parse
    // and go unchecked. They get the rules that need no type information.
    files: ['**/*.astro/*.{js,ts}'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // Asymmetric matchers such as `expect.objectContaining()` are typed `any`.
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
  {
    // The browser support target, Baseline Widely available: flags JavaScript features outside it
    // in src/'s modules and, as the virtual files above, the <script> blocks in .astro files.
    // Frontmatter, config files and tests run in Node, where Baseline doesn't apply. Stylelint
    // checks the CSS. See "Browser support" in docs/customizing.md.
    files: ['src/**/*.{js,ts}'],
    ignores: ['src/**/*.test.ts'],
    plugins: { 'baseline-js': baselineJs },
    rules: {
      'baseline-js/use-baseline': [
        'error',
        {
          available: 'widely',
          // Also check Web APIs and built-in methods, with type information where it's available.
          includeWebApis: { preset: 'auto' },
          includeJsBuiltins: { preset: 'auto' },
        },
      ],
    },
  },
  {
    // Plain JS has no types to check, so the type-aware rules would only report `any`.
    files: ['**/*.{js,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  eslintConfigPrettier,
);
