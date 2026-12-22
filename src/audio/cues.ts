import type { MatchEvent } from '../rules/prototypeMatch'

/** Every sound the game can make. The files are made by assets-src/sounds.mjs under the same names. */
export type Cue =
  | 'junbi' | 'sijak' | 'kalyeo' | 'hongseung' | 'cheongseung'
  | 'swing' | 'kihap' | 'body' | 'head' | 'block' | 'step'
  | 'point' | 'cheer' | 'bell' | 'tick' | 'crowd'

function cuesOf(e: MatchEvent): Cue[] {
  switch (e.type) {
    case 'attack':
      return e.moveId.startsWith('dwi') ? ['swing', 'kihap'] : ['swing']
    case 'hit': {
      const contact: Cue = e.guarded ? 'block' : e.target === 'head' ? 'head' : 'body'
      return e.outcome === 'score' ? [contact, 'point', 'cheer'] : [contact]
    }
    case 'defence':
      return e.technique === 'breaker' ? ['kihap'] : ['block']
    case 'boundary':
      return ['kalyeo', 'point']
    case 'phase':
      if (e.phase === 'ready') return ['junbi']
      if (e.phase === 'fight') return ['sijak']
      return e.phase === 'break' ? [] : ['bell']
  }
}

/** Several things can happen on one tick. The same sound twice at once would only be louder. */
export const cuesFor = (events: readonly MatchEvent[]): Cue[] => [...new Set(events.flatMap(cuesOf))]
