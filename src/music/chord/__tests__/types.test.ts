import { describe, expect, test } from 'vitest'
import {
  type Interval,
  CHORD_QUALITIES,
  ChordQualityEnum,
  ChordQualityLabels,
} from '@/music/chord/types'
import {
  generateChordIntervalsFromCustomQuality,
  parseCustomQuality,
} from '@/music/chord/chordGenerator'
import { getEligibleChordQualities } from '@/music/chord/chordAnalyzer'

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
