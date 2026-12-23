import { describe, expect, test } from 'vitest'
import Component from '@/components/form/InversionSelector.vue'
import { mount } from '@vue/test-utils'
import { OrderedNote } from '@/music/chord/types'
import { makeNote } from '../../../test-utils'

describe('InversionSelector.vue', () => {
  const basses = [
    { member: OrderedNote.Third, note: makeNote('G', '#') },
    { member: OrderedNote.Seventh, note: makeNote('D') },
  ]

  test('shows Root then one button per bass, labelled by its note', () => {
    const wrapper = mount(Component, { props: { modelValue: OrderedNote.Seventh, basses } })
    const buttons = wrapper.findAll('button')
    expect(buttons.map((b) => b.text())).toEqual(['Root', '/G#', '/D'])
    expect(buttons.map((b) => b.attributes('title'))).toEqual([
      'Root position',
      '3rd in the bass',
      '7th in the bass',
    ])
    expect(wrapper.find('.active').text()).toBe('/D')
  })

  test('emits the member picked, null for Root', async () => {
    const wrapper = mount(Component, { props: { modelValue: null, basses } })
    const buttons = wrapper.findAll('button')
    await buttons[1].trigger('click')
    await buttons[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[OrderedNote.Third], [null]])
  })
})
