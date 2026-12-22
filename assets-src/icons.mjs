// Traces the action icons from the athletes' own poses, so an icon always shows the real technique.
// Run from the project root: node assets-src/icons.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { AnimationMixer, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const PX = 260 // raster pixels per metre
const WIDTH = 3.2
const HEIGHT = 2.8
const COLS = Math.round(WIDTH * PX)
const ROWS = Math.round(HEIGHT * PX)
/** Icon units per metre. Paths are written as whole numbers. */
const UNITS = 100

/** clip, share of the clip, and the lowest height kept in metres. */
const POSES = {
  body: { clip: 'jump_dollyeo_body', at: 0.45 },
  head: { clip: 'dollyeo_head', at: 0.45 },
  spin: { clip: 'dwi_huryeo', at: 0.2 },
  spinBody: { clip: 'dwi', at: 0.4 },
  spinHead: { clip: 'dwi_huryeo', at: 0.42 },
  guard: { clip: 'high', at: 0, floor: 0.92 },
  counter: { clip: 'low', at: 0, floor: 0.92 },
  step: { clip: 'step', at: 0.25 },
  hong: { clip: 'idle', at: 0, headOnly: true },
  chung: { clip: 'idle', at: 0, headOnly: true, model: 'chung' },
}

const load = async (name) => {
  const file = readFileSync(new URL(`../public/models/${name}.glb`, import.meta.url))
  return new GLTFLoader().parseAsync(new Uint8Array(file).buffer, '')
}
const models = { hong: await load('hong'), chung: await load('chung') }

/** Side view with a depth buffer. Returns two masks: the whole athlete, and the coloured protectors. */
function raster({ clip, at, floor = -1, headOnly = false, model = 'hong' }) {
  const { scene, animations } = models[model]
  const mixer = new AnimationMixer(scene)
  const source = animations.find((c) => c.name === clip)
  const action = mixer.clipAction(source).play()
  action.time = at * source.duration
  mixer.update(0)
  scene.updateMatrixWorld(true)

  const depth = new Float32Array(COLS * ROWS).fill(-Infinity)
  const whole = new Float32Array(COLS * ROWS)
  const gear = new Float32Array(COLS * ROWS)
  const p = [new Vector3(), new Vector3(), new Vector3()]
  scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return
    mesh.skeleton.update()
    const { index, attributes } = mesh.geometry
    const headBone = mesh.skeleton.bones.findIndex((b) => b.name.endsWith('Head'))
    for (let t = 0; t < index.count; t += 3) {
      const corners = [0, 1, 2].map((k) => index.getX(t + k))
      if (headOnly && corners.some((i) => attributes.skinIndex.getX(i) !== headBone)) continue
      corners.forEach((i, k) => mesh.localToWorld(mesh.getVertexPosition(i, p[k])))
      const [r, g, b] = ['getX', 'getY', 'getZ'].map(
        (get) => corners.reduce((sum, i) => sum + attributes.color[get](i), 0) / 3,
      )
      const isGear = model === 'hong' ? r > 0.25 && r > 3 * g && r > 3 * b : b > 0.2 && b > 1.9 * r
      const [ax, ay, bx, by, cx, cy] = p.flatMap((v) => [(v.x + WIDTH / 2) * PX, (HEIGHT - 0.3 - v.y) * PX])
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
      if (!area) continue
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(ROWS - 1, Math.max(ay, by, cy)); y++) {
        if (HEIGHT - 0.3 - y / PX < floor) break
        for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(COLS - 1, Math.max(ax, bx, cx)); x++) {
          const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / area
          const v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / area
          if (u < 0 || v < 0 || u + v > 1) continue
          const z = p[0].z + u * (p[1].z - p[0].z) + v * (p[2].z - p[0].z)
          const at = y * COLS + x
          if (z <= depth[at]) continue
          depth[at] = z
          whole[at] = 1
          gear[at] = isGear ? 1 : 0
        }
      }
    }
  })
  return { whole, gear }
}

/** Box blur, which rounds off single-pixel steps and closes hairline gaps before tracing. */
function soften(mask, radius) {
  let from = mask
  for (const step of [1, COLS]) {
    const to = new Float32Array(from.length)
    for (let i = radius * step; i < from.length - radius * step; i++) {
      let sum = 0
      for (let k = -radius; k <= radius; k++) sum += from[i + k * step]
      to[i] = sum / (2 * radius + 1)
    }
    from = to
  }
  return from
}

