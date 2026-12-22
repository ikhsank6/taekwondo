import { expect, it } from 'vitest'
import { CONTEST_APOTHEM, isOutside, octagonDistance, octagonVertices } from '../../src/sim/arena'

it('measures 8 m between opposite sides and about 3.3 m per side', () => {
  const v = octagonVertices(CONTEST_APOTHEM)
  expect(v).toHaveLength(8)
  expect(Math.max(...v.map((p) => p.x)) - Math.min(...v.map((p) => p.x))).toBeCloseTo(8, 6)
  expect(Math.max(...v.map((p) => p.z)) - Math.min(...v.map((p) => p.z))).toBeCloseTo(8, 6)
  v.forEach((p, i) => {
    const next = v[(i + 1) % 8]!
    expect(Math.hypot(next.x - p.x, next.z - p.z)).toBeCloseTo(3.3137, 3)
  })
})

it('treats straight and diagonal sides the same', () => {
  expect(octagonDistance({ x: 4, z: 0 })).toBeCloseTo(4, 9)
  expect(octagonDistance({ x: -4 * Math.SQRT1_2, z: 4 * Math.SQRT1_2 })).toBeCloseTo(4, 9)
})

it('flags a foot as soon as any part of it crosses the line', () => {
  expect(isOutside({ x: 3.86, z: 0 }, 0.13)).toBe(false)
  expect(isOutside({ x: 3.88, z: 0 }, 0.13)).toBe(true)
})

it('does not flag the alert area', () => {
  expect(isOutside({ x: 3.6, z: 0 }, 0.13)).toBe(false)
})
