import { describe, expect, test } from 'vitest'
import {
  Interval,
  CHORD_QUALITIES,
  ChordQualityEnum,
  ChordQualityLabels,
  getOptionalIntervals,
} from '@/music/chord/types'
import {
  generateChordIntervalsFromCustomQuality,
  parseCustomQuality,
} from '@/music/chord/chordGenerator'
import {
  analyzeChord,
  getEligibleChordQualities,
  MIN_CHORD_NOTES,
} from '@/music/chord/chordAnalyzer'
import { SEMITONES_PER_OCTAVE } from '@/music/types'

// The chord vocabulary lives in two places: QUALITY_RULES (notation parser) and
// CHORD_QUALITIES / ChordQualityLabels (chord naming). These tests keep them in sync.
const bySemitones = (intervals: Interval[]) =>
  [...intervals].sort((a, b) => a.semitones - b.semitones)

describe('chord vocabulary: parser and analyzer agree', () => {
  for (const quality of Object.values(ChordQualityEnum) as ChordQualityEnum[]) {
    const label = ChordQualityLabels[quality]

    test(`label "C${label}" parses to the ${quality} intervals`, () => {
      expect(bySemitones(generateChordIntervalsFromCustomQuality(label))).toEqual(
        bySemitones(CHORD_QUALITIES[quality]),
      )
    })

    test(`label "C${label}" is fully recognized by the parser`, () => {
      const { error, inputSegments } = parseCustomQuality(`C${label}`)
      expect(error).toBeNull()
      expect(inputSegments.filter((s) => s.ignored)).toEqual([])
    })

    test(`chord parsed from "C${label}" is named ${quality}`, () => {
      const { chord } = parseCustomQuality(`C${label}`)
      expect(getEligibleChordQualities(chord)).toContain(quality)
    })
  }
})

describe('chord vocabulary: names', () => {
  // other spellings of the same chords, as a user may type them in "By notation"
  test.each([
    ['C7(#9)', ChordQualityEnum.DominantSeventhSharpNinth],
    ['C7(b5)', ChordQualityEnum.DominantSeventhFlatFifth],
    ['Cmaj7(#11)', ChordQualityEnum.MajorSeventhSharpEleventh],
    ['CΔ7#11', ChordQualityEnum.MajorSeventhSharpEleventh],
    ['Cm7(b9)', ChordQualityEnum.MinorSeventhFlatNinth],
    ['CΔ11', ChordQualityEnum.MajorEleventh],
    ['CM13', ChordQualityEnum.MajorThirteenth],
    ['C-6/9', ChordQualityEnum.MinorSixthNinth],
    ['C7-5', ChordQualityEnum.DominantSeventhFlatFifth],
    ['C-7b9', ChordQualityEnum.MinorSeventhFlatNinth],
    ['CM7+11', ChordQualityEnum.MajorSeventhSharpEleventh],
    ['C7(#5#9)', ChordQualityEnum.DominantSeventhSharpFifthSharpNinth],
    ['C7+5+9', ChordQualityEnum.DominantSeventhSharpFifthSharpNinth],
    ['C7#5(b9)', ChordQualityEnum.DominantSeventhSharpFifthFlatNinth],
    ['C-(maj9)', ChordQualityEnum.MinorMajorNinth],
    ['CmΔ9', ChordQualityEnum.MinorMajorNinth],
    ['Cø9', ChordQualityEnum.MinorNinthFlatFifth],
    ['Cm9(b5)', ChordQualityEnum.MinorNinthFlatFifth],
    ['CΔ9#11', ChordQualityEnum.MajorNinthSharpEleventh],
    ['Cmaj9(#11)', ChordQualityEnum.MajorNinthSharpEleventh],
    ['C13(#11)', ChordQualityEnum.DominantThirteenthSharpEleventh],
    ['C13(b9)', ChordQualityEnum.DominantThirteenthFlatNinth],
    ['C13sus', ChordQualityEnum.ThirteenthSuspendedFourth],
    ['C11sus4', ChordQualityEnum.NinthSuspendedFourth],
    ['CΔ7sus4', ChordQualityEnum.MajorSeventhSuspendedFourth],
    ['CM7sus2', ChordQualityEnum.MajorSeventhSuspendedSecond],
    ['C7sus4(b9)', ChordQualityEnum.SeventhSuspendedFourthFlatNinth],
  ])('"%s" is fully recognized and named %s', (input, quality) => {
    const { chord, inputSegments } = parseCustomQuality(input)
    expect(inputSegments.filter((s) => s.ignored)).toEqual([])
    expect(getEligibleChordQualities(chord)).toEqual([quality])
  })

  test('no two qualities share the same pitch classes on one root', () => {
    const pitchClassSets = (Object.values(ChordQualityEnum) as ChordQualityEnum[]).map((q) =>
      [...new Set(CHORD_QUALITIES[q].map((i) => i.semitones % 12))].sort((a, b) => a - b).join(),
    )
    expect(new Set(pitchClassSets).size).toBe(pitchClassSets.length)
  })
})

