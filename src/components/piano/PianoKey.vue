<script setup lang="ts">
import { type Note, SEMITONES_PER_OCTAVE } from '@/music/types'
import { usePlayer } from '@/composables/usePlayer'
import { noteToString } from '@/music/utils'
import { KEY_PLAY_DURATION_MS } from '@/music/player/types'

const player = usePlayer()

export type PianoKeyProps = {
  isBlack: boolean
  isHighlighted: boolean
  isPlayed: boolean
  isChordRoot: boolean
  isScaleRoot: boolean
  note: Note
  midi: number
  /** Selection mode: a click toggles the key (the layout decides what to play). */
  selectable?: boolean
  isToAdd?: boolean
  isToRemove?: boolean
  isFormerRoot?: boolean
}

const props = defineProps<PianoKeyProps>()
const emit = defineEmits<{ toggle: [midi: number] }>()

// "C4": three keys share a name, a screen reader must tell them apart
const accessibleName = () =>
  `${noteToString(props.note)}${Math.floor(props.midi / SEMITONES_PER_OCTAVE) - 1}`

function press() {
  if (props.selectable) {
    emit('toggle', props.midi)
    return
  }
  player.playMidi(props.midi, KEY_PLAY_DURATION_MS)
}
</script>

<template>
  <div
    class="key"
    :class="{
      highlighted: isHighlighted,
      played: isPlayed,
      selected: selectable && isPlayed,
      'to-add': isToAdd,
      'to-remove': isToRemove,
      'chord-root': isChordRoot,
      'former-root': isFormerRoot,
      'scale-root': isScaleRoot,
      black: isBlack,
      white: !isBlack,
    }"
    :role="selectable ? 'button' : undefined"
    :aria-pressed="selectable ? isPlayed : undefined"
    :aria-label="selectable ? accessibleName() : undefined"
    :tabindex="selectable ? 0 : undefined"
    @click="press"
    @keydown.enter.space.prevent="selectable && press()"
  >
    {{ isPlayed || isToAdd ? noteToString(note) : '' }}
  </div>
</template>
