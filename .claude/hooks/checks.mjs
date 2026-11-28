// What the hooks run, per part of the repo (engine: lib.mjs, format-on-edit.mjs, check-on-stop.mjs).
// format(file): on each Edit/Write. check(files): on Stop, changed files only, relative to `dir`.
import { bin, ext } from './lib.mjs'

const LINTABLE = ['.ts', '.mts', '.tsx', '.vue']
const tool = (name) => bin('.', name)

export const parts = [
  {
    name: 'app',
    dir: '.',
    format: (f) => [
      // prettier is only enforced on src/ (see `format:check`)
      f.startsWith('src/') && { label: 'prettier', cmd: tool('prettier'), args: ['--write', '--ignore-unknown', f] },
      LINTABLE.includes(ext(f)) && { label: 'eslint --fix', cmd: tool('eslint'), args: ['--fix', f] },
    ].filter(Boolean),
    check: (files) => {
      const src = files.filter((f) => f.startsWith('src/'))
      const lint = files.filter((f) => LINTABLE.includes(ext(f)))
      const types = lint.length > 0 || files.some((f) => /^(tsconfig.*\.json|package\.json|env\.d\.ts)$/.test(f))
      return [
        src.length && { label: 'prettier', cmd: tool('prettier'), args: ['--check', '--ignore-unknown', ...src] },
        lint.length && { label: 'eslint', cmd: tool('eslint'), args: lint },
        // types cross files: always the full type-check
        types && { label: 'type-check', cmd: tool('vue-tsc'), args: ['--build', '--force'] },
        src.length && { label: 'related tests', cmd: tool('vitest'), args: ['related', '--run', '--passWithNoTests', ...src] },
      ].filter(Boolean)
    },
  },
]
