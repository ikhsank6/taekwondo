import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { CAMERA_FOV, frameCamera } from '../../src/render/camera'
import type { Vec2 } from '../../src/sim/types'

const ASPECTS = [16 / 9, 19.5 / 9, 4 / 3]
const PAIRS: [Vec2, Vec2][] = [
  [{ x: -1, z: 0 }, { x: 1, z: 0 }],
  [{ x: -3.5, z: 0 }, { x: 3.5, z: 0 }],
  [{ x: -3, z: -2 }, { x: 3, z: 2 }],
  [{ x: 0, z: -0.5 }, { x: 0, z: 0.5 }],
]

it.each(ASPECTS.flatMap((aspect) => PAIRS.map(([a, b]) => ({ aspect, a, b }))))(
  'keeps both fighters in view: %o',
  ({ aspect, a, b }) => {
    const { position, target } = frameCamera(a, b, aspect)
    const camera = new PerspectiveCamera(CAMERA_FOV, aspect)
    camera.position.set(...position)
    camera.lookAt(...target)
    camera.updateMatrixWorld()
    for (const p of [a, b]) {
      for (const y of [0, 1.8]) {
        const ndc = new Vector3(p.x, y, p.z).project(camera)
        expect(Math.abs(ndc.x)).toBeLessThan(0.95)
        expect(Math.abs(ndc.y)).toBeLessThan(0.95)
      }
    }
  },
)

it('stays on the operations-table side, level with the midpoint', () => {
  for (const [a, b] of PAIRS) {
    const { position } = frameCamera(a, b, 16 / 9)
    expect(position[2]).toBeGreaterThan(Math.max(a.z, b.z))
    expect(position[0]).toBeCloseTo((a.x + b.x) / 2, 9)
  }
})
