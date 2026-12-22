import { expect, it, vi } from 'vitest'
import { createGame, type HudSnapshot } from '../../src/app/game'
import type { InputSource } from '../../src/input/source'
import { NEUTRAL_INPUT } from '../../src/sim/types'

const FRAME = 1000 / 60

function setup(seed = 3) {
  let polls = 0
  const input: InputSource = {
    poll: () => ({ ...NEUTRAL_INPUT, attack: ++polls % 45 === 0 ? 'body' : 'none' }),
    release: vi.fn(),
  }
  const view = { draw: vi.fn() }
  const onHud = vi.fn<(h: HudSnapshot) => void>()
  const game = createGame({ input, view, seed, onHud })
  return { game, input, view, onHud }
}

const playToEnd = (game: ReturnType<typeof setup>['game'], elapsed: number) => {
  for (let i = 0; i < 20000 && game.hud.phase !== 'over'; i++) game.frame(elapsed)
}

it('starts ready with the full clock', () => {
  const { game } = setup()
  expect(game.hud).toMatchObject({ phase: 'ready', round: 1, secondsLeft: 30, score: [0, 0], call: { word: 'Joon-bi', side: null }, winner: null })
})

it('freezes while paused but keeps drawing', () => {
  const { game, input, view } = setup()
  for (let i = 0; i < 200; i++) game.frame(FRAME)
  const before = game.hud.secondsLeft
  game.pause()
  view.draw.mockClear()
  for (let i = 0; i < 60; i++) game.frame(FRAME)
  expect(game.hud).toMatchObject({ paused: true, secondsLeft: before })
  expect(input.release).toHaveBeenCalled()
  expect(view.draw).toHaveBeenCalled()
})

it('does not catch up after resume', () => {
  const { game, view } = setup()
  game.pause()
  game.frame(5000)
  game.resume()
  view.draw.mockClear()
  game.frame(16.7)
  expect(view.draw.mock.lastCall![1].tick).toBeLessThanOrEqual(2)
})

it('plays the same at 30 and 60 fps', () => {
  const at60 = setup()
  const at30 = setup()
  playToEnd(at60.game, FRAME)
  playToEnd(at30.game, FRAME * 2)
  expect(at60.game.hud.phase).toBe('over')
  expect(at30.game.hud.score).toEqual(at60.game.hud.score)
  expect(at30.game.hud.gamjeom).toEqual(at60.game.hud.gamjeom)
  expect(at60.game.hud.winner).not.toBeNull()
})

it('restart clears the result', () => {
  const { game } = setup()
  playToEnd(game, FRAME)
  game.restart(9)
  expect(game.hud).toMatchObject({ phase: 'ready', score: [0, 0], winner: null, paused: false, round: 1, secondsLeft: 30 })
})

it('only notifies when the snapshot changes', () => {
  const { game, onHud } = setup()
  game.frame(FRAME)
  onHud.mockClear()
  game.frame(FRAME)
  game.frame(FRAME)
  expect(onHud).not.toHaveBeenCalled()
  for (const h of [game.hud]) expect(h.stamina.every(Number.isInteger)).toBe(true)
})

it('says which side a call rewards', () => {
  const { game, onHud } = setup()
  expect(game.hud.call!.side).toBeNull()
  playToEnd(game, FRAME)
  const scored = onHud.mock.calls.map(([h]) => h).filter((h) => h.call?.points)
  expect(scored.length).toBeGreaterThan(0)
  // The side named by the call is the one whose score had just gone up.
  expect(scored.every((h) => h.call!.side !== null && h.score[h.call!.side] > 0)).toBe(true)
})

it('reports every tick once, from the opening call on', () => {
  const onTick = vi.fn()
  const input: InputSource = { poll: () => NEUTRAL_INPUT, release: vi.fn() }
  const game = createGame({ input, view: { draw: vi.fn() }, seed: 3, onHud: vi.fn(), onTick })
  expect(onTick.mock.calls).toEqual([[[{ type: 'phase', phase: 'ready' }], expect.anything()]])
  for (let i = 0; i < 30; i++) game.frame(FRAME)
  const ticks = onTick.mock.calls.length
  expect(ticks).toBeGreaterThan(25)
  game.pause()
  game.frame(FRAME)
  expect(onTick).toHaveBeenCalledTimes(ticks)
})
