import { beforeEach, describe, expect, test, vi } from 'vitest'
import { ref } from 'vue'
import Component from '@/views/HomePage.vue'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import NotesChordForm from '@/views/NotesChordForm.vue'
import ScaleDegreeForm from '@/views/ScaleDegreeForm.vue'
import NoteSelector from '@/components/form/NoteSelector.vue'
import PianoKey from '@/components/piano/PianoKey.vue'
import appRouter from '@/router'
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

describe('HomePage.vue', () => {
  beforeEach(() => {
    playerMock = createPlayerMock({
      playMidi: vi.fn(),
    })
  })

  test('should show home page', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', name: 'home', component: Component }],
    })
    const wrapper = mount(Component, {
      global: {
        stubs,
        plugins: [router],
      },
    })
    expect(wrapper).toBeTruthy()
  })

  describe('tabs', () => {
    async function mountAt(path: string) {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: ['degree', 'notation', 'notes'].map((name) => ({
          path: `/${name}`,
          name,
          component: Component,
        })),
      })
      await router.push(path)
      const wrapper = mount(Component, { global: { stubs, plugins: [router] } })
      return { wrapper, router }
    }
    const activeTab = (wrapper: ReturnType<typeof mount>) => wrapper.find('.nav-link.active').text()

    test('the app routes /notes to the home page', () => {
      expect(appRouter.resolve('/notes').name).toBe('notes')
    })

    test('/notes opens the "By notes" tab', async () => {
      const { wrapper } = await mountAt('/notes')
      expect(activeTab(wrapper)).toBe('By notes')
      expect(wrapper.find('.tab-pane.active').findComponent(NotesChordForm).exists()).toBe(true)
    })

    test('the tab button goes to /notes', async () => {
      const { wrapper, router } = await mountAt('/degree')
      await wrapper
        .findAll('.nav-link')
        .find((b) => b.text() === 'By notes')!
        .trigger('click')
      await router.isReady()
      await new Promise((resolve) => setTimeout(resolve))
      expect(router.currentRoute.value.name).toBe('notes')
      expect(activeTab(wrapper)).toBe('By notes')
    })

    test('the selection survives a tab switch, and each tab keeps its own #/b toggle (criterion 16)', async () => {
      const { wrapper, router } = await mountAt('/notes')
      const notes = wrapper.findComponent(NotesChordForm)
      for (const midi of [60, 64, 67]) {
        await notes
          .findAllComponents(PianoKey)
          .find((k) => k.props('midi') === midi)!
          .trigger('click')
      }
      await notes.findComponent(NoteSelector).find('input[value="b"]').setValue(true)

      await router.push('/degree')
      await router.push('/notes')
      const selected = notes.findAllComponents(PianoKey).filter((k) => k.props('isPlayed'))
      expect(selected.map((k) => k.props('midi'))).toEqual([60, 64, 67])

      const degreeSharp = wrapper
        .findComponent(ScaleDegreeForm)
        .findComponent(NoteSelector)
        .find('input[value="#"]').element as HTMLInputElement
      expect(degreeSharp.checked).toBe(true)
    })
  })
})
