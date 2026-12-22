import { createSim, stepSim } from '../sim/sim'
import type { InputFrame, Side, SimEvent, SimState } from '../sim/types'

export const READY_TICKS = 90
const BREAK_TICKS = 60
/** Each round runs longer than the last: 0:30, 1:00 and 1:30. */
const FIGHT_TICKS = [30, 60, 90].map((seconds) => seconds * 60)
export const ROUND_COUNT = FIGHT_TICKS.length
const INTERVAL_TICKS = 150

export type MatchPhase = 'ready' | 'fight' | 'break' | 'interval' | 'over'

export interface MatchState {
  sim: SimState
  phase: MatchPhase
  round: number
  /** Ticks left in the current ready, break or interval phase. */
  phaseTicks: number
  /** Fight time left. Stands still outside the fight phase. */
  ticksLeft: number
  score: [number, number]
  gamjeom: [number, number]
}

export type MatchEvent = SimEvent | { type: 'phase'; phase: MatchPhase }

// Hong is the local player and starts on the left. Side IDs stay fixed if they cross.
function startingPositions(): SimState {
  const sim = createSim()
  sim.fighters.reverse()
  return sim
}

export function createMatch(round = 1): MatchState {
  return {
    sim: startingPositions(),
    round,
    phase: 'ready',
    phaseTicks: READY_TICKS,
    ticksLeft: FIGHT_TICKS[round - 1]!,
    score: [0, 0],
    gamjeom: [0, 0],
  }
}

/** Fighters go back to their marks after a break, keeping the stamina they had. */
function returnToMarks(sim: SimState): SimState {
  const fresh = startingPositions()
  fresh.tick = sim.tick
  for (const side of [0, 1] as const) {
    fresh.fighters[side].stamina = sim.fighters[side].stamina
    fresh.fighters[side].exhausted = sim.fighters[side].exhausted
  }
  return fresh
}

export function stepMatch(
  m: MatchState,
  inputs: readonly [InputFrame, InputFrame],
): { match: MatchState; events: MatchEvent[] } {
  if (m.phase === 'over') return { match: m, events: [] }

  if (m.phase !== 'fight') {
    const phaseTicks = m.phaseTicks - 1
    if (phaseTicks > 0) return { match: { ...m, phaseTicks }, events: [] }
    if (m.phase === 'interval') {
      const fresh = createMatch(m.round + 1)
      fresh.sim.tick = m.sim.tick
      return {
        match: { ...fresh, score: m.score, gamjeom: m.gamjeom },
        events: [{ type: 'phase', phase: 'ready' }],
      }
    }
    const sim = m.phase === 'break' ? returnToMarks(m.sim) : m.sim
    return { match: { ...m, sim, phase: 'fight', phaseTicks: 0 }, events: [{ type: 'phase', phase: 'fight' }] }
  }

  const step = stepSim(m.sim, inputs)
  const events: MatchEvent[] = [...step.events]
  const score: [number, number] = [...m.score]
  const gamjeom: [number, number] = [...m.gamjeom]
  let phase: MatchPhase = 'fight'

  for (const event of step.events) {
    if (event.type === 'hit') score[event.attacker] += event.points
    if (event.type === 'boundary') {
      gamjeom[event.fighter]++
      score[event.fighter === 0 ? 1 : 0]++
      phase = 'break'
    }
  }

  const ticksLeft = m.ticksLeft - 1
  if (ticksLeft === 0) phase = m.round === ROUND_COUNT ? 'over' : 'interval'
  if (phase !== 'fight') events.push({ type: 'phase', phase })

  return {
    match: {
      sim: step.state, phase, round: m.round, ticksLeft, score, gamjeom,
      phaseTicks: phase === 'interval' ? INTERVAL_TICKS : phase === 'break' ? BREAK_TICKS : 0,
    },
    events,
  }
}

export function matchWinner(m: MatchState): Side | 'draw' {
  if (m.score[0] === m.score[1]) return 'draw'
  return m.score[0] > m.score[1] ? 0 : 1
}
