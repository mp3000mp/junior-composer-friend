import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ref } from 'vue'
import { mount, type VueWrapper } from '@vue/test-utils'
import Component from '@/views/NotesChordForm.vue'
import PianoKey from '@/components/piano/PianoKey.vue'
import NoteSelector from '@/components/form/NoteSelector.vue'
import { createPlayerMock, type PlayerMock } from '@/test-utils/player'

const stubs = ['font-aw']

let playerMock: PlayerMock
vi.mock('@/composables/usePlayer', () => ({
  usePlayer: () => playerMock,
  pianoLoadProgress: ref({ loaded: 1, total: 1 }),
  isPianoLoaded: ref(true),
  pianoLoadPercent: ref(100),
  volumePercent: ref(70),
}))

const MIDI: Record<string, number> = {
  E3: 52,
  G3: 55,
  B3: 59,
  Bb3: 58,
  C4: 60,
  D4: 62,
  E4: 64,
  F4: 65,
  'F#4': 66,
  G4: 67,
  A4: 69,
  Bb4: 70,
  'C#4': 61,
  'G#4': 68,
  'A#4': 70,
  'D#4': 63,
  G5: 79,
  A5: 81,
  B5: 83,
}

const key = (wrapper: VueWrapper, name: string) =>
  wrapper.findAllComponents(PianoKey).find((k) => k.props('midi') === MIDI[name])!

async function select(wrapper: VueWrapper, names: string) {
  for (const name of names.split(' ')) await key(wrapper, name).trigger('click')
}

const result = (wrapper: VueWrapper) => wrapper.find('[data-test="result"]').text()
const otherRoots = (wrapper: VueWrapper) => {
  const line = wrapper.find('[data-test="other-roots"]')
  return [line.find('span').text(), ...line.findAll('button').map((b) => b.text())]
}
const suggestionButtons = (wrapper: VueWrapper) =>
  wrapper.findAll('[data-test="suggestions"] button.btn-outline-secondary')

async function pickRoot(wrapper: VueWrapper, name: string) {
  const button = wrapper
    .findComponent(NoteSelector)
    .findAll('button')
    .find((b) => name.split('|').includes(b.text()))!
  await button.trigger('click')
}

