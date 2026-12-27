# Style guide

A short reference so a new page or component looks like the rest of the app. It describes what the app already does; when the two disagree, fix one of them.

Source of truth for values: [`src/assets/style/bootstrap/vars-override.scss`](../src/assets/style/bootstrap/vars-override.scss). The hex codes below are there for reading only.

## Principles

- **Dark and calm**: navy background, cream text, a single warm accent (amber). The piano is the only bright area: it is what the user looks at.
- **Bootstrap first**: layout, spacing and components come from Bootstrap classes; custom CSS only for what Bootstrap has no answer to (the piano, the link underline animation).
- **Centred and compact**: one tool per screen, centred, labels above their control.

## Colours

| Role | Variable | Value | Used for |
|---|---|---|---|
| Page background | `$body-bg` | `#001229` | `body` |
| Surface | `$body-bg-light` | `#001b3d` | header, footer, `.app-block` (the content area of a page) |
| Text | `$white` (`$body-color`) | `#ffeac2` | all text: "white" is cream in this app |
| Muted text | `$secondary` | `#bfaf8c` | field labels, hints, secondary buttons, scale notes |
| Accent | `$primary` | `#a56702` | selectable buttons, active state, links |
| Accent hover | `$orange` (`$link-hover-color`) | `#ffa90a` | link hover and underline |
| Music red | `$red` | `#870606` | piano only: chord root (text), scale root (key) |
| Music blue | `$blue` | `#006ef5` | piano only: key to add in a preview |
| Border | `$border-color` | cream at 15 % | tabs, inputs |
| Feedback | Bootstrap `danger`, `warning` | defaults | inline error / warning messages |

- Don't hardcode colours in a component: use the SCSS variables (`@use '../../assets/style/bootstrap/vars-override' as *`, as `PianoLayout.vue` does) or Bootstrap's CSS variables (`var(--bs-body-color)`). The piano's pure black and white keys are the only exception.
- Don't use pure white for text: it clashes with the cream.

## Typography

- Font: `Avenir, Helvetica, Arial, sans-serif` (set in `layout.scss`), Bootstrap's sizes.
- Title: the app `h1`, centred in the header; pages don't add their own `h1`.
- Result to read at a glance (e.g. the chord name): `fs-4 fw-bold`, centred.
- Field labels and hints: `text-secondary`.
- Musical data as text (note lists, parsed chord input): `font-monospace`.
- Small print (feedback under a field, loading state): `small`.

## Layout

```
header (surface)     app title
main                 tab switcher (nav-underline), centred
  .app-block (surface)
    .container.py-2  the page content
footer (surface)     credits + version
```

- A new view goes in `src/views/`, inside `<main>`, its content in `.app-block > .container.py-2`.
- Field rows: `.row.justify-content-center.g-3`, one column per field: `col-12 col-sm-6 col-xl-auto d-flex flex-column align-items-center` (1 per row on phone, 2 on tablet, all on one line on desktop).
- Vertical rhythm: Bootstrap spacers, `mt-2` / `mt-3` between blocks, `mb-2` under a label, `gap-1` inside small groups.

## Components

- **Field**: a label `div.text-secondary.mb-2` above the control, both centred. An optional help link to Wikipedia sits right after the label text: `<font-aw icon="circle-question" size="sm" />` in an `a.text-secondary` with `target="_blank" rel="noopener"` and a `title`.
- **Choosing a value**:
  - a few options (up to ~12) → buttons, `btn btn-outline-primary` (`btn-sm` when dense), the chosen one with `.active`, grouped in a `btn-group` or a grid;
  - many options → `form-select`;
  - free text → `form-control`, debounced when it triggers work.
- **Actions** (play, volume…): `btn btn-sm btn-outline-secondary`, icon only, with a `title` saying what it does.
- **Popover of an action** (volume): opens just under its button, over the page: `$body-bg` background, `$border-color` border, 6px radius, soft shadow; closed by the button, a click outside or Escape. A slider in it is a `form-range` with an amber fill, a cream thumb and its value in muted text (see `.volume-popover` in `PianoLayout.vue`).
- **Navigation between views**: `nav nav-underline`, each item an icon (`me-2`) and a short label; inactive items at half opacity (see `HomePage.vue`).
- **Feedback**: inline under the field, `small text-danger` for an error, `text-warning` for a part that is ignored. Reserve its height (`min-height`) so the page doesn't jump while typing.
- **Icons**: Font Awesome solid only, through `<font-aw icon="…" />`. Register each new icon in `src/utils/fontAwesome.ts`, or it renders nothing.

## Piano

| State | Look |
|---|---|
| Key in the scale | cream (`$white` darkened 5 %) |
| Scale root | light red (`$red` lightened) |
| Played note | its name, in bold, at the bottom of the key |
| Chord root | name in red |
| Hover | same as "in the scale" |
| Selected key ("By notes") | amber fill (`$primary`), name in cream; the root's name in red, as on the other tabs |
| Former root (another root hovered) | name in pale red: the hovered chord's root takes the red |
| Focused key ("By notes") | `$orange` outline: the keys are buttons, Tab and Enter/Space work |
| Key to add (suggestion preview) | pale blue fill, `$blue` inset outline, its name |
| Key to remove (suggestion preview) | its own white or black under orange stripes, orange inset outline, name struck |

- No animation on the piano: a preview appears and goes with the hover or focus of its suggestion.

## Result above the piano

- A result that changes length (the "By notes" chord, its suggestions) sits in a block of fixed height, sized for its longest content down to a 320px phone: the piano under it never moves.
- "Nothing found" is a muted title (`fs-5 fw-bold text-secondary`), the found chord the usual `fs-4 fw-bold`.
- Chords to switch to with the same keys (other roots): `btn-outline-primary`, bold. Suggestions that change a key: `btn-outline-secondary`, so the two read apart. "show N more": `btn-link text-secondary`.

## Bootstrap modules

- Bootstrap is imported module by module in `src/assets/style/bootstrap/main.scss`. Before using a component (cards, alerts, progress, modals…), check it is imported there and add it if not: otherwise its classes compile to nothing and it renders unstyled, without any error.
