import { beforeEach, describe, expect, test, vi } from 'vitest'
import Component, { type PianoKeyProps } from '@/components/piano/PianoKey.vue'
import { mount } from '@vue/test-utils'
import { makeNote } from '../../../test-utils'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'

let playerMock: PlayerMock
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
}))

describe('PianoKey.vue', () => {
  let defaultProps: PianoKeyProps
  beforeEach(() => {
    playerMock = createPlayerMock({
      playMidi: vi.fn(),
    })
    defaultProps = {
      isBlack: false,
      isHighlighted: false,
      isPlayed: false,
      isChordRoot: false,
      isScaleRoot: false,
      note: makeNote('C'),
      midi: 60,
    }
  })

  test('should not show note', () => {
    const wrapper = mount(Component, {
      props: { ...defaultProps },
    })
    expect(wrapper.text()).toBe('')
  })

  test('should show note', () => {
    const wrapper = mount(Component, {
      props: { ...defaultProps, isPlayed: true },
    })
    expect(wrapper.text()).toBe('C')
  })

  test('should play note', async () => {
    const wrapper = mount(Component, {
      props: { ...defaultProps },
    })
    const parent = wrapper.find('div')
    await parent.trigger('click')
    await parent.trigger('click')
    expect(playerMock.playMidi).toHaveBeenCalledTimes(2)
  })

  describe('selectable', () => {
    test('a click toggles the key and plays nothing', async () => {
      const wrapper = mount(Component, { props: { ...defaultProps, selectable: true } })
      await wrapper.trigger('click')
      expect(wrapper.emitted('toggle')).toEqual([[60]])
      expect(playerMock.playMidi).not.toHaveBeenCalled()
    })

    test('Enter and Space toggle it too: the keys work without a mouse', async () => {
      const wrapper = mount(Component, { props: { ...defaultProps, selectable: true } })
      expect(wrapper.attributes('tabindex')).toBe('0')
      await wrapper.trigger('keydown', { key: 'Enter' })
      await wrapper.trigger('keydown', { key: ' ' })
      expect(wrapper.emitted('toggle')).toEqual([[60], [60]])
    })

    test('is a toggle button named with its octave', () => {
      const wrapper = mount(Component, {
        props: { ...defaultProps, selectable: true, isPlayed: true },
      })
      expect(wrapper.attributes('role')).toBe('button')
      expect(wrapper.attributes('aria-pressed')).toBe('true')
      expect(wrapper.attributes('aria-label')).toBe('C4')
    })

    test('a key to remove keeps its name, struck by its class', () => {
      const wrapper = mount(Component, {
        props: { ...defaultProps, selectable: true, isPlayed: true, isToRemove: true },
      })
      expect(wrapper.text()).toBe('C')
      expect(wrapper.classes()).toContain('to-remove')
    })
  })
})
