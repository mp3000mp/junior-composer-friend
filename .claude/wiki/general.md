# Wiki: general

## Environment

## Music model

- With the optional intervals of `getOptionalIntervals`, no set of keys matches two qualities on one root with the same number of omissions (enforced by "one best name" in `chord/__tests__/types.test.ts`; the 9th of 9#11 is mandatory, so C E Gb Bb is C7b5 only). The omission and tier tie-breaks in `chordAnalyzer.ts` therefore decide nothing today: don't flag their tests as vacuous, they guard the vocabulary to come.
- In `analyzeChord`, the 3-note check on candidates, keeping the best edit per quality and the cap at 5 change no output today (moves are tried first; never more than 5 candidates): they are guards for a bigger vocabulary, not dead code.
- `analyzeChord` (By notes) matches pitch classes, then spells; `getEligibleChordQualities` (By scale degree) matches spelled intervals. Keys carry no spelling: don't "align" the two.

## UI

- `HomePage.vue` keeps every tab mounted and only toggles `show active`, and no form keeps state in the URL: a form's state survives a tab switch for free. Don't plan URL or store persistence to "keep the selection like the other tabs": they don't do it.

## Tests

- jsdom has no Web Audio: `AudioContext` is stubbed in `src/music/__tests__/setup.ts`; extend the stub there if the player uses a new API.
