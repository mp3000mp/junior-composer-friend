# Decisions: general

Newest first.

- **2026-11-28**: Claude workflow set up (`CLAUDE.md`, `.claude/decisions/`, `.claude/wiki/`, `backlog/`). Hooks check only the changed files and their related tests (`vitest related`) at each stop; the full suite stays in CI, `npm run check` being its local mirror. Rejected: the full suite at every stop, which doesn't scale with the test count.
- **2026-04-15** (from `15c768c`, reconstructed from code): the sharp-only chromatic model (`SharpNote`) was dropped for spelled notes (`letter` + `alteration`), so flat scales and chords are named correctly (see `84344b7` handle flat scales).
