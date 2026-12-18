<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AlterationSide, Note } from '@/music/types'
import type { ChordQualityEnum } from '@/music/chord/types'
import {
  analyzeChord,
  applyEdit,
  type ChordAnalysis,
  type ChordCandidate,
  type ChordMatch,
  MIN_CHORD_NOTES,
  spellKeys,
  spellRoot,
} from '@/music/chord/chordAnalyzer'
import { chordName, omissionLabel } from '@/music/chord/chordName'
import { getPitchClass, midiToPitchClass, noteToString } from '@/music/utils'
import PianoLayout, { type PianoPreview } from '@/components/piano/PianoLayout.vue'
import NoteSelector from '@/components/form/NoteSelector.vue'

const SHOWN_SUGGESTIONS = 3

/** What hovering a chord button shows: the keys it changes, its root, its spelling. */
type ChordPreview = {
  caption: string
  preview: PianoPreview
  previewLabels: Map<number, Note>
}

type Suggestion = ChordPreview & {
  candidate: ChordCandidate
  target: number[]
  name: string
}

type OtherRoot = ChordPreview & { rootPc: number; name: string }

const selected = ref<number[]>([])
const pickedRootPc = ref<number | null>(null)
const alteration = ref<AlterationSide | null>(null)
const previewed = ref<ChordPreview | null>(null)
const showAll = ref(false)

const lowestOf = (midis: number[]) => Math.min(...midis)

const selectedPitchClasses = computed(() => [...new Set(selected.value.map(midiToPitchClass))])

// a picked root holds while its note is selected; deselecting it forgets the pick, so the
// lowest note is the root again, even once that note comes back
watch(selectedPitchClasses, (pitchClasses) => {
  if (pickedRootPc.value !== null && !pitchClasses.includes(pickedRootPc.value)) {
    pickedRootPc.value = null
  }
})

const rootPc = computed<number | null>(() => {
  if (pickedRootPc.value !== null && selectedPitchClasses.value.includes(pickedRootPc.value)) {
    return pickedRootPc.value
  }
  return selected.value.length > 0 ? midiToPitchClass(lowestOf(selected.value)) : null
})

const analysis = computed<ChordAnalysis>(() =>
  rootPc.value === null ? { status: 'tooFewNotes' } : analyzeChord(selected.value, rootPc.value),
)

// the quality that spells the keys: the chord found, else the best suggestion
const spellingQuality = computed<ChordQualityEnum | null>(() => {
  if (analysis.value.status === 'found') return analysis.value.match.quality
  if (analysis.value.status === 'notFound') return analysis.value.candidates[0]?.quality ?? null
  return null
})

const rootNote = computed<Note | null>(() =>
  rootPc.value === null ? null : spellRoot(rootPc.value, spellingQuality.value, alteration.value),
)

const labels = computed(() =>
  rootNote.value
    ? spellKeys(selected.value, rootNote.value, spellingQuality.value, alteration.value)
    : new Map<number, Note>(),
)

/** A chord's name on these keys: its own root spelling, and a slash bass if needed. */
function nameOn(match: ChordMatch, midis: number[]) {
  const root = spellRoot(match.rootPc, match.quality, alteration.value)
  const lowest = lowestOf(midis)
  const bass = spellKeys([lowest], root, match.quality, alteration.value).get(lowest)
  return { root, name: chordName(root, match.quality, bass) }
}

const found = computed(() => {
  if (analysis.value.status !== 'found') return null
  const match = analysis.value.match
  return {
    name: nameOn(match, selected.value).name,
    omissions: omissionLabel(match.quality, match.omitted),
  }
})

const otherRoots = computed(() =>
  analysis.value.status === 'tooFewNotes'
    ? []
    : analysis.value.otherRoots.map((match): OtherRoot => {
        const { root, name } = nameOn(match, selected.value)
        return {
          rootPc: match.rootPc,
          name,
          // same keys: only the root moves, and the keys take that chord's spelling
          caption: `${name}: root ${noteToString(root)}`,
          preview: { add: [], remove: [], root: match.rootPc },
          previewLabels: spellKeys(selected.value, root, match.quality, alteration.value),
        }
      }),
)

function buildSuggestion(candidate: ChordCandidate): Suggestion {
  const target = applyEdit(selected.value, candidate.edit)
  const { root, name } = nameOn(candidate, target)
  const added = target.filter((midi) => !selected.value.includes(midi))
  const removed = selected.value.filter((midi) => !target.includes(midi))
  // the preview spells every key as the suggested chord does, the keys it removes included
  const previewLabels = spellKeys(
    [...target, ...removed],
    root,
    candidate.quality,
    alteration.value,
  )
  const noteName = (spelled: Map<number, Note>, midis: number[]) =>
    midis.length > 0 ? noteToString(spelled.get(midis[0])!) : ''
  const from = noteName(previewLabels, removed)
  const to = noteName(previewLabels, added)
  const { add, remove } = candidate.edit
  const change =
    add !== null && remove !== null
      ? `${from} → ${to}`
      : add !== null
        ? `add ${to}`
        : `remove ${from}`
  return {
    candidate,
    target,
    name,
    caption: `${name}: ${change}`,
    preview: { add: added, remove: removed },
    previewLabels,
  }
}

