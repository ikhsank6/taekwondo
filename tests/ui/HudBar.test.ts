// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import type { HudSnapshot } from '../../src/app/game'
import { LOW_STAMINA } from '../../src/sim/tuning'
import HudBar from '../../src/ui/HudBar.vue'

const hud = (over: Partial<HudSnapshot> = {}): HudSnapshot => ({
  phase: 'fight',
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
  expect(low).toEqual([true, false])
})
