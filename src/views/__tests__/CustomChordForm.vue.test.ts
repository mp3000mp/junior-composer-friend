import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ref } from 'vue'
import Component from '@/views/CustomChordForm.vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'

const stubs = ['font-aw']

let playerMock: PlayerMock
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
  pianoLoadProgress: ref(null),
  isPianoLoaded: ref(false),
  pianoLoadPercent: ref(0),
  volumePercent: ref(70),
}))

describe('CustomChordForm.vue', () => {
  beforeEach(() => {
    playerMock = createPlayerMock({
      playMidi: vi.fn(),
    })
  })

  test('should show CustomChordForm component', () => {
    const wrapper = mount(Component, { global: { stubs } })
    expect(wrapper).toBeTruthy()
  })
  describe('bass', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    const mountWith = async (input: string) => {
      const wrapper = mount(Component, { global: { stubs } })
      await wrapper.find('input').setValue(input)
      await vi.advanceTimersByTimeAsync(300)
      return wrapper
    }
    const playedKeys = (wrapper: VueWrapper) =>
      wrapper.findAllComponents({ name: 'PianoKey' }).filter((k) => k.props('isPlayed'))

    test('places the bass under the root, still marked as root', async () => {
      const wrapper = await mountWith('E7/G#')
      const keys = playedKeys(wrapper)
      expect(keys.map((k) => k.props('midi'))).toEqual([56, 59, 62, 64]) // G#3 under E4
      expect(keys.map((k) => k.props('isChordRoot'))).toEqual([false, false, false, true])
      expect(wrapper.find('.ignored').exists()).toBe(false)
    })

    test('strikes a bass the chord cannot have and says why on hover', async () => {
      const wrapper = await mountWith('C7/F')
      expect(wrapper.find('.ignored').text()).toBe('/F')
      expect(wrapper.find('.ignored').attributes('title')).toContain('Bass ignored')
      expect(playedKeys(wrapper).map((k) => k.props('midi'))).toEqual([60, 64, 67, 70])
    })

    test('says an unknown part is unrecognized', async () => {
      const wrapper = await mountWith('Cxyz')
      expect(wrapper.find('.ignored').attributes('title')).toBe('Unrecognized')
    })
  })
})
