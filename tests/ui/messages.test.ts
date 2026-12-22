import { expect, it } from 'vitest'
import { describeEvent, mergeCalls } from '../../src/ui/messages'
import type { MoveId } from '../../src/sim/types'

const hit = (moveId: MoveId, target: 'trunk' | 'head', points: number) =>
  describeEvent({ type: 'hit', attacker: 0, moveId, target, points, outcome: 'score', guarded: false })

it.each([
  ['dollyeo_body', 'trunk', 2, 'body', '+2 Dollyeo chagi, badan'],
  ['dollyeo_head', 'head', 3, 'head', '+3 Dollyeo chagi, kepala'],
  ['dwi', 'trunk', 4, 'spinBody', '+4 Dwi chagi, badan'],
  ['dwi_huryeo', 'head', 5, 'spinHead', '+5 Dwi huryeo chagi, kepala'],
] as const)('shows %s as points and a picture, and names it for screen readers', (moveId, target, points, icon, text) => {
  expect(hit(moveId, target, points)).toEqual({ text, word: null, points, icon })
})

it('explains a boundary penalty', () => {
  expect(describeEvent({ type: 'boundary', fighter: 0 })).toEqual({
    text: 'Kal-yeo. Biru keluar garis, +1 merah', word: 'Kal-yeo', points: 1, icon: 'out',
  })
  expect(describeEvent({ type: 'boundary', fighter: 1 })!.text).toBe('Kal-yeo. Merah keluar garis, +1 biru')
})

it('writes out the referee commands', () => {
  expect(describeEvent({ type: 'phase', phase: 'ready' })!.word).toBe('Joon-bi')
  expect(describeEvent({ type: 'phase', phase: 'fight' })!.word).toBe('Shi-jak')
})

it('stays quiet for touches, attacks and other phases', () => {
  expect(describeEvent({ type: 'hit', attacker: 0, moveId: 'dwi', target: 'trunk', points: 0, outcome: 'touch', guarded: true })).toBeNull()
  expect(describeEvent({ type: 'attack', fighter: 0, moveId: 'dwi' })).toBeNull()
  expect(describeEvent({ type: 'phase', phase: 'break' })).toBeNull()
})

it('draws the points when a round ends on a kick, and still reads out both', () => {
  const bell = describeEvent({ type: 'phase', phase: 'interval' })!
  const kick = hit('dollyeo_body', 'trunk', 2)!
  expect(mergeCalls([bell, kick])).toEqual({ ...kick, text: 'Ronde selesai / +2 Dollyeo chagi, badan' })
  expect(mergeCalls([])).toBeNull()
})
