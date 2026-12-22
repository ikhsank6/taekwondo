import * as THREE from 'three'
import type { SimState } from '../sim/types'
import { createBoxFighter } from './boxFighter'
import { CAMERA_FOV, frameCamera } from './camera'
import { createMat } from './mat'
import { poseFor } from './pose'

const FLASH_TICKS = 6
/** Share of the remaining distance the camera covers each frame. */
const CAMERA_EASE = 0.12

export interface View {
  draw(prev: SimState, curr: SimState, alpha: number): void
  resize(): void
  dispose(): void
}

export function createView(canvas: HTMLCanvasElement): View {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0b1020')
  const sun = new THREE.DirectionalLight('#ffffff', 1.6)
  sun.position.set(3, 6, 4)
  scene.add(new THREE.HemisphereLight('#ffffff', '#30384f', 1.8), sun, createMat())

  const fighters = [createBoxFighter(0), createBoxFighter(1)] as const
  scene.add(fighters[0].root, fighters[1].root)

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60)
  const flashUntil = [0, 0]
  let lastTick = 0
  const wanted = new THREE.Vector3()
  const lookingAt = new THREE.Vector3()
  const wantedTarget = new THREE.Vector3()
  let settled = false

  const mix = (a: number, b: number, t: number) => a + (b - a) * t

  function resize() {
    const width = canvas.clientWidth || 1
    const height = canvas.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  resize()

  return {
    resize,
    draw(prev, curr, alpha) {
      if (curr.tick < lastTick) {
        flashUntil.fill(0)
        settled = false
      }
      lastTick = curr.tick
      for (const side of [0, 1] as const) {
        const before = prev.fighters[side]
        const now = curr.fighters[side]
        const view = fighters[side]
        view.place(
          mix(before.pos.x, now.pos.x, alpha),
          mix(before.pos.z, now.pos.z, alpha),
          now.facing.x,
          now.facing.z,
        )
        view.setPose(poseFor(now))
        // An attack turning "resolved" means it just landed on the other fighter.
        if (now.action?.resolved && !before.action?.resolved) {
          flashUntil[side === 0 ? 1 : 0] = curr.tick + FLASH_TICKS
        }
      }
      fighters[0].setFlash(curr.tick < flashUntil[0]!)
      fighters[1].setFlash(curr.tick < flashUntil[1]!)

      const [a, b] = fighters
      const { position, target } = frameCamera(a.root.position, b.root.position, camera.aspect)
      wanted.set(...position)
      wantedTarget.set(...target)
      const ease = settled ? CAMERA_EASE : 1
      settled = true
      camera.position.lerp(wanted, ease)
      lookingAt.lerp(wantedTarget, ease)
      camera.lookAt(lookingAt)
      renderer.render(scene, camera)
    },
    dispose() {
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          for (const material of [object.material].flat()) material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
