import { expect, it } from 'vitest'
import { combineInputs, type InputSource } from '../../src/input/source'
import { createTouchInput } from '../../src/input/touch'
import { NEUTRAL_INPUT, type InputFrame } from '../../src/sim/types'

it('arms spin for the next kick only', () => {
  const t = createTouchInput()
  t.press('spin')
  expect(t.spinArmed).toBe(true)
  t.press('body')
  expect(t.poll()).toMatchObject({ attack: 'body', spin: true })
  expect(t.spinArmed).toBe(false)
  t.press('body')
  expect(t.poll()).toMatchObject({ attack: 'body', spin: false })
  expect(t.poll().attack).toBe('none')
})

it('disarms spin after 60 ticks', () => {
  const t = createTouchInput()
  t.press('spin')
  for (let i = 0; i < 59; i++) t.poll()
  expect(t.spinArmed).toBe(true)
  t.poll()
  expect(t.spinArmed).toBe(false)
})

it('uses auto guard while held', () => {
  const t = createTouchInput()
  t.press('guard')
  expect(t.poll().guard).toBe('auto')
  t.lift('guard')
  expect(t.poll().guard).toBe('none')
})

it('applies a dead zone and clamps the stick', () => {
  const t = createTouchInput()
  t.moveStick(0.1, 0.1)
  expect(t.poll()).toMatchObject({ moveX: 0, moveZ: 0 })
  t.moveStick(3, 0)
  expect(t.poll()).toMatchObject({ moveX: 1, moveZ: 0 })
  t.moveStick(0, 0.5)
  expect(t.poll()).toMatchObject({ moveX: 0, moveZ: 0.5 })
})

it('returns to centre on release', () => {
  const t = createTouchInput()
  t.moveStick(1, 0)
  t.releaseStick()
  expect(t.poll()).toEqual(NEUTRAL_INPUT)
  t.moveStick(1, 0)
  t.press('guard')
  t.press('spin')
  t.press('head')
  t.release()
  expect(t.poll()).toEqual(NEUTRAL_INPUT)
  expect(t.spinArmed).toBe(false)
})

it('merges sources', () => {
  const released: string[] = []
  const source = (name: string, frame: Partial<InputFrame>): InputSource => ({
    poll: () => ({ ...NEUTRAL_INPUT, ...frame }),
    release: () => released.push(name),
  })
  const merged = combineInputs([
    source('a', { moveX: 0.8, spin: true }),
    source('b', { moveX: 0.8, attack: 'head', guard: 'auto' }),
    source('c', { attack: 'body', spin: true, guard: 'low' }),
  ])
  expect(merged.poll()).toEqual({ moveX: 1, moveZ: 0, attack: 'head', spin: false, guard: 'auto' })
  merged.release()
  expect(released).toEqual(['a', 'b', 'c'])
})
