import { createBot } from '../ai/prototypeBot'
import type { InputSource } from '../input/source'
import type { View } from '../render/view'
import {
  createMatch,
  matchWinner,
  stepMatch,
  type MatchEvent,
  type MatchPhase,
  type MatchState,
} from '../rules/prototypeMatch'
import { movePhase, type MovePhase } from '../sim/moves'
import type { Side, SimState } from '../sim/types'
import { describeEvent } from '../ui/messages'
import { createStepper } from './stepper'

const MESSAGE_TICKS = 90

function rewardedSide(e: MatchEvent): Side | null {
  if (e.type === 'hit') return e.outcome === 'score' ? e.attacker : null
  if (e.type === 'boundary') return e.fighter === 0 ? 1 : 0
  return null
}

export interface HudSnapshot {
  phase: MatchPhase
  paused: boolean
  secondsLeft: number
  score: [number, number]
  gamjeom: [number, number]
  stamina: [number, number]
  message: string | null
  /** The fighter the message rewards, or null for a referee command. */
  messageSide: Side | null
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
  restart(seed: number): void
  inspect(): GameDebug
  readonly hud: HudSnapshot
}

export function createGame(options: {
  input: InputSource
  view: Pick<View, 'draw'>
  seed: number
  onHud(hud: HudSnapshot): void
}): Game {
  const { input, view, onHud } = options
  const stepper = createStepper()
  let match: MatchState
  let prev: SimState
  let bot = createBot(options.seed)
  let alpha = 0
  let paused = false
  let message: string | null = null
  let messageSide: Side | null = null
  let messageTicks = 0
  let lastHit = '-'
  let hud: HudSnapshot
  let published = ''

  function publish() {
    const next: HudSnapshot = {
      phase: match.phase,
      paused,
      secondsLeft: Math.ceil(match.ticksLeft / 60),
      score: [...match.score],
      gamjeom: [...match.gamjeom],
      stamina: [Math.round(match.sim.fighters[0].stamina), Math.round(match.sim.fighters[1].stamina)],
      message,
      messageSide: message === null ? null : messageSide,
      winner: match.phase === 'over' ? matchWinner(match) : null,
    }
    const key = JSON.stringify(next)
    if (key === published) return
    published = key
    hud = next
    onHud(next)
  }

  function say(text: string, side: Side | null = null) {
    message = text
    messageSide = side
    messageTicks = MESSAGE_TICKS
  }

  function reset() {
    match = createMatch()
    prev = match.sim
    alpha = 0
    paused = false
    lastHit = '-'
    stepper.reset()
    say(describeEvent({ type: 'phase', phase: 'ready' })!)
  }

  function tick() {
    if (messageTicks > 0 && --messageTicks === 0) message = null
    const step = stepMatch(match, [input.poll(), bot.next(match, 1)])
    prev = match.sim
    match = step.match
    const lines = step.events.map(describeEvent).filter((line) => line !== null)
    if (lines.length) say(lines.join(' / '), step.events.map(rewardedSide).find((side) => side !== null) ?? null)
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
      view.draw(prev, match.sim, alpha)
    },
    pause() {
      paused = true
      input.release()
      publish()
    },
    resume() {
      paused = false
      stepper.reset()
      publish()
    },
    restart(seed) {
      bot = createBot(seed)
      input.release()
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
