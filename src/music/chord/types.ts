import type { Note } from '@/music/types'

export enum OrderedNote {
  Tonic = 0,
  Second = 1,
  Third = 2,
  Fourth = 3,
  Fifth = 4,
  Sixth = 5,
  Seventh = 6,
  Ninth = 8,
  Eleventh = 10,
  Thirteenth = 12,
}

export type Interval = {
  diatonicSteps: number
  semitones: number
}

export const Interval = {
  Tonic: { diatonicSteps: 0, semitones: 0 },
  MinorSecond: { diatonicSteps: 1, semitones: 1 },
  MajorSecond: { diatonicSteps: 1, semitones: 2 },
  MinorThird: { diatonicSteps: 2, semitones: 3 },
  MajorThird: { diatonicSteps: 2, semitones: 4 },
  Fourth: { diatonicSteps: 3, semitones: 5 },
  DiminishedFifth: { diatonicSteps: 4, semitones: 6 },
  Fifth: { diatonicSteps: 4, semitones: 7 },
  AugmentedFifth: { diatonicSteps: 4, semitones: 8 },
  MinorSixth: { diatonicSteps: 5, semitones: 8 },
  MajorSixth: { diatonicSteps: 5, semitones: 9 },
  DiminishedSeventh: { diatonicSteps: 6, semitones: 9 },
  MinorSeventh: { diatonicSteps: 6, semitones: 10 },
  MajorSeventh: { diatonicSteps: 6, semitones: 11 },
  Octave: { diatonicSteps: 7, semitones: 12 },
  MinorNinth: { diatonicSteps: 8, semitones: 13 },
  MajorNinth: { diatonicSteps: 8, semitones: 14 },
  AugmentedNinth: { diatonicSteps: 8, semitones: 15 },
  DiminishedEleventh: { diatonicSteps: 10, semitones: 16 },
  Eleventh: { diatonicSteps: 10, semitones: 17 },
  AugmentedEleventh: { diatonicSteps: 10, semitones: 18 },
  MinorThirteenth: { diatonicSteps: 12, semitones: 20 },
  MajorThirteenth: { diatonicSteps: 12, semitones: 21 },
  AugmentedThirteenth: { diatonicSteps: 12, semitones: 22 },
} satisfies Record<string, Interval>

export type Chord = Note[]
export type StructuredChord = OrderedNote[]

export enum ChordStructureEnum {
  Power = 'power',
  Triad = 'triad',
  Tetrad = 'tetrad',
  Ninth = 'ninth',
  AddedNinth = 'addedNinth',
  SuspendedSecond = 'suspendedSecond',
  SeventhSuspendedSecond = 'seventhSuspendedSecond',
  Eleventh = 'eleventh',
  AddedEleventh = 'addedEleventh',
  SuspendedFourth = 'suspendedFourth',
  SeventhSuspendedFourth = 'seventhSuspendedFourth',
  NinthSuspendedFourth = 'ninthSuspendedFourth',
  Thirteenth = 'thirteenth',
  Sixth = 'sixth',
  SixthNinth = 'sixthNinth',
}

export const ChordStructureLabels: Record<ChordStructureEnum, string> = {
  [ChordStructureEnum.Power]: 'Power',
  [ChordStructureEnum.Triad]: 'Triad',
  [ChordStructureEnum.Tetrad]: 'Tetrad',
  [ChordStructureEnum.Ninth]: 'Ninth',
  [ChordStructureEnum.AddedNinth]: 'Added Ninth',
  [ChordStructureEnum.SuspendedSecond]: 'Suspended Second',
  [ChordStructureEnum.SeventhSuspendedSecond]: '7th Suspended Second',
  [ChordStructureEnum.Eleventh]: 'Eleventh',
  [ChordStructureEnum.AddedEleventh]: 'Added Eleventh',
  [ChordStructureEnum.SuspendedFourth]: 'Suspended Fourth',
  [ChordStructureEnum.SeventhSuspendedFourth]: '7th Suspended Fourth',
  [ChordStructureEnum.NinthSuspendedFourth]: '9th Suspended Fourth',
  [ChordStructureEnum.Thirteenth]: 'Thirteenth',
  [ChordStructureEnum.Sixth]: 'Sixth',
  [ChordStructureEnum.SixthNinth]: 'Sixth Ninth',
}

