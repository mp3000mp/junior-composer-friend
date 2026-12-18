import { type AlterationSide, type Note, NOTE_LETTERS, SEMITONES_PER_OCTAVE } from '@/music/types'
import {
  type Chord,
  CHORD_QUALITIES,
  ChordQualityEnum,
  getOptionalIntervals,
  Interval,
  isEleventh,
  isFifth,
  isNinth,
  isThirteenth,
  QUALITY_FREQUENCY_TIER,
} from '@/music/chord/types'
import { KEYBOARD_MIDI_MAX, KEYBOARD_MIDI_MIN } from '@/music/player/types'
import {
  getPitchClass,
  indexToNote,
  midiToPitchClass,
  transposeNoteByInterval,
} from '@/music/utils'

/** Spelled interval from the root, folded into one octave: letter steps and semitones. */
function getSpelledInterval(fromNote: Note, toNote: Note): Interval {
  const letterCount = NOTE_LETTERS.length
  return {
    diatonicSteps:
      (NOTE_LETTERS.indexOf(toNote.letter) - NOTE_LETTERS.indexOf(fromNote.letter) + letterCount) %
      letterCount,
    semitones:
      (getPitchClass(toNote) - getPitchClass(fromNote) + SEMITONES_PER_OCTAVE) %
      SEMITONES_PER_OCTAVE,
  }
}

/**
 * Qualities whose intervals are exactly the chord's, root = chord[0]. Matches the spelling
 * too, not only the pitches: B Eb F A is not B7b5 (that would be B D# F A).
 */
export function getEligibleChordQualities(chord: Chord): ChordQualityEnum[] {
  // todo: handle inverted chords
  const tonic = chord[0]
  const chordIntervals = chord.map((note) => getSpelledInterval(tonic, note))

  return (Object.keys(CHORD_QUALITIES) as ChordQualityEnum[]).filter(
    (chordQuality) =>
      CHORD_QUALITIES[chordQuality].length === chordIntervals.length &&
      CHORD_QUALITIES[chordQuality].every((interval) =>
        chordIntervals.some(
          (chordInterval) =>
            chordInterval.diatonicSteps === interval.diatonicSteps % NOTE_LETTERS.length &&
            chordInterval.semitones === interval.semitones % SEMITONES_PER_OCTAVE,
        ),
      ),
  )
}

// ---------------------------------------------------------------------------------------------
// From piano keys to a chord ("By notes" tab). Works on pitch classes: the keys carry no
// spelling, the notes are spelled afterwards from the root and the quality found.

/** Fewer distinct notes name no chord: no power chord, no interval. */
export const MIN_CHORD_NOTES = 3
/** The suggestions shown at most; one edit away, there are rarely more. */
export const MAX_CANDIDATES = 5

export type ChordMatch = {
  rootPc: number
  quality: ChordQualityEnum
  /** Optional intervals the voicing leaves out (see getOptionalIntervals). */
  omitted: Interval[]
}

/** One edit on the selection, as pitch classes: both set = a note moved by a semitone. */
export type ChordEdit = { add: number | null; remove: number | null }

export type ChordCandidate = ChordMatch & { edit: ChordEdit }

export type ChordAnalysis =
  | { status: 'tooFewNotes' }
  | { status: 'found'; match: ChordMatch; otherRoots: ChordMatch[] }
  | { status: 'notFound'; candidates: ChordCandidate[]; otherRoots: ChordMatch[] }

const QUALITY_ORDER = Object.values(ChordQualityEnum)

