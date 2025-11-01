import { babel } from '@rollup/plugin-babel'
import typescript from '@rollup/plugin-typescript'

const extensions = ['.ts']

export default [
  // ESM build
  {
    input: 'src/index.ts',
    output: {
      file: 'lib/index.js',
      format: 'esm',
      sourcemap: true
    },
    external: ['marked'],
    plugins: [
      typescript({
        tsconfig: './tsconfig.json',
        declaration: true,
        declarationDir: 'lib'
      }),
      babel({
        extensions,
        babelHelpers: 'bundled',
        exclude: 'node_modules/**'
      })
    ]
  },
  // CommonJS build
  {
    input: 'src/index.ts',
    output: {
      file: 'lib/index.cjs',
      format: 'cjs',
      sourcemap: true,
      exports: 'named'
    },
    external: ['marked'],
    plugins: [
      typescript({
        tsconfig: './tsconfig.json',
        declaration: false
      }),
      babel({
        extensions,
        babelHelpers: 'bundled',
        exclude: 'node_modules/**'
      })
    ]
  }
]