export const CHORD_STRUCTURES: Record<ChordStructureEnum, StructuredChord> = {
  [ChordStructureEnum.Power]: [OrderedNote.Tonic, OrderedNote.Fifth],
  [ChordStructureEnum.Triad]: [OrderedNote.Tonic, OrderedNote.Third, OrderedNote.Fifth],
  [ChordStructureEnum.Tetrad]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
  ],
  [ChordStructureEnum.Ninth]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
    OrderedNote.Ninth,
  ],
  [ChordStructureEnum.AddedNinth]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Ninth,
  ],
  [ChordStructureEnum.SuspendedSecond]: [OrderedNote.Tonic, OrderedNote.Second, OrderedNote.Fifth],
  [ChordStructureEnum.SeventhSuspendedSecond]: [
    OrderedNote.Tonic,
    OrderedNote.Second,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
  ],
  [ChordStructureEnum.Eleventh]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
    OrderedNote.Ninth,
    OrderedNote.Eleventh,
  ],
  [ChordStructureEnum.AddedEleventh]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Eleventh,
  ],
  [ChordStructureEnum.SuspendedFourth]: [OrderedNote.Tonic, OrderedNote.Fourth, OrderedNote.Fifth],
  [ChordStructureEnum.SeventhSuspendedFourth]: [
    OrderedNote.Tonic,
    OrderedNote.Fourth,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
  ],
  [ChordStructureEnum.NinthSuspendedFourth]: [
    OrderedNote.Tonic,
    OrderedNote.Fourth,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
    OrderedNote.Ninth,
  ],
  [ChordStructureEnum.Thirteenth]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Seventh,
    OrderedNote.Ninth,
    OrderedNote.Eleventh,
    OrderedNote.Thirteenth,
  ],
  [ChordStructureEnum.Sixth]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Sixth,
  ],
  [ChordStructureEnum.SixthNinth]: [
    OrderedNote.Tonic,
    OrderedNote.Third,
    OrderedNote.Fifth,
    OrderedNote.Sixth,
    OrderedNote.Ninth,
  ],
}

export enum ChordQualityEnum {
  Power = 'power',
  Major = 'major',
  Minor = 'minor',
  Diminished = 'diminished',
  Augmented = 'augmented',
  MajorSeventh = 'majorSeventh',
  MinorSeventh = 'minorSeventh',
  DominantSeventh = 'dominantSeventh',
  HalfDiminished = 'halfDiminished',
  MinorMajorSeventh = 'minorMajorSeventh',
  AugmentedMajorSeventh = 'augmentedMajorSeventh',
  AugmentedSeventh = 'augmentedSeventh',
  DiminishedSeventh = 'diminishedSeventh',
  SuspendedSecond = 'suspendedSecond',
  SeventhSuspendedSecond = 'seventhSuspendedSecond',
  SuspendedFourth = 'suspendedFourth',
  SeventhSuspendedFourth = 'seventhSuspendedFourth',
  NinthSuspendedFourth = 'ninthSuspendedFourth',
  MajorSixth = 'majorSixth',
  MinorSixth = 'minorSixth',
  MajorSixthNinth = 'majorSixthNinth',
  DominantNinth = 'dominantNinth',
  MinorNinth = 'minorNinth',
  MajorNinth = 'majorNinth',
  DominantSeventhFlatNinth = 'dominantSeventhFlatNinth',
  AddedNinth = 'addedNinth',
  MinorAddedNinth = 'minorAddedNinth',
  DominantEleventh = 'dominantEleventh',
  MinorEleventh = 'minorEleventh',
  AddedEleventh = 'addedEleventh',
  MinorAddedEleventh = 'minorAddedEleventh',
  AugmentedEleventh = 'augmentedEleventh',
  DominantThirteenth = 'dominantThirteenth',
  MinorThirteenth = 'minorThirteenth',
  DominantSeventhSharpNinth = 'dominantSeventhSharpNinth',
  DominantSeventhFlatFifth = 'dominantSeventhFlatFifth',
  MajorSeventhSharpEleventh = 'majorSeventhSharpEleventh',
  MinorSeventhFlatNinth = 'minorSeventhFlatNinth',
  MajorEleventh = 'majorEleventh',
  MajorThirteenth = 'majorThirteenth',
  MinorSixthNinth = 'minorSixthNinth',
}

