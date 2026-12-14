// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*'],
  },
  // Architecture boundary: src/core is plain TypeScript that any platform can reuse.
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              // Only relative imports inside the core, plus Jest in tests.
              regex: '^(?!\\.{1,2}/|@jest/globals$)',
              message:
                'src/core must stay platform-free: no React, React Native, Expo, storage or app ' +
                'modules. Add a port in src/core/ports.ts and implement it in src/platform.',
            },
          ],
        },
      ],
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/core',
              from: './src',
              except: ['./core'],
              message: 'src/core cannot import app code. Pass what it needs through a port.',
            },
          ],
        },
      ],
    },
  },
  // The rest of the app uses the core's public API, not its files.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/core/*', '**/core/*'],
              message: "Import from '@/core', the core's public API.",
            },
          ],
        },
      ],
    },
  },
]);
