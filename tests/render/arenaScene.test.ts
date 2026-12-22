import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ARENAS, arenaName } from '../../src/render/arenaScene'

describe('choosing the arena', () => {
  it('opens in Haneul', () => {
    expect(arenaName('')).toBe('haneul')
  })
  it('follows ?arena= when it names one', () => {
    expect(arenaName('?arena=dojang')).toBe('dojang')
    expect(arenaName('?debug&arena=senja')).toBe('senja')
    expect(arenaName('?arena=toString')).toBe('haneul')
  })
  it('otherwise returns to the last one chosen', () => {
    expect(arenaName('', 'senja')).toBe('senja')
    expect(arenaName('?arena=dojang', 'senja')).toBe('dojang')
  })
})

describe.each(Object.keys(ARENAS))('the %s model', (name) => {
  const read = () => readFileSync(new URL(`../../public/models/arena-${name}.glb`, import.meta.url))
  // A .glb is a 12 byte header followed by a JSON chunk: 4 bytes length, 4 bytes type, then the text.
  const json = () => {
    const file = read()
    return JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString())
  }

  it('stays within the phone budget', () => {
    expect(read().byteLength).toBeLessThan(1_000_000)
    expect(json().materials.length).toBeLessThanOrEqual(12)
    const triangles = json()
      .meshes.flatMap((mesh: { primitives: { indices: number }[] }) => mesh.primitives)
      .reduce((sum: number, p: { indices: number }) => sum + json().accessors[p.indices].count / 3, 0)
    expect(triangles).toBeLessThanOrEqual(40_000)
  })

  it('carries no textures, lights or cameras', () => {
    expect([json().images, json().cameras, json().extensions?.KHR_lights_punctual]).toEqual([undefined, undefined, undefined])
  })
})
