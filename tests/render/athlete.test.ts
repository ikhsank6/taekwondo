import { readFileSync } from 'node:fs'
import { AnimationMixer, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { describe, expect, it } from 'vitest'
import { MOVES } from '../../src/sim/moves'
import { TICKS_PER_SECOND } from '../../src/sim/tuning'

describe.each(['Chung', 'Hong'])('%s Blender export', (name) => {
  async function load() {
    const file = new URL(`../../public/models/${name.toLowerCase()}.glb`, import.meta.url)
    return new GLTFLoader().parseAsync(new Uint8Array(readFileSync(file)).buffer, '')
  }

  it('has a rig, a separate protector material and fewer than 12k triangles', async () => {
    const { scene, animations } = await load()
    let triangles = 0
    scene.traverse(obj => {
      if (obj instanceof SkinnedMesh) triangles += obj.geometry.index!.count / 3
    })
    expect(triangles).toBeGreaterThan(0)
    expect(triangles).toBeLessThanOrEqual(12_000)
    const gear = scene.getObjectByName(name + 'Hogu') as SkinnedMesh
    expect(gear.material).toMatchObject({ name: 'Protectors' })
    expect(animations.map(a => a.name)).toEqual(expect.arrayContaining(['bow', 'idle', 'step', 'low', 'high', 'hit']))
  })

  it.each(Object.entries(MOVES))('plants the support foot and reaches the target for %s', async (id, move) => {
    const { scene, animations } = await load()
    const mixer = new AnimationMixer(scene)
    const foot = (side: string) => scene.getObjectByName(name + side + 'Foot')!.getWorldPosition(new Vector3())
    for (const variant of id.startsWith('dwi') ? [id] : [id, 'jump_' + id]) {
      const clip = animations.find(c => c.name === variant)!
      expect(clip.duration * TICKS_PER_SECOND).toBeCloseTo(move.startup + move.active + move.recovery, 3)
      const action = mixer.clipAction(clip).play()
      mixer.update(0)
      const start = foot('Lead')
      for (let i = 0; i < move.startup + move.active; i++) {
        action.time = i / TICKS_PER_SECOND
        mixer.update(0)
        const support = foot('Lead')
        support.x += move.lunge * Math.min(1, i / move.startup)
        if (variant === id) expect(support.distanceTo(start)).toBeLessThan(.02)
        if (i >= move.startup) {
          if (variant !== id) expect(support.y).toBeGreaterThan(.25)
          const strike = foot('Rear')
          expect(strike.x).toBeGreaterThan(.65)
          expect(Math.abs(strike.z)).toBeLessThan(.14)
          expect(Math.abs(strike.y - (move.target === 'head' ? 1.59 : 1.21))).toBeLessThan(.12)
        }
      }
      mixer.stopAllAction()
    }
  })
})
