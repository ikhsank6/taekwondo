import type { InputFrame } from '../sim/types'
import type { InputSource } from './source'

const DEAD_ZONE = 0.2
const SPIN_ARM_TICKS = 60

export interface TouchInput extends InputSource {
  /** True while the next kick will be a spinning one. */
  readonly spinArmed: boolean
  /** -1..1 on each axis, positive to the right and to the bottom of the screen. */
  moveStick(x: number, y: number): void
  releaseStick(): void
  press(button: 'body' | 'head' | 'spin' | 'guard'): void
  lift(button: 'guard'): void
}

export function createTouchInput(): TouchInput {
  let stick = { x: 0, y: 0 }
  let guarding = false
  let spinTicks = 0
  let pending: Pick<InputFrame, 'attack' | 'spin'> | null = null

  return {
    get spinArmed() {
      return spinTicks > 0
    },
    moveStick(x, y) {
      const length = Math.sqrt(x * x + y * y)
      if (!(length >= DEAD_ZONE)) stick = { x: 0, y: 0 }
      else {
        const scale = length > 1 ? 1 / length : 1
        stick = { x: x * scale, y: y * scale }
      }
    },
    releaseStick() {
      stick = { x: 0, y: 0 }
    },
    press(button) {
      if (button === 'spin') spinTicks = SPIN_ARM_TICKS
      else if (button === 'guard') guarding = true
      else {
        pending = { attack: button, spin: spinTicks > 0 }
        spinTicks = 0
      }
    },
    lift() {
      guarding = false
    },
    poll() {
      const frame: InputFrame = {
        moveX: stick.x,
        moveZ: stick.y,
        attack: pending?.attack ?? 'none',
        spin: pending?.spin ?? false,
        guard: guarding ? 'auto' : 'none',
      }
      pending = null
      if (spinTicks > 0) spinTicks--
      return frame
    },
    release() {
      stick = { x: 0, y: 0 }
      guarding = false
      spinTicks = 0
      pending = null
    },
  }
}
