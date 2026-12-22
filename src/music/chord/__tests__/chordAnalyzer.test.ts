import { describe, expect, test } from 'vitest'
import {
  analyzeChord,
  applyEdit,
  type ChordMatch,
  getEligibleChordQualities,
  MAX_CANDIDATES,
  spellKeys,
  spellRoot,
} from '@/music/chord/chordAnalyzer'
import { type Chord, ChordQualityEnum } from '@/music/chord/types'
import type { Note, NoteString } from '@/music/types'
import { makeNote } from '../../../test-utils'
import { getPitchClass, noteFromString, noteToMidi, noteToString } from '@/music/utils'

describe('music/chordAnalyzer.ts', () => {
  const getEligibleChordQualitiesTestCases: {
    chord: Chord
    expected: ChordQualityEnum[]
  }[] = [
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G')],
      expected: [ChordQualityEnum.Major],
    },
    {
      chord: [makeNote('A'), makeNote('C'), makeNote('E')],
      expected: [ChordQualityEnum.Minor],
    },
    {
      chord: [makeNote('A'), makeNote('E'), makeNote('G'), makeNote('B')], // second <=> 9th
      expected: [ChordQualityEnum.SeventhSuspendedSecond],
    },
    {
      chord: [makeNote('B'), makeNote('D'), makeNote('F')],
      expected: [ChordQualityEnum.Diminished],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G', '#')],
      expected: [ChordQualityEnum.Augmented],
    },
    {
      chord: [makeNote('B'), makeNote('D'), makeNote('F', '#'), makeNote('A', '#')],
      expected: [ChordQualityEnum.MinorMajorSeventh],
    },
    {
      chord: [makeNote('D'), makeNote('F', '#'), makeNote('A', '#'), makeNote('C', '#')],
      expected: [ChordQualityEnum.AugmentedMajorSeventh],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G', '#'), makeNote('B', 'b')],
      expected: [ChordQualityEnum.AugmentedSeventh],
    },
    {
      chord: [makeNote('G', '#'), makeNote('B'), makeNote('D'), makeNote('F')],
      expected: [ChordQualityEnum.DiminishedSeventh],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('A')],
      expected: [ChordQualityEnum.MajorSixth],
    },
    {
      chord: [makeNote('A'), makeNote('C'), makeNote('E'), makeNote('F', '#')],
      expected: [ChordQualityEnum.MinorSixth],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('A'), makeNote('D')],
      expected: [ChordQualityEnum.MajorSixthNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('B', 'b'), makeNote('D')],
      expected: [ChordQualityEnum.MinorNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B'), makeNote('D')],
      expected: [ChordQualityEnum.MajorNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('B', 'b'), makeNote('D', 'b')],
      expected: [ChordQualityEnum.DominantSeventhFlatNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('D')],
      expected: [ChordQualityEnum.AddedNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('D')],
      expected: [ChordQualityEnum.MinorAddedNinth],
    },
    {
      chord: [makeNote('C'), makeNote('E'), makeNote('G'), makeNote('F')],
      expected: [ChordQualityEnum.AddedEleventh],
    },
    {
      chord: [makeNote('C'), makeNote('E', 'b'), makeNote('G'), makeNote('F')],
      expected: [ChordQualityEnum.MinorAddedEleventh],
    },
    {
      chord: [
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
      ],
      expected: [ChordQualityEnum.MinorEleventh],
    },
    {
      chord: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F', '#'),
      ],
      expected: [ChordQualityEnum.AugmentedEleventh],
    },
    {
      chord: [makeNote('G'), makeNote('B'), makeNote('D'), makeNote('F'), makeNote('A')],
      expected: [ChordQualityEnum.DominantNinth],
    },
    {
      chord: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
      ],
      expected: [ChordQualityEnum.DominantEleventh],
    },
    {
      chord: [
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B', 'b'),
        makeNote('D'),
        makeNote('F'),
        makeNote('A'),
      ],
      expected: [ChordQualityEnum.DominantThirteenth],
    },
    {
      chord: [
        makeNote('A'),
        makeNote('C'),
        makeNote('E'),
        makeNote('G'),
        makeNote('B'),
        makeNote('D'),
        makeNote('F', '#'),
      ],
      expected: [ChordQualityEnum.MinorThirteenth],
    },
  ]
  // a quality matches on spelled intervals, not only on pitch classes
  const spellingTestCases: { chord: Chord; expected: ChordQualityEnum[] }[] = [
    {
      // E is a 4th above B, not the 3rd of a 7b5 (D#)
      chord: [makeNote('B'), makeNote('E', 'b'), makeNote('F'), makeNote('A')],
      expected: [],
    },
    {
      // B is a 6th above D, not the dim 7th (Cb)
      chord: [makeNote('D'), makeNote('F'), makeNote('A', 'b'), makeNote('B')],
      expected: [],
    },
    {
      chord: [makeNote('D'), makeNote('F'), makeNote('A', 'b'), makeNote('C', 'b')],
      expected: [ChordQualityEnum.DiminishedSeventh],
    },
  ]
  getEligibleChordQualitiesTestCases.concat(spellingTestCases).forEach(({ chord, expected }) => {
    test(`getEligibleChordQualities with ${chord.map(noteToString).join(' ')}`, () => {
      const result = getEligibleChordQualities(chord)
      expect(result).toEqual(expected)
    })
  })
})