function fromRoot(pitchClass: number, rootPc: number): number {
  return (pitchClass - rootPc + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE
}

/** The omitted intervals when the pitch classes are this quality on this root, else null. */
function matchQuality(
  pitchClasses: Set<number>,
  rootPc: number,
  quality: ChordQualityEnum,
): Interval[] | null {
  const intervals = CHORD_QUALITIES[quality]
  const qualityPcs = intervals.map((interval) => interval.semitones % SEMITONES_PER_OCTAVE)
  for (const pitchClass of pitchClasses) {
    if (!qualityPcs.includes(fromRoot(pitchClass, rootPc))) return null
  }
  const optional = getOptionalIntervals(quality)
  const omitted = intervals.filter(
    (interval) => !pitchClasses.has((rootPc + interval.semitones) % SEMITONES_PER_OCTAVE),
  )
  return omitted.every((interval) => optional.includes(interval)) ? omitted : null
}

function compareMatches(a: ChordMatch, b: ChordMatch): number {
  return (
    a.omitted.length - b.omitted.length ||
    QUALITY_FREQUENCY_TIER[a.quality] - QUALITY_FREQUENCY_TIER[b.quality] ||
    QUALITY_ORDER.indexOf(a.quality) - QUALITY_ORDER.indexOf(b.quality)
  )
}

/** Every quality these pitch classes form on this root, fewest omitted intervals first. */
function findMatches(pitchClasses: Set<number>, rootPc: number): ChordMatch[] {
  if (pitchClasses.size < MIN_CHORD_NOTES || !pitchClasses.has(rootPc)) return []
  const matches: ChordMatch[] = []
  for (const quality of QUALITY_ORDER) {
    if (quality === ChordQualityEnum.Power) continue
    const omitted = matchQuality(pitchClasses, rootPc, quality)
    if (omitted) matches.push({ rootPc, quality, omitted })
  }
  return matches.sort(compareMatches)
}

const NATURAL_DEGREES: [(interval: Interval) => boolean, Interval][] = [
  [isFifth, Interval.Fifth],
  [isNinth, Interval.MajorNinth],
  [isEleventh, Interval.Eleventh],
  [isThirteenth, Interval.MajorThirteenth],
]

/** Altered 5th, 9th, 11th or 13th: a plainer chord is a likelier guess. */
function alteredCount(quality: ChordQualityEnum): number {
  return CHORD_QUALITIES[quality].filter((interval) =>
    NATURAL_DEGREES.some(
      ([isDegree, natural]) => isDegree(interval) && interval.semitones !== natural.semitones,
    ),
  ).length
}

function editRank(edit: ChordEdit): number {
  if (edit.add !== null && edit.remove !== null) return 0
  return edit.add !== null ? 1 : 2
}

function compareCandidates(a: ChordCandidate, b: ChordCandidate): number {
  return (
    editRank(a.edit) - editRank(b.edit) ||
    alteredCount(a.quality) - alteredCount(b.quality) ||
    compareMatches(a, b)
  )
}

/** Every selection one edit away; the root is never edited and at least 3 notes remain. */
function oneEditAway(pitchClasses: Set<number>, rootPc: number) {
  const edits: { pitchClasses: Set<number>; edit: ChordEdit }[] = []
  const without = (pc: number) => [...pitchClasses].filter((other) => other !== pc)
  for (const pc of pitchClasses) {
    if (pc === rootPc) continue
    for (const step of [-1, 1]) {
      const moved = (pc + step + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE
      // the root is selected, so a note never moves onto it
      if (pitchClasses.has(moved)) continue
      edits.push({
        pitchClasses: new Set([...without(pc), moved]),
        edit: { add: moved, remove: pc },
      })
    }
  }
  for (let pc = 0; pc < SEMITONES_PER_OCTAVE; pc++) {
    if (pitchClasses.has(pc)) continue
    edits.push({ pitchClasses: new Set([...pitchClasses, pc]), edit: { add: pc, remove: null } })
  }
  for (const pc of pitchClasses) {
    if (pc === rootPc) continue
    edits.push({ pitchClasses: new Set(without(pc)), edit: { add: null, remove: pc } })
  }
  return edits
}

function findCandidates(pitchClasses: Set<number>, rootPc: number): ChordCandidate[] {
  const bestByQuality = new Map<ChordQualityEnum, ChordCandidate>()
  for (const { pitchClasses: edited, edit } of oneEditAway(pitchClasses, rootPc)) {
    for (const match of findMatches(edited, rootPc)) {
      const candidate = { ...match, edit }
      const best = bestByQuality.get(match.quality)
      if (!best || compareCandidates(candidate, best) < 0)
        bestByQuality.set(match.quality, candidate)
    }
  }
  return [...bestByQuality.values()].sort(compareCandidates).slice(0, MAX_CANDIDATES)
}

/** The best chord on each other selected note, from the lowest key up. */
function findOtherRoots(midis: number[], rootPc: number): ChordMatch[] {
  const pitchClasses = new Set(midis.map(midiToPitchClass))
  const roots = [...new Set([...midis].sort((a, b) => a - b).map(midiToPitchClass))]
  return roots
    .filter((pc) => pc !== rootPc)
    .map((pc) => findMatches(pitchClasses, pc)[0])
    .filter((match) => match !== undefined)
}

/**
 * Names the selected keys as a chord on rootPc: found when every key belongs to one quality
 * and only optional intervals are missing; else the chords one edit away on the same root.
 */
export function analyzeChord(midis: number[], rootPc: number): ChordAnalysis {
  const pitchClasses = new Set(midis.map(midiToPitchClass))
  if (pitchClasses.size < MIN_CHORD_NOTES) return { status: 'tooFewNotes' }
  const otherRoots = findOtherRoots(midis, rootPc)
  // the root is one of the keys: an edit never adds it
  if (!pitchClasses.has(rootPc)) return { status: 'notFound', candidates: [], otherRoots }
  const match = findMatches(pitchClasses, rootPc)[0]
  if (match) return { status: 'found', match, otherRoots }
  return { status: 'notFound', candidates: findCandidates(pitchClasses, rootPc), otherRoots }
}

function foldIntoKeyboard(midi: number): number {
  if (midi < KEYBOARD_MIDI_MIN) return midi + SEMITONES_PER_OCTAVE
  if (midi > KEYBOARD_MIDI_MAX) return midi - SEMITONES_PER_OCTAVE
  return midi
}

/**
 * The keys once the edit is applied: a moved note moves each of its keys by a semitone (the
 * voicing and the bass stay), a removed note loses all its keys, an added note goes on the
 * first key above the lowest one, an octave lower past the top of the keyboard.
 */
export function applyEdit(midis: number[], edit: ChordEdit): number[] {
  const { add, remove } = edit
  let result = [...midis]
  if (add !== null && remove !== null) {
    const step = (add - remove + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE === 1 ? 1 : -1
    result = result.map((midi) =>
      midiToPitchClass(midi) === remove ? foldIntoKeyboard(midi + step) : midi,
    )
  } else if (remove !== null) {
    result = result.filter((midi) => midiToPitchClass(midi) !== remove)
  } else if (add !== null && result.length > 0) {
    const lowest = Math.min(...result)
    result.push(foldIntoKeyboard(lowest + fromRoot(add, midiToPitchClass(lowest))))
  }
  return [...new Set(result)].sort((a, b) => a - b)
}

function accidentalCost(root: Note, quality: ChordQualityEnum): number {
  // no black-key root needs a triple alteration in this vocabulary (checked for all of them)
  return CHORD_QUALITIES[quality].reduce(
    (cost, interval) => cost + transposeNoteByInterval(root, interval).alteration.length,
    0,
  )
}

/**
 * The root's spelling: a white key is natural; a black key follows the side when forced,
 * else the spelling whose chord has fewer accidentals (Bb major, not A# C## E#), flat on a tie.
 */
export function spellRoot(
  rootPc: number,
  quality: ChordQualityEnum | null,
  side: AlterationSide | null,
): Note {
  const sharp = indexToNote(rootPc)
  if (sharp.alteration === '') return sharp
  const flat = indexToNote(rootPc, true)
  if (side) return side === '#' ? sharp : flat
  if (!quality) return flat
  return accidentalCost(sharp, quality) < accidentalCost(flat, quality) ? sharp : flat
}

/** Each key spelled from the root by the quality's intervals; a key outside it by the side. */
export function spellKeys(
  midis: number[],
  root: Note,
  quality: ChordQualityEnum | null,
  side: AlterationSide | null,
): Map<number, Note> {
  const rootPc = getPitchClass(root)
  const preferFlats = (side ?? (root.alteration.includes('#') ? '#' : 'b')) === 'b'
  const spelled = new Map<number, Note>()
  for (const midi of midis) {
    const semitones = fromRoot(midiToPitchClass(midi), rootPc)
    const interval = quality
      ? CHORD_QUALITIES[quality].find((i) => i.semitones % SEMITONES_PER_OCTAVE === semitones)
      : undefined
    spelled.set(
      midi,
      interval
        ? transposeNoteByInterval(root, interval)
        : indexToNote(midiToPitchClass(midi), preferFlats),
    )
  }
  return spelled
}
