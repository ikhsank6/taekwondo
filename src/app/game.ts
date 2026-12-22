import { createBot, type Level } from '../ai/prototypeBot'
import type { InputSource } from '../input/source'
import type { FightView } from '../render/view'
import {
  createMatch,
  matchWinner,
  READY_TICKS,
  stepMatch,
  type MatchEvent,
  type MatchPhase,
  type MatchState,
} from '../rules/prototypeMatch'
import { movePhase, type MovePhase } from '../sim/moves'
import type { Side, SimState } from '../sim/types'
import { describeEvent, mergeCalls, type Call } from '../ui/messages'
import { createStepper } from './stepper'

const CALL_TICKS = 90

function rewardedSide(e: MatchEvent): Side | null {
  if (e.type === 'hit') return e.outcome === 'score' ? e.attacker : null
  if (e.type === 'defence') return e.fighter
  if (e.type === 'boundary') return e.fighter === 0 ? 1 : 0
  return null
}

export interface HudSnapshot {
  phase: MatchPhase
  round: number
  exhausted: [boolean, boolean]
  paused: boolean
  secondsLeft: number
  score: [number, number]
  gamjeom: [number, number]
  stamina: [number, number]
  /** `side` is the fighter it rewards, or null for a referee command. `id` tells repeats apart. */
  call: (Call & { side: Side | null; id: number }) | null
  winner: Side | 'draw' | null
}

export interface GameDebug {
  distance: number
  phases: [MovePhase, MovePhase]
  lastHit: string
}

export interface Game {
  frame(elapsedMs: number): void
  pause(): void
  resume(): void
  restart(seed: number, level?: Level): void
  inspect(): GameDebug
  readonly hud: HudSnapshot
}

export function createGame(options: {
  input: InputSource
  view: FightView
  seed: number
  level?: Level
  onHud(hud: HudSnapshot): void
  /** Runs after every tick, for whatever follows the fight without being drawn. */
  onTick?(events: readonly MatchEvent[], sim: SimState): void
}): Game {
  const { input, view, onHud, onTick } = options
  const stepper = createStepper()
  let match: MatchState
  let prev: SimState
  let bot = createBot(options.seed, options.level)
  let alpha = 0
  let paused = false
  let call: HudSnapshot['call'] = null
  let callTicks = 0
  let calls = 0
  let lastHit = '-'
  let hud: HudSnapshot
  let published = ''

  function publish() {
    const next: HudSnapshot = {
      phase: match.phase,
      round: match.round,
      exhausted: [match.sim.fighters[0].exhausted, match.sim.fighters[1].exhausted],
      paused,
      secondsLeft: Math.ceil(match.ticksLeft / 60),
      score: [...match.score],
      gamjeom: [...match.gamjeom],
      stamina: [Math.round(match.sim.fighters[0].stamina), Math.round(match.sim.fighters[1].stamina)],
      call,
      winner: match.phase === 'over' ? matchWinner(match) : null,
    }
    const key = JSON.stringify(next)
    if (key === published) return
    published = key
    hud = next
    onHud(next)
  }

  function announce(events: readonly MatchEvent[]) {
    const merged = mergeCalls(events.map(describeEvent).filter((c) => c !== null))
    if (!merged) return
    call = { ...merged, side: events.map(rewardedSide).find((side) => side !== null) ?? null, id: ++calls }
    callTicks = CALL_TICKS
  }

  function reset() {
    match = createMatch()
    prev = match.sim
    alpha = 0
    paused = false
    lastHit = '-'
    stepper.reset()
    const opening: MatchEvent[] = [{ type: 'phase', phase: 'ready' }]
    announce(opening)
    onTick?.(opening, match.sim)
  }

  function tick() {
    if (callTicks > 0 && --callTicks === 0) call = null
    const step = stepMatch(match, [bot.next(match, 0), input.poll()])
    prev = match.sim
    match = step.match
    if (match.sim.tick === prev.tick) prev = match.sim
    announce(step.events)
    view.onStep?.(prev, match.sim, step.events)
    onTick?.(step.events, match.sim)
    for (const e of step.events) {
      if (e.type === 'hit') lastHit = `${e.moveId} ${e.outcome}${e.guarded ? ' (ditangkis)' : ''}`
    }
  }

  reset()
  publish()

  return {
    get hud() {
      return hud
    },
    frame(elapsedMs) {
      if (!paused) {
        const step = stepper.advance(elapsedMs)
        alpha = step.alpha
        for (let i = 0; i < step.ticks && match.phase !== 'over'; i++) tick()
        publish()
      }
      const bow = match.phase === 'ready' ? (READY_TICKS - match.phaseTicks + alpha) / READY_TICKS : undefined
      if (match.phase === 'ready' || match.phase === 'fight') view.draw(prev, match.sim, alpha, bow)
      else view.draw(match.sim, match.sim, 0)
    },
    pause() {
      paused = true
      input.release()
      publish()
    },
    resume() {
      input.release()
      paused = false
      stepper.reset()
      publish()
    },
    restart(seed, level = options.level) {
      input.release()
      bot = createBot(seed, level)
      reset()
      publish()
    },
    inspect() {
      const [blue, red] = match.sim.fighters
      const dx = red.pos.x - blue.pos.x
      const dz = red.pos.z - blue.pos.z
      return {
        distance: Math.sqrt(dx * dx + dz * dz),
        phases: [movePhase(blue), movePhase(red)],
        lastHit,
      }
    },
  }
}
