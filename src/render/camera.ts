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

/** What the camera is for: the match, the opening kick, Hong up close, or two fighters beside a panel. */
export type Shot = 'match' | 'intro' | 'home' | 'guide'

export interface Framing {
  position: [number, number, number]
  target: [number, number, number]
  /** Slides the finished picture across the screen, as a share of its size: right and down are positive. */
  shift: [number, number]
}

/** Side of the camera that Hong's face is turned to. */
const PORTRAIT_YAW = (32 * Math.PI) / 180

export function frameShot(shot: Shot, blue: Vec2, red: Vec2, aspect: number): Framing {
  const upright = aspect < 1
  if (shot === 'home') {
    const distance = upright ? 3.3 : 2.35
    return {
      position: [red.x + Math.sin(PORTRAIT_YAW) * distance, 1.2, red.z + Math.cos(PORTRAIT_YAW) * distance],
      target: [red.x, upright ? 0.95 : 1.13, red.z],
      shift: upright ? [0, -0.17] : [0.2, 0],
    }
  }
  const { position, target } = frameCamera(blue, red, aspect)
  if (shot === 'intro') {
    // Low and near, so the kick rises above the lens.
    const reach = upright ? 1.16 : 0.86
    return {
      position: [target[0], 0.62, target[2] + (position[2] - target[2]) * reach],
      target: [target[0], 1.12, target[2]],
      shift: [0, 0],
    }
  }
  if (shot === 'guide') return { position, target, shift: upright ? [0, -0.2] : [0.22, 0] }
  return { position, target, shift: [0, 0] }
}
