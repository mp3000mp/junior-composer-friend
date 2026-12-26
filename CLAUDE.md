# CLAUDE.md

Guidance for Claude Code on this repo. Human docs live in `README.md` and `CONTRIBUTING.md`; don't duplicate them here.

## Project memory

- At task start, read the indexes `.claude/decisions/README.md` and `.claude/wiki/README.md`, then only the relevant pages: each index line says when to read its page, so that only the relevant one gets opened.
- Write to the memory only when the user asks or after something significant (rules in each folder's README): a short, accurate memory beats an exhaustive log.

Where does a piece of information go?

1. Needed for every task? → this `CLAUDE.md`
2. Work for later? → a ticket in `backlog/` (rules and skeleton in `backlog/README.md`)
3. A choice made with the user, and its why? → `.claude/decisions/` (never change one without asking)
4. A pitfall or non-obvious fact? → `.claude/wiki/` (fix it yourself when it turns wrong)
5. Readable in the code or in git? → nowhere. When in doubt: nowhere.

Write every rule (here or in the memory) as one bullet in the imperative, followed by its *why* and, when there is one, the trap it avoids: `- Run PHP commands as uid 1000: as root they leave root-owned files in var/ that break the tests.` A rule without its why gets applied to the letter, and "fixed" when it looks odd.

- Don't edit `todo.txt` (gitignored) nor treat it as a spec: it is the user's personal notepad.

## Overview

Single-page music theory tool: build chords from a scale degree or from a chord name, or name the chord of keys picked on the piano; show them on a virtual piano and play them.

| Path | Content |
|---|---|
| `src/music/` | Pure TypeScript music theory: notes, scales, chords, player (Web Audio). No Vue. |
| `src/composables/` | Vue glue around `src/music` (e.g. the player's reactive load state) |
| `src/components/` | `form/` selectors, `piano/` keyboard |
| `src/views/` | `HomePage`, `ScaleDegreeForm`, `CustomChordForm`, `NotesChordForm` |
| `deployment/ansible/` | Prod deploy (static build served by Apache, certbot) |

- Follow `docs/style-guide.md` when adding or restyling a view or component, and update it when a visual convention changes: it keeps new pages consistent with the existing ones without re-deriving the conventions from the code.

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

- Rely on `npm run type-check` (vue-tsc) alone to check types: Vite and Vitest just strip them, so a green build or test run proves nothing about types.

## Related tests

- Don't run the whole suite while working, nor to say you're done: run the tests related to what changed. CI runs everything, and the full suite at every step doesn't scale with the test count. If no related test is found, too bad, CI is there.
- Test `src/x/foo.ts` in `src/x/__tests__/foo.test.ts`, `src/x/Foo.vue` in `src/x/__tests__/Foo.vue.test.ts`.
- Put a test that checks several modules agree with the module that owns the data (e.g. `chord/__tests__/types.test.ts` keeps the chord vocabulary of `types.ts` in sync with the parser and analyzer): `vitest related` follows imports anyway, so it still runs when any of them changes.

## Writing tests

- Reproduce a bug with a failing test before fixing it: a fix for a problem you never saw fail cannot be verified.
- Revert-verify every new test: put the old code back for a moment and check that the test fails, with the expected error and not another one. A test that also passes on the old code protects existing behaviour, it does not prove the fix. Restore the fix and check `git diff` before going on.
- When a fix has several parts, revert each one on its own: each part needs a test that fails without it.
- Add or adapt tests with every behaviour change: untested code is code CI cannot protect.
- Check that the lines you added or changed are covered by the related tests, comparing the uncovered lines with `git diff`: they are what makes the overall coverage drop, and this needs no full run. Only the related tests count, so a file mostly tested elsewhere looks less covered than it is. CI prints the overall coverage (`npm run test:cov`, compared by Codecov).
  - `npx vitest related <files> --run --coverage --coverage.include=<file> --coverage.reporter=text`, one `--coverage.include` per file (a list after the `=` would be taken as test filters).

## Hooks (`.claude/settings.json`, details in `.claude/hooks/checks.mjs`)

- After each Edit/Write, the touched file is formatted (prettier, `src/` only) and lint-fixed (eslint, `.ts`/`.vue`).
- On Stop, if the working tree changed since the last green run: prettier and eslint on the changed files, the full type-check (types cross files), and the related tests only. A failure is sent back to you to fix (3 attempts max). `npm run check` (the full CI) is for the user or CI, not this hook.
- Let the Stop hook run these checks when you finish: run them yourself only to iterate, or when the hook skipped a step or hooks are off. Run by hand just before finishing, they run twice.

## Architecture (`src/music`)

- Keep `src/music` free of Vue and of app imports (components, views, composables…); put reactive glue in `src/composables/`: the core stays testable and reusable without the UI. ESLint (`app/music-is-pure` in `eslint.config.js`) fails CI otherwise, and ignores `eslint-disable` comments there: move the boundary only by editing that block, with the user.
- **Notes are spelled, not pitch classes**: `Note = { letter, alteration }` (`bb` to `##`). C# and Db are different notes; compare pitches with `getPitchClass` or `noteAreEquals` (true for C# and Db, despite its name), spelling with `letter` and `alteration`.
- Keep correct spelling in scales and chords (one letter per degree): that's the point of the app; the old sharp-only model was dropped so flat scales and chords are named correctly.
- Two different `Interval` types: `scale/types.ts` = step in semitones between scale degrees (1, 2, 3); `chord/types.ts` = named interval from the root (letter steps + semitones).
- Tests live in `__tests__/` next to the code; `src/music/__tests__/setup.ts` stubs `AudioContext` globally.

## Big changes

- Treat a change as big when it changes the note, scale or chord model, what a scale or chord resolves to, adds a form or a view, or revisits a decision; the user can force it or skip it in a word. Just do the rest (fixes, small features): on a small diff a review cycle costs more than it catches.
- For a big change, write the plan in `.claude/plans/<topic>.md` with the current vs target behaviour when it is not trivial: the user validates a change of behaviour, not only code, and that is where regressions hide.
- Run `/review-plan` on your own once the plan is written and wait for the user to settle it; run `/review-code` on your own once the code is done: three reviewers with separate angles catch what one pass anchored on its own plan misses.
- Treat the plan as a working file, not memory: `/review-code` moves out of it what must last, then deletes it, otherwise it drifts from the code.

## Working conventions

- Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, `perf:`, `docs:`). The type of each commit reads at a glance in `git log`.
- Make **one feature or fix per commit**, including what it needs to land: config, fixes required to make it pass, docs, memory and backlog updates. Split only what is unrelated (a dependency upgrade next to a feature, a drive-by refactor). Reading how a feature was built should not mean jumping between 15 commits.
- Commit a big change yourself once the user has settled the `/review-code` report and done the checks by hand: they reviewed it through that report. Anything else, commit only when the user asks: without a review cycle, they review the working tree before anything enters the history.
- If signing fails, stop and ask the user to unlock their GPG key; never bypass signing (`--no-gpg-sign`, `-c commit.gpgsign=false`): unsigned commits would enter the history.
- Never push: the user pushes, and it is denied in `.claude/settings.json` anyway. The user reviews before publishing.
- **No AI attribution**: no `Co-Authored-By` trailer and no authorship credit to Claude, Anthropic or any other AI tool in code, commit messages, pull request titles and bodies, or comments. The git history is not an advertising space. Documenting the tooling (`CLAUDE.md`, `.claude/`, a README section on working with Claude Code) is not credit: keep it.
