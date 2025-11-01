export default [
  {
    ignores: ['lib/', 'node_modules/', '*.config.js']
  },
  {
    files: ['src/**/*.ts', 'spec/**/*.ts'],
    languageOptions: {
      parser: await import('@typescript-eslint/parser'),
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module'
      }
    },
    rules: {
      'no-unused-vars': 'warn',
      'no-console': 'warn',
      'semi': ['error', 'never'],
      'quotes': ['error', 'single']
    }
  }
]
