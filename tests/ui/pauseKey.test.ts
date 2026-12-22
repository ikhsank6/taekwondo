import { expect, it, vi } from 'vitest'
import { togglePause } from '../../src/ui/pauseKey'

const game = (paused: boolean, winner: 0 | null = null) => ({
  hud: { paused, winner },
  pause: vi.fn(),
  resume: vi.fn(),
})

it('pauses a running match and resumes a paused one', () => {
  const running = game(false)
  togglePause(running, false)
  expect(running.pause).toHaveBeenCalled()
  const paused = game(true)
  togglePause(paused, false)
  expect(paused.resume).toHaveBeenCalled()
})

it('does nothing once the match is over', () => {
  const over = game(false, 0)
  togglePause(over, false)
  expect(over.pause).not.toHaveBeenCalled()
})

it('does not resume behind the rotate-your-phone screen', () => {
  const paused = game(true)
  togglePause(paused, true)
  expect(paused.resume).not.toHaveBeenCalled()
})
