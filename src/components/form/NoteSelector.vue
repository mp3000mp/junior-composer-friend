<script setup lang="ts">
import { getPitchClass, noteFromString, noteToString } from '@/music/utils'
import { type AlterationSide, type Note, NOTE_LETTERS, type NoteString } from '@/music/types'
import { computed, useId, watch } from 'vue'

const model = defineModel<Note>({ required: true })
/**
 * The #/b toggle. Bind it to read or drive it; null = untouched: no side pressed, the grid
 * follows the note's own spelling.
 */
const alterationMode = defineModel<AlterationSide | null>('alteration', { default: '#' })

const props = defineProps<{
  /** Only these pitch classes can be picked; all of them when absent. */
  enabledPitchClasses?: number[]
}>()

// several selectors may be on the page (every tab stays mounted): ids must not collide
const id = useId()

const stringValue = computed({
  get: () => noteToString(model.value),
  set: (value) => {
    model.value = noteFromString(value)
  },
})

const shownMode = computed<AlterationSide>(
  () => alterationMode.value ?? (model.value.alteration.includes('b') ? 'b' : '#'),
)

const notes = computed<NoteString[]>(() => {
  if (shownMode.value === '#') {
    return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  }
  return ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
})

function isActive(note: NoteString): boolean {
  return getPitchClass(noteFromString(note)) === getPitchClass(model.value)
}

function isDisabled(note: NoteString): boolean {
  return (
    props.enabledPitchClasses !== undefined &&
    !props.enabledPitchClasses.includes(getPitchClass(noteFromString(note)))
  )
}

watch(alterationMode, () => {
  const currentNote = noteFromString(stringValue.value)
  if (currentNote.alteration === '' || alterationMode.value === null) {
    return
  }
  if (currentNote.alteration !== alterationMode.value) {
    const letterIndex =
      (NOTE_LETTERS.indexOf(currentNote.letter) + (alterationMode.value === '#' ? -1 : 1)) %
      NOTE_LETTERS.length
    const newLetter = NOTE_LETTERS[letterIndex]
    const newAlteration = alterationMode.value
    stringValue.value = (newLetter + newAlteration) as NoteString
  }
})
</script>

<template>
  <div class="d-flex flex-column">
    <div class="btn-group btn-group-sm mb-2" role="group" aria-label="Alteration mode">
      <input
        type="radio"
        class="btn-check"
        :name="`${id}-alteration`"
        :id="`${id}-sharp`"
        autocomplete="off"
        v-model="alterationMode"
        value="#"
      />
      <label class="btn btn-outline-primary" :for="`${id}-sharp`">#</label>

      <input
        type="radio"
        class="btn-check"
        :name="`${id}-alteration`"
        :id="`${id}-flat`"
        autocomplete="off"
        v-model="alterationMode"
        value="b"
      />
      <label class="btn btn-outline-primary" :for="`${id}-flat`">b</label>
    </div>
    <div class="gap-1" style="display: grid; grid-template-columns: repeat(6, 1fr)">
      <button
        v-for="note in notes"
        :key="note"
        type="button"
        class="btn btn-sm btn-outline-primary"
        :class="{ active: isActive(note) && !isDisabled(note) }"
        :disabled="isDisabled(note)"
        @click="stringValue = note"
      >
        {{ note }}
      </button>
    </div>
  </div>
</template>
