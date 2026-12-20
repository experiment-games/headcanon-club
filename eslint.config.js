import stylistic from '@stylistic/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import typescript from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist', 'dist-desktop', '.github/modernize']),
  typescript.configs.recommended,
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      // Clear names: no single letters, except for loop indexes and coordinates.
      'id-length': ['error', { min: 2, exceptions: ['i', 'j', 'x', 'y', 'z'], properties: 'never' }],

      // Room to breathe: an empty line after every block and before every return.
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: ['block-like', 'multiline-block-like'], next: '*' },
        { blankLine: 'always', prev: '*', next: ['return', 'if', 'for', 'while', 'switch', 'try'] },
        { blankLine: 'any', prev: ['case', 'default'], next: ['case', 'default'] },
      ],
      curly: 'error',

      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
);
