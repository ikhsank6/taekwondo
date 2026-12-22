import * as THREE from 'three'
import { MOVES } from '../sim/moves'
import type { SimState } from '../sim/types'
import { ARENAS, loadArena, type ArenaName } from './arenaScene'
import { loadAthlete } from './athlete'
import { CAMERA_FOV, frameCamera } from './camera'
import { createImpact, lightHall } from './effects'
import { createMat } from './mat'

const FLASH_TICKS = 6
/** Share of the remaining distance the camera covers each frame. */
const CAMERA_EASE = 0.12

export interface View {
  draw(prev: SimState, curr: SimState, alpha: number, bow?: number): void
  resize(): void
  dispose(): void
}

export async function createView(canvas: HTMLCanvasElement, arena: ArenaName): Promise<View> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  const theme = ARENAS[arena]
  scene.background = new THREE.Color(theme.sky)
  const [blue, red, backdrop] = await Promise.all([loadAthlete(0), loadAthlete(1), loadArena(arena)])
  const fighters = [blue, red] as const
  const sun = new THREE.DirectionalLight(theme.sun, 2.55)
  sun.position.set(-3, 6, 4)
  const rim = new THREE.DirectionalLight('#ffdfb6', 3.35)
  rim.position.set(3, 3, -4)
  const mobile = window.matchMedia('(pointer: coarse)').matches
  sun.castShadow = renderer.shadowMap.enabled = !mobile
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .1, far: 18 })
  sun.shadow.normalBias = .015
  const floor = backdrop && arena === 'haneul' ? backdrop : createMat()
  if (backdrop && arena === 'haneul') {
    scene.fog = new THREE.Fog('#86415b', 5.8, 23)
    lightHall(backdrop)
  }
  const impacts = [createImpact(), createImpact()] as const
  scene.add(impacts[0].root, impacts[1].root)
  floor.traverse(obj => {
    if (obj instanceof THREE.Mesh) obj.receiveShadow = floor !== backdrop || obj.name === 'Tatami'
  })
  if (arena === 'senja') {
    scene.fog = new THREE.FogExp2('#c07891', .026)
    rim.color.set('#ff986c')
    rim.intensity = 4.2
  }
  if (backdrop && backdrop !== floor) scene.add(backdrop)
  scene.add(new THREE.HemisphereLight(theme.skyLight, theme.groundLight, 1.65), sun, rim, floor, blue.root, red.root)

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60)
  const flashUntil = [0, 0]
  const resolved = [false, false]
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
    camera.fov = mobile && width < 740 ? CAMERA_FOV + 4 : CAMERA_FOV
    camera.updateProjectionMatrix()
  }
  resize()

  return {
    resize,
    draw(prev, curr, alpha, bow) {
      if (curr.tick < lastTick) {
        flashUntil.fill(0)
        resolved.fill(false)
        settled = false
      }
      lastTick = curr.tick
      for (const side of [0, 1] as const) {
        const before = prev.fighters[side]
        const now = curr.fighters[side]
        const view = fighters[side]
        view.root.position.set(
          mix(before.pos.x, now.pos.x, alpha),
          0,
          mix(before.pos.z, now.pos.z, alpha),
        )
        const other = prev.fighters[side === 0 ? 1 : 0]
        const distance = Math.hypot(before.pos.x - other.pos.x, before.pos.z - other.pos.z)
        view.animate(before, now, curr.tick, alpha, distance, bow)
        // An attack turning "resolved" means it just landed on the other fighter.
        if (now.action?.resolved && !resolved[side]) {
          const defender = side === 0 ? 1 : 0
          flashUntil[defender] = curr.tick + FLASH_TICKS
          impacts[side].trigger(curr.fighters[defender], MOVES[now.action.moveId].target, curr.tick)
        }
        resolved[side] = !!now.action?.resolved
        impacts[side].update(curr.tick + alpha)
      }
      fighters[0].setFlash(curr.tick < flashUntil[0]!)
      fighters[1].setFlash(curr.tick < flashUntil[1]!)

      const [a, b] = fighters
      // Keep the camera on the same side during a short guard-break exchange.
      const { position, target } = frameCamera(a.root.position, b.root.position, camera.aspect)
      if (curr.exchange) {
        position[0] = target[0]
        position[2] = target[2] + 4
      }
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
      sun.shadow.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object instanceof THREE.InstancedMesh) object.dispose()
          if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose()
          object.geometry.dispose()
          for (const material of [object.material].flat()) material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
