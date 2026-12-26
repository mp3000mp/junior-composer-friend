import { NOTE_LETTERS, type Alteration, type NoteLetter, type Note } from '@/music/types'
import {
  chordToMidi,
  getPitchClass,
  noteAreEquals,
  semitonesAbove,
  transposeNoteByInterval,
} from '@/music/utils'
import {
  type ScaleIntervals,
  SCALE_INTERVALS,
  type NaturalDegree,
  ORDERED_DEGREES,
  ScaleEnum,
} from '@/music/scale/types'
import {
  type Chord,
  CHORD_STRUCTURES,
  ChordStructureEnum,
  Interval,
  OrderedNote,
} from '@/music/chord/types'

export function getScaleInterval(
  scaleIntervals: ScaleIntervals,
  fromIndex: number,
  toIndex: number,
): number {
  const scaleLength = scaleIntervals.length
  const sevenFrom = fromIndex % scaleLength
  const sevenTo = toIndex % scaleLength
  const numOctaves = toIndex > fromIndex ? Math.floor((toIndex - fromIndex) / scaleLength) : 0

  let semiToneSum = numOctaves * 12
  for (let i = sevenFrom; i !== sevenTo; i = (i + 1) % scaleLength) {
    semiToneSum += scaleIntervals[i]
  }

  return semiToneSum
}

export function generateChordFromScaleDegree(
  scaleRootNote: Note,
  scale: ScaleEnum,
  degree: NaturalDegree,
  chordStructure: ChordStructureEnum,
): Chord {
  const degreeIndex = ORDERED_DEGREES.indexOf(degree)
  const scaleIntervals = SCALE_INTERVALS[scale]
  const rootSemitones = getScaleInterval(scaleIntervals, 0, degreeIndex)
  const chordRoot = transposeNoteByInterval(scaleRootNote, {
    diatonicSteps: degreeIndex,
    semitones: rootSemitones,
  })

  const chordStructureDefinition = CHORD_STRUCTURES[chordStructure]
  const chord: Chord = []
  for (const orderedNote of chordStructureDefinition) {
    chord.push(
      transposeNoteByInterval(chordRoot, {
        diatonicSteps: orderedNote,
        semitones: getScaleInterval(scaleIntervals, degreeIndex, degreeIndex + orderedNote),
      }),
    )
  }

  return chord
}

/**
 * Chord members an inversion may put in the bass: the 3rd, 5th, 7th and 9th only. A 6th, 11th or
 * 13th in the bass is heard as another chord (C6/A has the keys of Am7), the 2nd or 4th of a sus
 * chord too (Csus4/F reads as Fsus2), and a power chord over its 5th is a bare 4th.
 */
const INVERSION_BASSES = [
  OrderedNote.Third,
  OrderedNote.Fifth,
  OrderedNote.Seventh,
  OrderedNote.Ninth,
]
const EXTENSIONS = [OrderedNote.Ninth, OrderedNote.Eleventh, OrderedNote.Thirteenth]

type ChordMember = { member: OrderedNote; note: Note }
/** A member the chord may have in the bass, with its note. */
export type InversionBass = ChordMember

function toMembers(chord: Chord, chordStructure: ChordStructureEnum): ChordMember[] {
  return CHORD_STRUCTURES[chordStructure].map((member, i) => ({ member, note: chord[i] }))
}

function getMemberBasses(members: ChordMember[]): InversionBass[] {
  const isPowerChord = members.every(({ member }) =>
    [OrderedNote.Tonic, OrderedNote.Fifth].includes(member),
  )
  return isPowerChord ? [] : members.filter(({ member }) => INVERSION_BASSES.includes(member))
}

/**
 * The chord with `bass` as its lowest note: the chord tones from the bass up to the 7th or 6th,
 * then the root, then the other notes in close position above the root, so that the 9th, 11th
 * and 13th still sound above it (C9/E is E G Bb C D, not E G Bb D C) and the chord stays within
 * the keyboard (E13/B is B D E F# G# A C#). A 9th in the bass is right under the root (C9/D is
 * D C E G Bb). `bass` may be a note the chord does not have (D/C is C D F# A). Each key sounds
 * once: C2/D has one D, and the Ab and G# of D7b5#11 would else land an octave apart.
 */
function voiceOverBass(members: ChordMember[], bass: InversionBass): Chord {
  const root = members[0].note
  const below = members.filter(({ member }) => member > bass.member && !EXTENSIONS.includes(member))
  const aboveRoot = ({ note }: ChordMember) =>
    semitonesAbove(getPitchClass(note), getPitchClass(root))
  const above = members
    .slice(1)
    .filter((m) => !below.includes(m))
    .sort((a, b) => aboveRoot(a) - aboveRoot(b))
  return [bass, ...below, members[0], ...above]
    .map(({ note }) => note)
    .filter((note, i, notes) => notes.findIndex((other) => noteAreEquals(other, note)) === i)
}