export const ChordQualityLabels: Record<ChordQualityEnum, string> = {
  [ChordQualityEnum.Power]: '5',
  [ChordQualityEnum.Major]: '',
  [ChordQualityEnum.Minor]: 'm',
  [ChordQualityEnum.Diminished]: 'dim',
  [ChordQualityEnum.Augmented]: 'aug',
  [ChordQualityEnum.MajorSeventh]: 'maj7',
  [ChordQualityEnum.MinorSeventh]: 'm7',
  [ChordQualityEnum.DominantSeventh]: '7',
  [ChordQualityEnum.HalfDiminished]: 'm7b5',
  [ChordQualityEnum.MinorMajorSeventh]: 'm(maj7)',
  [ChordQualityEnum.AugmentedMajorSeventh]: 'maj7#5',
  [ChordQualityEnum.AugmentedSeventh]: '7#5',
  [ChordQualityEnum.DiminishedSeventh]: 'dim7',
  [ChordQualityEnum.SuspendedSecond]: 'sus2',
  [ChordQualityEnum.SeventhSuspendedSecond]: '7sus2',
  [ChordQualityEnum.SuspendedFourth]: 'sus4',
  [ChordQualityEnum.SeventhSuspendedFourth]: '7sus4',
  [ChordQualityEnum.NinthSuspendedFourth]: '9sus4',
  [ChordQualityEnum.MajorSixth]: '6',
  [ChordQualityEnum.MinorSixth]: 'm6',
  [ChordQualityEnum.MajorSixthNinth]: '6/9',
  [ChordQualityEnum.DominantNinth]: '9',
  [ChordQualityEnum.MinorNinth]: 'm9',
  [ChordQualityEnum.MajorNinth]: 'maj9',
  [ChordQualityEnum.DominantSeventhFlatNinth]: '7b9',
  [ChordQualityEnum.AddedNinth]: 'add9',
  [ChordQualityEnum.MinorAddedNinth]: 'madd9',
  [ChordQualityEnum.DominantEleventh]: '11',
  [ChordQualityEnum.MinorEleventh]: 'm11',
  [ChordQualityEnum.AddedEleventh]: 'add11',
  [ChordQualityEnum.MinorAddedEleventh]: 'madd11',
  [ChordQualityEnum.AugmentedEleventh]: '9#11',
  [ChordQualityEnum.DominantThirteenth]: '13',
  [ChordQualityEnum.MinorThirteenth]: 'm13',
  [ChordQualityEnum.DominantSeventhSharpNinth]: '7#9',
  [ChordQualityEnum.DominantSeventhFlatFifth]: '7b5',
  [ChordQualityEnum.MajorSeventhSharpEleventh]: 'maj7#11',
  [ChordQualityEnum.MinorSeventhFlatNinth]: 'm7b9',
  [ChordQualityEnum.MajorEleventh]: 'maj11',
  [ChordQualityEnum.MajorThirteenth]: 'maj13',
  [ChordQualityEnum.MinorSixthNinth]: 'm6/9',
}

