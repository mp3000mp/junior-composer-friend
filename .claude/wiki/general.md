# Wiki: general

## Environment

## UI

- `HomePage.vue` keeps every tab mounted and only toggles `show active`, and no form keeps state in the URL: a form's state survives a tab switch for free. Don't plan URL or store persistence to "keep the selection like the other tabs": they don't do it.

## Tests

- jsdom has no Web Audio: `AudioContext` is stubbed in `src/music/__tests__/setup.ts`; extend the stub there if the player uses a new API.
