import * as THREE from 'three'
import type { ArenaName } from './arenaScene'

/** What hangs in the air of each arena: blossom, dust in the light, autumn leaves. */
const AIR: Record<ArenaName, { colors: string[]; size: number; fall: number; wind: number }> = {
  haneul: { colors: ['#ffc4cf', '#ff9fb2', '#ffe3dc'], size: 0.042, fall: 0.3, wind: 0.24 },
  dojang: { colors: ['#ffdca0', '#fff0cf'], size: 0.012, fall: 0.03, wind: 0.06 },
  senja: { colors: ['#ff8a3c', '#e2502f', '#ffbd5a'], size: 0.055, fall: 0.38, wind: 0.42 },
}
const COUNT = 46
/** The box the pieces drift through, wrapping round at its sides: width, height, depth. */
const BOX = [11, 4.2, 6] as const

const wrap = (value: number, size: number) => ((value % size) + size) % size

/** One draw call. Every piece follows from the time alone, so nothing has to be stepped. */
export function createDrift(name: ArenaName): { mesh: THREE.InstancedMesh; update(seconds: number): void } {
  const { colors, size, fall, wind } = AIR[name]
  // A petal: a square on its corner, stretched.
  const shape = new THREE.CircleGeometry(1, 4).scale(1, 0.55, 1)
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), COUNT)
  mesh.frustumCulled = false
  for (let i = 0; i < COUNT; i++) mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]))
  const piece = new THREE.Object3D()
  return {
    mesh,
    update(seconds) {
      for (let i = 0; i < COUNT; i++) {
        // Steps of the golden ratio spread the pieces evenly without looking arranged.
        const seed = (n: number) => (i * 0.618034 * n + n * 0.37) % 1
        const pace = 0.7 + seed(3) * 0.6
        piece.position.set(
          wrap(seed(1) * BOX[0] + seconds * wind * pace + 0.25 * Math.sin(seconds * pace + i), BOX[0]) - BOX[0] / 2,
          BOX[1] - wrap(seed(2) * BOX[1] + seconds * fall * pace, BOX[1]),
          wrap(seed(5) * BOX[2], BOX[2]) - BOX[2] * 0.7,
        )
        piece.rotation.set(seconds * pace + i, seconds * 0.7 * pace, i)
        piece.scale.setScalar(size * (0.7 + seed(7) * 0.6))
        piece.updateMatrix()
        mesh.setMatrixAt(i, piece.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
