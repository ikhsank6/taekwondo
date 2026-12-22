import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ALERT_WIDTH, CONTEST_APOTHEM, octagonDistance } from '../sim/arena'
import { MOVES } from '../sim/moves'
import { TICKS_PER_SECOND } from '../sim/tuning'
import type { FighterState, Side } from '../sim/types'
import { createBoxFighter } from './boxFighter'
import { createKickTrail } from './kickTrail'
import { poseFor } from './pose'

interface Athlete {
  root: THREE.Group
  animate(before: FighterState, now: FighterState, tick: number, alpha: number, distance: number, bow?: number): void
  setFlash(on: boolean): void
}

export async function loadAthlete(side: Side): Promise<Athlete> {
  const name = side === 0 ? 'chung' : 'hong'
  try {
    const model = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`)
    return createAthlete(model, side)
  } catch (error) {
    console.warn(`Atlet ${name} gagal dimuat`, error)
    const box = createBoxFighter(side)
    return {
      ...box,
      animate(_, now) {
        box.place(box.root.position.x, box.root.position.z, now.facing.x, now.facing.z)
        box.setPose(poseFor(now))
      },
    }
  }
}

function footShadow() {
  const shape = new THREE.RingGeometry(0, .28, 24, 6)
  const positions = shape.getAttribute('position')
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const r = Math.hypot(positions.getX(i), positions.getY(i)) / .28
    colors.push(.025, .012, .045, .64 * (1 - r) ** 2)
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  const shadow = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({
    transparent: true, vertexColors: true, depthWrite: false,
  }))
  shadow.rotation.x = -Math.PI / 2
  return shadow
}

export function createAthlete({ scene, animations }: GLTF, side: Side): Athlete {
  const root = new THREE.Group()
  root.add(scene)
  const mixer = new THREE.AnimationMixer(scene)
  const actions = new Map(animations.map(clip => [clip.name, mixer.clipAction(clip)]))
  for (const name of ['bow', 'idle', 'step', 'hit', 'low', 'high', 'jump_dollyeo_head', 'jump_dollyeo_body', ...Object.keys(MOVES)]) {
    if (!actions.has(name)) throw new Error(`Animasi hilang: ${name}`)
  }
  let gear: THREE.MeshStandardMaterial
  scene.traverse(obj => {
    if (obj instanceof THREE.SkinnedMesh) {
      obj.castShadow = true
      obj.frustumCulled = false
      if (obj.material.name === 'Protectors') gear = obj.material
    }
  })
  const warning = new THREE.Mesh(
    new THREE.RingGeometry(.42, .455, 48),
    new THREE.MeshBasicMaterial({ color: '#ff432e' }),
  )
  warning.position.y = .01
  warning.rotation.x = -Math.PI / 2
  root.add(warning)
  const prefix = side === 0 ? 'Chung' : 'Hong'
  const feet = ['Lead', 'Rear'].map(part => {
    const bone = scene.getObjectByName(prefix + part + 'Foot')!
    const shadow = footShadow()
    root.add(shadow)
    return { bone, shadow }
  })
  const trail = createKickTrail(side, actions, feet[1]!.bone)
  root.add(trail.mesh)
  let previous: THREE.AnimationAction | undefined
  let jump = false
  let lastMove: string | undefined
  let lastTime = 0
  let hitStart = 0
  return {
    root,
    animate(before, now, tick, alpha, distance, bow) {
      root.rotation.y = Math.atan2(-now.facing.z, now.facing.x)
      warning.visible = octagonDistance(root.position) > CONTEST_APOTHEM - ALERT_WIDTH
      const time = tick + (bow ?? alpha)
      if (time < lastTime) {
        mixer.stopAllAction()
        previous = undefined
      }
      const moving = before.pos.x !== now.pos.x || before.pos.z !== now.pos.z
      const guard = now.guard === 'none' ? null : now.guard
      // Pick the visual variant once per attack, even if the opponent closes in.
      const move = now.action?.moveId
      if (move && (!previous || lastMove !== move || now.action?.tick === 0)) {
        jump = move.startsWith('dollyeo') && distance > MOVES[move].bestRange + MOVES[move].lunge + .09
      }
      lastMove = move
      const attack = move && jump ? `jump_${move}` : move
      const key = bow !== undefined ? 'bow' : now.stun ? 'hit' : attack ?? guard ?? (moving ? 'step' : 'idle')
      const clip = actions.get(key)!
      if (clip !== previous) {
        if (key === 'hit') hitStart = time
        clip.reset().play()
        if (previous && bow === undefined) clip.crossFadeFrom(previous, 3 / TICKS_PER_SECOND, false)
        else previous?.stop()
        previous = clip
      }
      // Drive the action from simulation time even after dropped frames or a pause.
      // Only recovery stretches when the athlete is tired.
      const duration = clip.getClip().duration
      if (bow !== undefined) {
        clip.time = bow * duration
      } else if (now.action && !now.stun) {
        const { tick: frame, moveId, recoveryTicks } = now.action
        const { startup, active, recovery } = MOVES[moveId]
        const contactEnd = startup + active
        const t = frame + alpha
        clip.time = (t <= contactEnd ? t : contactEnd + (t - contactEnd) * recovery / recoveryTicks) / TICKS_PER_SECOND
      } else if (key === 'hit') {
        clip.time = Math.min(duration - .001, (time - hitStart) / TICKS_PER_SECOND)
      } else {
        clip.time = ((time + side * 13) / TICKS_PER_SECOND) % duration
      }
      trail.update(clip, move, clip.time * TICKS_PER_SECOND)
      clip.paused = true
      mixer.update(Math.max(0, time - lastTime) / TICKS_PER_SECOND)
      lastTime = time
      root.updateMatrixWorld()
      for (const { bone, shadow } of feet) {
        shadow.position.set(0, .035, 0)
        root.worldToLocal(bone.localToWorld(shadow.position))
        shadow.material.opacity = Math.max(0, 1 - (shadow.position.y - .08) * 1.75)
        shadow.position.y = .008
      }
    },
    setFlash(on) {
      gear.emissive.setScalar(on ? .12 : 0)
    },
  }
}
