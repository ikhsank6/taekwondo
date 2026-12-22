import { isOutside } from './arena'
import {
  FOOT_OFFSET,
  FOOT_RADIUS,
  MIN_SEPARATION,
  SPEED_BACK,
  SPEED_FORWARD,
  SPEED_SIDE,
  TICKS_PER_SECOND,
} from './tuning'
import type { FighterState, InputFrame, Side, SimEvent, SimState, Vec2 } from './types'

const SIDES: readonly Side[] = [0, 1]

function createFighter(x: number): FighterState {
  return {
    pos: { x, z: 0 },
    facing: { x: x < 0 ? 1 : -1, z: 0 },
    stamina: 100,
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
    const step = footwork(f, inputs[side])
    f.pos.x += step.x
    f.pos.z += step.z
    moved[side] = Math.sqrt(step.x * step.x + step.z * step.z)
  }
  separate(fighters, moved)
  faceOpponent(fighters[0], fighters[1])
  faceOpponent(fighters[1], fighters[0])

  for (const side of SIDES) {
    const f = fighters[side]
    if (isFootOutside(f, FOOT_OFFSET) || isFootOutside(f, -FOOT_OFFSET)) {
      events.push({ type: 'boundary', fighter: side })
    }
  }

  return { state: { tick: state.tick + 1, fighters }, events }
}
