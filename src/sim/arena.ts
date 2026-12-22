import type { Vec2 } from './types'

export const CONTEST_APOTHEM = 4
export const ALERT_WIDTH = 0.6
export const COMPETITION_SIZE = 12

/** Largest projection onto the eight side normals: equals the apothem exactly on the boundary line. */
export function octagonDistance(p: Vec2): number {
  const x = Math.abs(p.x)
  const z = Math.abs(p.z)
  return Math.max(x, z, (x + z) * Math.SQRT1_2)
}

/** Crossing the boundary is a matter of any part of the foot, so its radius counts. */
export function isOutside(p: Vec2, radius: number): boolean {
  return octagonDistance(p) + radius > CONTEST_APOTHEM
}

export function octagonVertices(apothem: number): Vec2[] {
  const near = apothem * (Math.SQRT2 - 1)
  return [
    { x: apothem, z: -near },
    { x: apothem, z: near },
    { x: near, z: apothem },
    { x: -near, z: apothem },
    { x: -apothem, z: near },
    { x: -apothem, z: -near },
    { x: -near, z: -apothem },
    { x: near, z: -apothem },
  ]
}
