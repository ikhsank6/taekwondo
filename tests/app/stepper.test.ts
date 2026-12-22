import { expect, it } from 'vitest'
import { createStepper } from '../../src/app/stepper'

const FRAME = 1000 / 60

it('runs one tick per 60 Hz frame', () => {
  const s = createStepper()
  let ticks = 0
  for (let i = 0; i < 600; i++) ticks += s.advance(FRAME).ticks
  expect(Math.abs(ticks - 600)).toBeLessThanOrEqual(1)
})

it('runs two ticks per 30 Hz frame', () => {
  const s = createStepper()
  let ticks = 0
  for (let i = 0; i < 300; i++) ticks += s.advance(FRAME * 2).ticks
  expect(Math.abs(ticks - 600)).toBeLessThanOrEqual(1)
})

it('drops time beyond 15 ticks instead of catching up', () => {
  const s = createStepper()
  expect(s.advance(10_000).ticks).toBe(15)
  expect(s.advance(0)).toEqual({ ticks: 0, alpha: 0 })
})

it('ignores negative and non-finite elapsed time', () => {
  const s = createStepper()
  expect(s.advance(-5).ticks).toBe(0)
  expect(s.advance(Number.NaN).ticks).toBe(0)
})
