import type { Vec2 } from '../sim/types'

export const CAMERA_FOV = 40

const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360)
const MIN_DISTANCE = 4.6
/** Share of the half screen the fighters may use, leaving a margin for their width. */
const FILL = 0.75

/** Side-on camera on the operations-table side, pulled back far enough to hold both fighters. */
export function frameCamera(
  a: Vec2,
  b: Vec2,
  aspect: number,
): { position: [number, number, number]; target: [number, number, number] } {
  const x = (a.x + b.x) / 2
  const z = (a.z + b.z) / 2
  const halfWidth = Math.abs(a.x - b.x) / 2
  const halfDepth = Math.abs(a.z - b.z) / 2
  const distance = Math.max(MIN_DISTANCE, halfWidth / (TAN_HALF_FOV * aspect * FILL)) + halfDepth
  return { position: [x, 1 + distance * 0.28, z + distance], target: [x, 0.9, z] }
}
