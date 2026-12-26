import { describe, expect, test } from 'vitest'
import {
  generateChordFromScaleDegree,
  getInversionBasses,
  getScaleInterval,
  invertChord,
  parseCustomQuality,
} from '../chordGenerator'
import { type Chord, ChordStructureEnum, OrderedNote } from '@/music/chord/types'
import { type NaturalDegree, ScaleEnum, type ScaleIntervals } from '@/music/scale/types'
import { type Note } from '@/music/types'
import { makeNote } from '../../../test-utils'
import { noteToString } from '../../utils'

describe('music/chordGenerator.ts', () => {
  const getScaleIntervalTestCases: {
    scaleIntervals: ScaleIntervals
    fromIndex: number
    toIndex: number
    expected: number
  }[] = [
    {
      scaleIntervals: [2, 2, 1],
      fromIndex: 0,
      toIndex: 1,
      expected: 2,
    },
    {
      scaleIntervals: [2, 2, 1],
      fromIndex: 2,
      toIndex: 0,
      expected: 1,
    },
    {
      scaleIntervals: [2, 2, 1, 2, 2, 2, 1],
      fromIndex: 0,
      toIndex: 8,
      expected: 14,
    },
    {
      scaleIntervals: [2, 2, 1, 2, 2, 2, 1],
      fromIndex: 0,
      toIndex: 10,
      expected: 17,
    },
    {
      scaleIntervals: [2, 2, 1, 2, 2, 2, 1],
      fromIndex: 0,
      toIndex: 12,
      expected: 21,
    },
  ]
  getScaleIntervalTestCases.forEach(({ scaleIntervals, fromIndex, toIndex, expected }) => {
    test(`getScaleInterval with [${scaleIntervals.join(',')}] and [${fromIndex},${toIndex}]`, () => {
      const result = getScaleInterval(scaleIntervals, fromIndex, toIndex)
      expect(result).toEqual(expected)
    })
  })

  const generateChordFromScaleDegreeTestCases: {
    scaleRootNote: Note
    scale: ScaleEnum
    degree: NaturalDegree
    chordStructure: ChordStructureEnum
    expected: Chord
  }[] = [
    {
      scaleRootNote: makeNote('C'),
      scale: ScaleEnum.Ionian,
      degree: 'I',
      chordStructure: ChordStructureEnum.Triad,
      expected: [makeNote('C'), makeNote('E'), makeNote('G')],
    },
    {
      scaleRootNote: makeNote('C', '#'),
      scale: ScaleEnum.Ionian,
      degree: 'II',
      chordStructure: ChordStructureEnum.Tetrad,
      expected: [makeNote('D', '#'), makeNote('F', '#'), makeNote('A', '#'), makeNote('C', '#')],
    },
    {
      scaleRootNote: makeNote('A', 'b'),
      scale: ScaleEnum.Aeolian,
      degree: 'V',
      chordStructure: ChordStructureEnum.Triad,
      expected: [makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      scaleRootNote: makeNote('G', 'b'),
      scale: ScaleEnum.Mixolydian,
      degree: 'I',
      chordStructure: ChordStructureEnum.Tetrad,
      expected: [makeNote('G', 'b'), makeNote('B', 'b'), makeNote('D', 'b'), makeNote('F', 'b')],
    },
    {
      scaleRootNote: makeNote('C'),
      scale: ScaleEnum.Ionian,
      degree: 'I',
      chordStructure: ChordStructureEnum.Ninth,
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B'), makeNote('D')],
    },
  ]
  generateChordFromScaleDegreeTestCases.forEach(
    ({ scaleRootNote, scale, degree, chordStructure, expected }) => {
      test(`generateChordFromScaleDegree with ${noteToString(scaleRootNote)} and ${degree}`, () => {
        const result = generateChordFromScaleDegree(scaleRootNote, scale, degree, chordStructure)
        expect(result).toEqual(expected)
      })
    },
  )

  test('parseCustomQuality reports an invalid root', () => {
    expect(parseCustomQuality('X')).toEqual({
      chord: [],
      error: 'Invalid chord root: "X"',
      inputSegments: [],
    })
  })

  test('parseCustomQuality sanitizes input (trim, capitalize, unicode accidentals)', () => {
    expect(parseCustomQuality('  dm7  ').chord).toEqual(parseCustomQuality('Dm7').chord)
    expect(parseCustomQuality('c♭maj7').chord).toEqual(parseCustomQuality('Cbmaj7').chord)
    expect(parseCustomQuality('d♯m9').chord).toEqual(parseCustomQuality('D#m9').chord)
  })

  test('parseCustomQuality flags ignored parts in quality', () => {
    const ignored = (input: string) =>
      parseCustomQuality(input)
        .inputSegments.filter((s) => s.ignored)
        .map((s) => s.text)
        .join('')
    expect(ignored('Cxyz')).toBe('xyz')
    expect(ignored('Cm7b5xyz')).toBe('xyz')
    expect(ignored('Ammm')).toBe('mm')
    expect(ignored('Am77777')).toBe('7777')
    expect(ignored('D1134')).toBe('1')
    expect(ignored('Cmaj7')).toBe('')
    expect(ignored('Cm(maj7)')).toBe('')
    expect(ignored('CmMaj7')).toBe('')
    expect(ignored('C7+9')).toBe('')
    expect(ignored('C+9')).toBe('')
    expect(ignored('')).toBe('')
  })

  // see https://fr.wikipedia.org/wiki/Chiffrage_des_accords
  const parseCustomQualityTestCases: {
    customQuality: string
    expected: Chord
  }[] = [
    // power
    { customQuality: 'C5', expected: [makeNote('C'), makeNote('G')] },
    // triads
    { customQuality: 'C', expected: [makeNote('C'), makeNote('E'), makeNote('G')] },
    { customQuality: 'E', expected: [makeNote('E'), makeNote('G', '#'), makeNote('B')] },
    { customQuality: 'C#', expected: [makeNote('C', '#'), makeNote('E', '#'), makeNote('G', '#')] },
    {
      customQuality: 'D♯',
      expected: [makeNote('D', '#'), makeNote('F', '##'), makeNote('A', '#')],
    },
    { customQuality: 'Cb', expected: [makeNote('C', 'b'), makeNote('E', 'b'), makeNote('G', 'b')] },
    { customQuality: 'B♭', expected: [makeNote('B', 'b'), makeNote('D'), makeNote('F')] },
    { customQuality: 'Cm', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G')] },
    { customQuality: 'C-', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G')] },
    { customQuality: 'Cmin', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G')] },
    { customQuality: 'C+', expected: [makeNote('C'), makeNote('E'), makeNote('G', '#')] },
    { customQuality: 'Caug', expected: [makeNote('C'), makeNote('E'), makeNote('G', '#')] },
    { customQuality: 'C°', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b')] },
    { customQuality: 'Co', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b')] },
    { customQuality: 'Cdim', expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b')] },
    { customQuality: 'Csus2', expected: [makeNote('C'), makeNote('D'), makeNote('G')] },
    { customQuality: 'Csus4', expected: [makeNote('C'), makeNote('F'), makeNote('G')] },
    { customQuality: 'Csus', expected: [makeNote('C'), makeNote('F'), makeNote('G')] },
    { customQuality: 'C5add9', expected: [makeNote('C'), makeNote('G'), makeNote('D')] },
    { customQuality: 'Csus2b5', expected: [makeNote('C'), makeNote('D'), makeNote('G', 'b')] },
    { customQuality: 'C7no3', expected: [makeNote('C'), makeNote('G'), makeNote('B', 'b')] }, // pk pas sus7 ?
    // tetrads
    { customQuality: 'CΔ', expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B')] },
    {
      customQuality: 'CΔ7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'CM7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'CmΔ',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'CmM7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'C-maj7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'C7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C-7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C+7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cmin7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cø',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      customQuality: 'CØ7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cm(maj7)',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'CmMaj7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B')],
    },
    {
      customQuality: 'Cdim7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'bb')],
    },
    {
      customQuality: 'C°7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'bb')],
    },
    {
      customQuality: 'Co7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'bb')],
    },
    {
      customQuality: 'Cø7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C°maj7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B')],
    },
    {
      customQuality: 'Cm+7',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', '#'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C+Δ7',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B')],
    },
    {
      customQuality: 'Cm7b5',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cmaj7+5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7#5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7aug5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7-5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', 'b'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7b5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', 'b'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7dim5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', 'b'), makeNote('B')],
    },
    {
      customQuality: 'Cmaj7°5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', 'b'), makeNote('B')],
    },
    { customQuality: 'C6', expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('A')] },
    {
      customQuality: 'Cm6',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('A')],
    },
    { customQuality: 'C2', expected: [makeNote('C'), makeNote('D'), makeNote('E'), makeNote('G')] },
    { customQuality: 'C4', expected: [makeNote('C'), makeNote('E'), makeNote('F'), makeNote('G')] },
    {
      customQuality: 'C7sus2',
      expected: [makeNote('C'), makeNote('D'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      // the 2 is the 9th of the cascade: no D an octave higher
      customQuality: 'C9sus2',
      expected: [makeNote('C'), makeNote('D'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C13sus2',
      expected: [
        makeNote('C'),
        makeNote('D'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('F'),
        makeNote('A'),
      ],
    },
    {
      // a written 9th stays
      customQuality: 'C7sus2b9',
      expected: [
        makeNote('C'),
        makeNote('D'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
      ],
    },
    {
      customQuality: 'C7sus4',
      expected: [makeNote('C'), makeNote('F'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cadd2',
      expected: [makeNote('C'), makeNote('D'), makeNote('E'), makeNote('G')],
    },
    {
      customQuality: 'Cadd4',
      expected: [makeNote('C'), makeNote('E'), makeNote('F'), makeNote('G')],
    },
    {
      customQuality: 'Cadd9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('D')],
    },
    // experimental
    {
      customQuality: 'C6/9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('A'), makeNote('D')],
    },
    {
      customQuality: 'C7add2',
      expected: [makeNote('C'), makeNote('D'), makeNote('E'), makeNote('G'), makeNote('B', 'b')],
    },
    {
      customQuality: 'C7/9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
    },
    {
      customQuality: 'C7add11',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b'), makeNote('F')],
    },
    {
      customQuality: 'C7add13',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b'), makeNote('A')],
    },
    {
      customQuality: 'C9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
    },
    {
      customQuality: 'Cmaj9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B'), makeNote('D')],
    },
    {
      customQuality: 'CΔ9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B'), makeNote('D')],
    },
    {
      customQuality: 'C7b9',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
      ],
    },
    {
      customQuality: 'C+M9',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B'), makeNote('D')],
    },
    {
      customQuality: 'C9sus4',
      expected: [makeNote('C'), makeNote('F'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
    },
    {
      customQuality: 'C11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
      ],
    }, // G optional
    {
      customQuality: 'Cmaj11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B'),
        makeNote('D'),
        makeNote('F'),
      ],
    },
    {
      customQuality: 'C9#11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F', '#'),
      ],
    },
    {
      // a #11 does not imply the 9th (unlike 11): 7#11 and maj7#11 have none, 9#11 names it
      customQuality: 'C7#11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('F', '#'),
      ],
    },
    {
      // without a 7th written, a #11 adds neither a 7th nor a 9th
      customQuality: 'C(#11)',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('F', '#')],
    },
    {
      customQuality: 'C6#11',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('A'), makeNote('F', '#')],
    },
    {
      customQuality: 'C7+11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('F', '#'),
      ],
    },
    {
      customQuality: 'Cmaj7#11',
      expected: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B'), makeNote('F', '#')],
    },
    {
      customQuality: 'C7#9',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', '#'),
      ],
    },
    {
      customQuality: 'C7+9',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', '#'),
      ],
    },
    {
      customQuality: 'C7+5+9',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G', '#'),
        makeNote('B', 'b'),
        makeNote('D', '#'),
      ],
    },
    {
      // first, the + is the augmented fifth: an augmented 9th chord, not a #9
      customQuality: 'C+9',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G', '#'),
        makeNote('B', 'b'),
        makeNote('D'),
      ],
    },
    {
      customQuality: 'C7b5',
      expected: [makeNote('C'), makeNote('E'), makeNote('G', 'b'), makeNote('B', 'b')],
    },
    {
      customQuality: 'Cm7b9',
      expected: [
        makeNote('C'),
        makeNote('E', 'b'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
      ],
    },
    {
      customQuality: 'Cm6/9',
      expected: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('A'), makeNote('D')],
    },
    {
      customQuality: 'Cmaj9#11',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B'),
        makeNote('D'),
        makeNote('F', '#'),
      ],
    },
    {
      customQuality: 'C13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
      ],
    }, // G,D,F optional
    {
      customQuality: 'Cmaj13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
      ],
    }, // G,D,F optional
    {
      customQuality: 'Cm13b9',
      expected: [
        makeNote('C'),
        makeNote('E', 'b'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
        makeNote('F'),
        makeNote('A'),
      ],
    }, // G,F optional
    {
      customQuality: 'Cm13+11b9',
      expected: [
        makeNote('C'),
        makeNote('E', 'b'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
        makeNote('F', '#'),
        makeNote('A'),
      ],
    }, // G optional,
    // a sus chord takes the 4th, not the 11th the 11 and 13 cascades imply (no F twice)
    {
      customQuality: 'C13sus',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('A'),
      ],
    },
    {
      customQuality: 'C13sus4',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('A'),
      ],
    },
    {
      customQuality: 'C13(sus4)',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('A'),
      ],
    },
    {
      customQuality: 'C13 sus4',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('A'),
      ],
    },
    {
      customQuality: 'C11sus',
      expected: [makeNote('C'), makeNote('F'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
    },
    {
      customQuality: 'C11sus4',
      expected: [makeNote('C'), makeNote('F'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
    },
    {
      customQuality: 'Cmaj13sus4',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B'),
        makeNote('D'),
        makeNote('A'),
      ],
    },
    {
      // a written add11 stays, even if it doubles the 4th
      customQuality: 'C13sus4add11',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
      ],
    },
    {
      // a written #11 stays
      customQuality: 'C13sus4#11',
      expected: [
        makeNote('C'),
        makeNote('F'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F', '#'),
        makeNote('A'),
      ],
    },
    {
      customQuality: 'C13b5',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G', 'b'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
      ],
    }, // D,F optional
    {
      // a b13 is no 13: it implies neither the 9th nor the 11th
      customQuality: 'C7#9b13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', '#'),
        makeNote('A', 'b'),
      ],
    },
    {
      customQuality: 'C7b13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('A', 'b'),
      ],
    },
    {
      customQuality: 'C9b13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('A', 'b'),
      ],
    },
    {
      customQuality: 'C11b13',
      expected: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A', 'b'),
      ],
    }, // G,D optional
    {
      customQuality: 'Cm11b9b13',
      expected: [
        makeNote('C'),
        makeNote('E', 'b'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D', 'b'),
        makeNote('F'),
        makeNote('A', 'b'),
      ],
    }, // G optional
  ]
  parseCustomQualityTestCases.forEach(({ customQuality, expected }) => {
    test(`parseCustomQuality with ${customQuality}`, () => {
      const result = parseCustomQuality(customQuality).chord
      expect(result).toEqual(expected)
    })
  })

  describe('inversions', () => {
    const { Third, Fourth, Fifth, Sixth, Seventh, Ninth } = OrderedNote
    const chordOf = (scaleRoot: Note, scale: ScaleEnum, structure: ChordStructureEnum) =>
      generateChordFromScaleDegree(scaleRoot, scale, 'I', structure)
    const names = (chord: Chord) => chord.map(noteToString).join(' ')
    test.each([
      [ChordStructureEnum.Power, []],
      [ChordStructureEnum.Triad, [Third, Fifth]],
      [ChordStructureEnum.Tetrad, [Third, Fifth, Seventh]],
      [ChordStructureEnum.Thirteenth, [Third, Fifth, Seventh, Ninth]],
      // never the 6th, 11th, 13th nor the 2nd or 4th of a sus chord
      [ChordStructureEnum.Sixth, [Third, Fifth]],
      [ChordStructureEnum.AddedNinth, [Third, Fifth, Ninth]],
      [ChordStructureEnum.NinthSuspendedFourth, [Fifth, Seventh, Ninth]],
      [ChordStructureEnum.SuspendedFourth, [Fifth]],
      [ChordStructureEnum.SeventhSuspendedSecond, [Fifth, Seventh]],
    ])('%s can have in the bass %j', (structure, expected) => {
      const chord = chordOf(makeNote('C'), ScaleEnum.Ionian, structure)
      expect(getInversionBasses(chord, structure).map(({ member }) => member)).toEqual(expected)
    })

    test('gives the note of each bass', () => {
      const chord = chordOf(makeNote('E'), ScaleEnum.Mixolydian, ChordStructureEnum.Tetrad)
      const basses = getInversionBasses(chord, ChordStructureEnum.Tetrad)
      expect(basses.map(({ note }) => noteToString(note))).toEqual(['G#', 'B', 'D'])
    })

    test.each([
      [ScaleEnum.Mixolydian, ChordStructureEnum.Tetrad, Third, 'G# B D E'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Tetrad, Seventh, 'D E G# B'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Triad, Fifth, 'B E G#'],
      // the 9th, 11th and 13th stay above the root, in close position
      [ScaleEnum.Mixolydian, ChordStructureEnum.Ninth, Third, 'G# B D E F#'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Thirteenth, Fifth, 'B D E F# G# A C#'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Tetrad, null, 'E G# B D'],
      // a 9th in the bass goes right under the root
      [ScaleEnum.Mixolydian, ChordStructureEnum.Ninth, Ninth, 'F# E G# B D'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.AddedNinth, Ninth, 'F# E G# B'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Thirteenth, Ninth, 'F# E G# A B C# D'],
      // a bass the chord does not have, or one never allowed, leaves it in root position
      [ScaleEnum.Mixolydian, ChordStructureEnum.Triad, Seventh, 'E G# B'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.SuspendedFourth, Fourth, 'E A B'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Sixth, Sixth, 'E G# B C#'],
      [ScaleEnum.Mixolydian, ChordStructureEnum.Power, Fifth, 'E B'],
    ])('E %s %s over %s is %s', (scale, structure, bass, expected) => {
      const chord = chordOf(makeNote('E'), scale, structure)
      expect(names(invertChord(chord, structure, bass))).toBe(expected)
    })
  })
  describe('parseCustomQuality with a bass', () => {
    const names = (chord: Chord) => chord.map(noteToString).join(' ')
    const ignored = (input: string) =>
      parseCustomQuality(input).inputSegments.filter((s) => s.ignored)

    test.each([
      ['C/E', 'E G C'],
      ['E7/G#', 'G# B D E'],
      ['Cm7b5/Gb', 'Gb Bb C Eb'],
      ['C9/D', 'D C E G Bb'],
      ['C7b9/Db', 'Db C E G Bb'],
      ['C9sus4/D', 'D C F G Bb'],
      ['Csus4/G', 'G C F'],
      // over its own root: the chord itself
      ['C/C', 'C E G'],
      ['C5/C', 'C G'],
      // the 9 of a 6/9 is not a bass, the note after it is
      ['C6/9', 'C E G A D'],
      ['C6/9/E', 'E G A C D'],
      // a 7th or a major 9th the chord does not write
      ['Am/G', 'G A C E'],
      ['D/C', 'C D F# A'],
      ['D/C#', 'C# D F# A'],
      ['Csus4/Bb', 'Bb C F G'],
      ['F/G', 'G F A C'],
      ['Am7/B', 'B A C E G'],
      // the added 2nd is that 9th: not played twice
      ['C2/D', 'D C E G'],
      // spelled as in the chord, whatever is typed
      ['E7/Ab', 'G# B D E'],
      ['C/A#', 'Bb C E G'],
      ['c/bb', 'Bb C E G'],
      ['c/b', 'B C E G'],
      ['A♭/C', 'C Eb Ab'],
      ['A/C♯', 'C# E A'],
      ['D#/F##', 'F## A# D#'],
      ['Cdim7/Bbb', 'Bbb C Eb Gb'],
      ['C / E', 'E G C'],
      ['C7 /E', 'E G Bb C'],
      // only a sus chord refuses a 9th it does not write, not any chord without a 3rd
      ['C7no3/D', 'D C G Bb'],
      // Ab and G# are one key: played once, not an octave apart
      ['D7b5#11/E', 'E D F# Ab C'],
    ])('%s is %s', (input, expected) => {
      expect(names(parseCustomQuality(input).chord)).toBe(expected)
      expect(ignored(input)).toEqual([])
    })

    test.each([
      ['C7/F', '/F', 'C E G Bb'],
      ['C6/A', '/A', 'C E G A'],
      ['C13/A', '/A', 'C E G Bb D F A'],
      ['Csus4/F', '/F', 'C F G'],
      ['Csus2/D', '/D', 'C D G'],
      ['Csus4/D', '/D', 'C F G'],
      ['C5/G', '/G', 'C G'],
      ['C5/Bb', '/Bb', 'C G'],
      // only a major 9th goes unwritten, and never beside another 7th or 9th
      ['C/Db', '/Db', 'C E G'],
      ['C7/B', '/B', 'C E G Bb'],
      ['C7b9/D', '/D', 'C E G Bb Db'],
    ])('%s ignores its bass %s', (input, bass, expected) => {
      expect(names(parseCustomQuality(input).chord)).toBe(expected)
      expect(ignored(input)).toEqual([{ text: bass, ignored: true, isBass: true }])
    })

    test('keeps a valid bass in the segments, beside an ignored part', () => {
      const { chord, inputSegments } = parseCustomQuality('Cxyz/E')
      expect(names(chord)).toBe('E G C')
      expect(inputSegments).toEqual([
        { text: 'C', ignored: false },
        { text: 'xyz', ignored: true },
        { text: '/E', ignored: false, isBass: true },
      ])
    })

    test('gives the key of the root in root position, bass or not', () => {
      expect(parseCustomQuality('E7').rootMidi).toBe(64)
      expect(parseCustomQuality('E7/G#').rootMidi).toBe(64)
      expect(parseCustomQuality('E13/D').rootMidi).toBe(52) // moved an octave down
    })
  })
})
