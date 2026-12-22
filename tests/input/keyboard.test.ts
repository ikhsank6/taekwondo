// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createKeyboard } from '../../src/input/keyboard'
import { NEUTRAL_INPUT } from '../../src/sim/types'

let keyboard: ReturnType<typeof createKeyboard>
beforeEach(() => {
  keyboard = createKeyboard(window)
})
afterEach(() => keyboard.dispose())

const send = (type: 'keydown' | 'keyup', code: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent(type, { code, cancelable: true, bubbles: true, ...init })
  document.body.dispatchEvent(event)
  return event
}
const down = (code: string, init?: KeyboardEventInit) => send('keydown', code, init)
const up = (code: string) => send('keyup', code)

it('is neutral without keys', () => {
  expect(keyboard.poll()).toEqual(NEUTRAL_INPUT)
})

it('moves on screen axes', () => {
  down('KeyD')
  down('KeyS')
  expect(keyboard.poll()).toMatchObject({ moveX: 1, moveZ: 1 })
})

it('reports an attack for exactly one poll', () => {
  down('KeyK')
  down('KeyK', { repeat: true })
  expect(keyboard.poll().attack).toBe('body')
  down('KeyK', { repeat: true })
  expect(keyboard.poll().attack).toBe('none')
  down('KeyL')
  expect(keyboard.poll().attack).toBe('head')
})

it('keeps a tap shorter than one tick, including its spin', () => {
  down('Space')
  down('KeyK')
  up('KeyK')
  up('Space')
  expect(keyboard.poll()).toMatchObject({ attack: 'body', spin: true })
})

it('guards high with W and does not sidestep', () => {
  down('ShiftLeft')
  expect(keyboard.poll().guard).toBe('low')
  down('KeyW')
  expect(keyboard.poll()).toMatchObject({ guard: 'high', moveZ: 0 })
})

it('cancels opposite directions', () => {
  down('KeyA')
  down('KeyD')
  expect(keyboard.poll().moveX).toBe(0)
})

it('releases everything when the window loses focus', () => {
  down('KeyD')
  down('KeyK')
  window.dispatchEvent(new Event('blur'))
  expect(keyboard.poll()).toEqual(NEUTRAL_INPUT)
})

it('leaves browser shortcuts and other keys alone', () => {
  expect(down('KeyL', { metaKey: true }).defaultPrevented).toBe(false)
  expect(keyboard.poll().attack).toBe('none')
  expect(down('F5').defaultPrevented).toBe(false)
  expect(down('Space').defaultPrevented).toBe(true)
})

it('does not steal keys from a focused button', () => {
  const button = document.body.appendChild(document.createElement('button'))
  const event = new KeyboardEvent('keydown', { code: 'Space', cancelable: true, bubbles: true })
  button.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(false)
  button.remove()
})

it('stops listening after dispose', () => {
  keyboard.dispose()
  down('KeyD')
  expect(keyboard.poll()).toEqual(NEUTRAL_INPUT)
})

it('supports arrows and the U I J K layout with directional parries', () => {
  down('ArrowLeft')
  down('KeyK')
  up('ArrowLeft')
  expect(keyboard.poll()).toMatchObject({ attack: 'body', attackDirection: -1 })
  down('KeyI')
  expect(keyboard.poll().attack).toBe('head')
  down('KeyU')
  expect(keyboard.poll()).toMatchObject({ guard: 'auto' })
  down('ArrowUp')
  expect(keyboard.poll()).toMatchObject({ guard: 'high', aggressive: true, moveZ: 0 })
  up('ArrowUp')
  down('ArrowDown')
  expect(keyboard.poll()).toMatchObject({ guard: 'low', aggressive: true, moveZ: 0 })
  up('KeyU')
  down('KeyJ')
  expect(keyboard.poll().guard).toBe('focus')
})
