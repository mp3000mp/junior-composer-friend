import { beforeEach, describe, expect, test } from 'vitest'
import {
  isPianoLoaded,
  pianoLoadPercent,
  pianoLoadProgress,
  usePlayer,
  volumePercent,
} from '@/composables/usePlayer'
import { player } from '@/music/player'

describe('usePlayer.ts', () => {
  beforeEach(() => {
    pianoLoadProgress.value = null
  })

  test('should return the player singleton', () => {
    expect(usePlayer()).toBe(player)
  })

  test('should not be loaded before any progress', () => {
    expect(isPianoLoaded.value).toBe(false)
    expect(pianoLoadPercent.value).toBe(0)
  })

  test('should follow the load progress reported by the player', () => {
    player.onLoadProgress!({ loaded: 3, total: 10 })
    expect(pianoLoadProgress.value).toEqual({ loaded: 3, total: 10 })
    expect(pianoLoadPercent.value).toBe(30)
    expect(isPianoLoaded.value).toBe(false)

    player.onLoadProgress!({ loaded: 10, total: 10 })
    expect(pianoLoadPercent.value).toBe(100)
    expect(isPianoLoaded.value).toBe(true)
  })

  test('should share the volume of the player as a percentage', () => {
    expect(volumePercent.value).toBe(70)
    volumePercent.value = 30
    expect(volumePercent.value).toBe(30)
    expect(player.volume).toBe(0.3)
    volumePercent.value = 70
  })

  test('should report 0% when there is nothing to load', () => {
    player.onLoadProgress!({ loaded: 0, total: 0 })
    expect(pianoLoadPercent.value).toBe(0)
  })
})
