// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { LESSONS } from '../../src/app/scenes'
import { MOVES } from '../../src/sim/moves'
import MoveGuide from '../../src/ui/MoveGuide.vue'

it('has a button for every lesson and opens on the first', () => {
  const wrapper = mount(MoveGuide, { props: { coarse: false } })
  const ids = wrapper.findAll('.lessons button').map((b) => b.attributes('data-test'))
  expect(ids.sort()).toEqual(Object.keys(LESSONS).sort())
  expect(wrapper.emitted('show')).toEqual([['body']])
})

it('demonstrates the chosen move and shows its worth and keys', async () => {
  const wrapper = mount(MoveGuide, { props: { coarse: false } })
  await wrapper.get('[data-test="spinHead"]').trigger('click')
  expect(wrapper.emitted('show')!.at(-1)).toEqual(['spinHead'])
  expect(wrapper.get('[data-test="spinHead"]').attributes('aria-pressed')).toBe('true')
  expect(wrapper.get('h2').text()).toBe(`${MOVES.dwi_huryeo.name}+${MOVES.dwi_huryeo.points}`)
  expect(wrapper.findAll('kbd').map((k) => k.text())).toEqual(['Spasi', 'I'])
})

it('shows the buttons to tap instead of keys on a phone', async () => {
  const wrapper = mount(MoveGuide, { props: { coarse: true } })
  await wrapper.get('[data-test="spinBody"]').trigger('click')
  expect(wrapper.find('kbd').exists()).toBe(false)
  expect(wrapper.findAll('.chip svg')).toHaveLength(2)
})

it('hands a keyboard player the first lesson', () => {
  const wrapper = mount(MoveGuide, { props: { coarse: false }, attachTo: document.body })
  expect(document.activeElement).toBe(wrapper.get('.lessons button').element)
  wrapper.unmount()
})

it('closes from the back button', async () => {
  const wrapper = mount(MoveGuide, { props: { coarse: true } })
  await wrapper.get('button[aria-label="Kembali"]').trigger('click')
  expect(wrapper.emitted('close')).toHaveLength(1)
})
