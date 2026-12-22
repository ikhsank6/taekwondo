import { MOVES, movePhase } from './moves'
import { GUARD_FACTOR, SCORE_STUN, STAMINA_MAX, THRESHOLD, TOUCH_STUN } from './tuning'
import type { FighterState, Side, SimEvent } from './types'

export type HitEvent = Extract<SimEvent, { type: 'hit' }>

/** Works out whether an attack connects this tick, without changing either fighter. */
export function findHit(attacker: FighterState, defender: FighterState, side: Side): HitEvent | null {
  const { action } = attacker
  if (!action || action.resolved || movePhase(attacker) !== 'active') return null
  const move = MOVES[action.moveId]

  const dx = defender.pos.x - attacker.pos.x
  const dz = defender.pos.z - attacker.pos.z
  const distance = Math.sqrt(dx * dx + dz * dz)
  if (distance < move.minRange || distance > move.maxRange) return null
  const facingDot = (dx * attacker.facing.x + dz * attacker.facing.z) / distance
  if (facingDot < move.minFacingDot) return null

  const guarded = defender.guard === (move.target === 'head' ? 'high' : 'low')
  const reach = Math.max(0.5, 1 - Math.abs(distance - move.bestRange))
  const timing = action.tick - move.startup < move.active / 2 ? 1 : 0.8
  const freshness = 0.6 + (0.4 * attacker.stamina) / STAMINA_MAX
  const power = move.power * reach * timing * freshness * (guarded ? GUARD_FACTOR : 1)
  const scored = power >= THRESHOLD[move.target]

  return {
    type: 'hit',
    attacker: side,
    moveId: action.moveId,
    target: move.target,
    points: scored ? move.points : 0,
    outcome: scored ? 'score' : 'touch',
    guarded,
  }
}

/** A score stops whatever the defender was doing. A touch only rocks a defender who was doing nothing. */
export function applyHit(hit: HitEvent, attacker: FighterState, defender: FighterState): void {
  const scored = hit.outcome === 'score'
  if (!scored && (defender.action || defender.stun)) return
  const { ticks, knockback } = scored ? SCORE_STUN : TOUCH_STUN
  defender.action = null
  defender.buffered = null
  defender.stun = {
    ticksLeft: ticks,
    stepX: (attacker.facing.x * knockback) / ticks,
    stepZ: (attacker.facing.z * knockback) / ticks,
  }
}
