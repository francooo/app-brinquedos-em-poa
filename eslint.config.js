const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  // A regra existe por causa do Metro, que não processa o código do servidor.
  { files: ['apps/api/**'], rules: { 'expo/no-dynamic-env-var': 'off', 'expo/no-env-var-destructuring': 'off' } },
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.vercel/**', '**/.expo/**', 'apps/mobile/android/**', 'docs/**'] },
];
