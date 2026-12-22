import { expect, it } from 'vitest'
import {
  createMatch,
  matchWinner,
  stepMatch,
  type MatchEvent,
  type MatchState,
} from '../../src/rules/prototypeMatch'
import { NEUTRAL_INPUT, type InputFrame } from '../../src/sim/types'

const body = { ...NEUTRAL_INPUT, attack: 'body' as const }

function play(match: MatchState, ticks: number, blue: InputFrame = NEUTRAL_INPUT, red: InputFrame = NEUTRAL_INPUT) {
  const events: MatchEvent[] = []
  for (let i = 0; i < ticks; i++) {
    const step = stepMatch(match, [blue, red])
    match = step.match
    events.push(...step.events)
  }
  return { match, events }
}

function fighting(distance = 1.25): MatchState {
  const { match } = play(createMatch(), 90)
  match.sim.fighters[0].pos.x = distance / 2
  match.sim.fighters[1].pos.x = -distance / 2
  return match
}

it('ignores input until ready ends', () => {
  const start = createMatch()
  const { match, events } = play(start, 90, { ...body, moveX: 1 })
  expect(match.sim).toEqual(start.sim)
  expect(events).toEqual([{ type: 'phase', phase: 'fight' }])
  expect(match.ticksLeft).toBe(1800)
})

it('adds points from scoring hits only', () => {
  const first = play(fighting(), 1, body)
  expect(play(first.match, 20).match.score).toEqual([2, 0])
  const guarded = { ...NEUTRAL_INPUT, guard: 'low' as const }
  const blocked = play(fighting(), 1, body, guarded)
  expect(play(blocked.match, 20, NEUTRAL_INPUT, guarded).match.score).toEqual([0, 0])
})

it('uses the direction at the key press for a five-point spinning head kick', () => {
  const first = play(fighting(1.31), 1, NEUTRAL_INPUT, { ...NEUTRAL_INPUT, attack: 'head', attackDirection: -1 })
  expect(first.events).toContainEqual({ type: 'attack', fighter: 1, moveId: 'dwi_huryeo' })
  expect(play(first.match, 25).match.score).toEqual([0, 5])
})

it('does not clear exhaustion during a boundary break', () => {
  const m = fighting()
  m.sim.fighters[0].pos.x = 3.7
  m.sim.fighters[0].stamina = 0
  expect(play(m, 61).match.sim.fighters[0].exhausted).toBe(true)
})

it('penalises leaving the area, then restarts from the marks', () => {
  const m = fighting()
  m.sim.fighters[0].pos.x = -3.7
  m.sim.fighters[0].stamina = 40
  const out = play(m, 1)
  expect(out.match).toMatchObject({ score: [0, 1], gamjeom: [1, 0], phase: 'break' })
  expect(out.events).toContainEqual({ type: 'boundary', fighter: 0 })
  const stamina = out.match.sim.fighters[0].stamina
  expect(play(out.match, 59).match.phase).toBe('break')
  const { match, events } = play(out.match, 60)
  expect(events).toEqual([{ type: 'phase', phase: 'fight' }])
  expect(match.sim.fighters.map((f) => f.pos)).toEqual([{ x: 1, z: 0 }, { x: -1, z: 0 }])
  expect(match.sim.fighters[0].stamina).toBe(stamina)
  expect(match.score).toEqual([0, 1])
})

it('penalises both when both leave on the same tick', () => {
  const m = fighting()
  m.sim.fighters[0].pos.x = -3.7
  m.sim.fighters[1].pos.x = 3.7
  expect(play(m, 1).match).toMatchObject({ score: [1, 1], gamjeom: [1, 1], phase: 'break' })
})

it('stops the clock during break', () => {
  const m = fighting()
  m.sim.fighters[0].pos.x = -3.7
  const { match } = play(m, 1)
  expect(play(match, 60).match.ticksLeft).toBe(match.ticksLeft)
})

it('carries the score over rounds of 30, 60 and 90 seconds, then stops', () => {
  const m = fighting(3)
  m.score = [4, 7]
  const interval = play(m, 1800).match
  expect(interval).toMatchObject({ phase: 'interval', round: 1, ticksLeft: 0, score: [4, 7] })
  const next = play(interval, 150, body).match
  expect(next).toMatchObject({ phase: 'ready', round: 2, ticksLeft: 3600, score: [4, 7] })
  expect(next.sim.fighters.every(f => !f.action && f.stamina === 100)).toBe(true)
  const before = play(next, 90 + 3600 + 150 + 90 + 5399)
  expect(before.match).toMatchObject({ round: 3, ticksLeft: 1, score: [4, 7] })
  expect(before.match.phase).toBe('fight')
  const { match, events } = play(before.match, 1)
  expect(match.phase).toBe('over')
  expect(events).toContainEqual({ type: 'phase', phase: 'over' })
  expect(play(match, 10, body)).toEqual({ match, events: [] })
})

it('names the winner by score', () => {
  const m = createMatch()
  expect(matchWinner(m)).toBe('draw')
  expect(matchWinner({ ...m, score: [3, 2] })).toBe(0)
  expect(matchWinner({ ...m, score: [3, 4] })).toBe(1)
})

it('is deterministic', () => {
  const playScript = () => {
    let match = createMatch()
    for (let i = 0; i < 1200; i++) {
      const blue: InputFrame = { moveX: ((i % 7) - 3) / 3, moveZ: ((i % 5) - 2) / 2, attack: i % 50 === 0 ? 'body' : 'none', spin: i % 100 === 0, guard: 'none' }
      const red: InputFrame = { moveX: ((i % 11) - 6) / 5, moveZ: 0, attack: i % 70 === 0 ? 'head' : 'none', spin: false, guard: i % 90 < 30 ? 'auto' : 'none' }
      match = stepMatch(match, [blue, red]).match
    }
    return JSON.stringify(match)
  }
  expect(playScript()).toBe(playScript())
})
