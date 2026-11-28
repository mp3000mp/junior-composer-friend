# CLAUDE.md

Guidance for Claude Code on this repo. Human docs live in `README.md` and `CONTRIBUTING.md`; don't duplicate them here.

## Project memory

At task start, read the indexes `.claude/decisions/README.md` and `.claude/wiki/README.md`, then only the relevant pages. Write only when the user asks or after something significant (rules in each folder's README). Where does a piece of information go?

1. Needed for every task? → this `CLAUDE.md`
2. Work for later? → a ticket in `backlog/` (rules and skeleton in `backlog/README.md`)
3. A choice made with the user, and its why? → `.claude/decisions/` (never change one without asking)
4. A pitfall or non-obvious fact? → `.claude/wiki/` (fix it yourself when it turns wrong)
5. Readable in the code or in git? → nowhere. When in doubt: nowhere.

`todo.txt` (gitignored) is the user's personal notepad: not a spec, don't edit it.

## Overview

Single-page music theory tool: build chords from a scale degree or from a chord name, show them on a virtual piano and play them.

| Path | Content |
|---|---|
| `src/music/` | Pure TypeScript music theory: notes, scales, chords, player (Web Audio). No Vue. |
| `src/components/` | `form/` selectors, `piano/` keyboard |
| `src/views/` | `HomePage`, `ScaleDegreeForm`, `CustomChordForm` |
| `deployment/ansible/` | Prod deploy (static build served by Apache, certbot) |

Stack: Vue 3 + TypeScript, Vite, Vitest + jsdom, Bootstrap (SCSS). Node version: `.nvmrc`.

## Commands

```bash
npm run dev
npm run check               # everything CI checks: prettier, eslint, vue-tsc + build, full test suite
npx vitest related <files> --run  # only the tests related to these files (import graph)
npm run format              # prettier --write src/
npm run lint                # eslint --fix
npm run test:cov            # tests + coverage (what CI uploads to Codecov)
```

`npm run type-check` (vue-tsc) is the only real type check: Vite and Vitest just strip types.

## Related tests

Don't run the whole suite while working, nor to say you're done: run the tests related to what changed, CI runs everything. If no related test is found, too bad, CI is there.

`src/x/foo.ts` is tested by `src/x/__tests__/foo.test.ts`, `src/x/Foo.vue` by `src/x/__tests__/Foo.vue.test.ts`. A test that checks several modules agree goes with the module that owns the data (e.g. `chord/__tests__/types.test.ts` keeps the chord vocabulary of `types.ts` in sync with the parser and analyzer); `vitest related` follows imports anyway.

## Hooks (`.claude/settings.json`, details in `.claude/hooks/checks.mjs`)

- After each Edit/Write, the touched file is formatted (prettier, `src/` only) and lint-fixed (eslint, `.ts`/`.vue`).
- On Stop, if the working tree changed since the last green run: prettier and eslint on the changed files, the full type-check (types cross files), and the related tests only. A failure is sent back to you to fix (3 attempts max). `npm run check` (the full CI) is for the user or CI, not this hook.

## Architecture (`src/music`)

- **Notes are spelled, not pitch classes**: `Note = { letter, alteration }` (`bb` to `##`). C# and Db are different notes; compare pitches with `getPitchClass`, identity with `noteAreEquals`. Scales and chords must keep correct spelling (one letter per degree), that's the point of the app.
- Two different `Interval` types: `scale/types.ts` = step in semitones between scale degrees (1, 2, 3); `chord/types.ts` = named interval from the root (letter steps + semitones).
- Tests live in `__tests__/` next to the code; `src/music/__tests__/setup.ts` stubs `AudioContext` globally.

## Working conventions

- Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, `perf:`, `docs:`), **one concern per commit**: never bundle unrelated changes. Never push: it is denied in `.claude/settings.json`, the user pushes.
- Coverage must not drop: add tests for any new logic (see `CONTRIBUTING.md`).
- Write code in the style of the neighbouring code.
