# Wiki: general

## Environment

## Music model

- Uniqueness of the full pitch-class sets (enforced in `chord/__tests__/types.test.ts`) does not hold once optional intervals may be omitted: C E Gb Bb is C7b5 exactly and C9#11 without 5th and 9th. Any matching that allows omissions needs a tie rule.

## UI

- `HomePage.vue` keeps every tab mounted and only toggles `show active`, and no form keeps state in the URL: a form's state survives a tab switch for free. Don't plan URL or store persistence to "keep the selection like the other tabs": they don't do it.

## Tests

- jsdom has no Web Audio: `AudioContext` is stubbed in `src/music/__tests__/setup.ts`; extend the stub there if the player uses a new API.