/** `chord` is in CHORD_STRUCTURES order for `chordStructure`, as generateChordFromScaleDegree gives it. */
export function getInversionBasses(
  chord: Chord,
  chordStructure: ChordStructureEnum,
): InversionBass[] {
  return getMemberBasses(toMembers(chord, chordStructure))
}

/** The chord over `bass`; unchanged when `bass` is null or not one of getInversionBasses. */
export function invertChord(
  chord: Chord,
  chordStructure: ChordStructureEnum,
  bass: OrderedNote | null,
): Chord {
  const members = toMembers(chord, chordStructure)
  const inversionBass = getMemberBasses(members).find(({ member }) => member === bass)
  return inversionBass ? voiceOverBass(members, inversionBass) : chord
}

type noteQuality = null | '' | 'b' | 'bb' | '#'
type DegreeKey =
  | 'second'
  | 'third'
  | 'fourth'
  | 'fifth'
  | 'sixth'
  | 'seventh'
  | 'ninth'
  | 'eleventh'
  | 'thirteenth'
type Degrees = Record<DegreeKey, noteQuality>

type QualityRule = {
  tokens: string[]
  firstCharOnly?: true
  notIfIncludes?: string[]
  notIfStartsWith?: string[]
  sets: Partial<Degrees>
}

// Rules are applied in order — later rules override earlier ones.
// Cascades come first (lower priority), explicit degree setters come after (higher priority).
const QUALITY_RULES: QualityRule[] = [
  // Extension cascades: imply b7 + all lower extensions
  {
    tokens: ['13'],
    // a b13 or add13 implies nothing: C7b13 is C E G Bb Ab
    notIfIncludes: ['add13', 'b13'],
    sets: { seventh: 'b', ninth: '', eleventh: '', thirteenth: '' },
  },
  // unlike 11, a #11 implies no 7th nor 9th: 7#11 and maj7#11 have no 9th, 9#11 names it
  {
    tokens: ['11'],
    notIfIncludes: ['add11', '#11', '+11'],
    sets: { seventh: 'b', ninth: '', eleventh: '' },
  },
  { tokens: ['9'], notIfIncludes: ['add9', '6/9', 'b9', '#9'], sets: { seventh: 'b', ninth: '' } },
  // the 2 of a sus2 is the 9th the cascades imply: C9sus2 is C D G Bb, not D twice
  { tokens: ['sus2'], sets: { ninth: null } },
  // likewise the 4 of a sus is their 11th: C13sus is C F G Bb D A; a written #11 or add11 stays
  { tokens: ['sus'], notIfIncludes: ['sus2'], sets: { eleventh: null } },

  // Explicit extensions (override cascades above)
  { tokens: ['b9'], sets: { ninth: 'b' } },
  { tokens: ['#9'], sets: { ninth: '#' } },
  { tokens: ['add9', '6/9'], sets: { ninth: '' } },
  { tokens: ['#11', '+11'], sets: { eleventh: '#' } },
  { tokens: ['add11'], sets: { eleventh: '' } },
  { tokens: ['b13'], sets: { thirteenth: 'b' } },
  { tokens: ['add13'], sets: { thirteenth: '' } },

  // Second
  { tokens: ['2', 'add2'], sets: { second: '' } },

  // Third
  {
    tokens: ['m', '-', '°', 'o', 'ø', 'Ø', 'd'],
    firstCharOnly: true,
    notIfStartsWith: ['maj'],
    sets: { third: 'b' },
  },
  { tokens: ['5'], firstCharOnly: true, sets: { third: null } },
  { tokens: ['no3', 'sus'], sets: { third: null } },

  // Sus2: second + no third (must come after the generic sus rule to override fourth='' for sus)
  { tokens: ['sus2'], sets: { third: null, second: '' } },

  // Fourth
  { tokens: ['4', 'add4'], sets: { fourth: '' } },
  { tokens: ['sus4', 'sus'], notIfIncludes: ['sus2'], sets: { fourth: '' } },

  // Fifth: diminished
  { tokens: ['°', 'o', 'ø', 'Ø'], firstCharOnly: true, sets: { fifth: 'b' } },
  { tokens: ['dim', '-5', 'b5', 'o5', '°5'], sets: { fifth: 'b' } },
  // Fifth: augmented
  { tokens: ['+'], firstCharOnly: true, sets: { fifth: '#' } },
  { tokens: ['aug', '+5', '#5', 'm+'], sets: { fifth: '#' } },

  // Sixth
  { tokens: ['6', '6/9'], sets: { sixth: '' } },

  // Seventh (explicit — must come after cascades to allow maj to override b7)
  { tokens: ['7', 'ø', 'Ø'], sets: { seventh: 'b' } },
  { tokens: ['maj', 'Maj', 'M', 'Δ'], sets: { seventh: '' } },
  { tokens: ['dim7', '°7', 'o7'], sets: { seventh: 'bb' } },

  // Notation characters (recognized but no effect on degrees)
  { tokens: ['/', '(', ')'], sets: {} },
]

