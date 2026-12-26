<script setup lang="ts">
import { OrderedNote } from '@/music/chord/types'
import { type InversionBass } from '@/music/chord/chordGenerator'
import { noteToString } from '@/music/utils'

/** The members the chord may have in the bass, with their note: one button each after Root. */
defineProps<{ basses: InversionBass[] }>()
const model = defineModel<OrderedNote | null>({ required: true })

const MEMBER_LABELS: Partial<Record<OrderedNote, string>> = {
  [OrderedNote.Third]: '3rd',
  [OrderedNote.Fifth]: '5th',
  [OrderedNote.Seventh]: '7th',
  [OrderedNote.Ninth]: '9th',
}
</script>

<template>
  <div class="btn-group" role="group" aria-label="Inversion">
    <button
      type="button"
      class="btn btn-outline-primary"
      :class="{ active: model === null }"
      title="Root position"
      @click="model = null"
    >
      Root
    </button>
    <button
      v-for="bass in basses"
      :key="bass.member"
      type="button"
      class="btn btn-outline-primary"
      :class="{ active: model === bass.member }"
      :title="`${MEMBER_LABELS[bass.member]} in the bass`"
      @click="model = bass.member"
    >
      /{{ noteToString(bass.note) }}
    </button>
  </div>
</template>
