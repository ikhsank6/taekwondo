import * as THREE from 'three'
import { ALERT_WIDTH, CONTEST_APOTHEM, octagonDistance } from '../sim/arena'
import type { Side } from '../sim/types'
import type { BoxPose } from './pose'

const COLOURS = ['#1e6fff', '#e02b2b'] as const
const HIP_HEIGHT = 0.9
const STANCE = 0.27

const ARMS: Record<BoxPose['arms'], { shoulder: number; elbow: number }> = {
  ready: { shoulder: 0.5, elbow: 1.5 },
  low: { shoulder: 0.3, elbow: 1.1 },
  high: { shoulder: 1.5, elbow: 1.7 },
}

export interface BoxFighter {
  root: THREE.Group
  place(x: number, z: number, facingX: number, facingZ: number): void
  setPose(pose: BoxPose): void
  setFlash(on: boolean): void
}

export function createBoxFighter(side: Side): BoxFighter {
  const dobok = new THREE.MeshLambertMaterial({ color: '#f4f4f4' })
  const gear = new THREE.MeshLambertMaterial({ color: COLOURS[side] })
  const dark = new THREE.MeshLambertMaterial({ color: '#20242c' })
  const skin = new THREE.MeshLambertMaterial({ color: '#c98e66' })

  const box = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    return mesh
  }
  const joint = (x: number, y: number, z: number, ...children: THREE.Object3D[]) => {
    const group = new THREE.Group()
    group.position.set(x, y, z)
    group.add(...children)
    return group
  }

  // The fighter looks along local +x.
  const leg = (z: number) => {
    const shin = joint(0, -0.45, 0, box(0.13, 0.42, 0.13, dobok, 0, -0.21), box(0.24, 0.07, 0.11, skin, 0.05, -0.43))
    const thigh = joint(0, 0, z, box(0.16, 0.45, 0.16, dobok, 0, -0.22), shin)
    return { thigh, shin }
  }
  const arm = (z: number) => {
    const forearm = joint(0, -0.28, 0, box(0.09, 0.26, 0.09, dobok, 0, -0.13), box(0.11, 0.11, 0.11, dark, 0, -0.3))
    const upper = joint(0, 0.48, z, box(0.11, 0.28, 0.11, dobok, 0, -0.14), forearm)
    return { upper, forearm }
  }

  const front = leg(-0.1)
  const rear = leg(0.1)
  const leftArm = arm(-0.26)
  const rightArm = arm(0.26)

  const torso = joint(
    0, 0, 0,
    box(0.26, 0.52, 0.4, dobok, 0, 0.28),
    box(0.3, 0.36, 0.42, gear, 0, 0.32),
    box(0.29, 0.07, 0.43, dark, 0, 0.06),
    box(0.05, 0.16, 0.05, dark, 0.17, -0.02),
    box(0.26, 0.26, 0.28, gear, 0, 0.72),
    box(0.03, 0.13, 0.18, skin, 0.14, 0.7),
    leftArm.upper,
    rightArm.upper,
  )
  const hips = joint(0, HIP_HEIGHT, 0, torso, front.thigh, rear.thigh)

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 24),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.008
  const warning = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.48, 32),
    new THREE.MeshBasicMaterial({ color: '#ff3b30' }),
  )
  warning.rotation.x = -Math.PI / 2
  warning.position.y = 0.01

  const root = new THREE.Group()
  root.add(hips, shadow, warning)

  return {
    root,
    place(x, z, facingX, facingZ) {
      root.position.set(x, 0, z)
      root.rotation.y = Math.atan2(-facingZ, facingX)
      warning.visible = octagonDistance({ x, z }) > CONTEST_APOTHEM - ALERT_WIDTH
    },
    setPose({ torsoYaw, torsoLean, kickLeg, arms }) {
      const raised = Math.min(1, kickLeg.pitch)
      // The hips travel forward with the kick so the foot reaches the opponent.
      hips.position.x = 0.2 * raised
      torso.rotation.set(0, torsoYaw, -torsoLean, 'ZYX')
      front.thigh.rotation.z = STANCE * (1 - raised)
      rear.thigh.rotation.z = kickLeg.pitch - STANCE * (1 - raised)
      rear.shin.rotation.z = -kickLeg.knee
      for (const { upper, forearm } of [leftArm, rightArm]) {
        upper.rotation.z = ARMS[arms].shoulder
        forearm.rotation.z = ARMS[arms].elbow
      }
    },
    setFlash(on) {
      gear.emissive.setScalar(on ? 0.85 : 0)
    },
  }
}
