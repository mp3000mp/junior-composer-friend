import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ref } from 'vue'
import Component, { type PianoLayoutProp } from '@/components/piano/PianoLayout.vue'
import PianoKey from '@/components/piano/PianoKey.vue'
import { mount } from '@vue/test-utils'
import { makeNote } from '../../../test-utils'
import { chordToMidi, noteToString } from '@/music/utils'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'

const stubs = ['font-aw']

let playerMock: PlayerMock
const volumePercent = ref(70)
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
  pianoLoadProgress: ref({ loaded: 1, total: 1 }),
  isPianoLoaded: ref(true),
  pianoLoadPercent: ref(100),
  get volumePercent() {
    return volumePercent
  },
}))

describe('PianoLayout.vue', () => {
  let defaultProps: PianoLayoutProp
  beforeEach(() => {
    playerMock = createPlayerMock({
      playChord: vi.fn(),
      playMidi: vi.fn(),
      playMidis: vi.fn(),
      preload: vi.fn(),
    })
    defaultProps = {
      scale: [
        makeNote('C'),
        makeNote('D'),
        makeNote('E'),
        makeNote('F'),
        makeNote('G'),
        makeNote('A'),
        makeNote('B'),
      ],
      chord: [makeNote('D'), makeNote('F'), makeNote('A')],
    }
  })

  test('should show three octaves', () => {
    const wrapper = mount(Component, {
      props: { ...defaultProps },
      global: {
        stubs,
      },
    })
    const pianoKeys = wrapper.findAllComponents(PianoKey)
    expect(pianoKeys.length).toBe(36)
  })

  test('should trigger events', async () => {
    const wrapper = mount(Component, {
      props: { ...defaultProps },
      global: {
        stubs,
      },
    })
    const icons = wrapper.findAll('font-aw-stub')
    expect(icons.length).toBe(3)
    await icons[0].trigger('click')
    expect(playerMock.playChord).toHaveBeenCalledTimes(1)
    await icons[1].trigger('click')
    expect(playerMock.playChord).toHaveBeenCalledTimes(2)
  })

  // an inverted chord: F A D, root D, shown and played from the bass F, just under D4
  test('marks and voices an inverted chord from its rootMidi', async () => {
    const wrapper = mount(Component, {
      props: {
        ...defaultProps,
        chord: [makeNote('F'), makeNote('A'), makeNote('D')],
        rootMidi: 62,
      },
      global: { stubs },
    })
    const played = wrapper.findAll('.key.played')
    expect(played.map((k) => k.text())).toEqual(['F', 'A', 'D'])
    expect(played.map((k) => k.classes().includes('chord-root'))).toEqual([false, false, true])
    const playedMidis = wrapper
      .findAllComponents(PianoKey)
      .filter((k) => k.props('isPlayed'))
      .map((k) => k.props('midi'))
    expect(playedMidis).toEqual([53, 57, 62])
    await wrapper.findAll('font-aw-stub')[0].trigger('click')
    expect(playerMock.playChord!.mock.calls[0][2]).toBe(62)
  })

  const enharmonicChordTestCases: { label: string; chord: PianoLayoutProp['chord'] }[] = [
    { label: 'G# B# D#', chord: [makeNote('G', '#'), makeNote('B', '#'), makeNote('D', '#')] },
    { label: 'Ab Cb Eb', chord: [makeNote('A', 'b'), makeNote('C', 'b'), makeNote('E', 'b')] },
    { label: 'Db Fb Abb', chord: [makeNote('D', 'b'), makeNote('F', 'b'), makeNote('A', 'bb')] },
    { label: 'A# C## E#', chord: [makeNote('A', '#'), makeNote('C', '##'), makeNote('E', '#')] },
  ]
  enharmonicChordTestCases.forEach(({ label, chord }) => {
    test(`should show every note of chord ${label}`, () => {
      const wrapper = mount(Component, {
        props: { scale: [], chord },
        global: { stubs },
      })
      const played = wrapper.findAllComponents(PianoKey).filter((k) => k.props('isPlayed'))
      expect(played.map((k) => k.text())).toEqual(label.split(' '))
    })
  })

  test('should highlight enharmonic scale notes (Cb, B#)', () => {
    const wrapper = mount(Component, {
      props: { scale: [makeNote('C', 'b'), makeNote('B', '#')], chord: [] },
      global: { stubs },
    })
    const highlighted = wrapper
      .findAllComponents(PianoKey)
      .filter((k) => k.props('isHighlighted'))
      .map((k) => noteToString(k.props('note')))
    // 3 octaves x 2 notes (B and C keys)
    expect(highlighted.sort()).toEqual(['B', 'B', 'B', 'C', 'C', 'C'])
  })

  test('should show the chord at the pitches the player plays', () => {
    const chord = [makeNote('B'), makeNote('D', '#'), makeNote('F', '#'), makeNote('A')]
    const wrapper = mount(Component, {
      props: { scale: [], chord },
      global: { stubs },
    })
    const playedMidis = wrapper
      .findAllComponents(PianoKey)
      .filter((k) => k.props('isPlayed'))
      .map((k) => k.props('midi'))
    expect(playedMidis).toEqual(chordToMidi(chord))
  })

  describe('selection mode', () => {
    const E3 = 52
    const G3 = 55
    const C4 = 60
    const keyAt = (wrapper: ReturnType<typeof mount>, midi: number) =>
      wrapper.findAllComponents(PianoKey).find((k) => k.props('midi') === midi)!

    test('a click on a free key selects it and plays it', async () => {
      const wrapper = mount(Component, {
        props: { scale: [], chord: [], selected: [C4] },
        global: { stubs },
      })
      await keyAt(wrapper, E3).trigger('click')
      expect(wrapper.emitted('update:selected')).toEqual([[[E3, C4]]])
      expect(playerMock.playMidi).toHaveBeenCalledWith(E3, 500)
    })

    test('a click on a selected key deselects it silently (criterion 13)', async () => {
      const wrapper = mount(Component, {
        props: { scale: [], chord: [], selected: [E3, C4] },
        global: { stubs },
      })
      await keyAt(wrapper, E3).trigger('click')
      expect(wrapper.emitted('update:selected')).toEqual([[[C4]]])
      expect(playerMock.playMidi).not.toHaveBeenCalled()
    })

    test('names the selected keys from labels, the root in red', () => {
      const wrapper = mount(Component, {
        props: {
          scale: [],
          chord: [],
          selected: [E3, G3, C4],
          labels: new Map([
            [E3, makeNote('F', 'b')],
            [G3, makeNote('G')],
            [C4, makeNote('C')],
          ]),
          rootPitchClass: 0,
        },
        global: { stubs },
      })
      expect(keyAt(wrapper, E3).text()).toBe('Fb')
      expect(keyAt(wrapper, E3).classes()).toContain('selected')
      expect(keyAt(wrapper, C4).classes()).toContain('chord-root')
      expect(keyAt(wrapper, E3).classes()).not.toContain('chord-root')
      expect(keyAt(wrapper, 62).text()).toBe('')
    })

    test('marks the keys of a preview (criterion 10)', () => {
      const wrapper = mount(Component, {
        props: {
          scale: [],
          chord: [],
          selected: [E3, G3, C4],
          labels: new Map([
            [G3, makeNote('G')],
            [56, makeNote('A', 'b')],
          ]),
          preview: { add: [56], remove: [G3] },
        },
        global: { stubs },
      })
      expect(keyAt(wrapper, 56).classes()).toContain('to-add')
      expect(keyAt(wrapper, 56).text()).toBe('Ab')
      expect(keyAt(wrapper, G3).classes()).toContain('to-remove')
      expect(keyAt(wrapper, G3).text()).toBe('G')
    })

    test('play and arpeggio play the selected keys, bass first (criterion 17)', async () => {
      const wrapper = mount(Component, {
        props: { scale: [], chord: [makeNote('A')], selected: [C4, E3, G3] },
        global: { stubs },
      })
      const icons = wrapper.findAll('font-aw-stub')
      await icons[0].trigger('click')
      await icons[1].trigger('click')
      expect(playerMock.playMidis).toHaveBeenNthCalledWith(1, [E3, G3, C4], 0)
      expect(playerMock.playMidis).toHaveBeenNthCalledWith(2, [E3, G3, C4], 400)
      expect(playerMock.playChord).not.toHaveBeenCalled()
    })

    test('without selection, a click only plays the key', async () => {
      const wrapper = mount(Component, { props: { ...defaultProps }, global: { stubs } })
      await keyAt(wrapper, E3).trigger('click')
      expect(playerMock.playMidi).toHaveBeenCalledWith(E3, 500)
      expect(wrapper.emitted('update:selected')).toBeUndefined()
      // a chord key is played, not selected, and not a toggle button
      const played = keyAt(wrapper, chordToMidi(defaultProps.chord)[0])
      expect(played.classes()).toContain('played')
      expect(played.classes()).not.toContain('selected')
      expect(played.attributes('aria-pressed')).toBeUndefined()
      expect(played.attributes('tabindex')).toBeUndefined()
    })
  })

  describe('volume', () => {
    beforeEach(() => {
      volumePercent.value = 70
    })

    const mountLayout = () =>
      mount(Component, { props: { ...defaultProps }, global: { stubs }, attachTo: document.body })
    const volumeButton = 'button[title="Volume"]'

    test('should show the slider and its value on click, and hide them on a second click', async () => {
      const wrapper = mountLayout()
      const button = wrapper.get(volumeButton)
      expect(wrapper.find('input[type="range"]').exists()).toBe(false)
      expect(button.attributes('aria-expanded')).toBe('false')

      await button.trigger('click')
      expect(wrapper.get<HTMLInputElement>('input[type="range"]').element.value).toBe('70')
      expect(wrapper.get('.volume-popover').text()).toBe('70%')
      expect(button.attributes('aria-expanded')).toBe('true')

      await button.trigger('click')
      expect(wrapper.find('.volume-popover').exists()).toBe(false)
      wrapper.unmount()
    })

    test('should hide the slider on Escape', async () => {
      const wrapper = mountLayout()
      await wrapper.get(volumeButton).trigger('click')
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.volume-popover').exists()).toBe(false)
      wrapper.unmount()
    })

    test('should set the volume as a number', async () => {
      const wrapper = mountLayout()
      await wrapper.get(volumeButton).trigger('click')
      await wrapper.get('input[type="range"]').setValue('30')
      expect(volumePercent.value).toBe(30)
      expect(wrapper.get('.volume-popover').text()).toBe('30%')
      wrapper.unmount()
    })

    test.each([
      [0, 'volume-xmark'],
      [1, 'volume-low'],
      [60, 'volume-low'],
      [61, 'volume-high'],
      [100, 'volume-high'],
    ])('should match the icon to the volume: %i -> %s', (percent, icon) => {
      volumePercent.value = percent
      const wrapper = mountLayout()
      expect(wrapper.get(`${volumeButton} font-aw-stub`).attributes('icon')).toBe(icon)
      wrapper.unmount()
    })
  })
})
