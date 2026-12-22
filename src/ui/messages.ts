import type { MatchEvent } from '../rules/prototypeMatch'
import { MOVES } from '../sim/moves'
import type { Side } from '../sim/types'

const NAMES = ['Biru', 'Merah'] as const
const TARGETS = { trunk: 'badan', head: 'kepala' } as const

/** The line shown on screen for an event, or null when it needs none. */
export function describeEvent(e: MatchEvent): string | null {
  switch (e.type) {
    case 'defence':
      return { counter: 'Serangan balik', parry: 'Tangkisan tepat', breaker: 'Tukar posisi' }[e.technique]
    case 'hit':
      return e.outcome === 'score' ? `+${e.points} ${MOVES[e.moveId].name}, ${TARGETS[e.target]}` : null
    case 'boundary':
      return `Kal-yeo. ${NAMES[e.fighter]} keluar garis, +1 ${NAMES[e.fighter === 0 ? 1 : 0].toLowerCase()}`
    case 'phase':
      if (e.phase === 'ready') return 'Joon-bi'
      if (e.phase === 'interval') return 'Ronde selesai'
      return e.phase === 'fight' ? 'Shi-jak' : null
    default:
      return null
  }
}

/** Splits a line that opens with points, so the number can be set larger than the technique. */
export function splitPoints(message: string): { points: string | null; text: string } {
  const [, points, text] = /^(\+\d+) (.+)$/.exec(message) ?? []
  return points && text ? { points, text } : { points: null, text: message }
}

export function winnerText(winner: Side | 'draw'): string {
  return winner === 'draw' ? 'Seri' : `${NAMES[winner]} menang`
}
