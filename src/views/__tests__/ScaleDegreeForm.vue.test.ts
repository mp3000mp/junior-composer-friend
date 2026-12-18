import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ref } from 'vue'
import Component from '@/views/ScaleDegreeForm.vue'
import { mount } from '@vue/test-utils'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'

const stubs = ['font-aw']

let playerMock: PlayerMock
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
  pianoLoadProgress: ref(null),
  isPianoLoaded: ref(false),
  pianoLoadPercent: ref(0),
}))

describe('ScaleDegreeForm.vue', () => {
  beforeEach(() => {
    playerMock = createPlayerMock({
      playMidi: vi.fn(),
    })
  })

  test('should show ScaleDegreeForm component', () => {
    const wrapper = mount(Component, {
      global: {
        stubs,
      },
    })
    expect(wrapper).toBeTruthy()
  })

  // degree I of E (default root): the chord name comes from the analyzer's vocabulary
  test.each([
    ['ionian', 'eleventh', 'Emaj11'],
    ['phrygian', 'ninth', 'Em7b9'],
    ['ionian', 'thirteenth', 'Emaj13'],
    ['dorian', 'sixthNinth', 'Em6/9'],
  ])('names %s %s on degree I as %s', async (scale, structure, expected) => {
    const wrapper = mount(Component, { global: { stubs } })
    const [scaleSelect, structureSelect] = wrapper.findAll('select')
    await scaleSelect.setValue(scale)
    await structureSelect.setValue(structure)
    expect(wrapper.text()).toContain(expected)
  })
})
