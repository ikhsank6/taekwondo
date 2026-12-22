import type { Vec2 } from '../sim/types'

export const CAMERA_FOV = 43

const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360)
const MIN_DISTANCE = 3.94
/** Share of the half screen the fighters may use, leaving a margin for their width. */
const FILL = 0.75

/** Far enough to separate two fighters lined up in depth, small enough that screen left stays left. */
const MAX_YAW = (35 * Math.PI) / 180

/**
 * Side-on camera on the operations-table side. It turns a little with the line between the fighters
 * so neither hides the other, and pulls back far enough to hold both.
 */
export function frameCamera(
  a: Vec2,
  b: Vec2,
  aspect: number,
): { position: [number, number, number]; target: [number, number, number] } {
  const x = (a.x + b.x) / 2
  const z = (a.z + b.z) / 2
  const dx = b.x - a.x
  const dz = b.z - a.z
  // The line has no direction: which fighter is on the left must not flip the camera round.
  const lineAngle = dx === 0 && dz === 0 ? 0 : Math.atan(dz / dx)
  const yaw = Math.max(-MAX_YAW, Math.min(MAX_YAW, lineAngle))
  const cos = Math.cos(yaw)
  const sin = Math.sin(yaw)
  const halfWidth = Math.abs(dx * cos + dz * sin) / 2
  const halfDepth = Math.abs(dz * cos - dx * sin) / 2
  const distance = Math.max(MIN_DISTANCE, halfWidth / (TAN_HALF_FOV * aspect * FILL)) + halfDepth
  return {
    position: [x - sin * distance, 1.06 + distance * 0.15, z + cos * distance],
    target: [x, 1.22, z],
  }
}
