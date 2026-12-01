import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import ts from 'typescript-eslint';

export default ts.config(
  {
    ignores: [
      'dist/',
      '/release/',
      '/guides/screenshots/',
      'reference/',
      '.artifacts/',
      '.serena/',
      'docs/',
      'node_modules/',
      '.claude/',
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: {
      parserOptions: {
        parser: ts.parser,
      },
    },
  },
  prettier,
  ...svelte.configs.prettier,
  {
    files: ['src/lib/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['svelte', 'svelte/*', '*.svelte', '*.svelte.ts', '*.svelte.js'],
              message:
                'Layering rule: src/lib/domain/ is plain TypeScript and must not import Svelte or Svelte files. Put UI code in src/lib/components/.',
            },
          ],
        },
      ],
    },
  },
);
