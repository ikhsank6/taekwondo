import { isOutside } from './arena'
import { applyHit, findHit } from './combat'
import { MOVES, movePhase, resolveMoveId } from './moves'
import {
  AUTO_GUARD_DELAY,
  BUFFER_TICKS,
  FOOT_OFFSET,
  FOOT_RADIUS,
  GUARD_MOVE_FACTOR,
  LOW_STAMINA,
  LOW_STAMINA_RECOVERY,
  MIN_SEPARATION,
  SPEED_BACK,
  SPEED_FORWARD,
  SPEED_SIDE,
  STAMINA_MAX,
  STAMINA_REGEN_PER_SECOND,
  TICKS_PER_SECOND,
} from './tuning'
import type { FighterState, GuardLevel, InputFrame, MoveId, Side, SimEvent, SimState, Vec2 } from './types'

const SIDES: readonly Side[] = [0, 1]

function createFighter(x: number): FighterState {
  return {
    pos: { x, z: 0 },
    facing: { x: x < 0 ? 1 : -1, z: 0 },
    stamina: STAMINA_MAX,
    guard: 'none',
    action: null,
    stun: null,
    buffered: null,
  }
}

export function createSim(): SimState {
  return { tick: 0, fighters: [createFighter(-1), createFighter(1)] }
}

function cloneFighter(f: FighterState): FighterState {
  return {
    ...f,
    pos: { ...f.pos },
    facing: { ...f.facing },
    action: f.action && { ...f.action },
    stun: f.stun && { ...f.stun },
    buffered: f.buffered && { ...f.buffered },
  }
}

function footwork(f: FighterState, input: InputFrame): Vec2 {
  let x = Number.isFinite(input.moveX) ? input.moveX : 0
  let z = Number.isFinite(input.moveZ) ? input.moveZ : 0
  const length = Math.sqrt(x * x + z * z)
  if (length > 1) {
    x /= length
    z /= length
  }
  const forward = x * f.facing.x + z * f.facing.z
  const side = z * f.facing.x - x * f.facing.z
  const along = (forward * (forward > 0 ? SPEED_FORWARD : SPEED_BACK)) / TICKS_PER_SECOND
  const across = (side * SPEED_SIDE) / TICKS_PER_SECOND
  return {
    x: f.facing.x * along - f.facing.z * across,
    z: f.facing.z * along + f.facing.x * across,
  }
}

function advanceTimers(f: FighterState): void {
  if (f.stun?.ticksLeft === 0) f.stun = null
  if (f.action) {
    f.action.tick++
    const { startup, active } = MOVES[f.action.moveId]
    if (f.action.tick >= startup + active + f.action.recoveryTicks) f.action = null
  }
  if (f.buffered) {
    if (f.buffered.ticksLeft === 0) f.buffered = null
    else f.buffered.ticksLeft--
  }
}

/** Starts a pressed or buffered attack if the fighter is free. Returns the move that began. */
function tryAttack(f: FighterState, input: InputFrame): MoveId | null {
  if (input.attack !== 'none') {
    f.buffered = { moveId: resolveMoveId(input.attack, input.spin), ticksLeft: BUFFER_TICKS }
  }
  if (!f.buffered || movePhase(f) !== 'free') return null
  const { moveId } = f.buffered
  const move = MOVES[moveId]
  f.buffered = null
  f.stamina = Math.max(0, f.stamina - move.stamina)
  const slowdown = f.stamina < LOW_STAMINA ? LOW_STAMINA_RECOVERY : 1
  f.action = { moveId, tick: 0, recoveryTicks: Math.round(move.recovery * slowdown), resolved: false }
  return moveId
}

function guardLevel(f: FighterState, input: InputFrame, opponentBefore: FighterState): GuardLevel {
  if (movePhase(f) !== 'free') return 'none'
  if (input.guard !== 'auto') return input.guard
  const threat = opponentBefore.action
  if (!threat || threat.tick < AUTO_GUARD_DELAY) return 'low'
  return MOVES[threat.moveId].target === 'head' ? 'high' : 'low'
}

