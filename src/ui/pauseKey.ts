import type { Game } from '../app/game'

type Pausable = Pick<Game, 'pause' | 'resume'> & { hud: Pick<Game['hud'], 'paused' | 'winner'> }

/** What Escape does: toggle the pause, unless the match is over or the screen cannot be played on. */
export function togglePause(game: Pausable, blocked: boolean): void {
  if (game.hud.winner !== null) return
  if (!game.hud.paused) game.pause()
  else if (!blocked) game.resume()
}
