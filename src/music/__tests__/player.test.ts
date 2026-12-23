import { beforeEach, describe, expect, test, vi } from 'vitest'
import { player } from '@/music/player'
import { makeNote } from '../../test-utils'

vi.mock('smplr', () => ({
  SplendidGrandPiano: vi.fn(),
}))

describe('player.ts', () => {
  let mockStart: ReturnType<typeof vi.fn>

  beforeEach(async () => {
    mockStart = vi.fn()
    const { SplendidGrandPiano } = await import('smplr')
    vi.mocked(SplendidGrandPiano).mockImplementation(function () {
      return { start: mockStart } as unknown as InstanceType<typeof SplendidGrandPiano>
    })

    player.isInitialized = false
    player.piano = null
    player.context = null
    player.onLoadProgress = null

    vi.stubGlobal(
      'AudioContext',
      class {
        get currentTime() {
          return 0
        }
      },
    )
  })

  test('should forward load progress to onLoadProgress', async () => {
    const { SplendidGrandPiano } = await import('smplr')
    const onLoadProgress = vi.fn()
    player.onLoadProgress = onLoadProgress
    player.preload()

    const options = vi.mocked(SplendidGrandPiano).mock.lastCall![1]!
    options.onLoadProgress!({ loaded: 3, total: 10 })
    expect(onLoadProgress).toHaveBeenCalledWith({ loaded: 3, total: 10 })
  })

  test('should play notes', () => {
    player.playMidi(69, 100)
    player.playMidi(69, 100)
    expect(mockStart).toHaveBeenCalledTimes(2)
    expect(mockStart).toHaveBeenCalledWith(expect.objectContaining({ note: 69 })) // A4
  })

  test('should play chord', () => {
    player.playChord([makeNote('A'), makeNote('C'), makeNote('E')], 100)
    expect(mockStart).toHaveBeenCalledTimes(3)
    expect(mockStart).toHaveBeenNthCalledWith(1, expect.objectContaining({ note: 69 })) // A4
    expect(mockStart).toHaveBeenNthCalledWith(2, expect.objectContaining({ note: 72 })) // C5
    expect(mockStart).toHaveBeenNthCalledWith(3, expect.objectContaining({ note: 76 })) // E5
  })

  test('should play Cb and B# at the right pitch', () => {
    player.playChord([makeNote('A', 'b'), makeNote('C', 'b'), makeNote('E', 'b')], 100)
    expect(mockStart).toHaveBeenNthCalledWith(1, expect.objectContaining({ note: 68 })) // Ab4
    expect(mockStart).toHaveBeenNthCalledWith(2, expect.objectContaining({ note: 71 })) // Cb5 = B4
    expect(mockStart).toHaveBeenNthCalledWith(3, expect.objectContaining({ note: 75 })) // Eb5

    mockStart.mockClear()
    player.playChord([makeNote('G', '#'), makeNote('B', '#'), makeNote('D', '#')], 100)
    expect(mockStart).toHaveBeenNthCalledWith(1, expect.objectContaining({ note: 68 })) // G#4
    expect(mockStart).toHaveBeenNthCalledWith(2, expect.objectContaining({ note: 72 })) // B#4 = C5
    expect(mockStart).toHaveBeenNthCalledWith(3, expect.objectContaining({ note: 75 })) // D#5
  })

  test('should play an inversion from its root', () => {
    player.playChord([makeNote('G', '#'), makeNote('B'), makeNote('E')], 0, 64)
    expect(mockStart.mock.calls.map(([call]) => call.note)).toEqual([56, 59, 64]) // G#3 B3 E4
  })

  test('should play keys as given, arpeggiated with a delay', () => {
    player.playMidis([52, 55, 60], 400)
    expect(mockStart.mock.calls.map(([call]) => [call.note, call.time])).toEqual([
      [52, 0],
      [55, 0.4],
      [60, 0.8],
    ])
  })

  test('should play nothing for no key', () => {
    player.playMidis([])
    player.playChord([])
    expect(mockStart).not.toHaveBeenCalled()
  })
})
