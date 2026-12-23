<script setup lang="ts">
import { computed, onMounted, onUnmounted, type Ref, ref, watch } from 'vue'
import { onClickOutside } from '@vueuse/core'
import PianoKey from '@/components/piano/PianoKey.vue'
import { type Note, SEMITONES_PER_OCTAVE } from '@/music/types'
import {
  KEY_PLAY_DURATION_MS,
  KEYBOARD_OCTAVE_MAX,
  KEYBOARD_OCTAVE_MIN,
} from '@/music/player/types'
import { type Chord } from '@/music/chord/types'
import { type Scale } from '@/music/scale/types'
import {
  isPianoLoaded,
  pianoLoadPercent,
  pianoLoadProgress,
  usePlayer,
} from '@/composables/usePlayer'
import {
  chordToMidi,
  getPitchClass,
  indexToNote,
  midiToPitchClass,
  noteAreEquals,
} from '@/music/utils'

const player = usePlayer()

/** Keys to add and remove, and the root they would have, shown while a chord is hovered. */
export type PianoPreview = { add: number[]; remove: number[]; root?: number }

export type PianoLayoutProp = {
  scale: Scale
  chord: Chord
  /**
   * Selection mode when set: keys are picked by clicking (v-model:selected), named from
   * `labels`, and play/arpeggio play them as they are. Without it the piano shows `chord`.
   */
  selected?: number[]
  labels?: Map<number, Note>
  /** Selection mode: the root of the chord named from the selected keys. */
  rootPitchClass?: number | null
  /**
   * Chord mode: the key of the root of `chord` in root position, when `chord` may be inverted
   * (its root is not chord[0]). That root is marked, and the bass is placed just under it.
   */
  rootMidi?: number
  /** Keys to add / remove, marked while a suggestion is hovered. */
  preview?: PianoPreview | null
}

const props = defineProps<PianoLayoutProp>()
const emit = defineEmits<{ 'update:selected': [midis: number[]] }>()

const isSelectionMode = computed(() => props.selected !== undefined)

type KeyNote = {
  isFormerRoot: boolean
  isToAdd: boolean
  isToRemove: boolean
  isHighlighted: boolean
  isPlayed: boolean
  isChordRoot: boolean
  isScaleRoot: boolean
  isBlack: boolean
  note: Note
  midi: number
}

const scalePitchClasses = computed(() => props.scale.map(getPitchClass))

// midi -> spelled chord note, placed exactly where the player will play it
const chordNotesByMidi = computed(() => {
  const midis = chordToMidi(props.chord, props.rootMidi)
  return new Map(midis.map((midi, i) => [midi, props.chord[i]]))
})

const pianoNotes = computed(() => {
  const keyNotes: KeyNote[] = []
  for (let octave = KEYBOARD_OCTAVE_MIN; octave <= KEYBOARD_OCTAVE_MAX; octave++) {
    for (let semitone = 0; semitone < SEMITONES_PER_OCTAVE; semitone++) {
      const chromaticNote = indexToNote(semitone)
      const midi = (octave + 1) * SEMITONES_PER_OCTAVE + semitone
      if (isSelectionMode.value) {
        keyNotes.push({
          isToAdd: props.preview?.add.includes(midi) ?? false,
          isToRemove: props.preview?.remove.includes(midi) ?? false,
          isHighlighted: false,
          isPlayed: props.selected!.includes(midi),
          isChordRoot: semitone === (props.preview?.root ?? props.rootPitchClass),
          isFormerRoot:
            props.preview?.root !== undefined &&
            props.preview.root !== props.rootPitchClass &&
            semitone === props.rootPitchClass,
          isScaleRoot: false,
          isBlack: chromaticNote.alteration === '#',
          note: props.labels?.get(midi) ?? chromaticNote,
          midi,
        })
        continue
      }
      const chordNote = chordNotesByMidi.value.get(midi)
      keyNotes.push({
        isToAdd: false,
        isToRemove: false,
        isFormerRoot: false,
        isHighlighted: scalePitchClasses.value.includes(semitone),
        isPlayed: chordNote !== undefined,
        isChordRoot:
          props.rootMidi !== undefined
            ? semitone === midiToPitchClass(props.rootMidi)
            : props.chord.length > 0 && noteAreEquals(chromaticNote, props.chord[0]),
        isScaleRoot: props.scale.length > 0 && noteAreEquals(chromaticNote, props.scale[0]),
        isBlack: chromaticNote.alteration === '#',
        note: chordNote ?? chromaticNote,
        midi,
      })
    }
  }
  return keyNotes
})

const ARPEGGIO_DELAY_MS = 400

function play(delayMs: number) {
  if (isSelectionMode.value) {
    // what is shown is what is heard: the keys as they are, bass first
    player.playMidis(
      [...props.selected!].sort((a, b) => a - b),
      delayMs,
    )
    return
  }
  player.playChord(props.chord, delayMs, props.rootMidi)
}
function playPlainChord() {
  play(0)
}
function playArpeggiatedChord() {
  play(ARPEGGIO_DELAY_MS)
}

/** Selecting a key plays it; deselecting is silent. */
function toggleKey(midi: number) {
  const selected = props.selected ?? []
  if (selected.includes(midi)) {
    emit(
      'update:selected',
      selected.filter((m) => m !== midi),
    )
    return
  }
  player.playMidi(midi, KEY_PLAY_DURATION_MS)
  emit(
    'update:selected',
    [...selected, midi].sort((a, b) => a - b),
  )
}

const volumeRange = 100
const volumeSliderShown = ref(false)
const volume = ref(Math.round(player.volume * volumeRange))
function toggleVolumeSlider() {
  volumeSliderShown.value = !volumeSliderShown.value
}
function hideVolumeSlider() {
  volumeSliderShown.value = false
}
watch(volume, () => {
  player.setVolume(volume.value / volumeRange)
})

