// @ts-check
const { readdirSync } = require('node:fs');
const { join } = require('node:path');
const eslint = require('@eslint/js');
const angular = require('angular-eslint');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');

const features = readdirSync(join(__dirname, 'src/app/features'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/** Module boundaries: a feature never imports another feature. What they share lives in shared/. */
const featureBoundaries = features.map((name) => ({
  files: [`src/app/features/${name}/**/*.ts`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            // Matches ../editor/x and ../../features/editor/x, whatever the depth.
            regex: `^(\\.\\./)+(features/)?(${features.filter((f) => f !== name).join('|') || '(?!)'})(/|$)`,
            message: 'Una feature no importa otra feature. Lo que comparten vive en shared/.',
          },
        ],
      },
    ],
  },
}));

module.exports = defineConfig([
  { ignores: ['dist/', '.angular/', 'src/app/core/api/schema.d.ts'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  ...featureBoundaries,
  {
    files: ['src/app/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(\\.\\./)+(features|core)(/|$)',
              message: 'shared/ no importa nada de features/ ni de core/.',
            },
          ],
        },
      ],
    },
  },
]);
