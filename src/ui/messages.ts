import type { MatchEvent } from '../rules/prototypeMatch'
import { MOVES } from '../sim/moves'
import type { Side } from '../sim/types'

const NAMES = ['Biru', 'Merah'] as const
const TARGETS = { trunk: 'badan', head: 'kepala' } as const

/** The line shown on screen for an event, or null when it needs none. */
export function describeEvent(e: MatchEvent): string | null {
  switch (e.type) {
    case 'hit':
      return e.outcome === 'score' ? `+${e.points} ${MOVES[e.moveId].name}, ${TARGETS[e.target]}` : null
    case 'boundary':
      return `Kal-yeo. ${NAMES[e.fighter]} keluar garis, +1 ${NAMES[e.fighter === 0 ? 1 : 0].toLowerCase()}`
    case 'phase':
      if (e.phase === 'ready') return 'Joon-bi'
      return e.phase === 'fight' ? 'Shi-jak' : null
    default:
      return null
  }
}

export function winnerText(winner: Side | 'draw'): string {
  return winner === 'draw' ? 'Seri' : `${NAMES[winner]} menang`
}