const QUALITY_TOKENS_SORTED = [...new Set(QUALITY_RULES.flatMap((r) => r.tokens))].sort(
  (a, b) => b.length - a.length,
)

const FIRST_CHAR_TOKENS = new Set(
  QUALITY_RULES.filter((r) => r.firstCharOnly).flatMap((r) => r.tokens),
)

/**
 * Spellings read as another token, same length so that ignored positions stay aligned: a +9
 * past the first character is a #9 (C7+9); first, the + is the augmented fifth (C+9).
 */
function normalizeQuality(qualityStr: string): string {
  return qualityStr.replace(/(?<=.)\+9/gu, '#9')
}

function applyRules(rawQualityStr: string): Degrees {
  const qualityStr = normalizeQuality(rawQualityStr)
  const arr = Array.from(qualityStr)
  const degrees: Degrees = {
    second: null,
    third: '',
    fourth: null,
    fifth: '',
    sixth: null,
    seventh: null,
    ninth: null,
    eleventh: null,
    thirteenth: null,
  }

  for (const rule of QUALITY_RULES) {
    if (rule.notIfIncludes?.some((s) => qualityStr.includes(s))) continue
    if (rule.notIfStartsWith?.some((s) => qualityStr.startsWith(s))) continue

    const matches = rule.firstCharOnly
      ? rule.tokens.some((t) => t === arr[0])
      : rule.tokens.some((t) => qualityStr.includes(t))

    if (matches) Object.assign(degrees, rule.sets)
  }

  return degrees
}

export function generateChordIntervalsFromCustomQuality(qualityStr: string): Interval[] {
  const d = applyRules(qualityStr)
  const intervals: Interval[] = [Interval.Tonic]

  if (d.second !== null) intervals.push(Interval.MajorSecond)
  if (d.third !== null) intervals.push(d.third === 'b' ? Interval.MinorThird : Interval.MajorThird)
  if (d.fourth !== null) intervals.push(Interval.Fourth)
  if (d.fifth === 'b') intervals.push(Interval.DiminishedFifth)
  else if (d.fifth === '#') intervals.push(Interval.AugmentedFifth)
  else intervals.push(Interval.Fifth)
  if (d.sixth !== null) intervals.push(Interval.MajorSixth)
  if (d.seventh === 'bb') intervals.push(Interval.DiminishedSeventh)
  else if (d.seventh === 'b') intervals.push(Interval.MinorSeventh)
  else if (d.seventh === '') intervals.push(Interval.MajorSeventh)
  if (d.ninth !== null) {
    if (d.ninth === 'b') intervals.push(Interval.MinorNinth)
    else if (d.ninth === '#') intervals.push(Interval.AugmentedNinth)
    else intervals.push(Interval.MajorNinth)
  }
  if (d.eleventh !== null)
    intervals.push(d.eleventh === '#' ? Interval.AugmentedEleventh : Interval.Eleventh)
  if (d.thirteenth !== null)
    intervals.push(d.thirteenth === 'b' ? Interval.MinorThirteenth : Interval.MajorThirteenth)

  return intervals
}

function sanitizeCustomQuality(customQuality: string): string {
  const trimmed = customQuality.trim()
  if (trimmed.length === 0) return ''
  return (trimmed[0].toUpperCase() + trimmed.slice(1)).replace(/♭/g, 'b').replace(/♯/g, '#')
}

function parseRootAndQualityStr(sanitized: string): { root: Note; qualityStr: string } | null {
  const arr = Array.from(sanitized)
  const letter = arr[0]
  if (!(NOTE_LETTERS as string[]).includes(letter)) return null

  const root: Note = { letter: letter as NoteLetter, alteration: '' }
  let rest = arr.slice(1)
  if (rest.length > 0 && ['b', '#'].includes(rest[0])) {
    root.alteration = rest[0] as Alteration
    rest = rest.slice(1)
  }

  return { root, qualityStr: rest.join('') }
}

/** `isBass`: the "/F" of a slash chord, ignored when the chord cannot have it in the bass. */
export type InputSegment = { text: string; ignored: boolean; isBass?: true }

export type ChordParseResult = {
  /** From its lowest note: the bass of a slash chord, else the root. */
  chord: Chord
  /** The key of the root in root position, which a slash chord is placed around. */
  rootMidi?: number
  error: string | null
  inputSegments: InputSegment[]
}

