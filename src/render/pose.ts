import { MOVES } from '../sim/moves'
import type { FighterState, MoveId } from '../sim/types'

export interface BoxPose {
  /** Radians. */
  torsoYaw: number
  /** Positive leans towards the opponent. */
  torsoLean: number
  /** pitch 0 hangs straight down, PI/2 is level with the floor. */
  kickLeg: { pitch: number; knee: number }
  arms: 'ready' | 'low' | 'high'
}

const DEG = Math.PI / 180
const CHAMBER_KNEE = 100 * DEG

/** Body position at the moment of contact. */
const CONTACT: Record<MoveId, { yaw: number; lean: number; pitch: number }> = {
  dollyeo_body: { yaw: 45 * DEG, lean: -20 * DEG, pitch: 92 * DEG },
  dollyeo_head: { yaw: 50 * DEG, lean: -32 * DEG, pitch: 128 * DEG },
  dwi_huryeo: { yaw: 166 * DEG, lean: -44 * DEG, pitch: 133 * DEG },
  dwi: { yaw: 180 * DEG, lean: 38 * DEG, pitch: 90 * DEG },
}

export function poseFor(f: FighterState): BoxPose {
  const arms = f.guard === 'none' ? 'ready' : f.guard
  const pose: BoxPose = { torsoYaw: 0, torsoLean: 0, kickLeg: { pitch: 0, knee: 0 }, arms }
  if (f.stun) {
    pose.torsoLean = -15 * DEG
    return pose
  }
  const { action } = f
  if (!action) return pose

  const { startup, active } = MOVES[action.moveId]
  let amount = 1
  let knee = 0
  if (action.tick < startup) {
    const t = action.tick / startup
    amount = t
    knee = Math.sin(Math.PI * t) * CHAMBER_KNEE
  } else if (action.tick >= startup + active) {
    const t = (action.tick - startup - active) / Math.max(1, action.recoveryTicks - 1)
    amount = 1 - Math.min(1, t)
    knee = Math.sin(Math.PI * Math.min(1, t)) * CHAMBER_KNEE * 0.6
  }
  const contact = CONTACT[action.moveId]
  pose.torsoYaw = contact.yaw * amount
  pose.torsoLean = contact.lean * amount
  pose.kickLeg = { pitch: contact.pitch * amount, knee }
  return pose
}
