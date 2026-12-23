import { SplendidGrandPiano } from 'smplr'
import { KEYBOARD_MIDI_MAX, KEYBOARD_MIDI_MIN } from '@/music/player/types'
import { type Chord } from '@/music/chord/types'
import { chordToMidi } from '@/music/utils'

const NOTES_TO_LOAD = {
  notes: Array.from(
    { length: KEYBOARD_MIDI_MAX - KEYBOARD_MIDI_MIN + 1 },
    (_, i) => KEYBOARD_MIDI_MIN + i,
  ),
  velocityRange: [0, 127] as [number, number],
}

export type LoadProgress = { loaded: number; total: number }

export class Player {
  context: AudioContext | null = null
  piano: SplendidGrandPiano | null = null
  isInitialized: boolean = false
  volume: number = 0.7
  /** Called as the samples load; the UI plugs its state in here (see src/composables/usePlayer). */
  onLoadProgress: ((progress: LoadProgress) => void) | null = null

  private initialize() {
    if (this.isInitialized) {
      return
    }
    this.context = new AudioContext()
    this.piano = new SplendidGrandPiano(this.context, {
      notesToLoad: NOTES_TO_LOAD,
      onLoadProgress: (progress) => this.onLoadProgress?.(progress),
    })
    this.isInitialized = true
  }

  /** Starts loading the samples without waiting for the first note. */
  public preload() {
    this.initialize()
  }

  public setVolume(volume: number) {
    this.volume = volume
  }

  private play(midis: number[], durationMs: (index: number) => number, delayMs: number) {
    this.initialize()
    const { piano, context } = this
    if (!piano || !context) return

    if (context.state === 'suspended') {
      context.resume()
    }

    const startTime = context.currentTime
    midis.forEach((midi, i) => {
      piano.start({
        note: midi,
        velocity: Math.round(Math.sqrt(this.volume) * 127),
        duration: durationMs(i) / 1000,
        time: startTime + (delayMs * i) / 1000,
      })
    })
  }

  public playMidi(midi: number, durationMs: number) {
    this.play([midi], () => durationMs, 0)
  }

  /** Plays the chord as placed by chordToMidi; a delay > 0 arpeggiates it. */
  public playChord(chord: Chord, delayMs: number = 0, rootMidi?: number) {
    this.playMidis(chordToMidi(chord, rootMidi), delayMs)
  }

  /** Plays the keys in the given order; a delay > 0 arpeggiates them. */
  public playMidis(midis: number[], delayMs: number = 0) {
    if (midis.length === 0) {
      return
    }

    const playedChordDurationMs = 0 === delayMs ? 1000 : delayMs
    const totalDurationMs = midis.length * delayMs + playedChordDurationMs

    this.play(midis, (i) => totalDurationMs - delayMs * i, delayMs)
  }
}

export const player = new Player()
