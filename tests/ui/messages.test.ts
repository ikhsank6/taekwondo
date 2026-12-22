import { expect, it } from 'vitest'
import { describeEvent, splitPoints, winnerText } from '../../src/ui/messages'

const hit = (moveId: 'dollyeo_body' | 'dollyeo_head' | 'dwi', target: 'trunk' | 'head', points: number) =>
  describeEvent({ type: 'hit', attacker: 0, moveId, target, points, outcome: 'score', guarded: false })

it('names the points, technique and target', () => {
  expect(hit('dollyeo_body', 'trunk', 2)).toBe('+2 Dollyeo chagi, badan')
  expect(hit('dollyeo_head', 'head', 3)).toBe('+3 Dollyeo chagi, kepala')
  expect(hit('dwi', 'trunk', 4)).toBe('+4 Dwi chagi, badan')
})

it('explains a boundary penalty', () => {
  expect(describeEvent({ type: 'boundary', fighter: 0 })).toBe('Kal-yeo. Biru keluar garis, +1 merah')
  expect(describeEvent({ type: 'boundary', fighter: 1 })).toBe('Kal-yeo. Merah keluar garis, +1 biru')
})

it('calls the referee commands', () => {
  expect(describeEvent({ type: 'phase', phase: 'ready' })).toBe('Joon-bi')
  expect(describeEvent({ type: 'phase', phase: 'fight' })).toBe('Shi-jak')
})

it('stays quiet for touches, attacks and other phases', () => {
  expect(describeEvent({ type: 'hit', attacker: 0, moveId: 'dwi', target: 'trunk', points: 0, outcome: 'touch', guarded: true })).toBeNull()
  expect(describeEvent({ type: 'attack', fighter: 0, moveId: 'dwi' })).toBeNull()
  expect(describeEvent({ type: 'phase', phase: 'break' })).toBeNull()
})

it('names the winner', () => {
  expect([winnerText(0), winnerText(1), winnerText('draw')]).toEqual(['Biru menang', 'Merah menang', 'Seri'])
})

it('separates the points from the technique so they can be set larger', () => {
  expect(splitPoints('+3 Dollyeo chagi, kepala')).toEqual({ points: '+3', text: 'Dollyeo chagi, kepala' })
  expect(splitPoints('Kal-yeo. Biru keluar garis, +1 merah')).toEqual({
    points: null,
    text: 'Kal-yeo. Biru keluar garis, +1 merah',
  })
})
