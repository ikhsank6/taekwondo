import { expect, it } from 'vitest'
import { createSim, stepSim } from '../../src/sim/sim'
import { NEUTRAL_INPUT } from '../../src/sim/types'
import { run, simAt } from './helpers'

const right = { ...NEUTRAL_INPUT, moveX: 1 }
const left = { ...NEUTRAL_INPUT, moveX: -1 }

it('starts 1 m either side of the centre, facing each other', () => {
  const [b, r] = createSim().fighters
  expect([b.pos.x, r.pos.x, b.facing.x, r.facing.x]).toEqual([-1, 1, 1, -1])
})

it('moves 1 m forward and 0.85 m back in half a second', () => {
  expect(run(createSim(), 30, right).state.fighters[0].pos.x).toBeCloseTo(0, 6)
  expect(run(createSim(), 30, left).state.fighters[0].pos.x).toBeCloseTo(-1.85, 6)
})

it('moves no faster diagonally than straight ahead', () => {
  const { state } = run(createSim(), 1, { ...NEUTRAL_INPUT, moveX: 1, moveZ: 1 })
  const { pos } = state.fighters[0]
  expect(Math.hypot(pos.x + 1, pos.z)).toBeLessThanOrEqual(2 / 60)
})

it('stops at the opponent without pushing them', () => {
  const { state } = run(createSim(), 120, right)
  expect(state.fighters[1].pos.x).toBeCloseTo(1, 6)
  expect(state.fighters[0].pos.x).toBeCloseTo(0.4, 6)
})

it('keeps facing the opponent while circling', () => {
  const { state } = run(createSim(), 60, { ...NEUTRAL_INPUT, moveZ: -1 })
  const [b, r] = state.fighters
  const d = Math.hypot(r.pos.x - b.pos.x, r.pos.z - b.pos.z)
  expect(b.pos.z).toBeLessThan(-0.5)
  expect(b.facing.x).toBeCloseTo((r.pos.x - b.pos.x) / d, 6)
})

it('reports crossing the line with the rear foot', () => {
  const s = createSim()
  s.fighters[0].pos.x = -3.61
  expect(run(s, 1).events).toEqual([])
  s.fighters[0].pos.x = -3.63
  expect(run(s, 1).events).toContainEqual({ type: 'boundary', fighter: 0 })
})

it('survives overlapping positions and bad input', () => {
  const { state } = run(simAt(0), 5, { ...NEUTRAL_INPUT, moveX: Number.NaN, moveZ: Infinity })
  for (const f of state.fighters) expect(Number.isFinite(f.pos.x + f.pos.z + f.facing.x)).toBe(true)
  const [b, r] = state.fighters
  expect(Math.hypot(r.pos.x - b.pos.x, r.pos.z - b.pos.z)).toBeCloseTo(0.6, 6)
})

it('does not mutate the input state', () => {
  const s = createSim()
  const before = structuredClone(s)
  stepSim(s, [right, left])
  expect(s).toEqual(before)
})
