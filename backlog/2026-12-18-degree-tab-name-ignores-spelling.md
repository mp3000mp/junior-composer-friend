# Degree tab: chord name ignores the notes' spelling

**Status**: idea · **Created**: 2026-12-18

## Problem
`getEligibleChordQualities` matches on pitch classes only, so the degree tab can name a chord whose notes on the piano are spelled differently: melodic minor VII 7sus4 shows B Eb F A and is named "B7b5"; D F Ab B is named "Ddim7". This goes against the spelled-notes model (`CLAUDE.md`: one letter per degree).

## Proposal
Match on spelled intervals from the root (letter steps + semitones, the chord `Interval`), or flag the name when the spelling differs from the quality's.