function getIgnoredPositions(qualityStr: string): boolean[] {
  const chars = Array.from(normalizeQuality(qualityStr))
  const ignored = chars.map(() => true)

  for (const token of QUALITY_TOKENS_SORTED) {
    const tokenChars = Array.from(token)
    if (FIRST_CHAR_TOKENS.has(token)) {
      if (tokenChars.every((c, i) => ignored[i] && chars[i] === c)) {
        tokenChars.forEach((_, i) => (ignored[i] = false))
      }
    } else {
      outer: for (let i = 0; i <= chars.length - tokenChars.length; i++) {
        for (let j = 0; j < tokenChars.length; j++) {
          if (chars[i + j] !== tokenChars[j] || !ignored[i + j]) continue outer
        }
        tokenChars.forEach((_, j) => (ignored[i + j] = false))
        break // only first occurrence — the parser applies each rule once
      }
    }
  }

  return ignored
}

function buildInputSegments(root: Note, qualityStr: string): InputSegment[] {
  const segments: InputSegment[] = [{ text: root.letter + root.alteration, ignored: false }]
  const qualityChars = Array.from(qualityStr)
  const ignoredPositions = getIgnoredPositions(qualityStr)

  for (let i = 0; i < qualityChars.length; i++) {
    const isIgnored = ignoredPositions[i]
    const last = segments[segments.length - 1]
    if (last.ignored === isIgnored) {
      last.text += qualityChars[i]
    } else {
      segments.push({ text: qualityChars[i], ignored: isIgnored })
    }
  }

  return segments
}

/** Splits "7/G#" into its quality and its bass. The 9 of a 6/9 is no note: it stays in the quality. */
function splitBass(qualityStr: string): { quality: string; bassStr: string; bass: Note | null } {
  const match = /^(.*?)(\s*\/\s*([A-G])(bb?|##?)?)$/iu.exec(qualityStr)
  if (match === null) return { quality: qualityStr, bassStr: '', bass: null }
  const [, quality, bassStr, letter, alteration = ''] = match
  return {
    quality,
    bassStr,
    bass: {
      letter: letter.toUpperCase() as NoteLetter,
      alteration: alteration.toLowerCase() as Alteration,
    },
  }
}

/**
 * The member of the chord `bass` stands for, spelled as in the chord (E7/Ab gives G#), or null
 * when it cannot be in the bass. A chord written without them also takes a 7th (Am/G, D/C#) or,
 * unless it is a sus chord, a major 9th (F/G).
 */
function findBass(members: ChordMember[], bass: Note): InversionBass | null {
  const basses = getMemberBasses(members)
  if (basses.length === 0) return null

  const has = (member: OrderedNote) => members.some((m) => m.member === member)
  const isSus = !has(OrderedNote.Third) && (has(OrderedNote.Second) || has(OrderedNote.Fourth))
  const unwritten: Interval[] = []
  if (!has(OrderedNote.Seventh)) unwritten.push(Interval.MinorSeventh, Interval.MajorSeventh)
  if (!has(OrderedNote.Ninth) && !isSus) unwritten.push(Interval.MajorNinth)

  const candidates = [
    ...basses,
    ...unwritten.map((interval) => ({
      member: interval.diatonicSteps as OrderedNote,
      note: transposeNoteByInterval(members[0].note, interval),
    })),
  ]
  return candidates.find(({ note }) => noteAreEquals(note, bass)) ?? null
}

export function parseCustomQuality(input: string): ChordParseResult {
  const sanitized = sanitizeCustomQuality(input)
  if (sanitized.length === 0) return { chord: [], error: null, inputSegments: [] }

  const parsed = parseRootAndQualityStr(sanitized)
  if (parsed === null) {
    return {
      chord: [],
      error: `Invalid chord root: "${Array.from(sanitized)[0]}"`,
      inputSegments: [],
    }
  }

  const { quality, bassStr, bass } = splitBass(parsed.qualityStr)
  const members: ChordMember[] = generateChordIntervalsFromCustomQuality(quality).map(
    (interval) => ({
      member: interval.diatonicSteps as OrderedNote,
      note: transposeNoteByInterval(parsed.root, interval),
    }),
  )
  const rootPosition = members.map(({ note }) => note)
  const inversionBass = bass && findBass(members, bass)
  const inputSegments = buildInputSegments(parsed.root, quality)
  if (bass) {
    const ignored = inversionBass === null && !noteAreEquals(bass, parsed.root)
    inputSegments.push({ text: bassStr, ignored, isBass: true })
  }

  return {
    chord: inversionBass ? voiceOverBass(members, inversionBass) : rootPosition,
    rootMidi: chordToMidi(rootPosition)[0],
    error: null,
    inputSegments,
  }
}