export const CHORD_QUALITIES: Record<ChordQualityEnum, Interval[]> = {
  [ChordQualityEnum.Power]: [Interval.Tonic, Interval.Fifth],
  [ChordQualityEnum.Major]: [Interval.Tonic, Interval.MajorThird, Interval.Fifth],
  [ChordQualityEnum.Minor]: [Interval.Tonic, Interval.MinorThird, Interval.Fifth],
  [ChordQualityEnum.Diminished]: [Interval.Tonic, Interval.MinorThird, Interval.DiminishedFifth],
  [ChordQualityEnum.Augmented]: [Interval.Tonic, Interval.MajorThird, Interval.AugmentedFifth],
  [ChordQualityEnum.MajorSeventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
  ],
  [ChordQualityEnum.MinorSeventh]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.DominantSeventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.HalfDiminished]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.DiminishedFifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.MinorMajorSeventh]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
  ],
  [ChordQualityEnum.AugmentedMajorSeventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.AugmentedFifth,
    Interval.MajorSeventh,
  ],
  [ChordQualityEnum.AugmentedSeventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.AugmentedFifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.DiminishedSeventh]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.DiminishedFifth,
    Interval.DiminishedSeventh,
  ],
  [ChordQualityEnum.SuspendedSecond]: [Interval.Tonic, Interval.MajorSecond, Interval.Fifth],
  [ChordQualityEnum.SeventhSuspendedSecond]: [
    Interval.Tonic,
    Interval.MajorSecond,
    Interval.Fifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.SuspendedFourth]: [Interval.Tonic, Interval.Fourth, Interval.Fifth],
  [ChordQualityEnum.SeventhSuspendedFourth]: [
    Interval.Tonic,
    Interval.Fourth,
    Interval.Fifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.NinthSuspendedFourth]: [
    Interval.Tonic,
    Interval.Fourth,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.MajorSixth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSixth,
  ],
  [ChordQualityEnum.MinorSixth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MajorSixth,
  ],
  [ChordQualityEnum.MajorSixthNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSixth,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.DominantNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.MinorNinth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.MajorNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.DominantSeventhFlatNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MinorNinth,
  ],
  [ChordQualityEnum.AddedNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.MinorAddedNinth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MajorNinth,
  ],
  [ChordQualityEnum.DominantEleventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
  ],
  [ChordQualityEnum.MinorEleventh]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
  ],
  [ChordQualityEnum.AddedEleventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.Eleventh,
  ],
  [ChordQualityEnum.MinorAddedEleventh]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.Eleventh,
  ],
  [ChordQualityEnum.AugmentedEleventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
    Interval.AugmentedEleventh, // todo augmented fourth
  ],
  [ChordQualityEnum.DominantThirteenth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
    Interval.MajorThirteenth,
  ],
  [ChordQualityEnum.MinorThirteenth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
    Interval.MajorThirteenth,
  ],
  [ChordQualityEnum.DominantSeventhSharpNinth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.AugmentedNinth,
  ],
  [ChordQualityEnum.DominantSeventhFlatFifth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.DiminishedFifth,
    Interval.MinorSeventh,
  ],
  [ChordQualityEnum.MajorSeventhSharpEleventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
    Interval.AugmentedEleventh,
  ],
  [ChordQualityEnum.MinorSeventhFlatNinth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MinorSeventh,
    Interval.MinorNinth,
  ],
  [ChordQualityEnum.MajorEleventh]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
  ],
  [ChordQualityEnum.MajorThirteenth]: [
    Interval.Tonic,
    Interval.MajorThird,
    Interval.Fifth,
    Interval.MajorSeventh,
    Interval.MajorNinth,
    Interval.Eleventh,
    Interval.MajorThirteenth,
  ],
  [ChordQualityEnum.MinorSixthNinth]: [
    Interval.Tonic,
    Interval.MinorThird,
    Interval.Fifth,
    Interval.MajorSixth,
    Interval.MajorNinth,
  ],
}

// which degree of the chord an interval is, whatever its alteration
export const isFifth = (interval: Interval) =>
  interval.diatonicSteps === Interval.Fifth.diatonicSteps
const isSeventh = (interval: Interval) =>
  interval.diatonicSteps === Interval.MinorSeventh.diatonicSteps
export const isNinth = (interval: Interval) =>
  interval.diatonicSteps === Interval.MajorNinth.diatonicSteps
export const isEleventh = (interval: Interval) =>
  interval.diatonicSteps === Interval.Eleventh.diatonicSteps
export const isThirteenth = (interval: Interval) =>
  interval.diatonicSteps === Interval.MajorThirteenth.diatonicSteps

