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
  call: null,
  winner: null,
  ...over,
})
const show = (over: Partial<HudSnapshot> = {}) => mount(HudBar, { props: { hud: hud(over) } })

it('asks for a pause from its own button', async () => {
  const wrapper = show()
  await wrapper.get('button[aria-label="Jeda"]').trigger('click')
  expect(wrapper.emitted('pause')).toHaveLength(1)
})

it('marks only the corner slowed by low stamina', () => {
  const low = show({ stamina: [LOW_STAMINA - 1, LOW_STAMINA] })
    .findAll('[role="meter"]')
    .map((bar) => bar.classes().includes('low'))
  expect(low).toEqual([false, true])
})

it('marks where attacks come back, and says so, only while a fighter is spent', () => {
  const [red, blue] = show({ stamina: [10, 60], exhausted: [true, false] }).findAll('[role="meter"]')
  expect(blue!.find('.goal').exists()).toBe(true)
  expect(blue!.attributes('aria-valuetext')).toBe('Habis, belum bisa menyerang')
  expect(red!.find('.goal').exists()).toBe(false)
})

it('calls a score with a picture and points, on the side that earned it', () => {
  const text = '+3 Dollyeo chagi, kepala'
  const wrapper = show({ call: { text, word: null, points: 3, icon: 'head', side: 1, id: 1 } })
  const call = wrapper.get('.call')
  expect(call.classes()).toEqual(expect.arrayContaining(['red', 'beside']))
  expect(call.find('svg').exists()).toBe(true)
  // Only the points are written on screen. The technique is read out.
  expect(call.text()).toBe('+3')
  expect(wrapper.get('[aria-live]').text()).toBe(text)
})

it('writes out what the referee calls', () => {
  const call = show({ call: { text: 'Shi-jak', word: 'Shi-jak', points: null, icon: null, side: null, id: 1 } }).get('.call')
  expect(call.text()).toBe('Shi-jak')
  expect(call.classes()).not.toContain('red')
  expect(call.classes()).not.toContain('blue')
})

it('stops the fight from the middle when someone steps out', () => {
  const boundary = { text: 'Kal-yeo. Biru keluar garis, +1 merah', word: 'Kal-yeo', points: 1, icon: 'out', side: 1, id: 1 } as const
  const call = show({ call: boundary }).get('.call')
  expect(call.text()).toBe('Kal-yeo+1')
  expect(call.classes()).toContain('red')
  expect(call.classes()).not.toContain('beside')
})

it('counts the rounds in pips', () => {
  const pips = show({ round: 2 }).get('.pips')
  expect(pips.attributes('aria-label')).toBe('Ronde 2 dari 3')
  expect(pips.findAll('.on')).toHaveLength(2)
})

it('shows the score once between rounds', () => {
  const wrapper = show({ phase: 'interval', round: 2 })
  const interval = wrapper.get('[role="status"]')
  expect(interval.attributes('aria-label')).toBe('Ronde 2 selesai')
  expect(interval.findAll('.tally b').map((b) => b.text())).toEqual(['7', '4'])
  expect(wrapper.find('.board').exists()).toBe(false)
})
