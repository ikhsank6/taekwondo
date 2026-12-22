import * as THREE from 'three'
import type { FighterState, Target } from '../sim/types'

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

export function createImpact() {
  const root = new THREE.Group()
  const flare = glow('#ffdf97', 1.26, 1)
  const sparks = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({
      color: '#ffae40', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }), 36,
  )
  sparks.frustumCulled = false
  root.add(flare, sparks)
  root.visible = false
  const particle = new THREE.Object3D()
  let start = -Infinity
  return {
    root,
    trigger(fighter: FighterState, target: Target, tick: number) {
      start = tick
      root.position.set(
        fighter.pos.x + fighter.facing.x * .19, target === 'head' ? 1.61 : 1.21,
        fighter.pos.z + fighter.facing.z * .19 + .12,
      )
    },
    update(tick: number) {
      const t = (tick - start) / 14
      root.visible = t >= 0 && t < 1
      if (!root.visible) return
      flare.material.opacity = (1 - t) ** 5
      sparks.material.opacity = 1 - t
      for (let i = 0; i < sparks.count; i++) {
        const angle = 2.4 * i
        const radius = (.09 + t * .72) * (.65 + .38 * Math.sin(i * 17))
        particle.position.set(
          Math.cos(angle) * radius, Math.sin(angle) * radius - t * t * .17, .14 * Math.sin(i),
        )
        particle.rotation.z = angle
        particle.scale.set(.049 * (1 - t), .007, .007)
        particle.updateMatrix()
        sparks.setMatrixAt(i, particle.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    },
  }
}
