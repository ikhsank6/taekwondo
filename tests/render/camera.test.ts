import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { CAMERA_FOV, frameCamera, frameShot } from '../../src/render/camera'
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

function view(a: Vec2, b: Vec2, aspect = 16 / 9) {
  const { position, target } = frameCamera(a, b, aspect)
  const camera = new PerspectiveCamera(CAMERA_FOV, aspect)
  camera.position.set(...position)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const screenX = (p: Vec2) => new Vector3(p.x, 1.2, p.z).project(camera).x
  const yaw = Math.atan2(target[0] - position[0], position[2] - target[2])
  return { position, target, yaw, screenX }
}

it('stays on the operations-table side and turns no more than 35 degrees', () => {
  for (let degrees = -180; degrees <= 180; degrees += 5) {
    const r = (degrees * Math.PI) / 180
    const a = { x: -Math.cos(r), z: -Math.sin(r) }
    const b = { x: Math.cos(r), z: Math.sin(r) }
    const { position, target, yaw } = view(a, b)
    expect(position[2]).toBeGreaterThan(target[2])
    expect(Math.abs(yaw)).toBeLessThanOrEqual((35 * Math.PI) / 180 + 1e-9)
  }
})

it('faces the pair square on when they stand side by side', () => {
  expect(view({ x: -1, z: 0.5 }, { x: 1, z: 0.5 }).yaw).toBeCloseTo(0, 9)
})

it('never hides one fighter behind the other after circling', () => {
  for (let degrees = 0; degrees < 360; degrees += 5) {
    const r = (degrees * Math.PI) / 180
    const a = { x: -0.6 * Math.cos(r), z: -0.6 * Math.sin(r) }
    const b = { x: 0.6 * Math.cos(r), z: 0.6 * Math.sin(r) }
    const { screenX } = view(a, b)
    // A torso is about 0.4 m wide, roughly 0.07 of the half screen at this range.
    expect(Math.abs(screenX(a) - screenX(b))).toBeGreaterThan(0.1)
  }
})

it('keeps blue on the left while blue is left of red', () => {
  for (const [a, b] of PAIRS) {
    if (a.x >= b.x) continue
    const { screenX } = view(a, b)
    expect(screenX(a)).toBeLessThan(screenX(b))
  }
})

it('keeps heads below the scoreboard and its message on a small phone', () => {
  const a = { x: -1, z: 0 }
  const { position, target } = frameCamera(a, { x: 1, z: 0 }, 667 / 375)
  const camera = new PerspectiveCamera(CAMERA_FOV, 667 / 375)
  camera.position.set(...position)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const headTop = ((1 - new Vector3(a.x, 1.75, a.z).project(camera).y) / 2) * 375
  // The message plate ends 119 px from the top.
  expect(headTop).toBeGreaterThan(119)
})

const HOME_SCREENS = [
  { screen: 'a wide phone', aspect: 844 / 390 },
  { screen: 'a desktop', aspect: 16 / 9 },
  { screen: 'an upright phone', aspect: 390 / 844 },
]

it.each(HOME_SCREENS)('leaves room for the menu beside Hong on $screen', ({ aspect }) => {
  const hong = { x: -1, z: 0 }
  const { position, target, shift } = frameShot('home', { x: 1, z: 0 }, hong, aspect)
  const camera = new PerspectiveCamera(CAMERA_FOV, aspect)
  camera.position.set(...position)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const head = new Vector3(hong.x, 1.6, hong.z).project(camera)
  // A shift is a share of the whole screen, which is two units wide here.
  const x = head.x + 2 * shift[0]
  const y = head.y - 2 * shift[1]
  expect(Math.abs(y)).toBeLessThan(0.95)
  if (aspect > 1) expect(x).toBeGreaterThan(0.25)
  else expect(y).toBeGreaterThan(0.3)
})
