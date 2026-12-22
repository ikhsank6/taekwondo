/** 0 = biru (Chung), 1 = merah (Hong). */
export type Side = 0 | 1

/** Ground position in metres: x to screen right, z towards the camera. */
export interface Vec2 {
  x: number
  z: number
}