// "By notes" tab: keys are midis (C4 = 60), roots are pitch classes (C = 0)
const C3 = 48
const midi = (name: string) => {
  const [, note, octave] = /^([A-G](?:#|b)?)(\d)$/.exec(name)!
  return noteToMidi(noteFromString(note as NoteString), Number(octave))
}
const keys = (names: string) => names.split(' ').map(midi)
const pc = (name: string) => getPitchClass(noteFromString(name as NoteString))
const omittedSteps = (match: ChordMatch) => match.omitted.map((i) => i.diatonicSteps)

describe('analyzeChord', () => {
  test('needs 3 distinct notes (criterion 4)', () => {
    expect(analyzeChord(keys('C4 E4'), pc('C')).status).toBe('tooFewNotes')
    expect(analyzeChord(keys('C4 G4 C5'), pc('C')).status).toBe('tooFewNotes')
  })

  test('finds an inverted triad on its root, and on the lowest note offers the root (criterion 1)', () => {
    const onC = analyzeChord(keys('E3 G3 C4'), pc('C'))
    expect(onC).toMatchObject({ status: 'found', match: { quality: ChordQualityEnum.Major } })

    const onE = analyzeChord(keys('E3 G3 C4'), pc('E'))
    expect(onE.status).toBe('notFound')
    if (onE.status !== 'notFound') return
    expect(onE.otherRoots).toEqual([
      { rootPc: pc('C'), quality: ChordQualityEnum.Major, omitted: [] },
    ])
  })

  test('lists the chords on the other roots (criterion 2)', () => {
    const analysis = analyzeChord(keys('C4 E4 G4 A4'), pc('C'))
    expect(analysis).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.MajorSixth },
      otherRoots: [{ rootPc: pc('A'), quality: ChordQualityEnum.MinorSeventh }],
    })
  })

  test('a 7th chord may leave out its 5th, and then suggests nothing (criterion 3)', () => {
    const analysis = analyzeChord(keys('C4 E4 Bb4'), pc('C'))
    expect(analysis.status).toBe('found')
    if (analysis.status !== 'found') return
    expect(analysis.match.quality).toBe(ChordQualityEnum.DominantSeventh)
    expect(omittedSteps(analysis.match)).toEqual([4])
  })

  test('a triad or a 6th chord never leaves out its 5th: C E A is Am/C', () => {
    const analysis = analyzeChord(keys('C4 E4 A4'), pc('C'))
    expect(analysis.status).toBe('notFound')
    if (analysis.status !== 'notFound') return
    expect(analysis.otherRoots.map((m) => m.quality)).toEqual([ChordQualityEnum.Minor])
  })

  test('no chord one edit away (criterion 5)', () => {
    expect(analyzeChord(keys('C4 C#4 D4 D#4'), pc('C'))).toEqual({
      status: 'notFound',
      candidates: [],
      otherRoots: [],
    })
  })

  test('suggests a semitone move before a removal, never another root (criterion 6)', () => {
    const analysis = analyzeChord(keys('B3 D4 F4 G4'), pc('B'))
    expect(analysis.status).toBe('notFound')
    if (analysis.status !== 'notFound') return
    expect(analysis.otherRoots).toEqual([
      { rootPc: pc('G'), quality: ChordQualityEnum.DominantSeventh, omitted: [] },
    ])
    expect(analysis.candidates).toEqual([
      {
        rootPc: pc('B'),
        quality: ChordQualityEnum.DiminishedSeventh,
        omitted: [],
        edit: { add: pc('Ab'), remove: pc('G') },
      },
      {
        rootPc: pc('B'),
        quality: ChordQualityEnum.Diminished,
        omitted: [],
        edit: { add: null, remove: pc('G') },
      },
    ])
  })

  test('a 13th may leave out its 5th, 9th and 11th (criterion 7)', () => {
    const analysis = analyzeChord(keys('C4 E4 Bb4 D5 A5'), pc('C'))
    expect(analysis.status).toBe('found')
    if (analysis.status !== 'found') return
    expect(analysis.match.quality).toBe(ChordQualityEnum.DominantThirteenth)
    expect(omittedSteps(analysis.match)).toEqual([4, 10])
  })

  test('finds the new qualities (criterion 8)', () => {
    expect(analyzeChord(keys('C4 E4 G4 Bb4 D#5'), pc('C'))).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.DominantSeventhSharpNinth, omitted: [] },
    })
  })

  test('finds 7sus4b9, 13#11 and maj7sus2 (no 5th) from their keys', () => {
    expect(analyzeChord(keys('C4 F4 G4 Bb4 Db5'), pc('C'))).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.SeventhSuspendedFourthFlatNinth, omitted: [] },
    })
    expect(analyzeChord(keys('C4 E4 Bb4 D5 F#5 A5'), pc('C'))).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.DominantThirteenthSharpEleventh },
    })
    // a maj7sus2 leaves out its 5th like any 7th chord
    const thin = analyzeChord(keys('C4 D4 B4'), pc('C'))
    expect(thin).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.MajorSeventhSuspendedSecond },
    })
    if (thin.status === 'found') expect(omittedSteps(thin.match)).toEqual([4])
  })

  test('C E Gb Bb is C7b5', () => {
    expect(analyzeChord(keys('C4 E4 F#4 Bb4'), pc('C'))).toMatchObject({
      status: 'found',
      match: { quality: ChordQualityEnum.DominantSeventhFlatFifth, omitted: [] },
    })
  })

  test('a 9th named in the label is never left out: C E G Bb F# is no 9#11', () => {
    const analysis = analyzeChord(keys('C4 E4 G4 Bb4 F#5'), pc('C'))
    expect(analysis.status).toBe('notFound')
  })

  test('a root that is not among the keys gets no suggestion', () => {
    // C E G on D: adding D would make D9sus4, but an edit never adds the root
    expect(analyzeChord(keys('C4 E4 G4'), pc('D'))).toMatchObject({
      status: 'notFound',
      candidates: [],
    })
  })

  test('lists the other roots from the lowest key up', () => {
    const analysis = analyzeChord(keys('A3 C4 Eb4 Gb4'), pc('C'))
    expect(analysis.status).toBe('found')
    if (analysis.status !== 'found') return
    expect(analysis.otherRoots.map((m) => m.rootPc)).toEqual([pc('A'), pc('Eb'), pc('Gb')])
  })

  // guards the vocabulary to come: today no quality keeps fewer than 3 notes once its optional
  // ones are left out, so this also holds without the 3-note check on candidates
  test('a removal keeps 3 notes: C C# D offers nothing', () => {
    expect(analyzeChord(keys('C4 C#4 D4'), pc('C'))).toMatchObject({
      status: 'notFound',
      candidates: [],
    })
  })

  test('never edits the root and offers each quality once', () => {
    const analysis = analyzeChord(keys('C4 E4 F#4 G4'), pc('C'))
    expect(analysis.status).toBe('notFound')
    if (analysis.status !== 'notFound') return
    const qualities = analysis.candidates.map((c) => c.quality)
    expect(new Set(qualities).size).toBe(qualities.length)
    for (const { edit } of analysis.candidates) {
      expect(edit.remove).not.toBe(pc('C'))
    }
    // move F# to F (Cadd11), then add B (Cmaj7#11), then remove F# (C)
    expect(qualities).toEqual([
      ChordQualityEnum.AddedEleventh,
      ChordQualityEnum.MajorSeventhSharpEleventh,
      ChordQualityEnum.Major,
    ])
  })

  // moves are tried first, so first-found is already the best today: this guards the order
  test('keeps the best edit of each quality', () => {
    // C7sus2 is both "move Ab to G" and "remove Ab" (no 5th): the move ranks first
    const analysis = analyzeChord(keys('C4 D4 Ab4 Bb4'), pc('C'))
    expect(analysis).toMatchObject({
      status: 'notFound',
      candidates: [
        {
          quality: ChordQualityEnum.SeventhSuspendedSecond,
          edit: { add: pc('G'), remove: pc('Ab') },
        },
      ],
    })
  })

  describe('ranking of suggestions, one pair per key', () => {
    const qualitiesOf = (names: string, root: string) => {
      const analysis = analyzeChord(keys(names), pc(root))
      return analysis.status === 'notFound' ? analysis.candidates.map((c) => c.quality) : []
    }
    // each pair ties on the earlier keys, or wins on the key but loses on a later one
    const positions = (names: string, first: ChordQualityEnum, second: ChordQualityEnum) => {
      const list = qualitiesOf(names, 'C')
      return [list.indexOf(first), list.indexOf(second)]
    }

    test('shows the best 5 only: C E F# G Bb has 6 chords one edit away', () => {
      const list = qualitiesOf('C4 E4 F#4 G4 Bb4', 'C')
      expect(list).toHaveLength(MAX_CANDIDATES)
      // remove F# gives C7, remove G gives C7b5: removals come last, and C7 is plainer
      expect(list).toContain(ChordQualityEnum.DominantSeventh)
      expect(list).not.toContain(ChordQualityEnum.DominantSeventhFlatFifth)
    })

    test('edit type: a move before an addition, even with more alterations', () => {
      // move F to Gb gives Cdim (altered 5th); add G gives Cmadd11
      const [move, addition] = positions(
        'C4 Eb4 F4',
        ChordQualityEnum.Diminished,
        ChordQualityEnum.MinorAddedEleventh,
      )
      expect(move).toBe(0)
      expect(addition).toBeGreaterThan(move)
    })

    test('edit type: an addition before a removal, even for a rarer chord', () => {
      // add Bb gives C7b9; remove Db gives C
      const [addition, removal] = positions(
        'C4 Db4 E4 G4',
        ChordQualityEnum.DominantSeventhFlatNinth,
        ChordQualityEnum.Major,
      )
      expect(addition).toBeGreaterThanOrEqual(0)
      expect(removal).toBeGreaterThan(addition)
    })

    test('fewer altered notes first, for the same edit type, even for a rarer chord', () => {
      // move Gb to G gives Csus2; move D to Eb gives Cdim (a commoner triad, altered 5th)
      const [plain, altered] = positions(
        'C4 D4 Gb4',
        ChordQualityEnum.SuspendedSecond,
        ChordQualityEnum.Diminished,
      )
      expect(plain).toBe(0)
      expect(altered).toBeGreaterThan(plain)
    })

    test('an altered 11th counts as altered', () => {
      // add Bb: C7b9 (one altered) before C9#11 (one altered too, rarer), both before C7b5
      const [plain, altered] = positions(
        'C4 C#4 E4 F#4 Bb4',
        ChordQualityEnum.DominantSeventhFlatNinth,
        ChordQualityEnum.DominantSeventhFlatFifth,
      )
      expect(plain).toBeGreaterThanOrEqual(0)
      expect(altered).toBeGreaterThan(plain)
      expect(qualitiesOf('C4 C#4 E4 F#4 Bb4', 'C')).toEqual([
        ChordQualityEnum.DominantSeventhFlatNinth,
        ChordQualityEnum.AugmentedEleventh,
        ChordQualityEnum.DominantSeventhFlatFifth,
      ])
    })

    test('an altered 9th counts as altered, even against a rarer chord', () => {
      // Cm11 (plain, 11ths tier) before C7#9 (altered 9th, 9ths tier)
      expect(qualitiesOf('C4 Eb4 E4 F4 Bb4', 'C')).toEqual([
        ChordQualityEnum.DominantEleventh,
        ChordQualityEnum.MinorEleventh,
        ChordQualityEnum.DominantSeventhSharpNinth,
      ])
    })

    // no two found chords tie today (see types.test.ts): this key guards the vocabulary to come
    test('fewer omitted notes first, for the same edit type and alterations', () => {
      // add G gives Cadd9; add Bb gives C9 no 5th
      const [whole, omitting] = positions(
        'C4 D4 E4',
        ChordQualityEnum.AddedNinth,
        ChordQualityEnum.DominantNinth,
      )
      expect(whole).toBe(0)
      expect(omitting).toBeGreaterThan(whole)
    })

    test('the commoner quality first when all else ties', () => {
      // move F to E gives C6/9; move A to Bb gives C9sus4, rarer though first in the enum
      const [common, rarer] = positions(
        'C4 D4 F4 G4 A4',
        ChordQualityEnum.MajorSixthNinth,
        ChordQualityEnum.NinthSuspendedFourth,
      )
      expect(common).toBe(0)
      expect(rarer).toBeGreaterThan(common)
    })
  })
})

