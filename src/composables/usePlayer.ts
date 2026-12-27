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

// one volume for every piano: each tab mounts its own
const playerVolume = ref(player.volume)
export const volumePercent = computed({
  get: () => Math.round(playerVolume.value * 100),
  set: (percent) => {
    player.setVolume(percent / 100)
    playerVolume.value = player.volume
  },
})

export function usePlayer() {
  return player
}
