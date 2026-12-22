import { createSim, stepSim } from '../sim/sim'
import type { InputFrame, Side, SimEvent, SimState } from '../sim/types'

const READY_TICKS = 90
const BREAK_TICKS = 60
const FIGHT_TICKS = 3600

export type MatchPhase = 'ready' | 'fight' | 'break' | 'over'

export interface MatchState {
  sim: SimState
  phase: MatchPhase
  /** Ticks left in the current ready or break phase. */
  phaseTicks: number
  /** Fight time left. Stands still outside the fight phase. */
  ticksLeft: number
  score: [number, number]
  gamjeom: [number, number]
}

export type MatchEvent = SimEvent | { type: 'phase'; phase: MatchPhase }

export function createMatch(): MatchState {
  return {
    sim: createSim(),
    phase: 'ready',
    phaseTicks: READY_TICKS,
    ticksLeft: FIGHT_TICKS,
    score: [0, 0],
    gamjeom: [0, 0],
  }
}

/** Fighters go back to their marks after a break, keeping the stamina they had. */
function returnToMarks(sim: SimState): SimState {
  const fresh = createSim()
  fresh.tick = sim.tick
  fresh.fighters[0].stamina = sim.fighters[0].stamina
  fresh.fighters[1].stamina = sim.fighters[1].stamina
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
  if (ticksLeft === 0) phase = 'over'
  if (phase !== 'fight') events.push({ type: 'phase', phase })

  return {
    match: { sim: step.state, phase, phaseTicks: phase === 'break' ? BREAK_TICKS : 0, ticksLeft, score, gamjeom },
    events,
  }
}

export function matchWinner(m: MatchState): Side | 'draw' {
  if (m.score[0] === m.score[1]) return 'draw'
  return m.score[0] > m.score[1] ? 0 : 1
}
