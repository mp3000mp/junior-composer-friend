import { computed, ref } from 'vue'
import { type LoadProgress, player } from '@/music/player'

export const pianoLoadProgress = ref<LoadProgress | null>(null)
player.onLoadProgress = (progress) => {
  pianoLoadProgress.value = progress
}

export const isPianoLoaded = computed(
  () =>
    pianoLoadProgress.value !== null &&
    pianoLoadProgress.value.loaded >= pianoLoadProgress.value.total,
)
export const pianoLoadPercent = computed(() => {
  if (!pianoLoadProgress.value || pianoLoadProgress.value.total === 0) return 0
  return Math.round((pianoLoadProgress.value.loaded / pianoLoadProgress.value.total) * 100)
})

export function usePlayer() {
  return player
}
