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
  aimGuard(offsetY: number): void
  press(button: 'body' | 'head' | 'spin' | 'guard' | 'focus'): void
  lift(button: 'guard' | 'focus'): void
}

export function createTouchInput(): TouchInput {
  let stick = { x: 0, y: 0 }
  let guardAim = 0
  let guarding = false
  let focusing = false
  let spinTicks = 0
  let pending: Pick<InputFrame, 'attack' | 'spin' | 'attackDirection'> | null = null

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
    aimGuard(offsetY) {
      if (guarding) guardAim = Math.abs(offsetY) >= 14 ? -Math.sign(offsetY) : 0
    },
    press(button) {
      if (button === 'spin') spinTicks = SPIN_ARM_TICKS
      else if (button === 'focus') focusing = true
      else if (button === 'guard') guarding = true
      else {
        pending = { attack: button, spin: spinTicks > 0, attackDirection: stick.x }
        spinTicks = 0
      }
    },
    lift(button) {
      if (button === 'focus') focusing = false
      else {
        guardAim = 0
        guarding = false
      }
    },
    poll() {
      const frame: InputFrame = {
        moveX: stick.x,
        moveZ: guarding || focusing ? 0 : stick.y,
        attack: pending?.attack ?? 'none',
        spin: pending?.spin ?? false,
        guard: focusing ? 'focus' : guarding ? 'auto' : 'none',
        ...(pending && { attackDirection: pending.attackDirection }),
      }
      const aim = guardAim || stick.y
      if (guarding && !focusing && Math.abs(aim) > .45) {
        frame.guard = aim < 0 ? 'high' : 'low'
        frame.aggressive = true
      }
      pending = null
      if (spinTicks > 0) spinTicks--
      return frame
    },
    release() {
      stick = { x: 0, y: 0 }
      guarding = false
      guardAim = 0
      focusing = false
      spinTicks = 0
      pending = null
    },
  }
}
