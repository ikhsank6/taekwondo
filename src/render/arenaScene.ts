import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Sky colour and lighting that go with each modelled backdrop. The tint is slight: doboks must stay white. */
export const ARENAS = {
  haneul: { sky: '#542e43', skyLight: '#fff6f1', groundLight: '#9ba2cc', sun: '#ffe6ce' },
  dojang: { sky: '#1a120d', skyLight: '#fffaf3', groundLight: '#55504c', sun: '#fff3e2' },
  senja: { sky: '#e9a878', skyLight: '#fff6ee', groundLight: '#5c5260', sun: '#ffecd8' },
} as const

export type ArenaName = keyof typeof ARENAS

export function arenaName(search: string): ArenaName {
  const wanted = new URLSearchParams(search).get('arena')
  return wanted !== null && Object.hasOwn(ARENAS, wanted) ? (wanted as ArenaName) : 'haneul'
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
