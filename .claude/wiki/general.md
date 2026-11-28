# Wiki: general

## Environment

## Tests

- jsdom has no Web Audio: `AudioContext` is stubbed in `src/music/__tests__/setup.ts`; extend the stub there if the player uses a new API.
