import type { Note } from '@/music/types'
import {
  CHORD_QUALITIES,
  ChordQualityEnum,
  ChordQualityLabels,
  type Interval,
  isEleventh,
  isFifth,
  isNinth,
  isThirteenth,
} from '@/music/chord/types'
import { getPitchClass, noteToString } from '@/music/utils'

/** "C7", or "C/E" when the lowest note is not the root. */
export function chordName(root: Note, quality: ChordQualityEnum, bass?: Note): string {
  const name = noteToString(root) + ChordQualityLabels[quality]
  if (!bass || getPitchClass(bass) === getPitchClass(root)) return name
  return `${name}/${noteToString(bass)}`
}

const OMISSION_NAMES: [(interval: Interval) => boolean, string][] = [
  [isFifth, '5th'],
  [isNinth, '9th'],
  [isEleventh, '11th'],
]

/**
 * "no 5th, no 9th" for the optional intervals a voicing leaves out. A 13th chord drops its
 * 11th as a rule (it clashes with the 3rd), so that one goes unsaid.
 */
export function omissionLabel(quality: ChordQualityEnum, omitted: Interval[]): string {
  const hasThirteenth = CHORD_QUALITIES[quality].some(isThirteenth)
  return omitted
    .filter((interval) => !(hasThirteenth && isEleventh(interval)))
    .map((interval) => `no ${OMISSION_NAMES.find(([isDegree]) => isDegree(interval))![1]}`)
    .join(', ')
}