const suggestions = computed<Suggestion[]>(() =>
  analysis.value.status === 'notFound' ? analysis.value.candidates.map(buildSuggestion) : [],
)
const shownSuggestions = computed(() =>
  showAll.value ? suggestions.value : suggestions.value.slice(0, SHOWN_SUGGESTIONS),
)
const hiddenCount = computed(() => suggestions.value.length - shownSuggestions.value.length)

const pianoLabels = computed(() =>
  previewed.value ? new Map([...labels.value, ...previewed.value.previewLabels]) : labels.value,
)

watch(selected, () => {
  previewed.value = null
  showAll.value = false
})

function applySuggestion(suggestion: Suggestion) {
  selected.value = suggestion.target
  pickedRootPc.value = suggestion.candidate.rootPc
}

function pickRoot(pitchClass: number) {
  pickedRootPc.value = pitchClass
  previewed.value = null
  showAll.value = false
}

function clear() {
  selected.value = []
  pickedRootPc.value = null
}

const rootModel = computed<Note>({
  get: () => rootNote.value ?? { letter: 'C', alteration: '' },
  set: (note) => {
    // the toggle respells the root: same note, no pick
    if (getPitchClass(note) !== rootPc.value) pickRoot(getPitchClass(note))
  },
})
</script>

<template>
  <div class="container py-2">
    <div
      class="notes-result d-flex flex-column align-items-center justify-content-center gap-2 text-center"
      data-test="result"
    >
      <template v-if="analysis.status === 'tooFewNotes'">
        <div class="text-secondary">Select at least {{ MIN_CHORD_NOTES }} notes on the piano</div>
      </template>
      <template v-else-if="found">
        <div>
          <span class="fs-4 fw-bold">{{ found.name }}</span>
          <span v-if="found.omissions" class="text-secondary small ms-2">{{
            found.omissions
          }}</span>
        </div>
      </template>
      <template v-else-if="suggestions.length === 0 && otherRoots.length === 0">
        <div class="fs-5 fw-bold text-secondary">No chord recognised</div>
      </template>
      <template v-else>
        <div class="fs-5 fw-bold text-secondary">No chord on {{ noteToString(rootNote!) }}</div>
      </template>

      <div
        v-if="otherRoots.length > 0"
        class="d-flex flex-wrap align-items-center justify-content-center gap-1"
        data-test="other-roots"
      >
        <span class="small text-secondary">{{ found ? 'Also:' : 'Try another root:' }}</span>
        <button
          v-for="other in otherRoots"
          :key="other.rootPc"
          type="button"
          class="btn btn-sm btn-outline-primary fw-bold"
          @mouseenter="previewed = other"
          @focus="previewed = other"
          @mouseleave="previewed = null"
          @blur="previewed = null"
          @click="pickRoot(other.rootPc)"
        >
          {{ other.name }}
        </button>
      </div>

      <div
        v-if="suggestions.length > 0"
        class="d-flex flex-wrap align-items-center justify-content-center gap-1"
        data-test="suggestions"
      >
        <span class="small text-secondary">Closest on {{ noteToString(rootNote!) }}:</span>
        <button
          v-for="suggestion in shownSuggestions"
          :key="suggestion.candidate.quality"
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @mouseenter="previewed = suggestion"
          @focus="previewed = suggestion"
          @mouseleave="previewed = null"
          @blur="previewed = null"
          @click="applySuggestion(suggestion)"
        >
          {{ suggestion.name }}
        </button>
        <button
          v-if="hiddenCount > 0"
          type="button"
          class="btn btn-sm btn-link text-secondary"
          @click="showAll = true"
        >
          show {{ hiddenCount }} more
        </button>
      </div>

      <div class="small notes-caption" aria-live="polite" data-test="caption">
        {{ previewed?.caption ?? '' }}
      </div>
    </div>

    <div class="row mt-2">
      <div class="col-12">
        <piano-layout
          v-model:selected="selected"
          :chord="[]"
          :scale="[]"
          :labels="pianoLabels"
          :root-pitch-class="rootPc"
          :preview="previewed?.preview ?? null"
        >
          <template #controls>
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              title="Clear selection"
              @click="clear"
            >
              <font-aw icon="eraser" />
            </button>
          </template>
        </piano-layout>
      </div>
    </div>

    <div class="row mt-3 justify-content-center">
      <div class="col-auto d-flex flex-column align-items-center">
        <div class="text-secondary mb-2">Root</div>
        <note-selector
          v-model="rootModel"
          v-model:alteration="alteration"
          :enabled-pitch-classes="selectedPitchClasses"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* sized for the longest result (title, other roots, 5 suggestions, caption): the piano never
   moves; on a phone the buttons wrap, down to 320px wide */
.notes-result {
  height: 11rem;

  @media (max-width: 575.98px) {
    // Bootstrap's "below sm"
    height: 16rem;
  }
}

.notes-caption {
  min-height: 1.25rem;
}
</style>
