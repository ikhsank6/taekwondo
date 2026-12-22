const TICK_MS = 1000 / 60
const MAX_TICKS_PER_FRAME = 15

export interface Stepper {
  /** Converts elapsed real time into whole simulation ticks. `alpha` is the leftover fraction of a tick. */
  advance(elapsedMs: number): { ticks: number; alpha: number }
  reset(): void
}

export function createStepper(): Stepper {
  let pendingMs = 0
  return {
    advance(elapsedMs) {
      if (Number.isFinite(elapsedMs) && elapsedMs > 0) pendingMs += elapsedMs
      let ticks = Math.floor(pendingMs / TICK_MS)
      if (ticks > MAX_TICKS_PER_FRAME) {
        ticks = MAX_TICKS_PER_FRAME
        pendingMs = 0
      } else {
        pendingMs = Math.max(0, pendingMs - ticks * TICK_MS)
      }
      return { ticks, alpha: Math.min(pendingMs / TICK_MS, 1 - Number.EPSILON) }
    },
    reset() {
      pendingMs = 0
    },
  }
}
