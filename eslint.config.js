import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const compat = new FlatCompat({
  baseDirectory: __dirname,
  resolvePluginsRelativeTo: __dirname,
});

const [tsBase, tsEslintRecommended, tsRecommendedRules] =
  tsPlugin.configs['flat/recommended'];

const tsConfigs = [
  {
    ...tsBase,
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ...tsBase.languageOptions,
      parser: tsParser,
      parserOptions: {
        project: ['./tsconfig.json'],
        tsconfigRootDir: __dirname,
        ecmaFeatures: { jsx: true },
      },
    },
  },
  {
    ...tsEslintRecommended,
    files: ['**/*.{ts,tsx}'],
  },
  {
    ...tsRecommendedRules,
    files: ['**/*.{ts,tsx}'],
    rules: {
      ...tsRecommendedRules.rules,
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
];

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/.expo/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      'android/**',
      'ios/**',
    ],
  },

  js.configs.recommended,

  ...compat.extends('eslint-config-expo'),

  ...tsConfigs,

  {
    files: [
      '**/__tests__/**/*.{js,jsx,ts,tsx}',
      '**/*.{test,spec}.{js,jsx,ts,tsx}',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  {
    files: ['**/*.{jsx,tsx}'],
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
    },
  },

  prettier,
];
