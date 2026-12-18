# Degree tab: an unrecognised chord shows as its bare root

**Status**: idea · **Created**: 2026-12-18

## Problem
In "By scale degree", `ScaleDegreeForm.vue` names the chord with the first quality `getEligibleChordQualities` finds, else just the root. About 1686 of the 2835 scale × degree × structure combinations (root C, before the vocabulary of 2026-12-18) end up as a bare root, which reads as a major triad (e.g. a Phrygian structure shown as "C").

## Proposal
Show that the chord is not named: "?" after the root, or the note list, or the closest quality. To choose with the user.
