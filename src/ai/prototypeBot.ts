import type { MatchState } from '../rules/prototypeMatch'
import { octagonDistance } from '../sim/arena'
import { MOVES, movePhase, type MovePhase } from '../sim/moves'
import { NEUTRAL_INPUT, type FighterState, type InputFrame, type MoveId, type Side, type Vec2 } from '../sim/types'
import { createRng } from './rng'

const REACTION_TICKS = 14
const EDGE_DISTANCE = 3.0
const PUNISH_RANGE = 1.4
const ATTACK_RANGE = 1.5
const GUARD_RANGE = 1.6
/** Free ticks between the bot's own attacks. */
const MIN_PAUSE = 40
const MAX_PAUSE = 80
/** Closer than this a round kick only bumps the protector, so the bot makes room first. */
const JAMMED_RANGE = 0.85

interface Sighting {
  pos: Vec2
  guarding: boolean
  phase: MovePhase
  moveId: MoveId | null
  /** Identifies one particular attack, so the bot decides about it only once. */
  attackStart: number
}

export interface Bot {
  next(match: MatchState, self: Side): InputFrame
}

export function createBot(seed: number): Bot {
  const random = createRng(seed)
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))

  const sightings: Sighting[] = []
  let attackCooldown = between(MIN_PAUSE, MAX_PAUSE)
  let guardTicks = 0
  let footworkTicks = 0
  let idealDistance = 1.5
  let strafe = 0
  let judgedAttack = -1
  let punishedAttack = -1
  let response: 'guard' | 'retreat' | 'ignore' = 'ignore'

  function look(opponent: FighterState, tick: number): Sighting | null {
    sightings.push({
      pos: opponent.pos,
      guarding: opponent.guard !== 'none',
      phase: movePhase(opponent),
      moveId: opponent.action?.moveId ?? null,
      attackStart: opponent.action ? tick - opponent.action.tick : -1,
    })
    if (sightings.length <= REACTION_TICKS) return null
    return sightings.shift()!
  }

  function chooseAttack(): Pick<InputFrame, 'attack' | 'spin'> {
    const roll = random()
    if (roll < 0.55) return { attack: 'body', spin: false }
    if (roll < 0.8) return { attack: 'head', spin: false }
    return { attack: roll < .93 ? 'body' : 'head', spin: true }
  }

  function walk(me: FighterState, seen: Sighting | null): InputFrame {
    if (footworkTicks-- <= 0) {
      footworkTicks = between(25, 60)
      idealDistance = 1.3 + random() * 0.4
      strafe = random() < 0.3 ? (random() < 0.5 ? 1 : -1) : 0
    }
    if (!seen) return NEUTRAL_INPUT
    const dx = seen.pos.x - me.pos.x
    const dz = seen.pos.z - me.pos.z
    const distance = Math.sqrt(dx * dx + dz * dz)
    if (distance === 0) return NEUTRAL_INPUT
    const toward = distance > idealDistance + 0.05 ? 1 : distance < idealDistance - 0.05 ? -1 : 0
    return {
      ...NEUTRAL_INPUT,
      moveX: (dx * toward - dz * strafe) / distance,
      moveZ: (dz * toward + dx * strafe) / distance,
    }
  }

  return {
    next(match, self) {
      if (match.phase !== 'fight' || match.sim.exchange) {
        sightings.length = 0
        return NEUTRAL_INPUT
      }
      const me = match.sim.fighters[self]
      const seen = look(match.sim.fighters[self === 0 ? 1 : 0], match.sim.tick)
      if (movePhase(me) !== 'free') return NEUTRAL_INPUT
      attackCooldown--

      if (octagonDistance(me.pos) > EDGE_DISTANCE) {
        const length = Math.sqrt(me.pos.x * me.pos.x + me.pos.z * me.pos.z)
        return { ...NEUTRAL_INPUT, moveX: -me.pos.x / length, moveZ: -me.pos.z / length }
      }

      const dx = seen ? seen.pos.x - me.pos.x : 0
      const dz = seen ? seen.pos.z - me.pos.z : 0
      const distance = seen ? Math.sqrt(dx * dx + dz * dz) : Infinity

      if (seen?.moveId && (seen.phase === 'startup' || seen.phase === 'active')) {
        if (seen.attackStart !== judgedAttack) {
          judgedAttack = seen.attackStart
          const roll = random()
          response = roll < 0.45 ? 'guard' : roll < 0.65 ? 'retreat' : 'ignore'
        }
        if (response === 'guard') {
          return { ...NEUTRAL_INPUT, guard: MOVES[seen.moveId].target === 'head' ? 'high' : 'low' }
        }
        if (response === 'retreat' && distance > 0) {
          return { ...NEUTRAL_INPUT, moveX: -dx / distance, moveZ: -dz / distance }
        }
        return NEUTRAL_INPUT
      }

      if (distance < JAMMED_RANGE && distance > 0) {
        return { ...NEUTRAL_INPUT, moveX: -dx / distance, moveZ: -dz / distance }
      }

      // One answer per attack: punishing on every tick of a recovery turns into an endless exchange.
      if (seen?.phase === 'recovery' && seen.attackStart !== punishedAttack && distance <= PUNISH_RANGE) {
        punishedAttack = seen.attackStart
        attackCooldown = between(MIN_PAUSE, MAX_PAUSE)
        return { ...NEUTRAL_INPUT, attack: 'body' }
      }

      if (distance <= ATTACK_RANGE && attackCooldown <= 0) {
        attackCooldown = between(MIN_PAUSE, MAX_PAUSE)
        guardTicks = random() < 0.35 ? between(20, 40) : 0
        if (seen?.guarding && random() < .46) {
          return { ...NEUTRAL_INPUT, moveX: -me.facing.x, attack: 'body' }
        }
        return { ...NEUTRAL_INPUT, ...chooseAttack() }
      }

      if (guardTicks > 0 && distance <= GUARD_RANGE) {
        guardTicks--
        return { ...NEUTRAL_INPUT, guard: 'low' }
      }
      return walk(me, seen)
    },
  }
}
