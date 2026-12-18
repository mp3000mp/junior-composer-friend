import { describe, expect, test } from 'vitest'
import { defineComponent, ref } from 'vue'
import Component from '@/components/form/NoteSelector.vue'
import { mount } from '@vue/test-utils'
import { makeNote } from '../../../test-utils'

const flatRadio = 'input[value="b"]'
const sharpRadio = 'input[value="#"]'

describe('NoteSelector.vue', () => {
  test('should show NoteSelector component', () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('E') },
    })
    expect(wrapper).toBeTruthy()
  })

  test('converts sharp note to flat equivalent when switching to flat mode', async () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('C', '#') },
    })
    await wrapper.find(flatRadio).setValue(true)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([makeNote('D', 'b')])
  })

  test('two selectors on one page keep their own toggle', async () => {
    const Two = defineComponent({
      components: { NoteSelector: Component },
      setup: () => ({ a: ref(makeNote('C', '#')), b: ref(makeNote('C', '#')) }),
      template: '<note-selector v-model="a" /><note-selector v-model="b" />',
    })
    const wrapper = mount(Two, { attachTo: document.body })
    const [first, second] = wrapper.findAllComponents(Component)
    expect(first.find(flatRadio).attributes('id')).not.toBe(second.find(flatRadio).attributes('id'))
    expect(first.find(flatRadio).attributes('name')).not.toBe(
      second.find(flatRadio).attributes('name'),
    )

    // a click on the first one's label must not reach the second one
    await first.find(`label[for="${first.find(flatRadio).attributes('id')}"]`).trigger('click')
    expect(wrapper.vm.a).toEqual(makeNote('D', 'b'))
    expect(wrapper.vm.b).toEqual(makeNote('C', '#'))
    expect((second.find(sharpRadio).element as HTMLInputElement).checked).toBe(true)
    wrapper.unmount()
  })

  test('an untouched toggle presses no side and follows the note spelling', () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('B', 'b'), alteration: null },
    })
    expect((wrapper.find(sharpRadio).element as HTMLInputElement).checked).toBe(false)
    expect((wrapper.find(flatRadio).element as HTMLInputElement).checked).toBe(false)
    expect(wrapper.find('button.active').text()).toBe('Bb')
  })

  test('pressing a side emits it', async () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('B', 'b'), alteration: null },
    })
    await wrapper.find(sharpRadio).setValue(true)
    expect(wrapper.emitted('update:alteration')?.[0]).toEqual(['#'])
  })

  test('disables the notes out of enabledPitchClasses', () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('C'), enabledPitchClasses: [0, 4, 7] },
    })
    const enabled = wrapper
      .findAll('button')
      .filter((b) => b.attributes('disabled') === undefined)
      .map((b) => b.text())
    expect(enabled).toEqual(['C', 'E', 'G'])
  })

  test('presses the note by pitch, whatever the grid spelling', () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('D', 'b'), alteration: '#' },
    })
    expect(wrapper.find('button.active').text()).toBe('C#')
  })

  test('never presses a disabled note', () => {
    const wrapper = mount(Component, {
      props: { modelValue: makeNote('C'), enabledPitchClasses: [4] },
    })
    expect(wrapper.findAll('button.active')).toHaveLength(0)
  })
})
