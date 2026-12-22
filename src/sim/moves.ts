import data from '../data/moves.json'
import type { FighterState, MoveId, Target } from './types'

export interface MoveData {
  name: string
  target: Target
  points: number
  /** Durations in ticks. */
  startup: number
  active: number
  recovery: number
  stamina: number
  /** Metres travelled towards the opponent during startup. */
  lunge: number
  /** Distances between body centres at contact, in metres. */
  minRange: number
  bestRange: number
  maxRange: number
  /** Smallest dot product between locked facing and opponent direction that still connects. */
  minFacingDot: number
  power: number
}

export const MOVES = data as Record<MoveId, MoveData>

export function resolveMoveId(attack: 'body' | 'head', spin: boolean): MoveId {
  if (attack === 'head') return spin ? 'dwi_huryeo' : 'dollyeo_head'
  return spin ? 'dwi' : 'dollyeo_body'
}

export type MovePhase = 'free' | 'startup' | 'active' | 'recovery' | 'stun'

export function movePhase(f: FighterState): MovePhase {
  if (f.stun) return 'stun'
  if (!f.action) return 'free'
  const { startup, active } = MOVES[f.action.moveId]
  if (f.action.tick < startup) return 'startup'
  return f.action.tick < startup + active ? 'active' : 'recovery'
}
