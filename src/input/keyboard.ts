import type { InputFrame } from '../sim/types'
import type { InputSource } from './source'

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyK', 'KeyL', 'Space', 'ShiftLeft'])

export function createKeyboard(target: Window): InputSource & { dispose(): void } {
  const held = new Set<string>()
  let pending: Pick<InputFrame, 'attack' | 'spin'> | null = null

  const axis = (negative: string, positive: string) =>
    (held.has(positive) ? 1 : 0) - (held.has(negative) ? 1 : 0)

  function release() {
    held.clear()
    pending = null
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!GAME_KEYS.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
    // Space and Enter must still activate on-screen buttons.
    if (event.target instanceof Element && event.target.closest('button')) return
    event.preventDefault()
    if (event.repeat) return
    held.add(event.code)
    // Spin is read now rather than on poll, so a quick chord released within one tick still counts.
    if (event.code === 'KeyK') pending = { attack: 'body', spin: held.has('Space') }
    if (event.code === 'KeyL') pending = { attack: 'head', spin: held.has('Space') }
  }

  function onKeyUp(event: KeyboardEvent) {
    held.delete(event.code)
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', release)

  return {
    poll() {
      const guarding = held.has('ShiftLeft')
      const guardingHigh = guarding && held.has('KeyW')
      const frame: InputFrame = {
        moveX: axis('KeyA', 'KeyD'),
        moveZ: guardingHigh ? 0 : axis('KeyW', 'KeyS'),
        attack: pending?.attack ?? 'none',
        spin: pending?.spin ?? false,
        guard: guardingHigh ? 'high' : guarding ? 'low' : 'none',
      }
      pending = null
      return frame
    },
    release,
    dispose() {
      release()
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      target.removeEventListener('blur', release)
    },
  }
}
