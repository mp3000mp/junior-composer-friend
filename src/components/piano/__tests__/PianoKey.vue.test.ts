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
})
