// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { expect, it } from 'vitest'
import HomeScreen from '../../src/ui/HomeScreen.vue'

it('offers nothing to press until the opening is over', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'logo', arena: 'haneul', level: 'medium', sound: true } })
  expect(wrapper.get('h1 svg').attributes('aria-label')).toBe('Taekwondo Kyorugi')
  expect(wrapper.findAll('button')).toHaveLength(0)
  await wrapper.setProps({ stage: 'ready' })
  expect(wrapper.findAll('button').length).toBeGreaterThan(0)
})

it('starts a match and opens the guide', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'ready', arena: 'haneul', level: 'medium', sound: true } })
  await wrapper.get('.play').trigger('click')
  await wrapper.get('button[aria-label="Cara main"]').trigger('click')
  expect(wrapper.emitted('play')).toHaveLength(1)
  expect(wrapper.emitted('help')).toHaveLength(1)
})

it('names every arena and marks the chosen one', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'ready', arena: 'dojang', level: 'medium', sound: true } })
  const arenas = wrapper.findAll('.arena')
  expect(arenas.map((a) => [a.attributes('aria-label'), a.attributes('aria-pressed')])).toEqual([
    ['Haneul', 'false'], ['Dojang', 'true'], ['Senja', 'false'],
  ])
  await arenas[2]!.trigger('click')
  expect(wrapper.emitted('arena')).toEqual([['senja']])
})

it('puts a keyboard player on the main button', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'ready', arena: 'haneul', level: 'medium', sound: true, autofocus: true }, attachTo: document.body })
  await nextTick()
  await nextTick()
  expect(document.activeElement).toBe(wrapper.get('.play').element)
  wrapper.unmount()
})

it('switches the sound, and hides the switch when there is none', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'ready', arena: 'haneul', level: 'medium', sound: true } })
  await wrapper.get('button[aria-label="Matikan suara"]').trigger('click')
  expect(wrapper.emitted('sound')).toHaveLength(1)
  await wrapper.setProps({ sound: false })
  expect(wrapper.find('button[aria-label="Nyalakan suara"]').exists()).toBe(true)
  await wrapper.setProps({ sound: null })
  expect(wrapper.find('button[aria-label$="suara"]').exists()).toBe(false)
})

it('names the levels, marks the chosen one and reports a new choice', async () => {
  const wrapper = mount(HomeScreen, { props: { stage: 'ready', arena: 'haneul', level: 'medium', sound: true } })
  const levels = wrapper.findAll('.level')
  expect(levels.map((l) => [l.text(), l.attributes('aria-pressed')])).toEqual([
    ['Mudah', 'false'], ['Sedang', 'true'], ['Sulit', 'false'],
  ])
  await levels[2]!.trigger('click')
  expect(wrapper.emitted('level')).toEqual([['hard']])
})