describe('applyEdit', () => {
  test('a moved note keeps its octave and the bass stays a bass (criterion 6b)', () => {
    const midis = keys('C3 E3 G#3 Bb3')
    expect(applyEdit(midis, { add: pc('G'), remove: pc('G#') })).toEqual(keys('C3 E3 G3 Bb3'))
    expect(applyEdit(midis, { add: pc('A'), remove: pc('G#') })).toEqual(keys('C3 E3 A3 Bb3'))
    expect(applyEdit(keys('E3 G3 C4'), { add: pc('Eb'), remove: pc('E') })).toEqual(
      keys('Eb3 G3 C4'),
    )
  })

  test('moves every key of the moved note, and removes every key of the removed one', () => {
    const midis = keys('C3 G3 E4 G4')
    expect(applyEdit(midis, { add: pc('Ab'), remove: pc('G') })).toEqual(keys('C3 Ab3 E4 Ab4'))
    expect(applyEdit(midis, { add: null, remove: pc('G') })).toEqual(keys('C3 E4'))
  })

  test('adds a note just above the lowest key', () => {
    expect(applyEdit(keys('C4 E4 G4'), { add: pc('Bb'), remove: null })).toEqual(
      keys('C4 E4 G4 Bb4'),
    )
  })

  test('adds a note an octave lower past the top of the keyboard (criterion 12)', () => {
    // the first C above A5 is C6, past B5
    expect(applyEdit(keys('A5 B5'), { add: pc('C'), remove: null })).toEqual(keys('C5 A5 B5'))
  })

  test('adds nothing to no key', () => {
    expect(applyEdit([], { add: pc('C'), remove: null })).toEqual([])
  })

  test('a move below the lowest key folds up an octave', () => {
    expect(applyEdit([C3, ...keys('E3 G3')], { add: pc('B'), remove: pc('C') })).toEqual(
      keys('E3 G3 B3'),
    )
  })
})

