import { expect, it } from 'vitest'
import { MOVES, movePhase, resolveMoveId } from '../../src/sim/moves'
import { stepSim } from '../../src/sim/sim'
import { NEUTRAL_INPUT, type InputFrame, type SimEvent } from '../../src/sim/types'
import { press, run, simAt } from './helpers'

const body = { ...NEUTRAL_INPUT, attack: 'body' as const }
const head = { ...NEUTRAL_INPUT, attack: 'head' as const }
const back = { ...body, spin: true }
const guard = (g: InputFrame['guard']) => ({ ...NEUTRAL_INPUT, guard: g })
const hits = (e: SimEvent[]) => e.filter((x) => x.type === 'hit')
const attacks = (e: SimEvent[]) => e.filter((x) => x.type === 'attack')

it.each([
  [body, 'dollyeo_body', 'trunk', 2, 12],
  [head, 'dollyeo_head', 'head', 3, 16],
  [back, 'dwi', 'trunk', 4, 18],
  [{ ...head, spin: true }, 'dwi_huryeo', 'head', 5, 22],
] as const)('scores on the first active tick: %#', (input, moveId, target, points, startup) => {
  expect(hits(press(simAt(1.25), input, startup).events)).toEqual([])
  expect(hits(press(simAt(1.25), input, startup + 1).events)).toEqual([
    { type: 'hit', attacker: 0, moveId, target, points, outcome: 'score', guarded: false },
  ])
})

it('maps spin plus head to a spinning hook kick', () => {
  expect(resolveMoveId('head', true)).toBe('dwi_huryeo')
})

it('reports the phase of an attack', () => {
  const phaseAfter = (ticks: number) => movePhase(press(simAt(3), body, ticks).state.fighters[0])
  expect([1, 12, 13, 16, 17, 34, 35].map(phaseAfter)).toEqual([
    'startup', 'startup', 'active', 'active', 'recovery', 'recovery', 'free',
  ])
})

it('hits at most once per attack', () => {
  expect(hits(press(simAt(1.25), body, 60).events)).toHaveLength(1)
})

it('misses out of range', () => {
  expect(hits(press(simAt(2), body, 60).events)).toEqual([])
})

it('only touches when jammed at close range', () => {
  expect(hits(press(simAt(0.6), body, 60).events)[0]).toMatchObject({ outcome: 'touch', points: 0 })
})

it('blocks only the guarded level', () => {
  const first = (input: InputFrame, g: InputFrame['guard']) =>
    hits(press(simAt(1.25), input, 40, guard(g)).events)[0]
  expect(first(body, 'low')).toMatchObject({ outcome: 'touch', guarded: true })
  expect(first(body, 'high')).toMatchObject({ outcome: 'score', guarded: false })
  expect(first(head, 'high')).toMatchObject({ outcome: 'touch', guarded: true })
  expect(first(head, 'low')).toMatchObject({ outcome: 'score', guarded: false })
})

it('auto guard follows the attack after 6 ticks', () => {
  expect(press(simAt(1.25), head, 6, guard('auto')).state.fighters[1].guard).toBe('low')
  expect(press(simAt(1.25), head, 8, guard('auto')).state.fighters[1].guard).toBe('high')
})

it('lets a sidestep evade a back kick but not a round kick', () => {
  const side = { ...NEUTRAL_INPUT, moveZ: -1 }
  expect(hits(press(simAt(1.4), back, 60, side).events)).toEqual([])
  expect(hits(press(simAt(1.25), body, 60, side).events)).toHaveLength(1)
})

it('resolves simultaneous hits for both fighters', () => {
  const first = stepSim(simAt(1.25), [body, body])
  const { events, state } = run(first.state, 20)
  expect(hits(events).map((h) => h.type === 'hit' && [h.attacker, h.points])).toEqual([[0, 2], [1, 2]])
  expect(state.fighters[0].pos.x).toBeCloseTo(-state.fighters[1].pos.x, 9)
})

it('interrupts an attack when the hit scores', () => {
  const first = stepSim(simAt(1.25), [body, back])
  const { events, state } = run(first.state, 12)
  expect(hits(events)[0]).toMatchObject({ attacker: 0, outcome: 'score' })
  expect(state.fighters[1].action).toBeNull()
  expect(movePhase(state.fighters[1])).toBe('stun')
})

it('does not interrupt an attack when the hit only touches', () => {
  const first = stepSim(simAt(0.6), [body, back])
  const { events, state } = run(first.state, 12)
  expect(hits(events)[0]).toMatchObject({ attacker: 0, outcome: 'touch' })
  expect(state.fighters[1].action?.moveId).toBe('dwi')
})

it('knocks a scored opponent back 0.3 m over 20 ticks, then frees them', () => {
  const hit = press(simAt(1.25), body, 13).state
  const before = hit.fighters[1].pos.x
  const stunned = run(hit, 20).state
  expect(stunned.fighters[1].pos.x - before).toBeCloseTo(0.3, 6)
  expect(movePhase(run(stunned, 1).state.fighters[1])).toBe('free')
})