describe('NotesChordForm.vue', () => {
  let wrapper: VueWrapper
  beforeEach(() => {
    playerMock = createPlayerMock({})
    wrapper = mount(Component, { global: { stubs } })
  })

  test('asks for 3 notes (criterion 4)', async () => {
    expect(result(wrapper)).toContain('Select at least 3 notes')
    await select(wrapper, 'C4 E4')
    expect(result(wrapper)).toContain('Select at least 3 notes')
  })

  test('the lowest note is the root until another one is picked (criterion 1)', async () => {
    await select(wrapper, 'E3 G3 C4')
    expect(result(wrapper)).toContain('No chord on E')
    expect(otherRoots(wrapper)).toEqual(['Try another root:', 'C/E'])

    await pickRoot(wrapper, 'C')
    expect(result(wrapper)).toContain('C/E')
    expect(result(wrapper)).not.toContain('No chord')
  })

  test('a chord found on another root picks that root', async () => {
    await select(wrapper, 'E3 G3 C4')
    await wrapper.find('[data-test="other-roots"] button').trigger('click')
    expect(wrapper.find('.fs-4').text()).toBe('C/E')
  })

  test('names the chord and the others on the same keys (criterion 2)', async () => {
    await select(wrapper, 'C4 E4 G4 A4')
    expect(wrapper.find('.fs-4').text()).toBe('C6')
    expect(otherRoots(wrapper)).toEqual(['Also:', 'Am7/C'])
  })

  test('says which optional notes are missing (criterion 3)', async () => {
    await select(wrapper, 'C4 E4 Bb4')
    expect(wrapper.find('.fs-4').text()).toBe('C7')
    expect(result(wrapper)).toContain('no 5th')
    expect(wrapper.find('[data-test="suggestions"]').exists()).toBe(false)
  })

  test('a 13th does not mention its missing 11th (criterion 7)', async () => {
    await select(wrapper, 'C4 E4 Bb4 D4 A5')
    expect(wrapper.find('.fs-4').text()).toBe('C13')
    expect(result(wrapper)).toContain('no 5th')
    expect(result(wrapper)).not.toContain('11th')
  })

  test('says when nothing is close (criterion 5)', async () => {
    await select(wrapper, 'C4 C#4 D4 D#4')
    expect(result(wrapper)).toBe('No chord recognised')
  })

  test('suggests the closest chords, then the other roots (criterion 6)', async () => {
    await select(wrapper, 'B3 D4 F4 G4')
    expect(result(wrapper)).toContain('No chord on B')
    expect(otherRoots(wrapper)).toEqual(['Try another root:', 'G7/B'])
    expect(suggestionButtons(wrapper).map((b) => b.text())).toEqual(['Bdim7', 'Bdim'])
  })

  test('previews a suggestion on hover and focus, and forgets it on leave (criterion 10)', async () => {
    await select(wrapper, 'B3 D4 F4 G4')
    const [dim7] = suggestionButtons(wrapper)
    await dim7.trigger('mouseenter')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('Bdim7: G → Ab')
    expect(key(wrapper, 'G4').classes()).toContain('to-remove')
    const ab = wrapper.findAllComponents(PianoKey).find((k) => k.props('midi') === 68)!
    expect(ab.classes()).toContain('to-add')
    expect(ab.text()).toBe('Ab')

    await dim7.trigger('mouseleave')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('')
    expect(key(wrapper, 'G4').classes()).not.toContain('to-remove')

    await suggestionButtons(wrapper)[1].trigger('focus')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('Bdim: remove G')
    await suggestionButtons(wrapper)[1].trigger('blur')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('')
  })

  test('a click applies the suggestion and forgets its preview (criterion 11)', async () => {
    await select(wrapper, 'B3 D4 F4 G4')
    // in a browser the button goes away under the mouse: no mouseleave comes
    await suggestionButtons(wrapper)[0].trigger('mouseenter')
    await suggestionButtons(wrapper)[0].trigger('click')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('')
    expect(wrapper.findAll('.to-add, .to-remove')).toHaveLength(0)
    expect(wrapper.find('.fs-4').text()).toBe('Bdim7')
    const selected = wrapper.findAllComponents(PianoKey).filter((k) => k.props('isPlayed'))
    expect(selected.map((k) => k.props('midi'))).toEqual([59, 62, 65, 68])
  })

  test('shows 3 suggestions, then the rest on demand', async () => {
    // C9 (move A), C6/9 (add G), C13, Cmaj13 (add Bb, B; no 5th)
    await select(wrapper, 'C4 D4 E4 A4')
    const more = () => wrapper.findAll('[data-test="suggestions"] .btn-link')
    expect(suggestionButtons(wrapper)).toHaveLength(3)
    expect(more()[0].text()).toBe('show 1 more')
    await more()[0].trigger('click')
    expect(suggestionButtons(wrapper)).toHaveLength(4)
    expect(more()).toHaveLength(0)

    // another root folds the list again
    await pickRoot(wrapper, 'E')
    await pickRoot(wrapper, 'C')
    expect(suggestionButtons(wrapper)).toHaveLength(3)
  })

  test('spells a black-key root with fewer accidentals until the toggle is used (criterion 9)', async () => {
    await select(wrapper, 'Bb3 D4 F4')
    expect(wrapper.find('.fs-4').text()).toBe('Bb')
    expect(key(wrapper, 'D4').text()).toBe('D')

    await wrapper.findComponent(NoteSelector).find('input[value="#"]').setValue(true)
    expect(wrapper.find('.fs-4').text()).toBe('A#')
    expect(key(wrapper, 'D4').text()).toBe('C##')
  })

  test('deselecting the root falls back to the lowest note, silently (criterion 13)', async () => {
    await select(wrapper, 'E3 G3 C4')
    await pickRoot(wrapper, 'C')
    vi.mocked(playerMock.playMidi!).mockClear()
    await select(wrapper, 'C4')
    expect(playerMock.playMidi).not.toHaveBeenCalled()
    await select(wrapper, 'B3')
    // C is gone: the root is the lowest note, E
    expect(wrapper.find('.fs-4').text()).toBe('Em')
  })

  test('a deselected root is forgotten, even once its note comes back', async () => {
    await select(wrapper, 'E3 G3 B3 C4')
    await pickRoot(wrapper, 'C')
    expect(wrapper.find('.fs-4').text()).toBe('Cmaj7/E')
    await select(wrapper, 'C4')
    await select(wrapper, 'C4')
    expect(result(wrapper)).toContain('No chord on E')
  })

  test('clear empties the piano and resets the root (criterion 14)', async () => {
    await select(wrapper, 'E3 G3 C4')
    await pickRoot(wrapper, 'C')
    await wrapper.find('button[title="Clear selection"]').trigger('click')
    expect(wrapper.findAllComponents(PianoKey).some((k) => k.props('isPlayed'))).toBe(false)
    expect(result(wrapper)).toContain('Select at least 3 notes')

    await select(wrapper, 'E3 G3 C4')
    expect(result(wrapper)).toContain('No chord on E')
  })

  test('adds a note an octave lower past the top key (criterion 12)', async () => {
    await select(wrapper, 'G5 A5 B5')
    // G A B: add D for Gadd9; the D above G5 is past B5, so it lands on D5
    const gadd9 = suggestionButtons(wrapper).find((b) => b.text().startsWith('Gadd9'))!
    await gadd9.trigger('click')
    const midis = wrapper
      .findAllComponents(PianoKey)
      .filter((k) => k.props('isPlayed'))
      .map((k) => k.props('midi'))
    expect(midis).toEqual([74, 79, 81, 83])
    // the root is the suggestion's, not the new lowest key
    expect(wrapper.find('.fs-4').text()).toBe('Gadd9/D')
  })

  test('a preview spells every key as the suggested chord does', async () => {
    // on Ab, G#madd11 spells its root G#: the kept keys follow, not only the added one
    await select(wrapper, 'C#4 D#4 G#4 A#4')
    // the grid follows the current root spelling, sharp or flat
    await pickRoot(wrapper, 'Ab|G#')
    const chip = suggestionButtons(wrapper).find((b) => b.text().startsWith('G#madd11'))!
    await chip.trigger('mouseenter')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('G#madd11/C#: A# → B')
    expect(key(wrapper, 'G#4').text()).toBe('G#')
    expect(key(wrapper, 'D#4').text()).toBe('D#')
    expect(key(wrapper, 'A#4').text()).toBe('A#')
    expect(key(wrapper, 'A#4').classes()).toContain('to-remove')
  })

  test('the root grid presses no note when none is selected', () => {
    expect(wrapper.findComponent(NoteSelector).findAll('button.active')).toHaveLength(0)
  })

  test('hovering another root moves the red name to it, the old root fading', async () => {
    await select(wrapper, 'B3 D4 F4 G4')
    expect(key(wrapper, 'B3').classes()).toContain('chord-root')
    const g7 = wrapper.find('[data-test="other-roots"] button')
    await g7.trigger('mouseenter')
    expect(wrapper.find('[data-test="caption"]').text()).toBe('G7/B: root G')
    expect(key(wrapper, 'G4').classes()).toContain('chord-root')
    expect(key(wrapper, 'B3').classes()).toContain('former-root')
    expect(key(wrapper, 'B3').classes()).not.toContain('chord-root')
    await g7.trigger('mouseleave')
    expect(key(wrapper, 'B3').classes()).toContain('chord-root')
    expect(wrapper.findAll('.former-root')).toHaveLength(0)
  })
})
