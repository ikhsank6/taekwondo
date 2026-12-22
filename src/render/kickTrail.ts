import * as THREE from 'three'
import { MOVES } from '../sim/moves'
import { TICKS_PER_SECOND } from '../sim/tuning'
import type { MoveId, Side } from '../sim/types'

const SEGMENTS = 24

/** The middle of the sole, measured from the ankle. */
const SOLE = new THREE.Vector3(.08, -.05, 0)

/** Ticks after contact that still leave a trail. A hook sweeps on past the target, the others fold back. */
const followThrough = (move: MoveId) => MOVES[move].active + (move === 'dwi_huryeo' ? 11 : 0)

/** Trace the sole once per clip. Sampling the rig here also gives a smooth
 * path on phones that only draw two or three frames during the swing. */
function trace(action: THREE.AnimationAction, foot: THREE.Object3D, move: MoveId) {
  const { startup, lunge } = MOVES[move]
  const points: THREE.Vector3[] = []
  action.play()
  for (let tick = 0; tick <= startup + followThrough(move); tick++) {
    action.time = tick / TICKS_PER_SECOND
    action.getMixer().update(0)
    foot.updateWorldMatrix(true, false)
    const point = foot.localToWorld(SOLE.clone())
    point.x += lunge * Math.min(1, tick / startup)
    points.push(point)
  }
  action.stop()
  return new THREE.CatmullRomCurve3(points, false, 'catmullrom')
}

export function createKickTrail(side: Side, actions: Map<string, THREE.AnimationAction>, foot: THREE.Object3D) {
  const paths = new Map<THREE.AnimationAction, THREE.CatmullRomCurve3>()
  for (const move of Object.keys(MOVES) as MoveId[]) {
    for (const key of [move, 'jump_' + move]) {
      const clip = actions.get(key)
      if (clip) paths.set(clip, trace(clip, foot, move))
    }
  }

  // A translucent fan, a narrow white crest and a separate hairline.
  const tint = new THREE.Color(side === 0 ? '#539dff' : '#ff5337')
  const white = new THREE.Color('#fff9ed')
  const profile = [
    [-1, tint, 0], [.2, tint, .62], [.42, white, .95], [.6, tint, 0],
    [.89, white, 0], [.95, white, .72], [1, white, 0],
  ] as const
  const stride = profile.length
  const positions = new THREE.BufferAttribute(new Float32Array((SEGMENTS + 1) * stride * 3), 3)
  positions.setUsage(THREE.DynamicDrawUsage)
  const colors: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= SEGMENTS; i++) {
    for (const [j, [, c, opacity]] of profile.entries()) {
      colors.push(c.r, c.g, c.b, opacity * Math.sqrt(i / SEGMENTS))
      if (!i || !j) continue
      const k = i * stride + j
      indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    forceSinglePass: true, fog: false,
  }))
  mesh.visible = false
  mesh.frustumCulled = false
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()

  function update(clip: THREE.AnimationAction, move: MoveId | undefined, tick: number) {
    mesh.visible = false
    const path = paths.get(clip)
    if (!move || !path) return
    const { startup, lunge } = MOVES[move]
    const spin = move.startsWith('dwi')
    const start = startup * .42
    const last = startup + followThrough(move)
    const end = last + 5
    if (tick <= start || tick >= end) return
    mesh.visible = true
    const to = Math.min(tick, last)
    const from = Math.max(start, tick - (spin ? 12 : 9))
    const fade = 1 - THREE.MathUtils.smoothstep(tick, last - 3, end)
    mesh.material.opacity = fade * THREE.MathUtils.smoothstep(tick, start, start + 3)
    mesh.position.x = -lunge * Math.min(1, tick / startup)
    for (let i = 0; i <= SEGMENTS; i++) {
      const u = i / SEGMENTS
      const t = THREE.MathUtils.lerp(from, to, u) / last
      path.getPoint(t, point)
      path.getTangent(t, tangent)
      // Widest just behind the foot, so the leg itself does not cover it.
      const width = (spin ? .25 : .19) * u ** .7 * (1 - u ** 9) * fade
      // The camera looks along z. Where the foot moves in depth the ribbon would otherwise vanish.
      const flat = width / Math.max(.4, Math.hypot(tangent.x, tangent.y))
      for (let j = 0; j < stride; j++) {
        const offset = profile[j]![0] * flat
        positions.setXYZ(i * stride + j, point.x - tangent.y * offset, point.y + tangent.x * offset, point.z)
      }
    }
    positions.needsUpdate = true
  }
  return { mesh, update }
}