/** Marching squares at 0.5, joined into closed loops. */
function contours(field) {
  const next = new Map()
  const value = (x, y) => field[y * COLS + x]
  const cut = (a, b) => (0.5 - a) / (b - a)
  for (let y = 0; y < ROWS - 1; y++) {
    for (let x = 0; x < COLS - 1; x++) {
      const [tl, tr, br, bl] = [value(x, y), value(x + 1, y), value(x + 1, y + 1), value(x, y + 1)]
      const code = (tl > 0.5) | ((tr > 0.5) << 1) | ((br > 0.5) << 2) | ((bl > 0.5) << 3)
      if (code === 0 || code === 15) continue
      const edge = {
        t: () => [`h${x},${y}`, x + cut(tl, tr), y],
        r: () => [`v${x + 1},${y}`, x + 1, y + cut(tr, br)],
        b: () => [`h${x},${y + 1}`, x + cut(bl, br), y + 1],
        l: () => [`v${x},${y}`, x, y + cut(tl, bl)],
      }
      const lines = {
        1: ['lt'], 2: ['tr'], 3: ['lr'], 4: ['rb'], 5: ['lt', 'rb'], 6: ['tb'], 7: ['lb'],
        8: ['bl'], 9: ['bt'], 10: ['tr', 'bl'], 11: ['br'], 12: ['rl'], 13: ['rt'], 14: ['tl'],
      }[code]
      for (const [from, to] of lines) {
        const [key, px, py] = edge[from]()
        next.set(key, { to: edge[to]()[0], point: [px, py] })
      }
    }
  }
  const loops = []
  while (next.size) {
    const loop = []
    let key = next.keys().next().value
    while (next.has(key)) {
      const { to, point } = next.get(key)
      next.delete(key)
      loop.push(point)
      key = to
    }
    loops.push(loop)
  }
  return loops
}

const area = (loop) =>
  Math.abs(loop.reduce((sum, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length]
    return sum + x * ny - nx * y
  }, 0)) / 2

/** Ramer-Douglas-Peucker: keeps the corners, drops the rest. */
function simplify(points, tolerance) {
  if (points.length < 3) return points
  const [[ax, ay], [bx, by]] = [points[0], points.at(-1)]
  const length = Math.hypot(bx - ax, by - ay)
  let far = 0
  let index = 0
  points.forEach(([x, y], i) => {
    const d = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay)
    if (d > far) [far, index] = [d, i]
  })
  if (far <= tolerance) return [points[0], points.at(-1)]
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)]
}

const unitX = (x) => Math.round((x / PX - WIDTH / 2) * UNITS)
const unitY = (y) => Math.round((y / PX - HEIGHT + 0.3) * UNITS)

function trace(mask, tolerance, smallest, smooth = 2) {
  return contours(soften(mask, smooth))
    .filter((loop) => area(loop) > smallest)
    .map((loop) => simplify([...loop, loop[0]], tolerance).slice(0, -1).map(([x, y]) => [unitX(x), unitY(y)]))
}

const draw = (loops) => loops.map((loop) => `M${loop.map((p) => p.join(' ')).join('L')}Z`).join('')

const icons = Object.entries(POSES).map(([name, pose]) => {
  const { whole, gear } = raster(pose)
  const body = trace(whole, pose.headOnly ? 0.8 : 1.6, 90)
  const xs = body.flat().map(([x]) => x)
  const ys = body.flat().map(([, y]) => y)
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  return `  ${name}: {\n    box: [${box.join(', ')}],\n    body: '${draw(body)}',\n    gear: '${draw(trace(gear, pose.headOnly ? 0.8 : 1.6, pose.headOnly ? 30 : 160, pose.headOnly ? 1 : 2))}',\n  },`
})

const out = new URL('../src/ui/poses.ts', import.meta.url)
writeFileSync(out, `// Generated by assets-src/icons.mjs from the athlete models. Do not edit by hand.

/** Side view in centimetres: x forward from the athlete's centre, y up is negative. */
export const POSES = {
${icons.join('\n')}
} as const
`)
console.log(`${out.pathname} ${readFileSync(out).length} bytes`)
