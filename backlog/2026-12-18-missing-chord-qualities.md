# Chord qualities the notation parser accepts but cannot name

**Status**: idea · **Created**: 2026-12-18

## Problem
"By notation" parses labels that `CHORD_QUALITIES` lacks (13b9, 13#11, 7b13, m7#5, m9b5, m(maj9), 9b5, 7#5#9, 13sus4, 6sus4…), so "By notes" and the degree tab cannot name those chords. The parser combines tokens, so the list has no end: the 2026-12-18 change added a closed list (7#9, 7b5, maj7#11, m7b9, maj11, maj13, m6/9).

## Proposal
Add a quality when a real chord is missing: add it to `ChordQualityEnum`, `ChordQualityLabels` and `CHORD_QUALITIES` (the sync and uniqueness tests of `chord/__tests__/types.test.ts` then cover it), and list its other spellings in that file's "names" test.
