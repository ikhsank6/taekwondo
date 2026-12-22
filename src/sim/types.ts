/** 0 = biru (Chung), 1 = merah (Hong). */
export type Side = 0 | 1

/** Ground position in metres: x to screen right, z towards the camera. */
export interface Vec2 {
  x: number
  z: number
}

export type MoveId = 'dollyeo_body' | 'dollyeo_head' | 'dwi'
export type Target = 'trunk' | 'head'
export type GuardLevel = 'none' | 'low' | 'high'

export interface InputFrame {
  /** -1..1, positive to screen right. */
  moveX: number
  /** -1..1, positive towards the camera. */
  moveZ: number
  /** Set only on the tick the button goes down. */
  attack: 'none' | 'body' | 'head'
  spin: boolean
  guard: GuardLevel | 'auto'
}

export interface FighterState {
  pos: Vec2
  /** Unit vector towards the opponent, locked while attacking. */
  facing: Vec2
  /** 0..100 */
  stamina: number
  guard: GuardLevel
  action: { moveId: MoveId; tick: number; recoveryTicks: number; resolved: boolean } | null
  stun: { ticksLeft: number; stepX: number; stepZ: number } | null
  buffered: { moveId: MoveId; ticksLeft: number } | null
}

export interface SimState {
  tick: number
  fighters: [FighterState, FighterState]
}

export type SimEvent =
  | { type: 'attack'; fighter: Side; moveId: MoveId }
  | {
      type: 'hit'
      attacker: Side
      moveId: MoveId
      target: Target
      points: number
      outcome: 'score' | 'touch'
      guarded: boolean
    }
  | { type: 'boundary'; fighter: Side }

export const NEUTRAL_INPUT: Readonly<InputFrame> = {
  moveX: 0,
  moveZ: 0,
  attack: 'none',
  spin: false,
  guard: 'none',
}
