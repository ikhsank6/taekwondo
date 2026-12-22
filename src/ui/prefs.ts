import { isArena, type ArenaName } from '../render/arenaScene'

const KEY = 'kyorugi'

export interface Prefs {
  arena: ArenaName
  /** True once a match has been finished. The controls drop their names after that. */
  played: boolean
}

/** Private browsing can refuse storage, and saved text can be damaged. Neither may stop the game. */
export function loadPrefs(): Prefs {
  let saved: Partial<Record<keyof Prefs, unknown>> = {}
  try {
    saved = Object(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
  } catch {
    // Start from the defaults below.
  }
  return { arena: isArena(saved.arena) ? saved.arena : 'haneul', played: saved.played === true }
}

export function savePrefs(change: Partial<Prefs>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadPrefs(), ...change }))
  } catch {
    // The choice still holds until the page is closed.
  }
}
