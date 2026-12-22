import type { MatchEvent } from '../rules/prototypeMatch'
import { MOVES } from '../sim/moves'
import type { MoveId } from '../sim/types'
import type { IconName } from './icons'

const NAMES = ['Biru', 'Merah'] as const
const TARGETS = { trunk: 'badan', head: 'kepala' } as const
const KICKS: Record<MoveId, IconName> = {
  dollyeo_body: 'body',
  dollyeo_head: 'head',
  dwi: 'spinBody',
  dwi_huryeo: 'spinHead',
}
const DEFENCES = {
  counter: { icon: 'counter', text: 'Serangan balik' },
  parry: { icon: 'guard', text: 'Tangkisan tepat' },
  breaker: { icon: 'breaker', text: 'Tukar posisi' },
} as const

export interface Call {
  /** The whole event in words, for screen readers. */
  text: string
  /** The words shown on screen. Only the referee's commands need any. */
  word: string | null
  points: number | null
  icon: IconName | null
}

const command = (word: string): Call => ({ text: word, word, points: null, icon: null })

/** What to show for an event, or null when it needs nothing. */
export function describeEvent(e: MatchEvent): Call | null {
  switch (e.type) {
    case 'defence':
      return { ...DEFENCES[e.technique], word: null, points: null }
    case 'hit':
      if (e.outcome !== 'score') return null
      return {
        text: `+${e.points} ${MOVES[e.moveId].name}, ${TARGETS[e.target]}`,
        word: null,
        points: e.points,
        icon: KICKS[e.moveId],
      }
    case 'boundary':
      return {
        text: `Kal-yeo. ${NAMES[e.fighter]} keluar garis, +1 ${NAMES[e.fighter === 0 ? 1 : 0].toLowerCase()}`,
        word: 'Kal-yeo',
        points: 1,
        icon: 'out',
      }
    case 'phase':
      if (e.phase === 'ready') return command('Joon-bi')
      if (e.phase === 'interval') return command('Ronde selesai')
      return e.phase === 'fight' ? command('Shi-jak') : null
    default:
      return null
  }
}

/** Several things can happen on one tick. All are read out; the one worth points is the one drawn. */
export function mergeCalls(calls: readonly Call[]): Call | null {
  const main = calls.find((c) => c.points !== null) ?? calls[0]
  return main ? { ...main, text: calls.map((c) => c.text).join(' / ') } : null
}
