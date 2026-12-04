# Review angles — junior-composer-friend

The project-specific part of `/review-plan` and `/review-code`; the procedure is in
[`consolidate.md`](consolidate.md).

## Plan

1. **Music and user**: is Today described as the code really does it? Is the music theory right
   (spelling, enharmonics, double alterations, chord naming), and does it contradict a decision?
   What will the user see on the piano and hear?
2. **Architecture and data**: the note, scale and chord model and what it resolves to; `src/music/`
   stays pure TypeScript with no Vue; the two `Interval` types are not mixed up; notes are compared with `getPitchClass` or `noteAreEquals` on purpose; reuse of
   what exists rather than a parallel model.
3. **Simplicity and tests**: is there a simpler way? What is missing (a degree, a key with many
   flats or sharps, an invalid chord name)? Does the test plan prove each behaviour? Where does the
   scope creep?

## Code

1. **Correctness**: wrong spelling or pitch, edge keys and degrees, parser and analyzer out of sync
   with the chord vocabulary, Web Audio errors, behaviour that differs from the plan.
2. **Conventions**: `CLAUDE.md` rules and the decisions, the layering between `src/music`,
   components and views, duplication with existing code.
3. **Tests**: does each behaviour change have a test that would fail without it? Are the changed
   lines covered by the related tests (`npx vitest related <files> --run --coverage
   --coverage.include=<file> --coverage.reporter=text`)?
