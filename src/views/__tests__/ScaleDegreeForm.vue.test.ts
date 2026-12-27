import { beforeEach, describe, expect, test, vi } from 'vitest'
import { type Ref, ref } from 'vue'
import Component from '@/views/ScaleDegreeForm.vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import { isPianoLoaded } from '@/composables/usePlayer'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'
import { type Note } from '@/music/types'
import { noteToString } from '@/music/utils'

const stubs = ['font-aw']

let playerMock: PlayerMock
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
  pianoLoadProgress: ref(null),
  isPianoLoaded: ref(false),
  pianoLoadPercent: ref(0),
  volumePercent: ref(70),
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
    ['lydian', 'eleventh', 'Emaj9#11'],
    ['lydianB7', 'thirteenth', 'E13#11'],
    ['melodicMinor', 'ninth', 'Em(maj9)'],
  ])('names %s %s on degree I as %s', async (scale, structure, expected) => {
    const wrapper = mount(Component, { global: { stubs } })
    const [scaleSelect, structureSelect] = wrapper.findAll('select')
    await scaleSelect.setValue(scale)
    await structureSelect.setValue(structure)
    expect(wrapper.text()).toContain(expected)
  })

  // E melodic minor VII 7sus4 is D# G A C#: same pitches as D#7b5, but G is a 4th, not a 3rd
  // a bare root would read as a major triad
  test('marks an unnamed chord with "?" after its root', async () => {
    const wrapper = mount(Component, { global: { stubs } })
    const [scaleSelect, structureSelect] = wrapper.findAll('select')
    await scaleSelect.setValue('melodicMinor')
    await structureSelect.setValue('seventhSuspendedFourth')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'VII')!
      .trigger('click')
    expect(wrapper.find('.fs-4').text()).toBe('D#?')
  })

  describe('inversions', () => {
    const button = (wrapper: VueWrapper, text: string) =>
      wrapper.findAll('button').find((b) => b.text() === text)!
    const inversionLabels = (wrapper: VueWrapper) =>
      wrapper.findAll('[aria-label="Inversion"] button').map((b) => b.text())
    const playedKeys = (wrapper: VueWrapper) => wrapper.findAll('.key.played')
    const playedMidis = (wrapper: VueWrapper) =>
      wrapper
        .findAllComponents({ name: 'PianoKey' })
        .filter((k) => k.props('isPlayed'))
        .map((k) => k.props('midi'))
    const setStructure = (wrapper: VueWrapper, structure: string) =>
      wrapper.findAll('select')[1].setValue(structure)

    // default: E Mixolydian, degree I, Tetrad (E7)
    test('names E7 over G# as E7/G#, voiced from G# with E still marked as root', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await button(wrapper, '/G#').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('E7/G#')
      const keys = playedKeys(wrapper)
      expect(keys.map((k) => k.text())).toEqual(['G#', 'B', 'D', 'E'])
      expect(keys[3].classes()).toContain('chord-root')
      expect(keys[0].classes()).not.toContain('chord-root')
      expect(playedMidis(wrapper)).toEqual([56, 59, 62, 64]) // from G#3, under E4
    })

    test('goes back to root position with Root', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await button(wrapper, '/G#').trigger('click')
      await button(wrapper, 'Root').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('E7')
      expect(playedMidis(wrapper)).toEqual([64, 68, 71, 74])
    })

    test('plays the inversion from its bass', async () => {
      ;(isPianoLoaded as Ref<boolean>).value = true
      try {
        const wrapper = mount(Component, { global: { stubs } })
        await button(wrapper, '/G#').trigger('click')
        await wrapper.find('button[title="Arpeggio"]').trigger('click')
        const [chord, , rootMidi] = playerMock.playChord!.mock.calls[0]
        expect(chord.map((n: Note) => noteToString(n))).toEqual(['G#', 'B', 'D', 'E'])
        expect(rootMidi).toBe(64) // E4
      } finally {
        ;(isPianoLoaded as Ref<boolean>).value = false
      }
    })

    test.each([
      ['triad', ['Root', '/G#', '/B']],
      ['tetrad', ['Root', '/G#', '/B', '/D']],
      ['thirteenth', ['Root', '/G#', '/B', '/D', '/F#']],
      ['sixth', ['Root', '/G#', '/B']],
      ['addedNinth', ['Root', '/G#', '/B', '/F#']],
      ['suspendedFourth', ['Root', '/B']],
    ])('offers for %s: %j', async (structure, expected) => {
      const wrapper = mount(Component, { global: { stubs } })
      await setStructure(wrapper, structure)
      expect(inversionLabels(wrapper)).toEqual(expected)
    })

    test('offers no inversion for a power chord', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await setStructure(wrapper, 'power')
      expect(wrapper.find('[aria-label="Inversion"]').exists()).toBe(false)
    })

    test('names and places a 9th in the bass', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await setStructure(wrapper, 'ninth')
      expect(button(wrapper, '/F#').attributes('title')).toBe('9th in the bass')
      await button(wrapper, '/F#').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('E9/F#')
      expect(playedMidis(wrapper)).toEqual([54, 64, 68, 71, 74]) // F#3 under E4
    })

    test('keeps the root of a 13th chord under its extensions', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await setStructure(wrapper, 'thirteenth')
      await button(wrapper, '/B').trigger('click')
      expect(playedKeys(wrapper).map((k) => k.text())).toEqual([
        'B',
        'D',
        'E',
        'F#',
        'G#',
        'A',
        'C#',
      ])
    })

    // E13 runs past the top in root position, so it is played an octave down, from E3: its
    // inversions stay around it (D3), not around E4
    test('places the bass under the root as played, for a chord moved an octave down', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await setStructure(wrapper, 'thirteenth')
      expect(playedMidis(wrapper)[0]).toBe(52) // E3
      await button(wrapper, '/D').trigger('click')
      expect(playedMidis(wrapper)[0]).toBe(50) // D3
    })

    test('keeps the picked member when a chord without it is shown in between', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await button(wrapper, '/D').trigger('click')
      await setStructure(wrapper, 'triad')
      expect(wrapper.find('.fs-4').text()).toBe('E')
      expect(wrapper.find('[aria-label="Inversion"] .active').text()).toBe('Root')
      await setStructure(wrapper, 'tetrad')
      expect(wrapper.find('.fs-4').text()).toBe('E7/D')
    })

    test('keeps the member, not the note, when the degree changes', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await button(wrapper, '/G#').trigger('click')
      await button(wrapper, 'V').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('Bm7/D')
      await wrapper.findAll('select')[0].setValue('ionian')
      expect(wrapper.find('.fs-4').text()).toBe('B7/D#')
      await wrapper.findComponent({ name: 'NoteSelector' }).vm.$emit('update:modelValue', {
        letter: 'C',
        alteration: '',
      })
      expect(wrapper.find('.fs-4').text()).toBe('G7/B')
    })

    test('shows an unnamed inverted chord without its bass', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await wrapper.findAll('select')[0].setValue('melodicMinor')
      await setStructure(wrapper, 'seventhSuspendedFourth')
      await button(wrapper, 'VII').trigger('click')
      await button(wrapper, '/A').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('D#?')
      expect(playedKeys(wrapper)[0].text()).toBe('A')
    })

    test('spells a flat bass: Db7/Cb', async () => {
      const wrapper = mount(Component, { global: { stubs } })
      await wrapper.findComponent({ name: 'NoteSelector' }).vm.$emit('update:modelValue', {
        letter: 'D',
        alteration: 'b',
      })
      await button(wrapper, '/Cb').trigger('click')
      expect(wrapper.find('.fs-4').text()).toBe('Db7/Cb')
      expect(playedKeys(wrapper)[0].text()).toBe('Cb')
      expect(playedMidis(wrapper)[0]).toBe(59) // Cb4 = B3, under Db4
    })
  })
})
