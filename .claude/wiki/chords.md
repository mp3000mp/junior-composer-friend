# Wiki: chords

Pitfalls of the chord model: the vocabulary in `src/music/chord/types.ts`, the analyzer behind "By notes" and "By scale degree" (`chordAnalyzer.ts`), the notation parser (`chordGenerator.ts`). The matching decisions are in `../decisions/chords.md`.

- With the optional intervals of `getOptionalIntervals`, no set of keys matches two qualities on one root with the same number of omissions (enforced by "one best name" in `chord/__tests__/types.test.ts`; the 9th of 9#11 is mandatory, so C E Gb Bb is C7b5 only). The omission and tier tie-breaks in `chordAnalyzer.ts` therefore decide nothing today: don't flag their tests as vacuous, they guard the vocabulary to come.
- In `analyzeChord`, the 3-note check on candidates and keeping the best edit per quality change no output today (moves are tried first): they are guards for a bigger vocabulary, not dead code. The cap at 5 does decide since 2026-12-22 (C E F# G Bb has 6 candidates, C7b5 drops out).
- `analyzeChord` (By notes) matches pitch classes, then spells; `getEligibleChordQualities` (By scale degree) matches spelled intervals. Keys carry no spelling: don't "align" the two.
- An inverted chord can still sit above its root position: when root position is moved an octave down (top past B5) and the bass under that root would fall under C3, `chordToMidi` puts it an octave up (3,434 inversions, e.g. G11/B). About 10 inversions leave the keyboard, all in exotic scales whose spelling would need triple alterations (`transposeNoteByInterval` clamps them): not caused by inversions.
