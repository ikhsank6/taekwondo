import { Howl, Howler } from 'howler'
import type { Cue } from './cues'

// Only files that exist are bundled, so the game also builds and runs silently without any.
const FILES = import.meta.glob<string>('./sounds/*.mp3', { eager: true, query: '?url', import: 'default' })

const VOLUME: Record<Cue, number> = {
  junbi: 1, sijak: 1, kalyeo: 1, hongseung: 1, cheongseung: 1,
  swing: 0.35, kihap: 0.7, body: 0.9, head: 0.9, block: 0.6, step: 0.16,
  point: 0.45, cheer: 0.4, bell: 0.7, tick: 0.4, crowd: 0.16,
}

/** Takes of one cue are numbered: kihap-1.mp3, kihap-2.mp3. */
export function groupTakes(files: Record<string, string>): Map<string, string[]> {
  const takes = new Map<string, string[]>()
  for (const [path, url] of Object.entries(files)) {
    const cue = path.replace(/^.*\/|(-\d+)?\.mp3$/g, '')
    takes.set(cue, [...(takes.get(cue) ?? []), url])
  }
  return takes
}

export type Player = ReturnType<typeof createPlayer>

export function createPlayer(muted: boolean) {
  const sounds = new Map<string, Howl[]>()
  for (const [cue, urls] of groupTakes(FILES)) {
    const options = { format: ['mp3'], volume: VOLUME[cue as Cue], loop: cue === 'crowd' }
    sounds.set(cue, urls.map((src) => new Howl({ ...options, src })))
  }
  Howler.mute(muted)
  let timer: ReturnType<typeof setTimeout> | undefined

  function play(cue: Cue) {
    const takes = sounds.get(cue)
    // Before the first tap browsers hold sound back, and Howler would play it all late in one go.
    // After it a suspended context is only Howler saving power, and playing wakes it up.
    if (!takes || (Howler.ctx?.state === 'suspended' && !navigator.userActivation?.hasBeenActive)) return
    takes[Math.floor(Math.random() * takes.length)]!.play()
  }

  return {
    /** False when no sound files were made. There is nothing to switch on then. */
    available: sounds.size > 0,
    play,
    /** For a call that has to wait for another sound to ring out. */
    playLater(cue: Cue, ms: number) {
      clearTimeout(timer)
      timer = setTimeout(() => play(cue), ms)
    },
    /** The crowd keeps murmuring for as long as the fight runs. */
    crowd(on: boolean) {
      const crowd = sounds.get('crowd')?.[0]
      if (!on) crowd?.stop()
      else if (!crowd?.playing()) crowd?.play()
    },
    mute(on: boolean) {
      Howler.mute(on)
    },
    /** Cuts everything off when the player leaves the match. */
    hush() {
      clearTimeout(timer)
      Howler.stop()
    },
    dispose() {
      clearTimeout(timer)
      Howler.unload()
    },
  }
}
