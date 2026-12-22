// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import type { HudSnapshot } from '../../src/app/game'
import { LOW_STAMINA } from '../../src/sim/tuning'
import HudBar from '../../src/ui/HudBar.vue'

const hud = (over: Partial<HudSnapshot> = {}): HudSnapshot => ({
  phase: 'fight',
  round: 1,
  exhausted: [false, false],
  paused: false,
  secondsLeft: 24,
  score: [4, 7],
  gamjeom: [1, 0],
  stamina: [80, 60],
  message: null,
  messageSide: null,
  winner: null,
  ...over,
})

it('asks for a pause from its own button', async () => {
  const wrapper = mount(HudBar, { props: { hud: hud() } })
  await wrapper.get('button[aria-label="Jeda"]').trigger('click')
  expect(wrapper.emitted('pause')).toHaveLength(1)
})

it('marks only the corner slowed by low stamina', () => {
  const wrapper = mount(HudBar, { props: { hud: hud({ stamina: [LOW_STAMINA - 1, LOW_STAMINA] }) } })
  const low = wrapper.findAll('[role="meter"]').map((bar) => bar.classes().includes('low'))
  expect(low).toEqual([false, true])
})

it('calls a score with its points set apart, on the side that earned it', () => {
  const wrapper = mount(HudBar, { props: { hud: hud({ message: '+3 Dollyeo chagi, kepala', messageSide: 1 }) } })
  const call = wrapper.get('.message')
  expect(call.classes()).toContain('red')
  expect(call.get('.points').text()).toBe('+3')
  expect(call.text()).toContain('Dollyeo chagi, kepala')
})

it('shows the score between rounds', () => {
  const wrapper = mount(HudBar, { props: { hud: hud({ phase: 'interval', round: 2 }) } })
  const call = wrapper.get('[role="status"]')
  expect(call.text()).toContain('Ronde 2 selesai')
  expect(call.findAll('.tally b').map((b) => b.text())).toEqual(['07', '04'])
})
