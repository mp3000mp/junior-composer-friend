import { type Note, NOTE_LETTERS, SEMITONES_PER_OCTAVE } from '@/music/types'
import { type Chord, CHORD_QUALITIES, ChordQualityEnum, type Interval } from '@/music/chord/types'
import { getPitchClass } from '@/music/utils'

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
