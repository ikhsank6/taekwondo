import { expect, it } from 'vitest'
import { poseFor, type BoxPose } from '../../src/render/pose'
import { MOVES } from '../../src/sim/moves'
import { createSim } from '../../src/sim/sim'
import type { FighterState, MoveId } from '../../src/sim/types'

const IDS = Object.keys(MOVES) as MoveId[]
const DEG = Math.PI / 180
const fighter = (over: Partial<FighterState> = {}): FighterState => ({ ...createSim().fighters[0], ...over })
const during = (moveId: MoveId, tick: number) =>
  poseFor(fighter({ action: { moveId, tick, recoveryTicks: MOVES[moveId].recovery, resolved: false } }))
const angles = (p: BoxPose) => [p.torsoYaw, p.torsoLean, p.kickLeg.pitch, p.kickLeg.knee]
const NEUTRAL = poseFor(fighter())

it('stands neutral when free', () => {
  expect(NEUTRAL.kickLeg.pitch).toBe(0)
  expect(NEUTRAL.arms).toBe('ready')
})

it('shows the guard level', () => {
  expect(poseFor(fighter({ guard: 'low' })).arms).toBe('low')
  expect(poseFor(fighter({ guard: 'high' })).arms).toBe('high')
})

it('raises the leg to the target height at contact', () => {
  expect(during('dollyeo_body', MOVES.dollyeo_body.startup).kickLeg.pitch).toBeGreaterThanOrEqual(80 * DEG)
  expect(during('dollyeo_head', MOVES.dollyeo_head.startup).kickLeg.pitch).toBeGreaterThanOrEqual(115 * DEG)
  expect(during('dwi', MOVES.dwi.startup).kickLeg.pitch).toBeGreaterThanOrEqual(80 * DEG)
})

it('straightens the knee at contact', () => {
  for (const id of IDS) expect(during(id, MOVES[id].startup).kickLeg.knee).toBeCloseTo(0, 6)
})

it('turns the back for dwi', () => {
  expect(Math.abs(during('dwi', MOVES.dwi.startup).torsoYaw)).toBeGreaterThanOrEqual(150 * DEG)
})

it('telegraphs before contact', () => {
  for (const id of IDS) {
    const change = angles(during(id, 4)).map((a, i) => Math.abs(a - angles(NEUTRAL)[i]!))
    expect(Math.max(...change)).toBeGreaterThan(10 * DEG)
  }
})

it('returns to neutral by the last recovery tick', () => {
  for (const id of IDS) {
    const { startup, active, recovery } = MOVES[id]
    angles(during(id, startup + active + recovery - 1)).forEach((a, i) => {
      expect(Math.abs(a - angles(NEUTRAL)[i]!)).toBeLessThan(0.15)
    })
  }
})
