import * as THREE from 'three'
import { MOVES } from '../sim/moves'
import type { SimState } from '../sim/types'
import { ARENAS, loadArena, type ArenaName } from './arenaScene'
import { loadAthlete } from './athlete'
import { CAMERA_FOV, frameShot, type Shot } from './camera'
import { createImpact, lightHall } from './effects'
import { createMat } from './mat'

const FLASH_TICKS = 6
/** Share of the remaining distance the camera covers each frame. */
const CAMERA_EASE = 0.12

export interface View {
  draw(prev: SimState, curr: SimState, alpha: number, bow?: number): void
  /** Cuts to another framing. The home shot shows Hong alone. */
  setShot(shot: Shot): void
  /** Swaps the backdrop. When called again before it has loaded, the last call wins. */
  setArena(name: ArenaName): Promise<void>
  resize(): void
  dispose(): void
}

interface Stage {
  group: THREE.Group
  fog: THREE.Fog | THREE.FogExp2 | null
  rim: { color: string; intensity: number }
}

async function buildStage(arena: ArenaName): Promise<Stage> {
  const backdrop = await loadArena(arena)
  const group = new THREE.Group()
  // Haneul brings its own mat. The other two stand on the plain one.
  const ownFloor = arena === 'haneul' && backdrop
  const floor = ownFloor || createMat()
  floor.traverse(obj => {
    if (obj instanceof THREE.Mesh) obj.receiveShadow = !ownFloor || obj.name === 'Tatami'
  })
  if (ownFloor) lightHall(ownFloor)
  group.add(floor)
  if (backdrop && !ownFloor) group.add(backdrop)
  return {
    group,
    fog: ownFloor ? new THREE.Fog('#86415b', 5.8, 23) : arena === 'senja' ? new THREE.FogExp2('#c07891', .026) : null,
    rim: arena === 'senja' ? { color: '#ff986c', intensity: 4.2 } : { color: '#ffdfb6', intensity: 3.35 },
  }
}

export async function createView(
  canvas: HTMLCanvasElement,
  arena: ArenaName,
  onLoaded: (share: number) => void = () => {},
): Promise<View> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  const hemisphere = new THREE.HemisphereLight('#fff', '#fff', 1.65)
  const sun = new THREE.DirectionalLight('#fff', 2.55)
  sun.position.set(-3, 6, 4)
  const rim = new THREE.DirectionalLight('#fff', 3.35)
  rim.position.set(3, 3, -4)
  const mobile = window.matchMedia('(pointer: coarse)').matches
  sun.castShadow = renderer.shadowMap.enabled = !mobile
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .1, far: 18 })
  sun.shadow.normalBias = .015

  const stages = new Map<ArenaName, Promise<Stage>>()
  const built: THREE.Group[] = []
  let shown: THREE.Group | null = null
  let wantedArena = arena
  async function setArena(name: ArenaName) {
    wantedArena = name
    if (!stages.has(name)) stages.set(name, buildStage(name))
    const stage = await stages.get(name)!
    if (!built.includes(stage.group)) built.push(stage.group)
    if (wantedArena !== name || stage.group === shown) return
    if (shown) scene.remove(shown)
    shown = stage.group
    scene.add(shown)
    const theme = ARENAS[name]
    scene.background = new THREE.Color(theme.sky)
    scene.fog = stage.fog
    hemisphere.color.set(theme.skyLight)
    hemisphere.groundColor.set(theme.groundLight)
    sun.color.set(theme.sun)
    rim.color.set(stage.rim.color)
    rim.intensity = stage.rim.intensity
  }

  let loaded = 0
  const counted = async <T>(part: Promise<T>) => {
    const result = await part
    onLoaded(++loaded / 3)
    return result
  }
  const [blue, red] = await Promise.all([
    counted(loadAthlete(0)), counted(loadAthlete(1)), counted(setArena(arena)),
  ])
  const fighters = [blue, red] as const
  const impacts = [createImpact(), createImpact()] as const
  scene.add(impacts[0].root, impacts[1].root, hemisphere, sun, rim, blue.root, red.root)

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 60)
  const flashUntil = [0, 0]
  const resolved = [false, false]
  let lastTick = 0
  const wanted = new THREE.Vector3()
  const lookingAt = new THREE.Vector3()
  const wantedTarget = new THREE.Vector3()
  let settled = false
  let shot: Shot = 'match'

  const mix = (a: number, b: number, t: number) => a + (b - a) * t

  let width = 1
  let height = 1
  function resize() {
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.fov = mobile && width < 740 ? CAMERA_FOV + 4 : CAMERA_FOV
    camera.updateProjectionMatrix()
    settled = false
  }
  resize()

  return {
    resize,
    setArena,
    setShot(next) {
      if (shot === next) return
      shot = next
      settled = false
      flashUntil.fill(0)
      blue.root.visible = shot !== 'home'
    },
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
      const { position, target, shift } = frameShot(shot, a.root.position, b.root.position, camera.aspect)
      if (curr.exchange) {
        position[0] = target[0]
        position[2] = target[2] + 4
      }
      camera.setViewOffset(width, height, -shift[0] * width, -shift[1] * height, width, height)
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
      // Backdrops that are loaded but not on screen hold memory too.
      for (const group of built) scene.add(group)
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
