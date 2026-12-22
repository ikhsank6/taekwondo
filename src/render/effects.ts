import * as THREE from 'three'
import type { MatchEvent } from '../rules/prototypeMatch'
import { MOVES } from '../sim/moves'
import type { FighterState, MoveId, Side, SimState } from '../sim/types'

function glow(color: string, diameter: number, opacity: number) {
  const geometry = new THREE.RingGeometry(0, diameter / 2, 32, 14)
  const vertices = geometry.getAttribute('position')
  const colors = []
  for (let i = 0; i < vertices.count; i++) {
    const distance = Math.hypot(vertices.getX(i), vertices.getY(i)) * 2 / diameter
    colors.push(1, 1, 1, (1 - distance) ** 3)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, color, opacity, blending: THREE.AdditiveBlending,
    transparent: true, depthWrite: false, fog: false,
  }))
}

export function lightHall(hall: THREE.Group) {
  const paper = hall.getObjectByName('Paper') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  // glTF stores one emission colour for the entire material. Use the baked
  // per-vertex gradient instead for the paper screens and lanterns.
  paper.material.emissiveIntensity = .06
  paper.material.color.setScalar(1.9)
  const sunlight = hall.getObjectByName('Sunlight') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  Object.assign(sunlight.material, {
    emissiveIntensity: 0, transparent: true, depthWrite: false, opacity: .68, blending: THREE.AdditiveBlending,
  })
  for (const sign of [-1, 1]) {
    const lantern = glow('#ff8038', 2.6, .64)
    lantern.position.set(sign * 5, 2.27, -6.68)
    const window = glow('#ffb37d', 7.2, .28)
    window.position.set(sign * 3.85, 3.34, -6.6)
    hall.add(lantern, window)
  }
}

const IMPACT = {
  score: { color: '#ffae40', size: 1, count: 26, duration: 15 },
  touch: { color: '#fff1cc', size: .54, count: 9, duration: 8 },
  block: { color: '#79dfff', size: .76, count: 15, duration: 11 },
}

function createImpact() {
  const root = new THREE.Group()
  const flare = glow('#ffdf97', 1.25, 1)
  const ring = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, fog: false,
  }))
  const sparks = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }),
    36,
  )
  sparks.frustumCulled = false
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  root.add(flare, ring, sparks)
  root.visible = false
  const particle = new THREE.Object3D()
  const color = new THREE.Color()
  const white = new THREE.Color('#fffbed')
  let start = -Infinity
  let duration = 0
  let direction = 0
  return {
    root,
    reset() {
      start = -Infinity
      root.visible = false
    },
    trigger(fighter: FighterState, move: MoveId, kind: keyof typeof IMPACT, tick: number) {
      start = tick
      const style = IMPACT[kind]
      const strong = kind === 'score' && move.startsWith('dwi')
      const reach = kind === 'block' ? .32 : .18
      root.position.set(
        fighter.pos.x + fighter.facing.x * reach, MOVES[move].target === 'head' ? 1.6 : 1.21,
        fighter.pos.z + fighter.facing.z * reach,
      )
      direction = -fighter.facing.x
      duration = style.duration
      root.scale.setScalar(style.size * (strong ? 1.24 : 1))
      ring.material.color.set(style.color).lerp(white, .42)
      flare.material.color.copy(ring.material.color)
      sparks.count = strong ? 36 : style.count
      for (let i = 0; i < sparks.count; i++) {
        sparks.setColorAt(i, color.set(style.color).lerp(white, (i % 4) / 4))
      }
      sparks.instanceColor!.needsUpdate = true
    },
    update(tick: number, camera: THREE.Camera) {
      const age = tick - start
      const t = age / duration
      root.visible = t >= 0 && t < 1
      if (!root.visible) return false
      root.quaternion.copy(camera.quaternion)
      // Keep the centre just in front of the protector, including diagonal views.
      flare.position.z = ring.position.z = .16
      flare.material.opacity = (1 - t) ** 5
      ring.scale.setScalar(.065 + .39 * (1 - (1 - t) ** 3))
      ring.material.opacity = .92 * (1 - t) ** 3
      sparks.material.opacity = 1 - t * t
      for (let i = 0; i < sparks.count; i++) {
        const angle = 2.4 * i
        const radius = (.08 + t * (1.25 - .48 * t)) * (.72 + .35 * Math.sin(i * 17))
        const x = Math.cos(angle) + direction * .32
        const y = Math.sin(angle)
        particle.position.set(x * radius, y * radius - t * t * .21, .16 + .1 * Math.sin(i))
        particle.rotation.z = Math.atan2(y - .5 * t, x)
        particle.scale.set((.045 + .028 * Math.sin(i * 8)) * (1 - t), .008, .008)
        particle.updateMatrix()
        sparks.setMatrixAt(i, particle.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
      return age < 5
    },
  }
}

/** One burst per defender so simultaneous hits survive even if both attacks are cancelled. */
export function createImpacts() {
  const bursts = [createImpact(), createImpact()] as const
  const root = new THREE.Group()
  root.add(bursts[0].root, bursts[1].root)
  function reset() {
    for (const burst of bursts) burst.reset()
  }
  function onStep(prev: SimState, curr: SimState, events: readonly MatchEvent[]) {
    for (const e of events) {
      if (e.type === 'phase') {
        reset()
      } else if (e.type === 'hit') {
        const defender = e.attacker === 0 ? 1 : 0
        bursts[defender].trigger(curr.fighters[defender], e.moveId, e.guarded ? 'block' : e.outcome, curr.tick)
      } else if (e.type === 'defence') {
        // The simulation has already cleared the incoming action by now.
        const defender = e.technique === 'breaker' ? (e.fighter === 0 ? 1 : 0) : e.fighter
        const move = prev.fighters[defender === 0 ? 1 : 0].action?.moveId
        if (move) bursts[defender].trigger(curr.fighters[defender], move, 'block', curr.tick)
      }
    }
  }
  return {
    root, reset, onStep,
    update: (side: Side, time: number, camera: THREE.Camera) => bursts[side].update(time, camera),
  }
}
