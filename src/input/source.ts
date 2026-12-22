import { NEUTRAL_INPUT, type InputFrame } from '../sim/types'

export interface InputSource {
  /** Called once per simulation tick. Button presses are consumed by the poll that reports them. */
  poll(): InputFrame
  /** Lets go of everything, for pauses and lost focus. */
  release(): void
}

const clampUnit = (value: number) => Math.max(-1, Math.min(1, value))

export function combineInputs(sources: readonly InputSource[]): InputSource {
  return {
    poll() {
      const frames = sources.map((source) => source.poll())
      const attacking = frames.find((frame) => frame.attack !== 'none') ?? NEUTRAL_INPUT
      const blocking = frames.find((frame) => frame.guard !== 'none')
      return {
        moveX: clampUnit(frames.reduce((sum, frame) => sum + frame.moveX, 0)),
        moveZ: clampUnit(frames.reduce((sum, frame) => sum + frame.moveZ, 0)),
        attack: attacking.attack,
        spin: attacking.spin,
        guard: blocking?.guard ?? 'none',
        ...(blocking?.aggressive && { aggressive: true }),
        ...(attacking.attackDirection !== undefined && { attackDirection: attacking.attackDirection }),
      }
    },
    release() {
      for (const source of sources) source.release()
    },
  }
}