/**
 * Intervals a voicing may leave out and still be named by this quality: the perfect fifth in
 * chords with a 7th (not in triads, 6, add9…: C E A must read Am/C, not "C6 no 5th"), the 9th
 * when an 11th or 13th is there, unless the label names it (9#11), and the 11th in 13th chords.
 * Never the third nor an altered fifth: they define the quality.
 */
export function getOptionalIntervals(quality: ChordQualityEnum): Interval[] {
  const intervals = CHORD_QUALITIES[quality]
  const hasSeventh = intervals.some(isSeventh)
  const hasEleventh = intervals.some(isEleventh)
  const hasThirteenth = intervals.some(isThirteenth)
  const namesNinth = ChordQualityLabels[quality].includes('9')
  return intervals.filter(
    (interval) =>
      (hasSeventh && interval === Interval.Fifth) ||
      (isNinth(interval) && (hasEleventh || hasThirteenth) && !namesNinth) ||
      (isEleventh(interval) && hasThirteenth),
  )
}

/**
 * How common a quality is, lower first: the last tie-break between suggestions, so that a
 * plain triad comes before a 13th. Typed per quality so that a new one cannot be forgotten.
 */
export const QUALITY_FREQUENCY_TIER: Record<ChordQualityEnum, number> = {
  [ChordQualityEnum.Major]: 0,
  [ChordQualityEnum.Minor]: 0,
  [ChordQualityEnum.Diminished]: 0,
  [ChordQualityEnum.Augmented]: 0,
  [ChordQualityEnum.DominantSeventh]: 1,
  [ChordQualityEnum.MinorSeventh]: 1,
  [ChordQualityEnum.MajorSeventh]: 1,
  [ChordQualityEnum.HalfDiminished]: 1,
  [ChordQualityEnum.DiminishedSeventh]: 1,
  [ChordQualityEnum.MajorSixth]: 2,
  [ChordQualityEnum.MinorSixth]: 2,
  [ChordQualityEnum.SuspendedSecond]: 2,
  [ChordQualityEnum.SuspendedFourth]: 2,
  [ChordQualityEnum.SeventhSuspendedSecond]: 2,
  [ChordQualityEnum.SeventhSuspendedFourth]: 2,
  [ChordQualityEnum.AddedNinth]: 2,
  [ChordQualityEnum.MinorAddedNinth]: 2,
  [ChordQualityEnum.AddedEleventh]: 2,
  [ChordQualityEnum.MinorAddedEleventh]: 2,
  [ChordQualityEnum.MajorSixthNinth]: 2,
  [ChordQualityEnum.MinorSixthNinth]: 2,
  [ChordQualityEnum.MinorMajorSeventh]: 3,
  [ChordQualityEnum.AugmentedMajorSeventh]: 3,
  [ChordQualityEnum.AugmentedSeventh]: 3,
  [ChordQualityEnum.DominantSeventhFlatFifth]: 3,
  [ChordQualityEnum.DominantNinth]: 3,
  [ChordQualityEnum.MinorNinth]: 3,
  [ChordQualityEnum.MajorNinth]: 3,
  [ChordQualityEnum.DominantSeventhFlatNinth]: 3,
  [ChordQualityEnum.DominantSeventhSharpNinth]: 3,
  [ChordQualityEnum.MinorSeventhFlatNinth]: 3,
  [ChordQualityEnum.NinthSuspendedFourth]: 3,
  [ChordQualityEnum.DominantEleventh]: 4,
  [ChordQualityEnum.MinorEleventh]: 4,
  [ChordQualityEnum.MajorEleventh]: 4,
  [ChordQualityEnum.AugmentedEleventh]: 4,
  [ChordQualityEnum.MajorSeventhSharpEleventh]: 4,
  [ChordQualityEnum.DominantThirteenth]: 4,
  [ChordQualityEnum.MinorThirteenth]: 4,
  [ChordQualityEnum.MajorThirteenth]: 4,
  // never suggested: the analysis needs 3 notes
  [ChordQualityEnum.Power]: 5,
}
