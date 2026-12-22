import { isLevel, type Level } from '../ai/prototypeBot'
import { isArena, type ArenaName } from '../render/arenaScene'

const KEY = 'kyorugi'

export interface Prefs {
  arena: ArenaName
  level: Level
  /** True once a match has been finished. The controls drop their names after that. */
  played: boolean
  sound: boolean
}

/** Private browsing can refuse storage, and saved text can be damaged. Neither may stop the game. */
export function loadPrefs(): Prefs {
  let saved: Partial<Record<keyof Prefs, unknown>> = {}
  try {
    saved = Object(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
  } catch {
    // Start from the defaults below.
  }
  return {
    arena: isArena(saved.arena) ? saved.arena : 'haneul',
    level: isLevel(saved.level) ? saved.level : 'medium',
    played: saved.played === true,
    sound: saved.sound !== false,
  }
}

export function savePrefs(change: Partial<Prefs>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadPrefs(), ...change }))
  } catch {
    // The choice still holds until the page is closed.
  }
}