describe('spellRoot', () => {
  test('a white key is natural whatever the side', () => {
    expect(spellRoot(pc('C'), ChordQualityEnum.Major, '#')).toEqual(makeNote('C'))
  })

  test('a black key takes the spelling with fewer accidentals, flat on a tie (criterion 9)', () => {
    expect(spellRoot(pc('Bb'), ChordQualityEnum.Major, null)).toEqual(makeNote('B', 'b'))
    expect(spellRoot(pc('F#'), ChordQualityEnum.Major, null)).toEqual(makeNote('G', 'b'))
    expect(spellRoot(pc('F#'), ChordQualityEnum.Minor, null)).toEqual(makeNote('F', '#'))
    expect(spellRoot(pc('F#'), null, null)).toEqual(makeNote('G', 'b'))
  })

  test('the side, once chosen, wins', () => {
    expect(spellRoot(pc('Bb'), ChordQualityEnum.Major, '#')).toEqual(makeNote('A', '#'))
    expect(spellRoot(pc('F#'), ChordQualityEnum.Minor, 'b')).toEqual(makeNote('G', 'b'))
  })
})

describe('spellKeys', () => {
  test('spells the keys from the root by the quality (criterion 9)', () => {
    const spell = (root: Note, side: '#' | 'b' | null) =>
      [...spellKeys(keys('Bb3 D4 F4'), root, ChordQualityEnum.Major, side).values()].map(
        noteToString,
      )
    expect(spell(makeNote('B', 'b'), null)).toEqual(['Bb', 'D', 'F'])
    expect(spell(makeNote('A', '#'), '#')).toEqual(['A#', 'C##', 'E#'])
  })

  test('spells a key outside the quality by the side', () => {
    const spell = (side: '#' | 'b') =>
      noteToString(
        spellKeys(keys('C4 E4 G4 F#4'), makeNote('C'), ChordQualityEnum.Major, side).get(
          midi('F#4'),
        )!,
      )
    expect(spell('b')).toBe('Gb')
    expect(spell('#')).toBe('F#')
  })

  test('with no side, a key outside the quality follows the root: F#m + G# stays sharp', () => {
    const root = spellRoot(pc('F#'), ChordQualityEnum.Minor, null)
    const spelled = spellKeys(keys('F#4 A4 C#5 G#4'), root, ChordQualityEnum.Minor, null)
    expect([...spelled.values()].map(noteToString)).toEqual(['F#', 'A', 'C#', 'G#'])
  })

  test('with no quality, every key follows the side', () => {
    const spelled = spellKeys(keys('C4 C#4 D4'), makeNote('C'), null, '#')
    expect([...spelled.values()].map(noteToString)).toEqual(['C', 'C#', 'D'])
  })
})
