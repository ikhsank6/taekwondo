import type { MatchState } from '../rules/prototypeMatch'
import { octagonDistance } from '../sim/arena'
import { MOVES, movePhase, type MovePhase } from '../sim/moves'
import { NEUTRAL_INPUT, type FighterState, type InputFrame, type MoveId, type Side, type Vec2 } from '../sim/types'
import { createRng } from './rng'

const EDGE_DISTANCE = 3.0
const PUNISH_RANGE = 1.4
const ATTACK_RANGE = 1.5
const GUARD_RANGE = 1.6
/** Tired kicks land without the power to score, so the bot stops at one mark and starts again at the other. */
const WINDED = 35
const RESTED = 60

interface Skill {
  /** Ticks before the bot sees what the player did. */
  reaction: number
  /** Free ticks between its own attacks, shortest and longest. */
  pause: readonly [number, number]
  /** Closer than this it makes room first. A kick from too near only bumps the protector. */
  room: number
  /** What it does about a kick it has seen coming, as shares of 1. The rest is taken standing still. */
  counter: number
  guard: number
  retreat: number
  /** How often it kicks into the player's recovery. */
  punish: number
  /** How often it goes round a raised guard. */
  breaker: number
  /** Shares of plain trunk and head kicks. The rest are spinning ones. */
  body: number
  head: number
}

/** The levels differ in speed and judgement only. Every bot obeys the same rules and has the same strength. */
export const LEVELS = {
  easy: { reaction: 30, pause: [130, 230], room: 0.85, counter: 0, guard: 0.12, retreat: 0.1, punish: 0.05, breaker: 0.05, body: 0.8, head: 0.17 },
  medium: { reaction: 14, pause: [40, 80], room: 0.95, counter: 0, guard: 0.45, retreat: 0.2, punish: 1, breaker: 0.46, body: 0.55, head: 0.25 },
  hard: { reaction: 9, pause: [26, 56], room: 1.12, counter: 0.22, guard: 0.43, retreat: 0.2, punish: 1, breaker: 0.8, body: 0.45, head: 0.27 },
} as const satisfies Record<string, Skill>

export type Level = keyof typeof LEVELS

export const isLevel = (name: unknown): name is Level => typeof name === 'string' && Object.hasOwn(LEVELS, name)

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

export function createBot(seed: number, level: Level = 'medium'): Bot {
  const skill: Skill = LEVELS[level]
  const random = createRng(seed)
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))

  const sightings: Sighting[] = []
  let attackCooldown = between(...skill.pause)
  let guardTicks = 0
  let footworkTicks = 0
  let idealDistance = 1.5
  let strafe = 0
  let winded = false
  let judgedAttack = -1
  let punishedAttack = -1
  let response: 'counter' | 'guard' | 'retreat' | 'ignore' = 'ignore'

  function look(opponent: FighterState, tick: number): Sighting | null {
    sightings.push({
      pos: opponent.pos,
      guarding: opponent.guard !== 'none',
      phase: movePhase(opponent),
      moveId: opponent.action?.moveId ?? null,
      attackStart: opponent.action ? tick - opponent.action.tick : -1,
    })
    if (sightings.length <= skill.reaction) return null
    return sightings.shift()!
  }

  function chooseAttack(): Pick<InputFrame, 'attack' | 'spin'> {
    const roll = random()
    if (roll < skill.body) return { attack: 'body', spin: false }
    const plain = skill.body + skill.head
    if (roll < plain) return { attack: 'head', spin: false }
    return { attack: roll < plain + (1 - plain) * 0.65 ? 'body' : 'head', spin: true }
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
      winded = me.stamina < (winded ? RESTED : WINDED)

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
          const { counter, guard, retreat } = skill
          response =
            roll < counter ? 'counter'
            : roll < counter + guard ? 'guard'
            : roll < counter + guard + retreat ? 'retreat'
            : 'ignore'
        }
        if (response === 'counter') return { ...NEUTRAL_INPUT, guard: 'focus' }
        if (response === 'guard') {
          return { ...NEUTRAL_INPUT, guard: MOVES[seen.moveId].target === 'head' ? 'high' : 'low' }
        }
        if (response === 'retreat' && distance > 0) {
          return { ...NEUTRAL_INPUT, moveX: -dx / distance, moveZ: -dz / distance }
        }
        return NEUTRAL_INPUT
      }

      if (distance < skill.room && distance > 0) {
        return { ...NEUTRAL_INPUT, moveX: -dx / distance, moveZ: -dz / distance }
      }

      // One answer per attack: punishing on every tick of a recovery turns into an endless exchange.
      if (!winded && seen?.phase === 'recovery' && seen.attackStart !== punishedAttack && distance <= PUNISH_RANGE) {
        punishedAttack = seen.attackStart
        if (skill.punish === 1 || random() < skill.punish) {
          attackCooldown = between(...skill.pause)
          return { ...NEUTRAL_INPUT, attack: 'body' }
        }
      }

      if (!winded && distance <= ATTACK_RANGE && attackCooldown <= 0) {
        attackCooldown = between(...skill.pause)
        guardTicks = random() < 0.35 ? between(20, 40) : 0
        if (seen?.guarding && random() < skill.breaker) {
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