/** Displacement for this tick, whatever the fighter is doing. */
function displacement(f: FighterState, input: InputFrame): Vec2 {
  if (f.stun) {
    f.stun.ticksLeft--
    return { x: f.stun.stepX, z: f.stun.stepZ }
  }
  if (f.action) {
    const { startup, lunge } = MOVES[f.action.moveId]
    const step = f.action.tick < startup ? lunge / startup : 0
    return { x: f.facing.x * step, z: f.facing.z * step }
  }
  const step = footwork(f, input)
  const factor = f.guard === 'none' ? 1 : GUARD_MOVE_FACTOR
  return { x: step.x * factor, z: step.z * factor }
}

/** Pushes overlapping fighters apart, charging each for its own movement so a standing fighter is never shoved. */
function separate([blue, red]: [FighterState, FighterState], moved: readonly [number, number]): void {
  const dx = red.pos.x - blue.pos.x
  const dz = red.pos.z - blue.pos.z
  const distance = Math.sqrt(dx * dx + dz * dz)
  if (distance >= MIN_SEPARATION) return
  const axis = distance > 0 ? { x: dx / distance, z: dz / distance } : { x: 1, z: 0 }
  const overlap = MIN_SEPARATION - distance
  const total = moved[0] + moved[1]
  const blueShare = total > 0 ? moved[0] / total : 0.5
  blue.pos.x -= axis.x * overlap * blueShare
  blue.pos.z -= axis.z * overlap * blueShare
  red.pos.x += axis.x * overlap * (1 - blueShare)
  red.pos.z += axis.z * overlap * (1 - blueShare)
}

function faceOpponent(f: FighterState, opponent: FighterState): void {
  const dx = opponent.pos.x - f.pos.x
  const dz = opponent.pos.z - f.pos.z
  const distance = Math.sqrt(dx * dx + dz * dz)
  if (distance > 0) f.facing = { x: dx / distance, z: dz / distance }
}

function isFootOutside(f: FighterState, offset: number): boolean {
  return isOutside({ x: f.pos.x + f.facing.x * offset, z: f.pos.z + f.facing.z * offset }, FOOT_RADIUS)
}

export function stepSim(
  state: SimState,
  inputs: readonly [InputFrame, InputFrame],
): { state: SimState; events: SimEvent[] } {
  const events: SimEvent[] = []
  const fighters: [FighterState, FighterState] = [
    cloneFighter(state.fighters[0]),
    cloneFighter(state.fighters[1]),
  ]

  const moved: [number, number] = [0, 0]
  for (const side of SIDES) {
    const f = fighters[side]
    advanceTimers(f)
    const moveId = tryAttack(f, inputs[side])
    if (moveId) events.push({ type: 'attack', fighter: side, moveId })
    f.guard = guardLevel(f, inputs[side], state.fighters[side === 0 ? 1 : 0])
    if (movePhase(f) === 'free' && f.guard === 'none') {
      f.stamina = Math.min(STAMINA_MAX, f.stamina + STAMINA_REGEN_PER_SECOND / TICKS_PER_SECOND)
    }
    const step = displacement(f, inputs[side])
    f.pos.x += step.x
    f.pos.z += step.z
    moved[side] = Math.sqrt(step.x * step.x + step.z * step.z)
  }
  separate(fighters, moved)
  if (!fighters[0].action) faceOpponent(fighters[0], fighters[1])
  if (!fighters[1].action) faceOpponent(fighters[1], fighters[0])

  // Both contacts are judged before either is applied, so neither side gains from going first.
  const hits = SIDES.map((side) => findHit(fighters[side], fighters[side === 0 ? 1 : 0], side))
  for (const hit of hits) {
    if (!hit) continue
    const attacker = fighters[hit.attacker]
    if (attacker.action) attacker.action.resolved = true
    applyHit(hit, attacker, fighters[hit.attacker === 0 ? 1 : 0])
    events.push(hit)
  }

  for (const side of SIDES) {
    const f = fighters[side]
    const phase = movePhase(f)
    const rearFootDown = phase !== 'startup' && phase !== 'active'
    if (isFootOutside(f, FOOT_OFFSET) || (rearFootDown && isFootOutside(f, -FOOT_OFFSET))) {
      events.push({ type: 'boundary', fighter: side })
    }
  }

  return { state: { tick: state.tick + 1, fighters }, events }
}
