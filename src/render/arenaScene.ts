import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Sky colour and lighting that go with each modelled backdrop. The tint is slight: doboks must stay white. */
export const ARENAS = {
  haneul: { sky: '#542e43', skyLight: '#fff6f1', groundLight: '#9ba2cc', sun: '#ffe6ce' },
  dojang: { sky: '#1a120d', skyLight: '#fffaf3', groundLight: '#55504c', sun: '#fff3e2' },
  // The home shot looks over the top of the painted sky, so the plain colour has to carry on from it.
  senja: { sky: '#cc8289', skyLight: '#fff6ee', groundLight: '#5c5260', sun: '#ffecd8' },
} as const

export type ArenaName = keyof typeof ARENAS

export const isArena = (name: unknown): name is ArenaName => typeof name === 'string' && Object.hasOwn(ARENAS, name)

/** The arena named in the address, or else the one remembered from last time. */
export function arenaName(search: string, remembered: ArenaName = 'haneul'): ArenaName {
  const wanted = new URLSearchParams(search).get('arena')
  return isArena(wanted) ? wanted : remembered
}

/** Loads the backdrop. The match is playable without it, so a failed load only leaves plain sky. */
export async function loadArena(name: ArenaName): Promise<THREE.Group | null> {
  try {
    const model = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/arena-${name}.glb`)
    return model.scene
  } catch (error) {
    console.warn(`Arena ${name} gagal dimuat`, error)
    return null
  }
}
