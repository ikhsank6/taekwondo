// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { createTouchInput } from '../../src/input/touch'
import TouchControls from '../../src/ui/TouchControls.vue'

const setup = () => {
  const touch = createTouchInput()
  const wrapper = mount(TouchControls, { props: { touch, spinArmed: false } })
  return { touch, wrapper, stick: wrapper.get('[data-test="stick"]') }
}
const at = (pointerId: number, clientX: number, clientY = 0) => ({ pointerId, clientX, clientY })

it('moves with the stick and centres on pointercancel', async () => {
  const { touch, stick } = setup()
  await stick.trigger('pointerdown', at(1, 60))
  expect(touch.poll().moveX).toBe(1)
  await stick.trigger('pointercancel', at(1, 60))
  expect(touch.poll().moveX).toBe(0)
})

it('centres on lostpointercapture', async () => {
  const { touch, stick } = setup()
  await stick.trigger('pointerdown', at(1, 60))
  await stick.trigger('lostpointercapture', at(1, 60))
  expect(touch.poll().moveX).toBe(0)
})

it('ignores a second finger on the stick', async () => {
  const { touch, stick } = setup()
  await stick.trigger('pointerdown', at(1, 60))
  await stick.trigger('pointerdown', at(2, -60))
  await stick.trigger('pointermove', at(2, -60))
  await stick.trigger('pointerup', at(2, -60))
  expect(touch.poll().moveX).toBe(1)
})

it('presses on pointerdown without waiting for click', async () => {
  const { touch, wrapper } = setup()
  const press = vi.spyOn(touch, 'press')
  await wrapper.get('[data-test="body"]').trigger('pointerdown')
  expect(press).toHaveBeenCalledWith('body')
})

it('holds guard until the finger lifts', async () => {
  const { touch, wrapper } = setup()
  const guard = wrapper.get('[data-test="guard"]')
  await guard.trigger('pointerdown')
  expect(touch.poll().guard).toBe('auto')
  await guard.trigger('pointercancel')
  expect(touch.poll().guard).toBe('none')
})

it('lights the spin button while armed', async () => {
  const { wrapper } = setup()
  await wrapper.setProps({ spinArmed: true })
  expect(wrapper.get('[data-test="spin"]').classes()).toContain('armed')
})

it('kicks when a button is activated from the keyboard, once per activation', async () => {
  const { touch, wrapper } = setup()
  const press = vi.spyOn(touch, 'press')
  const head = wrapper.get('[data-test="head"]')
  await head.trigger('click', { detail: 0 })
  expect(press).toHaveBeenCalledWith('head')
  // A tap also ends in a click; it has already kicked on pointerdown.
  press.mockClear()
  await head.trigger('click', { detail: 1 })
  expect(press).not.toHaveBeenCalled()
})

it('holds guard while Enter or Space is held on the button', async () => {
  const { touch, wrapper } = setup()
  const guard = wrapper.get('[data-test="guard"]')
  for (const key of ['Enter', ' ']) {
    await guard.trigger('keydown', { key })
    expect(touch.poll().guard).toBe('auto')
    await guard.trigger('keyup', { key })
    expect(touch.poll().guard).toBe('none')
  }
})

const NAMES = ['Badan', 'Balas', 'Kepala', 'Putar', 'Tangkis']

it('writes the names for a first match and keeps them for screen readers after it', async () => {
  const { wrapper } = setup()
  const buttons = wrapper.findAll('button')
  const labels = () => buttons.map((b) => b.attributes('aria-label')).sort()
  expect(labels()).toEqual(NAMES)
  expect(buttons.every((b) => b.text() === '' && b.find('svg[aria-hidden="true"]').exists())).toBe(true)
  await wrapper.setProps({ labels: true })
  expect(buttons.map((b) => b.text()).sort()).toEqual(NAMES)
  expect(labels()).toEqual(NAMES)
})

it('shows the spinning kicks while a spin is armed', async () => {
  const { wrapper } = setup()
  const picture = (name: string) => wrapper.get(`[data-test="${name}"] .icon`).attributes('viewBox')
  const plain = [picture('body'), picture('head')]
  await wrapper.setProps({ spinArmed: true })
  expect(picture('body')).not.toBe(plain[0])
  expect(picture('head')).not.toBe(plain[1])
})

it('dims the kicks while they are locked', async () => {
  const { wrapper } = setup()
  await wrapper.setProps({ tired: true })
  expect(wrapper.get('.kicks').classes()).toContain('tired')
})

it('aims a held guard by sliding and releases a cancelled focus block', async () => {
  const { touch, wrapper } = setup()
  const guard = wrapper.get('[data-test="guard"]')
  await guard.trigger('pointerdown', at(3, 20, 80))
  await guard.trigger('pointermove', at(3, 20, 50))
  expect(touch.poll()).toMatchObject({ guard: 'high', aggressive: true })
  await guard.trigger('pointermove', at(3, 20, 100))
  expect(touch.poll()).toMatchObject({ guard: 'low', aggressive: true })
  await guard.trigger('pointerup', at(3, 20, 100))
  const focus = wrapper.get('[data-test="focus"]')
  await focus.trigger('pointerdown', at(4, 100))
  expect(touch.poll().guard).toBe('focus')
  await focus.trigger('pointercancel', at(4, 100))
  expect(touch.poll().guard).toBe('none')
})
