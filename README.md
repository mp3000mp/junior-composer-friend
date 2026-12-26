# Junior Composer Friend

A small interactive music theory tool to explore chords and scales on a virtual piano.

[![CI](https://github.com/mp3000mp/junior-composer-friend/actions/workflows/ci.yml/badge.svg)](https://github.com/mp3000mp/junior-composer-friend/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/mp3000mp/junior-composer-friend/branch/main/graph/badge.svg)](https://codecov.io/gh/mp3000mp/junior-composer-friend)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-green.svg)](https://nodejs.org/)


## Demo

**Live app:** https://jcf.mp3000.fr/

<table>
  <tr>
    <td align="center"><b>By notation</b><br>Type any chord name to see it on the piano<br><br><img src="docs/screenshots/Screenshot_1.png" alt="By notation — D6/9 chord"></td>
    <td align="center"><b>By scale degree</b><br>Pick a root, scale, degree and chord type<br><br><img src="docs/screenshots/Screenshot_2.png" alt="By scale degree — Eb9 in A mixolydian"></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><b>By notes</b><br>Click keys to name the chord, or preview the closest ones<br><br><img src="docs/screenshots/Screenshot_3.png" alt="By notes — B D F G, Bdim7 suggested"></td>
  </tr>
</table>


## Features

- **By scale degree** — pick a root note, a scale (Ionian, Dorian, Mixolydian…), a degree (I–VII), a chord type (triad to 13th, sus, 6th…) and an inversion (E7/G#). The resulting chord is named and highlighted on the piano.
- **By notation** — type any chord name (e.g. `Dm7`, `Fmaj9`, `E7/G#`) and see it displayed on the piano.
- **By notes** — click keys on the piano and pick a root: the chord is named, or the closest chords one note away are suggested and previewed on the keys.


## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).


## License

[MIT](LICENSE)
