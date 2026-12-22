import type { SimState } from '../sim/types'

/** Metres between two footfalls. */
const STRIDE = 0.45
/** Going back to the marks moves an athlete further than this in one tick. That is not a step. */
const JUMP = 0.3

/** Says on which ticks a foot comes down, from the ground both athletes have covered. */
export function createSteps() {
  let last: SimState | null = null
  const walked = [0, 0]
  return (sim: SimState): boolean => {
    let landed = false
    for (const side of [0, 1] as const) {
      const from = last?.fighters[side].pos
      const to = sim.fighters[side].pos
      const moved = from ? Math.hypot(to.x - from.x, to.z - from.z) : 0
      if (moved > JUMP) walked[side] = 0
      else walked[side]! += moved
      if (walked[side]! >= STRIDE) {
        walked[side] = 0
        landed = true
      }
    }
    last = sim
    return landed
  }
}
