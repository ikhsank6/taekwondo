// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import PauseOverlay from '../../src/ui/PauseOverlay.vue'

const action = { icon: 'play', label: 'Lanjut' } as const

it('takes focus so Enter works straight away', async () => {
  const wrapper = mount(PauseOverlay, { props: { title: 'Jeda', action }, attachTo: document.body })
  const button = wrapper.get('button[aria-label="Lanjut"]')
  expect(document.activeElement).toBe(button.element)
  await button.trigger('click')
  expect(wrapper.emitted('act')).toHaveLength(1)
  wrapper.unmount()
})

it('always names itself, but writes the title only when asked to', () => {
  const quiet = mount(PauseOverlay, { props: { title: 'Jeda', action } })
  expect(quiet.attributes('aria-label')).toBe('Jeda')
  expect(quiet.get('h1').classes()).toContain('sr')
  expect(mount(PauseOverlay, { props: { title: 'Menang', headline: true } }).get('h1').classes()).not.toContain('sr')
})