describe('getOptionalIntervals', () => {
  test.each([
    [ChordQualityEnum.Major, []],
    [ChordQualityEnum.MajorSixth, []],
    [ChordQualityEnum.AddedNinth, []],
    [ChordQualityEnum.DominantSeventh, [Interval.Fifth]],
    [ChordQualityEnum.DominantNinth, [Interval.Fifth]],
    [ChordQualityEnum.HalfDiminished, []],
    [ChordQualityEnum.DominantSeventhFlatFifth, []],
    [ChordQualityEnum.DominantEleventh, [Interval.Fifth, Interval.MajorNinth]],
    [ChordQualityEnum.AugmentedEleventh, [Interval.Fifth]],
    [ChordQualityEnum.DominantThirteenth, [Interval.Fifth, Interval.MajorNinth, Interval.Eleventh]],
    // a #11 defines the chord, like an altered 5th: only a natural 11th may go
    [ChordQualityEnum.DominantThirteenthSharpEleventh, [Interval.Fifth, Interval.MajorNinth]],
    [ChordQualityEnum.DominantThirteenthFlatNinth, [Interval.Fifth, Interval.Eleventh]],
    [ChordQualityEnum.ThirteenthSuspendedFourth, [Interval.Fifth, Interval.MajorNinth]],
    [ChordQualityEnum.MajorSeventhSuspendedFourth, [Interval.Fifth]],
  ])('%s may leave out %j', (quality, expected) => {
    expect(getOptionalIntervals(quality)).toEqual(expected)
  })

  test('never the root nor the third', () => {
    for (const quality of Object.values(ChordQualityEnum)) {
      const steps = getOptionalIntervals(quality).map((i) => i.diatonicSteps)
      expect(steps).not.toContain(0)
      expect(steps).not.toContain(2)
    }
  })

  // C E Gb Bb is C7b5 and could be another chord leaving notes out: the fewest omissions must
  // name it alone, or the "By notes" tab would pick one of two names by enum order
  test('a voicing leaving out optional notes has one best name on its root', () => {
    for (const quality of Object.values(ChordQualityEnum)) {
      if (quality === ChordQualityEnum.Power) continue
      const optional = getOptionalIntervals(quality)
      for (let mask = 0; mask < 1 << optional.length; mask++) {
        const left = CHORD_QUALITIES[quality].filter(
          (i) => !optional.some((o, bit) => o === i && mask & (1 << bit)),
        )
        const pitchClasses = new Set(left.map((i) => i.semitones % SEMITONES_PER_OCTAVE))
        if (pitchClasses.size < MIN_CHORD_NOTES) continue
        const analysis = analyzeChord(
          [...pitchClasses].map((pc) => 60 + pc),
          0,
        )
        expect(analysis.status, `${quality} without mask ${mask}`).toBe('found')
        if (analysis.status !== 'found') continue
        const omissions = CHORD_QUALITIES[quality].length - left.length
        if (analysis.match.quality !== quality) {
          expect(analysis.match.omitted.length, `${quality} without mask ${mask}`).toBeLessThan(
            omissions,
          )
        }
      }
    }
  })
})
