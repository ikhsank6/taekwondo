import type { InputFrame } from '../sim/types'
import type { InputSource } from './source'

const GAME_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyU', 'KeyI', 'KeyJ', 'KeyK', 'KeyL', 'Space', 'ShiftLeft',
])

export function createKeyboard(target: Window): InputSource & { dispose(): void } {
  const held = new Set<string>()
  let pending: Pick<InputFrame, 'attack' | 'spin' | 'attackDirection'> | null = null

  const down = (key: string, arrow: string) => held.has(key) || held.has(arrow)
  const horizontal = () => Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'))
  const vertical = () => Number(down('KeyS', 'ArrowDown')) - Number(down('KeyW', 'ArrowUp'))

  function release() {
    held.clear()
    pending = null
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!GAME_KEYS.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof Element && event.target.closest('button, input, textarea, select')) return
    event.preventDefault()
    if (event.repeat) return
    held.add(event.code)
    // Capture the chord immediately. The player can release it between simulation ticks.
    if (event.code === 'KeyK') {
      pending = { attack: 'body', spin: held.has('Space'), attackDirection: horizontal() }
    }
    if (event.code === 'KeyI' || event.code === 'KeyL') {
      pending = { attack: 'head', spin: held.has('Space'), attackDirection: horizontal() }
    }
  }

  function onKeyUp(event: KeyboardEvent) {
    held.delete(event.code)
  }

  target.addEventListener('keydown', onKeyDown)
  target.addEventListener('keyup', onKeyUp)
  target.addEventListener('blur', release)

  return {
    poll() {
      const y = vertical()
      const guarding = held.has('KeyU') || held.has('ShiftLeft')
      const focus = held.has('KeyJ')
      let guard: InputFrame['guard'] = 'none'
      if (focus) guard = 'focus'
      else if (guarding) {
        guard = y < 0 ? 'high' : 'low'
        if (y === 0 && held.has('KeyU')) guard = 'auto'
      }
      const frame: InputFrame = {
        moveX: horizontal(),
        moveZ: guarding || focus ? 0 : y,
        attack: 'none',
        spin: false,
        ...pending,
        guard,
      }
      if (guarding && !focus && y !== 0) frame.aggressive = true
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
