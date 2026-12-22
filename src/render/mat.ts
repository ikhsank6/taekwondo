import * as THREE from 'three'
import { ALERT_WIDTH, COMPETITION_SIZE, CONTEST_APOTHEM, octagonVertices } from '../sim/arena'

function octagonPath<T extends THREE.Path>(path: T, apothem: number): T {
  const [first, ...rest] = octagonVertices(apothem)
  path.moveTo(first!.x, first!.z)
  for (const v of rest) path.lineTo(v.x, v.z)
  path.closePath()
  return path
}

function flat(geometry: THREE.BufferGeometry, color: string, height: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = height
  return mesh
}

export function createMat(): THREE.Group {
  const mat = new THREE.Group()
  mat.add(flat(new THREE.PlaneGeometry(COMPETITION_SIZE, COMPETITION_SIZE), '#14213d', 0))
  mat.add(flat(new THREE.ShapeGeometry(octagonPath(new THREE.Shape(), CONTEST_APOTHEM)), '#1b2f5b', 0.002))
  const ring = octagonPath(new THREE.Shape(), CONTEST_APOTHEM)
  ring.holes.push(octagonPath(new THREE.Path(), CONTEST_APOTHEM - ALERT_WIDTH))
  mat.add(flat(new THREE.ShapeGeometry(ring), '#f28c28', 0.004))
  return mat
}