it.each([
  [6, 2],
  [7, 1],
])('a press %i ticks before the fighter is free gives %i attacks', (early, expected) => {
  const freeAt = 34
  const first = press(simAt(3), body, freeAt - early)
  const second = press(first.state, body, early + 1)
  expect(attacks([...first.events, ...second.events])).toHaveLength(expected)
  if (expected === 2) expect(second.state.fighters[0].action?.tick).toBe(0)
})

it('blocks attacks and guards at exhaustion, then allows both after recovery', () => {
  const s = simAt(1.25)
  s.fighters[0].stamina = 0
  const tired = run(s, 12, { ...body, guard: 'low' })
  expect(tired.events).toEqual([])
  expect(tired.state.fighters[0]).toMatchObject({ exhausted: true, guard: 'none', action: null })
  const rested = run(tired.state, 150).state
  expect(run(rested, 1, guard('high')).state.fighters[0].guard).toBe('high')
  const { events, state } = press(rested, body, 14)
  expect(events[0]).toEqual({ type: 'attack', fighter: 0, moveId: 'dollyeo_body' })
  expect(state.fighters[0].stamina).toBeGreaterThanOrEqual(0)
  expect(state.fighters[0].action?.recoveryTicks).toBe(23)
})

it('spends stamina on attacks and regains 10 per second when free, but not while guarding', () => {
  expect(press(simAt(3), body, 1).state.fighters[0].stamina).toBe(93)
  const s = simAt(3)
  s.fighters[0].stamina = 50
  expect(run(s, 60).state.fighters[0].stamina).toBeCloseTo(60, 6)
  expect(run(s, 60, guard('low')).state.fighters[0].stamina).toBe(50)
})

it('walks at half speed while guarding', () => {
  const { state } = run(simAt(3), 30, { ...guard('low'), moveX: 1 })
  expect(state.fighters[0].pos.x).toBeCloseTo(-1, 6)
})

it('lifts the kicking foot, so only the front foot counts for the line', () => {
  const s = simAt(1.25, { x: -3, z: 0 })
  s.fighters[0].pos.x = -3.61
  const { state } = stepSim(s, [body, NEUTRAL_INPUT])
  state.fighters[0].pos.x = -3.7
  expect(stepSim(state, [NEUTRAL_INPUT, NEUTRAL_INPUT]).events).not.toContainEqual({ type: 'boundary', fighter: 0 })
})

it('leaves a missed back kick open to a round kick', () => {
  expect(MOVES.dwi.recovery).toBeGreaterThan(MOVES.dollyeo_body.startup + 10)
})

it('parrying the correct level stops the attacker and restores stamina', () => {
  const s = simAt(1.25)
  s.fighters[1].stamina = 50
  const parry = { ...guard('high'), aggressive: true }
  const result = press(s, head, 17, parry)
  expect(result.events).toContainEqual({ type: 'defence', fighter: 1, technique: 'parry' })
  expect(result.state.fighters[0].stun?.ticksLeft).toBeGreaterThan(0)
  expect(result.state.fighters[1].stamina).toBeGreaterThan(50)
  expect(hits(press(s, body, 13, parry).events)[0]).toMatchObject({ points: 2 })
})

it('a focus block counters only when timed near impact', () => {
  const focus = guard('focus')
  const early = press(simAt(1.25), body, 13, focus)
  expect(hits(early.events)[0]).toMatchObject({ attacker: 0, points: 2 })
  const incoming = press(simAt(1.25), body, 9)
  const counter = run(incoming.state, 4, NEUTRAL_INPUT, focus)
  expect(counter.events).toContainEqual({ type: 'defence', fighter: 1, technique: 'counter' })
  expect(hits(run(counter.state, 15).events)[0]).toMatchObject({ attacker: 1, points: 2 })
})

it('back plus low swaps sides only against a guard and turns both athletes', () => {
  const breaker = { ...body, moveX: -1 }
  const first = press(simAt(1.45), breaker, 19, guard('low'))
  expect(first.events).toContainEqual({ type: 'defence', fighter: 0, technique: 'breaker' })
  expect(hits(first.events)).toHaveLength(0)
  const [a, b] = first.state.fighters
  const after = run(first.state, 20, head, head)
  expect(after.events).toHaveLength(0)
  expect(after.state.fighters[0].pos.x).toBeCloseTo(b.pos.x)
  expect(after.state.fighters[1].pos.x).toBeCloseTo(a.pos.x)
  expect(after.state.fighters[0].facing.x).toBeCloseTo(-1)
  const second = press(after.state, { ...body, moveX: 1 }, 19, guard('high'))
  expect(second.state.exchange).toBeDefined()
  expect(press(simAt(1.45), breaker, 19).state.exchange).toBeUndefined()
})