function handleKeypress(e: KeyboardEvent) {
  if (e.code === 'Escape') {
    hideVolumeSlider()
  }
}
onMounted(() => {
  player.preload()
  window.addEventListener('keydown', handleKeypress)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeypress)
})

const volumeContainer: Ref<HTMLElement | null> = ref(null)
onClickOutside(volumeContainer, () => hideVolumeSlider())
</script>

<template>
  <div class="piano-layout">
    <div class="piano-keyboard-scroll">
      <div class="piano-keyboard" :class="{ loading: !isPianoLoaded }">
        <piano-key
          v-for="keyNote in pianoNotes"
          :key="keyNote.midi"
          :is-highlighted="keyNote.isHighlighted"
          :is-played="keyNote.isPlayed"
          :is-chord-root="keyNote.isChordRoot"
          :is-scale-root="keyNote.isScaleRoot"
          :is-black="keyNote.isBlack"
          :note="keyNote.note"
          :midi="keyNote.midi"
          :selectable="isSelectionMode"
          :is-to-add="keyNote.isToAdd"
          :is-to-remove="keyNote.isToRemove"
          :is-former-root="keyNote.isFormerRoot"
          @toggle="toggleKey"
        />
      </div>
    </div>
    <div class="piano-controls mt-2">
      <template v-if="!isPianoLoaded">
        <div class="piano-load-progress">
          <div class="progress" style="height: 6px">
            <div
              class="progress-bar progress-bar-striped progress-bar-animated"
              :style="{ width: pianoLoadPercent + '%' }"
            />
          </div>
          <div class="text-center text-muted" style="font-size: 0.7rem">
            Loading piano{{ pianoLoadProgress ? ` ${pianoLoadPercent}%` : '...' }}
          </div>
        </div>
      </template>
      <template v-else>
        <button class="btn btn-sm btn-outline-secondary" @click="playPlainChord" title="Chord">
          <font-aw icon="play" />
        </button>
        <button
          class="btn btn-sm btn-outline-secondary"
          @click="playArpeggiatedChord"
          title="Arpeggio"
        >
          <font-aw icon="music" />
        </button>
        <span ref="volumeContainer" style="display: inline-block; position: relative">
          <button class="btn btn-sm btn-outline-secondary" @click="toggleVolumeSlider">
            <font-aw icon="volume-low" />
          </button>
          <div id="volume-tooltip" v-if="volumeSliderShown" class="text-center">
            <input type="range" min="0" max="100" v-model="volume" />
          </div>
        </span>
      </template>
      <slot name="controls" />
    </div>
  </div>
</template>

<style lang="scss">
@use 'sass:color';
@use '../../assets/style/bootstrap/vars-override' as *;

$highlightedColor: color.adjust($white, $lightness: -5%, $space: hsl);

.piano-layout {
  width: 100%;
}

.piano-keyboard-scroll {
  overflow-x: auto;
}

.piano-keyboard {
  --key-w: clamp(20px, 4.5vw, 35px);
  display: flex;
  width: fit-content;
  margin: 0 auto;

  .key {
    width: var(--key-w);
    height: calc(var(--key-w) * 3.5);
    border: 1px solid #333;
    position: relative;
    margin: 0 1px;
    padding-bottom: 3px;
    display: flex;
    align-items: end;
    justify-content: center;
    font-weight: bold;
    cursor: pointer;
    user-select: none;

    &.black {
      background-color: black;
      color: $white;
      width: calc(var(--key-w) * 0.66);
      height: calc(var(--key-w) * 2.31);
      margin: 0 calc(var(--key-w) * -0.33);
      z-index: 1;

      &.played {
        color: $white;
        // a cream background needs dark text; a selected key stays amber on hover
        &.highlighted,
        &:hover:not(.selected) {
          color: $black;
        }
      }
    }

    &.white {
      background-color: white;
      color: $black;
    }

    &.highlighted {
      background-color: $highlightedColor;
    }
    &.scale-root {
      background-color: color.adjust($red, $lightness: 60%, $space: hsl);
    }
    &:hover {
      background-color: $highlightedColor;
    }

    &.chord-root {
      color: color.adjust($red, $lightness: 20%, $space: hsl) !important;
    }

    // selection mode ("By notes")
    &.selected,
    &.selected:hover {
      background-color: $primary;
      color: $white;
    }
    &:focus-visible {
      outline: 2px solid $orange;
      outline-offset: -2px;
      z-index: 2;
    }
    // the root a hovered chord would replace: still marked, paler than the root
    &.former-root {
      color: color.adjust($red, $lightness: 60%, $space: hsl) !important;
    }
    &.to-add {
      background-color: color.adjust($blue, $lightness: 40%, $space: hsl);
      box-shadow: inset 0 0 0 3px $blue;
      color: $black;
    }
    &.to-remove {
      background-image: repeating-linear-gradient(
        135deg,
        rgba($orange, 0.55) 0 5px,
        transparent 5px 10px
      );
      box-shadow: inset 0 0 0 3px color.adjust($orange, $lightness: -10%, $space: hsl);
      text-decoration: line-through;
      text-decoration-thickness: 2px;

      // the key's own colour under the stripes: amber would read as "kept"
      &.white,
      &.white:hover {
        background-color: white;
        color: $black;
      }
      &.black,
      &.black:hover {
        background-color: black;
        color: $white;
      }
    }
  }

  &.loading .key {
    cursor: default;
    pointer-events: none;
  }
}

.piano-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  height: 31px;
}

.piano-load-progress {
  width: 200px;
}

#volume-tooltip {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
</style>
